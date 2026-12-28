/**
 * Single deterministic scoring engine for Khelo India / fitness tests.
 *
 * Rules (trust-critical):
 * - Scores/percentiles come ONLY from norm tables in code (saiBenchmarkEngine
 *   plus the compact-track sprint bands below). AI never generates numbers.
 * - A missing or invalid test is "Not Tested" — never estimated, never 50.
 * - One protocol per test (unit + duration + direction), defined here and
 *   used by UI labels, online path, offline fallback and record scoring.
 */
import type { FitnessAssessment } from '../types.ts';
import { evaluateBMI, evaluateSAIScore, formatOrdinal, type SAITestType } from '../services/saiBenchmarkEngine.ts';

export type KheloTestKind =
  | 'bmi'
  | 'sprint_25m'
  | 'sprint_30m'
  | 'sprint_50m'
  | 'run_600m'
  | 'sit_reach'
  | 'curlups'
  | 'pushups'
  | 'plate_tapping'
  | 'flamingo';

export interface KheloProtocol {
  kind: KheloTestKind;
  unitLabel: string;
  direction: 'higher_is_better' | 'lower_is_better' | 'bmi_optimal';
  /** Inclusive sane range for a school student; outside = invalid entry. */
  min: number;
  max: number;
  hint: string;
}

export const KHELO_PROTOCOLS: Record<KheloTestKind, KheloProtocol> = {
  bmi: { kind: 'bmi', unitLabel: 'kg / cm', direction: 'bmi_optimal', min: 10, max: 45, hint: 'Weight in kg and height in cm. Category uses age-wise child (pediatric) norms.' },
  sprint_25m: { kind: 'sprint_25m', unitLabel: 'seconds', direction: 'lower_is_better', min: 2.5, max: 18, hint: '25m sprint time in seconds (e.g. 5.1).' },
  sprint_30m: { kind: 'sprint_30m', unitLabel: 'seconds', direction: 'lower_is_better', min: 3, max: 20, hint: '30m sprint time in seconds (e.g. 5.8).' },
  sprint_50m: { kind: 'sprint_50m', unitLabel: 'seconds', direction: 'lower_is_better', min: 5, max: 30, hint: '50m sprint time in seconds (e.g. 8.4).' },
  run_600m: { kind: 'run_600m', unitLabel: 'min:sec', direction: 'lower_is_better', min: 75, max: 900, hint: '600m run time as minutes:seconds (e.g. 2:45) or total seconds (e.g. 165).' },
  sit_reach: { kind: 'sit_reach', unitLabel: 'cm', direction: 'higher_is_better', min: -25, max: 65, hint: 'Sit & Reach distance in cm (e.g. 18).' },
  // One protocol everywhere: partial curl-ups counted for 30 seconds.
  curlups: { kind: 'curlups', unitLabel: 'reps in 30 seconds', direction: 'higher_is_better', min: 0, max: 80, hint: 'Partial curl-ups completed in 30 seconds.' },
  pushups: { kind: 'pushups', unitLabel: 'reps in 60 seconds', direction: 'higher_is_better', min: 0, max: 120, hint: 'Push-ups (girls: modified, knees on mat) completed in 60 seconds.' },
  // One protocol everywhere: time in seconds to complete 25 cycles (50 taps).
  plate_tapping: { kind: 'plate_tapping', unitLabel: 'seconds for 25 cycles', direction: 'lower_is_better', min: 5, max: 90, hint: 'Plate tapping: seconds taken for 25 cycles (50 taps). Lower is better.' },
  flamingo: { kind: 'flamingo', unitLabel: 'falls in 60 seconds', direction: 'lower_is_better', min: 0, max: 60, hint: 'Flamingo balance: falls/stumbles in 60 seconds. Lower is better.' },
};

export function detectKheloTestKind(testName: string): KheloTestKind | null {
  const n = String(testName || '').toLowerCase();
  if (n.includes('bmi') || (n.includes('height') && n.includes('weight'))) return 'bmi';
  if (n.includes('plate') || n.includes('tapping')) return 'plate_tapping';
  if (n.includes('flamingo') || n.includes('balance')) return 'flamingo';
  if (n.includes('push')) return 'pushups';
  if (n.includes('curl') || n.includes('sit-up') || n.includes('sit up')) return 'curlups';
  if (n.includes('600m')) return 'run_600m';
  if (n.includes('25m')) return 'sprint_25m';
  if (n.includes('30m')) return 'sprint_30m';
  if (n.includes('50m') || n.includes('dash') || n.includes('sprint') || n.includes('race')) return 'sprint_50m';
  if (n.includes('reach') || n.includes('flex')) return 'sit_reach';
  if (n.includes('run')) return 'run_600m';
  return null;
}

const STRICT_NUMBER = /^[+-]?\d+(?:\.\d+)?\s*(s|sec|secs|seconds|cm|kg|reps?|falls?|taps?)?$/i;

/** Strict numeric parse: "abc8", "8abc", "" -> null. Known unit suffix ok. */
export function parseStrictNumber(raw: string | number): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  const clean = String(raw ?? '').trim();
  if (!clean || !STRICT_NUMBER.test(clean)) return null;
  const num = Number(clean.replace(/\s*[a-z]+$/i, ''));
  return Number.isFinite(num) ? num : null;
}

/** Parse "2:45" -> 165 seconds, "165" -> 165. "3:75"/"abc" -> null. */
export function parseTimeToSecondsStrict(raw: string | number): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  const clean = String(raw ?? '').trim().replace(/\s+/g, '');
  if (!clean) return null;
  if (clean.includes(':')) {
    const m = clean.match(/^(\d{1,2}):([0-5]\d)(?:\.(\d{1,2}))?$/);
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]) + (m[3] ? Number(`0.${m[3]}`) : 0);
  }
  return parseStrictNumber(clean);
}

export function formatMinSec(totalSeconds: number): string {
  const s = Math.round(totalSeconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Validate one entered value. Empty = not tested (null error, handled elsewhere). */
export function validateKheloValue(kind: KheloTestKind, raw: string | number): string | null {
  const text = String(raw ?? '').trim();
  if (!text) return null;
  const p = KHELO_PROTOCOLS[kind];
  if (kind === 'bmi') {
    const parsed = parseBmiInput(text);
    if (!parsed) return 'Enter weight/height like 39/148 (kg/cm), or a BMI number.';
    if (parsed.weightKg !== undefined && (parsed.weightKg < 10 || parsed.weightKg > 180)) return 'Weight looks unusual. Please check kg.';
    if (parsed.heightCm !== undefined && (parsed.heightCm < 70 || parsed.heightCm > 230)) return 'Height looks unusual. Please check cm.';
    if (parsed.bmi < p.min || parsed.bmi > p.max) return 'BMI looks unusual. Please check weight and height.';
    return null;
  }
  const value = kind === 'run_600m' ? parseTimeToSecondsStrict(text) : parseStrictNumber(text);
  if (value === null) {
    return kind === 'run_600m'
      ? 'Enter 600m time as minutes:seconds (e.g. 2:45) or total seconds (e.g. 165).'
      : 'Please enter numbers only.';
  }
  if (value < p.min || value > p.max) {
    return `This value looks unusual for this test (${p.unitLabel}). Please check.`;
  }
  return null;
}

export function parseBmiInput(raw: string | number): { bmi: number; weightKg?: number; heightCm?: number } | null {
  const clean = String(raw ?? '').trim();
  if (!clean) return null;
  const slash = clean.match(/^(\d+(?:\.\d+)?)\s*(?:kg)?\s*[/,]\s*(\d+(?:\.\d+)?)\s*(?:cm)?$/i);
  if (slash) {
    const weightKg = Number(slash[1]);
    const heightCm = Number(slash[2]);
    if (!(weightKg > 0) || !(heightCm > 0)) return null;
    const bmi = Number((weightKg / Math.pow(heightCm / 100, 2)).toFixed(1));
    return { bmi, weightKg, heightCm };
  }
  const bmi = parseStrictNumber(clean);
  if (bmi === null || bmi <= 0) return null;
  return { bmi: Number(bmi.toFixed(1)) };
}

type Rating = FitnessAssessment['tests'][number]['rating'];

function ratingFromPercentile(p: number): Rating {
  if (p >= 90) return 'Elite';
  if (p >= 75) return 'Excellent';
  if (p >= 50) return 'Good';
  if (p >= 30) return 'Average';
  return 'Needs Improvement';
}

function ratingFromSaiLevel(level: string): Rating {
  switch (level) {
    case 'L7': return 'Elite';
    case 'L6': return 'Excellent';
    case 'L5':
    case 'L4': return 'Good';
    case 'L3': return 'Average';
    default: return 'Needs Improvement';
  }
}

/**
 * Compact-track sprint bands (school grounds without a 50m track).
 * Anchors are the age-band ranges already used in the app's guidance;
 * percentile is linear between the slow and fast anchor, adjusted by
 * exact age within the band and gender. Deterministic, same online/offline.
 */
const COMPACT_SPRINT_BANDS: Record<'sprint_25m' | 'sprint_30m', { maxAge: number; fast: number; slow: number }[]> = {
  sprint_25m: [
    { maxAge: 8, fast: 4.8, slow: 6.8 },
    { maxAge: 14, fast: 4.0, slow: 5.6 },
    { maxAge: 18, fast: 3.4, slow: 4.8 },
  ],
  sprint_30m: [
    { maxAge: 8, fast: 5.8, slow: 7.8 },
    { maxAge: 14, fast: 4.6, slow: 6.5 },
    { maxAge: 18, fast: 3.9, slow: 5.4 },
  ],
};

export function compactSprintPercentile(
  kind: 'sprint_25m' | 'sprint_30m',
  seconds: number,
  age: number,
  gender: 'Male' | 'Female'
): number {
  const band = COMPACT_SPRINT_BANDS[kind].find(b => age <= b.maxAge) || COMPACT_SPRINT_BANDS[kind][2];
  const genderAdjust = gender === 'Female' ? 0.25 : 0;
  const fast = band.fast + genderAdjust;
  const slow = band.slow + genderAdjust;
  const t = (slow - seconds) / (slow - fast); // 1 = fast anchor, 0 = slow anchor
  return Math.max(1, Math.min(99, Math.round(5 + t * 90)));
}

const SAI_KIND_MAP: Partial<Record<KheloTestKind, SAITestType>> = {
  sprint_50m: 'dash_50m',
  run_600m: 'run_600m',
  sit_reach: 'sit_reach_bmi',
  curlups: 'curl_ups',
  pushups: 'pushups',
  plate_tapping: 'plate_tapping',
  flamingo: 'flamingo',
};

function recommendationFor(kind: KheloTestKind, rating: Rating): string {
  if (rating === 'Not Tested') return 'Not tested yet. Conduct this test and enter the real score to see the level.';
  if (kind === 'bmi') {
    return rating === 'Excellent' || rating === 'Good'
      ? 'Healthy range for this age. Keep daily active play and balanced meals.'
      : 'Track height and weight each term. If concerned, discuss with school health staff.';
  }
  if (rating === 'Elite' || rating === 'Excellent') return 'Excellent level for this age. Keep regular practice and good technique.';
  if (rating === 'Good' || rating === 'Average') return 'Good base. Regular PE practice 3 times a week will help improve further.';
  return 'Needs regular practice. Start with easy, correct technique and build up slowly.';
}

export interface ScoredKheloTest {
  testName: string;
  score: string;
  percentile: string;
  rating: Rating;
  recommendation: string;
  tested: boolean;
}

/** Score one test deterministically. Missing/invalid -> Not Tested, never estimated. */
export function scoreKheloTest(
  testName: string,
  rawValue: string,
  age: number,
  gender: 'Male' | 'Female'
): ScoredKheloTest {
  const kind = detectKheloTestKind(testName);
  const notTested = (score: string, recommendation: string): ScoredKheloTest => ({
    testName,
    score,
    percentile: 'Not tested',
    rating: 'Not Tested',
    recommendation,
    tested: false,
  });

  const text = String(rawValue ?? '').trim();
  if (!text) return notTested('Not tested', recommendationFor(kind || 'sit_reach', 'Not Tested'));
  if (!kind) return notTested('Not scored', 'This test has no norm table in the app yet, so it is not scored.');
  const invalid = validateKheloValue(kind, text);
  if (invalid) return notTested('Invalid entry — not scored', invalid);

  const safeAge = Math.max(5, Math.min(18, Math.round(age) || 12));

  if (kind === 'bmi') {
    const parsed = parseBmiInput(text)!;
    const evalRes =
      parsed.weightKg && parsed.heightCm
        ? evaluateBMI(parsed.weightKg, parsed.heightCm, safeAge)
        : evaluateBMI(parsed.bmi, 100, safeAge);
    const rating = ratingFromSaiLevel(evalRes.saiLevel);
    return {
      testName,
      score: `${evalRes.bmi} kg/m² (${evalRes.category})`,
      percentile: `${formatOrdinal(evalRes.percentile)} Percentile`,
      rating,
      recommendation: recommendationFor('bmi', rating),
      tested: true,
    };
  }

  if (kind === 'sprint_25m' || kind === 'sprint_30m') {
    const seconds = parseStrictNumber(text)!;
    const percentile = compactSprintPercentile(kind, seconds, safeAge, gender);
    const rating = ratingFromPercentile(percentile);
    return {
      testName,
      score: `${seconds} seconds`,
      percentile: `${formatOrdinal(percentile)} Percentile`,
      rating,
      recommendation: recommendationFor(kind, rating),
      tested: true,
    };
  }

  const numeric = kind === 'run_600m' ? parseTimeToSecondsStrict(text)! : parseStrictNumber(text)!;
  const evalRes = evaluateSAIScore({
    testType: SAI_KIND_MAP[kind]!,
    rawScore: numeric,
    age: safeAge,
    gender,
  });
  if (evalRes.isUnmeasured) return notTested('Not tested', recommendationFor(kind, 'Not Tested'));
  const rating = ratingFromSaiLevel(evalRes.saiLevel);
  const scoreDisplay =
    kind === 'run_600m'
      ? `${formatMinSec(numeric)} (${Math.round(numeric)} seconds)`
      : kind === 'sit_reach'
        ? `${numeric} cm`
        : kind === 'plate_tapping'
          ? `${numeric} seconds for 25 cycles`
          : kind === 'flamingo'
            ? `${numeric} falls in 60 seconds`
            : kind === 'sprint_50m'
              ? `${numeric} seconds`
              : kind === 'curlups'
                ? `${numeric} reps in 30 seconds`
                : `${numeric} reps in 60 seconds`;
  return {
    testName,
    score: scoreDisplay,
    percentile: evalRes.percentileOrdinal,
    rating,
    recommendation: recommendationFor(kind, rating),
    tested: true,
  };
}

/**
 * Score a full battery. Every input test appears exactly once;
 * blank tests are "Not tested". Summary counts only real tested tests.
 */
export function scoreKheloBattery(
  age: string | number,
  gender: string,
  tests: { name: string; value: string }[]
): FitnessAssessment {
  const numericAge = Math.max(5, Math.min(18, Math.round(Number(age)) || 12));
  const cleanGender: 'Male' | 'Female' = String(gender).toLowerCase().startsWith('f') ? 'Female' : 'Male';
  const list = Array.isArray(tests) ? tests : [];
  const scored = list.map(t => scoreKheloTest(t.name, t.value, numericAge, cleanGender));
  const tested = scored.filter(s => s.tested);
  const notTestedNames = scored.filter(s => !s.tested).map(s => s.testName);

  const overallSummary =
    tested.length === 0
      ? 'No tests were entered, so no fitness level can be calculated. Enter at least one real test score.'
      : `Fitness level calculated from ${tested.length} tested item${tested.length === 1 ? '' : 's'} for age ${numericAge} (${cleanGender === 'Male' ? 'Boy' : 'Girl'}) using age-wise norm tables.` +
        (notTestedNames.length > 0
          ? ` Not tested (not estimated): ${notTestedNames.join(', ')}. Conduct these tests for a complete report.`
          : ' All listed tests were conducted.');

  return {
    age: numericAge,
    gender: cleanGender,
    overallSummary,
    tests: scored.map(({ tested: _tested, ...rest }) => rest),
  };
}
