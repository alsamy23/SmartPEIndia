/**
 * Utility functions for parsing fitness test values, calculating exact BMI,
 * determining age/gender appropriate BMI levels, and calculating dynamic test trends.
 */

import { evaluateBMI } from '../services/saiBenchmarkEngine.ts';

export interface BMICalculationResult {
  bmi: number;               // e.g. 14.3
  weightKg?: number;         // e.g. 28
  heightCm?: number;         // e.g. 140
  category: string;          // e.g. "Normal Weight" or "Underweight"
  level: string;             // e.g. "Level 1: Underweight (< 18.5)", "Level 2: Normal (18.5 - 24.9)", etc.
  rating: 'Excellent' | 'Satisfactory' | 'Needs Improvement';
  formattedDisplay: string;  // e.g. "14.3 kg/m² (Normal Weight) • [28kg / 140cm]"
  details: string;
  badgeBg: string;           // Tailwind class e.g. "bg-emerald-100 text-emerald-800"
  gaugePercent: number;      // 0 to 100 for visual spectrum bar
}

/**
 * Strictly parses a fitness value. Returns 0 for empty/invalid input
 * ("abc8", "8abc", "3:75" are invalid — never partially parsed).
 * - "2:45" (mm:ss) -> 165 (seconds)
 * - "28/140" (weight kg / height cm) -> BMI 14.3
 * - "8.4", "8.4s", "18 cm" -> 8.4 / 18 (known unit suffix allowed)
 */
export function parseFitnessValue(val: string | number): number {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const clean = val.toString().trim();
  if (!clean) return 0;

  if (clean.includes(':')) {
    const m = clean.match(/^(\d{1,2}):([0-5]\d)(?:\.(\d{1,2}))?$/);
    if (!m) return 0;
    return Number(m[1]) * 60 + Number(m[2]) + (m[3] ? Number(`0.${m[3]}`) : 0);
  }

  const slash = clean.match(/^(\d+(?:\.\d+)?)\s*(?:kg)?\s*[/,]\s*(\d+(?:\.\d+)?)\s*(?:cm)?$/i);
  if (slash) {
    const weight = Number(slash[1]);
    const heightCm = Number(slash[2]);
    if (weight > 0 && heightCm > 30) {
      return parseFloat((weight / Math.pow(heightCm / 100, 2)).toFixed(1));
    }
    return 0;
  }

  if (!/^[+-]?\d+(?:\.\d+)?\s*(s|sec|secs|seconds|cm|kg|reps?|falls?|taps?)?$/i.test(clean)) return 0;
  const parsed = Number(clean.replace(/\s*[a-z]+$/i, ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Calculates BMI and, ONLY when age is known, categorises it with
 * age-wise pediatric (IAP) norms — never adult cut-offs for children.
 * Without age, returns the BMI number with "Add age for category".
 */
export function calculateExactBMI(
  val: string | number,
  age?: number,
  _gender?: string
): BMICalculationResult {
  const clean = (val ?? '').toString().trim();
  let weightKg: number | undefined;
  let heightCm: number | undefined;
  let bmi = 0;

  const slash = clean.match(/^(\d+(?:\.\d+)?)\s*(?:kg)?\s*[/,]\s*(\d+(?:\.\d+)?)\s*(?:cm)?$/i);
  if (slash) {
    weightKg = Number(slash[1]);
    heightCm = Number(slash[2]);
    if (weightKg > 0 && heightCm > 0) {
      bmi = parseFloat((weightKg / Math.pow(heightCm / 100, 2)).toFixed(1));
    }
  }
  if (bmi === 0) bmi = parseFitnessValue(clean);

  if (!(bmi > 0) || bmi < 8 || bmi > 60) {
    return {
      bmi: 0,
      category: 'Not Recorded',
      level: 'Level 0: Unspecified',
      rating: 'Satisfactory',
      formattedDisplay: 'N/A',
      details: 'No valid weight/height measurements provided.',
      badgeBg: 'bg-slate-100 text-slate-600',
      gaugePercent: 0
    };
  }

  const gaugePercent = Math.max(5, Math.min(98, ((bmi - 12) / (35 - 12)) * 100));
  const suffix = weightKg !== undefined && heightCm !== undefined ? ` • [${weightKg}kg / ${heightCm}cm]` : '';

  if (!age || !Number.isFinite(age) || age <= 0) {
    return {
      bmi,
      weightKg,
      heightCm,
      category: 'Add age for category',
      level: 'BMI category needs student age (child norms are age-wise)',
      rating: 'Satisfactory',
      formattedDisplay: `${bmi} kg/m² (add age for category)${suffix}`,
      details: 'BMI number only. Add student age to see the age-wise child category.',
      badgeBg: 'bg-slate-100 text-slate-700 border-slate-300',
      gaugePercent
    };
  }

  const evalRes =
    weightKg && heightCm ? evaluateBMI(weightKg, heightCm, age) : evaluateBMI(bmi, 100, age);
  const category = evalRes.category; // Underweight | Healthy Weight | Overweight | Obese (pediatric)
  const rating: BMICalculationResult['rating'] =
    category === 'Healthy Weight' ? 'Excellent' : 'Needs Improvement';
  const details =
    category === 'Healthy Weight'
      ? `Healthy BMI range for age ${Math.round(age)} is ${evalRes.healthyRange}. Keep daily active play and balanced meals.`
      : `Healthy BMI range for age ${Math.round(age)} is ${evalRes.healthyRange}. Track each term; if concerned, discuss with school health staff.`;
  const badgeBg =
    category === 'Healthy Weight'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
      : category === 'Underweight'
        ? 'bg-blue-100 text-blue-900 border-blue-300'
        : 'bg-amber-100 text-amber-900 border-amber-300';

  return {
    bmi: evalRes.bmi,
    weightKg,
    heightCm,
    category,
    level: `${category} for age ${Math.round(age)} (healthy ${evalRes.healthyRange})`,
    rating,
    formattedDisplay: `${evalRes.bmi} kg/m² (${category})${suffix}`,
    details,
    badgeBg,
    gaugePercent
  };
}

/**
 * Calculates dynamic progress trend (% change) between Baseline and latest recorded term.
 */
export function calculateTestTrend(
  testId: string,
  testName: string,
  termValues: Record<string, string>
): { text: string; isPositive: boolean; diffPct: number } {
  const termsOrder = ['Baseline', 'Term 1', 'Term 2', 'Final'];
  const recordedTerms = termsOrder.filter(t => termValues[t] && termValues[t] !== '-');

  if (recordedTerms.length <= 1) {
    return { text: 'Baseline', isPositive: true, diffPct: 0 };
  }

  const firstTerm = recordedTerms[0];
  const lastTerm = recordedTerms[recordedTerms.length - 1];

  const firstVal = parseFitnessValue(termValues[firstTerm]);
  const lastVal = parseFitnessValue(termValues[lastTerm]);

  if (firstVal === 0) {
    return { text: 'Recorded', isPositive: true, diffPct: 0 };
  }

  const isTimed = testId === 'sprint_50m' || 
                  testId === 'sprint_25m' || 
                  testId === 'sprint_30m' || 
                  testId === 'shuttle_4x10' || 
                  testId === 'shuttle_run' || 
                  testId === 'run_600m' || 
                  testId === 'run_long' || 
                  testName.toLowerCase().includes('sprint') || 
                  testName.toLowerCase().includes('race') || 
                  testName.toLowerCase().includes('shuttle') || 
                  testName.toLowerCase().includes('run');

  let pctChange = 0;
  let isPositive = false;

  if (isTimed) {
    // For timed sprints/runs, lower duration is better
    pctChange = ((firstVal - lastVal) / firstVal) * 100;
    isPositive = pctChange >= 0;
  } else {
    // For distance, reps, flexibility, rubrics, higher is better
    pctChange = ((lastVal - firstVal) / firstVal) * 100;
    isPositive = pctChange >= 0;
  }

  const roundedPct = Math.abs(pctChange).toFixed(1);
  const sign = pctChange > 0 ? '+' : pctChange < 0 ? '-' : '';
  const text = `${sign}${roundedPct}%`;

  return { text, isPositive, diffPct: pctChange };
}

/**
 * Formats any test value for tabular display.
 */
export function formatTestDisplayValue(
  testName: string,
  testId: string,
  rawVal: string,
  unit: string
): string {
  if (!rawVal || rawVal === '-') return '-';

  const isBmi = testId === 'bmi' || testName.toLowerCase().includes('bmi');
  if (isBmi) {
    const bmiRes = calculateExactBMI(rawVal);
    return bmiRes.formattedDisplay;
  }

  if (unit === 'rating') {
    return `${rawVal}/10`;
  }

  return `${rawVal} ${unit || ''}`.trim();
}

export interface DescriptiveFieldInfo {
  label: string;          // e.g. "Completed Repetitions (60s)" or "Time (seconds)" or "Mass & Height (kg / cm)"
  shortLabel: string;     // e.g. "Reps (60s)" or "Secs"
  placeholder: string;    // e.g. "e.g. 25 reps" or "e.g. 28/140" or "e.g. 8.42 sec"
  hint: string;           // e.g. "Total valid push-up reps completed in 60s"
  unitBadge: string;      // e.g. "Reps / 60s"
}

/**
 * Returns contextually descriptive labels, placeholders, and hints for any fitness test.
 * Solves user confusion between generic 'Count', 'Weight', or 'Seconds', and tailors
 * timing protocols (e.g. 30s Khelo India vs 60s CBSE Board) based on category/grade/age.
 */
export function getDescriptiveFieldInfo(
  test: {
    id?: string;
    name?: string;
    unit?: string;
    duration?: string;
  },
  context?: {
    category?: string;
    grade?: string | number;
    age?: string | number;
  } | string
): DescriptiveFieldInfo {
  const id = (test?.id || '').toLowerCase();
  const name = (test?.name || '').toLowerCase();
  const unit = (test?.unit || '').toLowerCase();
  const duration = test?.duration || '';

  // Extract category, grade, and age from context if provided
  const categoryStr = typeof context === 'string' 
    ? context 
    : (context?.category || (context?.grade ? `Grade ${context.grade}` : ''));
  const gradeStr = typeof context === 'object' && context?.grade ? String(context.grade) : '';
  const ageNum = typeof context === 'object' && context?.age ? Number(context.age) : 0;

  const isSeniorSec = categoryStr.toLowerCase().includes('senior') || ['11', '12'].includes(gradeStr) || ageNum >= 16;
  const isSecondary = (categoryStr.toLowerCase().includes('secondary') && !categoryStr.toLowerCase().includes('senior')) || ['9', '10'].includes(gradeStr) || (ageNum >= 14 && ageNum <= 15);
  const isMiddleSchool = categoryStr.toLowerCase().includes('middle') || ['6', '7', '8'].includes(gradeStr) || (ageNum >= 11 && ageNum <= 13);

  // 1. BMI / Height & Weight
  if (id === 'bmi' || name.includes('bmi') || name.includes('height & weight') || (name.includes('height') && name.includes('weight'))) {
    return {
      label: 'Weight (kg) / Height (cm)',
      shortLabel: 'wt/ht (kg/cm)',
      placeholder: 'e.g. 28/140 (wt/ht)',
      hint: 'Enter Weight in kg and Height in cm separated by a slash (e.g. 28/140)',
      unitBadge: 'kg & cm'
    };
  }

  // 2. Push-ups / Modified Push-ups
  if (id === 'pushups' || name.includes('push-up') || name.includes('push up')) {
    return {
      label: 'Completed Repetitions (60s)',
      shortLabel: 'Reps (60s)',
      placeholder: 'e.g. 22 reps in 60s',
      hint: 'Count total valid push-up repetitions in 1 minute (60 seconds) - standard plank for boys, knee-supported for girls',
      unitBadge: 'Reps in 60s'
    };
  }

  // 3. Curl-ups / Partial Curl-ups — one protocol everywhere: 30 seconds
  if (id === 'curl_ups' || id === 'curlups' || name.includes('curl-up') || name.includes('curl up') || name.includes('sit-up')) {
    return {
      label: 'Partial Curl-Up Repetitions (30 seconds)',
      shortLabel: 'Reps (30s)',
      placeholder: 'e.g. 15 reps in 30s',
      hint: 'Count total valid partial curl-ups in 30 seconds, sliding fingers 10cm forward',
      unitBadge: 'Reps in 30s'
    };
  }

  // 4. Plate Tapping — one protocol everywhere: seconds for 25 cycles (50 taps)
  if (id === 'plate_tapping' || name.includes('plate tap') || name.includes('tapping')) {
    return {
      label: 'Plate Tapping Time (seconds for 25 cycles)',
      shortLabel: 'Seconds (25 cycles)',
      placeholder: 'e.g. 18.5 seconds',
      hint: 'Time in seconds to complete 25 cycles (50 taps). Lower time is better.',
      unitBadge: 'Seconds / 25 cycles'
    };
  }

  // 5. Flamingo Balance
  if (id === 'flamingo' || name.includes('flamingo') || name.includes('balance')) {
    return {
      label: 'Balance Disruption / Falls (60s)',
      shortLabel: 'Falls (60s)',
      placeholder: 'e.g. 2 stumbles',
      hint: 'Count total stumbles / foot touches during 60-second trial',
      unitBadge: 'Falls in 60s'
    };
  }

  // 6. Sit & Reach
  if (id === 'sit_reach' || name.includes('sit & reach') || name.includes('reach') || name.includes('flexibility')) {
    return {
      label: 'Flexibility Distance (cm)',
      shortLabel: 'Distance (cm)',
      placeholder: 'e.g. 18.5 cm',
      hint: 'Maximum forward stretch distance reached along measuring box in cm',
      unitBadge: 'cm'
    };
  }

  // 7. Standing Broad Jump
  if (id === 'broad_jump' || name.includes('broad jump') || name.includes('long jump') || name.includes('jump')) {
    return {
      label: 'Jump Distance (cm)',
      shortLabel: 'Distance (cm)',
      placeholder: 'e.g. 165 cm',
      hint: 'Distance in cm from take-off line to back of heel landing',
      unitBadge: 'cm'
    };
  }

  // 8. 25m Sprint / Race
  if (id === 'sprint_25m' || name.includes('25m') || name.includes('25-m') || name.includes('25 meter') || name.includes('25-meter')) {
    return {
      label: '25m Sprint Time (seconds)',
      shortLabel: 'Time (25m s)',
      placeholder: 'e.g. 5.12 sec',
      hint: 'Recorded duration in seconds (0.01s precision) over 25m track from standing start',
      unitBadge: 'Seconds (0.01s)'
    };
  }

  // 9. 30m Sprint / Race
  if (id === 'sprint_30m' || name.includes('30m') || name.includes('30-m') || name.includes('30 meter') || name.includes('30-meter')) {
    return {
      label: '30m Sprint Time (seconds)',
      shortLabel: 'Time (30m s)',
      placeholder: 'e.g. 5.85 sec',
      hint: 'Recorded duration in seconds (0.01s precision) over 30m track from standing start',
      unitBadge: 'Seconds (0.01s)'
    };
  }

  // 10. 50m Sprint / Dash
  if (id === 'sprint_50m' || name.includes('50m') || name.includes('dash') || name.includes('sprint') || name.includes('race')) {
    return {
      label: 'Sprint Time (seconds)',
      shortLabel: 'Time (seconds)',
      placeholder: 'e.g. 8.42 sec',
      hint: 'Recorded duration in seconds (0.01s precision) from standing start',
      unitBadge: 'Seconds (0.01s)'
    };
  }

  // 9. Shuttle Run (4x10m)
  if (id === 'shuttle_run' || id === 'shuttle_4x10' || name.includes('shuttle')) {
    return {
      label: 'Shuttle Duration (seconds)',
      shortLabel: 'Time (seconds)',
      placeholder: 'e.g. 11.20 sec',
      hint: 'Total duration in seconds to run 4x10m picking up wooden blocks',
      unitBadge: 'Seconds'
    };
  }

  // 10. 600m Run/Walk or Long Distance Run (1000m / 800m)
  if (id === 'run_600m' || id === 'run_long' || name.includes('600m') || name.includes('1000m') || name.includes('800m') || (name.includes('run') && !name.includes('shuttle'))) {
    return {
      label: 'Run Duration (MM:SS)',
      shortLabel: 'Time (MM:SS)',
      placeholder: 'e.g. 2:45 (min:sec)',
      hint: 'Total continuous running time in minutes and seconds (e.g. 2:45)',
      unitBadge: 'MM:SS'
    };
  }

  // Generic fallback checks based on unit or duration
  if (unit === 'count' || unit === 'reps') {
    const timeInLabel = duration.includes('30') ? '30s' : duration.includes('60') || duration.includes('1 Min') ? '60s' : '';
    return {
      label: `Completed Repetitions ${timeInLabel ? `(${timeInLabel})` : ''}`.trim(),
      shortLabel: `Reps ${timeInLabel ? `(${timeInLabel})` : ''}`.trim(),
      placeholder: `e.g. 25 reps`,
      hint: `Enter total completed rep count`,
      unitBadge: timeInLabel ? `Reps / ${timeInLabel}` : 'Reps'
    };
  }

  if (unit === 'seconds' || unit === 'sec' || unit === 's') {
    return {
      label: 'Duration (seconds)',
      shortLabel: 'Time (seconds)',
      placeholder: 'e.g. 12.5 sec',
      hint: 'Enter total time duration in seconds',
      unitBadge: 'Seconds'
    };
  }

  if (unit === 'min:sec' || unit === 'minutes') {
    return {
      label: 'Duration (MM:SS)',
      shortLabel: 'Time (MM:SS)',
      placeholder: 'e.g. 3:15',
      hint: 'Enter time in minutes and seconds (MM:SS)',
      unitBadge: 'MM:SS'
    };
  }

  if (unit === 'cm' || unit === 'meters' || unit === 'm') {
    return {
      label: `Distance (${unit})`,
      shortLabel: `Distance (${unit})`,
      placeholder: `e.g. 150 ${unit}`,
      hint: `Enter measured distance in ${unit}`,
      unitBadge: unit
    };
  }

  return {
    label: `Score (${test.unit || 'Value'})`,
    shortLabel: test.unit || 'Score',
    placeholder: `Enter ${test.unit || 'score'}`,
    hint: `Enter student score in ${test.unit || 'units'}`,
    unitBadge: test.unit || 'Units'
  };
}
