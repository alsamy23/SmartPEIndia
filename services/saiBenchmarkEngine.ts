import type { FitnessResult } from '../types.ts';

export type SAITestType =
  | 'flamingo'
  | 'plate_tapping'
  | 'bmi'
  | 'pushups'
  | 'curl_ups'
  | 'dash_50m'
  | 'run_600m'
  | 'sit_reach_bmi';

export type SAIBatteryGroup = 'junior' | 'senior';
export type SAIGender = 'Male' | 'Female';
export type SAILevelCode = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7';

export interface SAILevelDefinition {
  level: SAILevelCode;
  points: number;
  label: string;
  pMin: number;
  pMax: number;
  badgeBg: string;
  badgeText: string;
}

export const SAI_LEVEL_DEFINITIONS: Record<SAILevelCode, SAILevelDefinition> = {
  L1: { level: 'L1', points: 2, label: 'Work Harder', pMin: 5, pMax: 15, badgeBg: '#7F1D1D', badgeText: '#FCA5A5' },
  L2: { level: 'L2', points: 4, label: 'Must Improve', pMin: 15, pMax: 30, badgeBg: '#7C2D12', badgeText: '#FDBA74' },
  L3: { level: 'L3', points: 6, label: 'Can Do Better', pMin: 30, pMax: 50, badgeBg: '#713F12', badgeText: '#FDE047' },
  L4: { level: 'L4', points: 7, label: 'Good', pMin: 50, pMax: 70, badgeBg: '#14532D', badgeText: '#86EFAC' },
  L5: { level: 'L5', points: 8, label: 'Very Good', pMin: 70, pMax: 85, badgeBg: '#064E3B', badgeText: '#6EE7B7' },
  L6: { level: 'L6', points: 9, label: 'Athletic', pMin: 85, pMax: 95, badgeBg: '#164E63', badgeText: '#67E8F9' },
  L7: { level: 'L7', points: 10, label: 'Sports Fit', pMin: 95, pMax: 99, badgeBg: '#365314', badgeText: '#BEF264' },
};

export interface SAITestMetadata {
  id: SAITestType;
  battery: SAIBatteryGroup;
  title: string;
  femaleTitle?: string;
  subtitle: string;
  unit: string;
  cameraEnabled: boolean;
  cameraAngleLabel: string;
  direction: 'higher_is_better' | 'lower_is_better' | 'bmi_optimal';
  stepDelta: number;
}

export const SAI_TEST_CATALOG: SAITestMetadata[] = [
  {
    id: 'flamingo',
    battery: 'junior',
    title: 'Flamingo Balance',
    subtitle: '60s Balance Timer + Auto Fall Counter',
    unit: 'falls',
    cameraEnabled: true,
    cameraAngleLabel: 'Front Full-Body (2.5m)',
    direction: 'lower_is_better',
    stepDelta: 1,
  },
  {
    id: 'plate_tapping',
    battery: 'junior',
    title: 'Plate Tapping',
    subtitle: '25 Cycles (50 Taps) Speed Timer',
    unit: 's',
    cameraEnabled: true,
    cameraAngleLabel: 'Front Upper-Body (1.5m)',
    direction: 'lower_is_better',
    stepDelta: 0.5,
  },
  {
    id: 'bmi',
    battery: 'junior',
    title: 'BMI Calculator',
    subtitle: 'Indian Pediatric IAP Height & Weight Norm',
    unit: 'kg/m²',
    cameraEnabled: false,
    cameraAngleLabel: 'Direct Measurement',
    direction: 'bmi_optimal',
    stepDelta: 0.5,
  },
  {
    id: 'pushups',
    battery: 'senior',
    title: 'Push-Ups (Boys)',
    femaleTitle: 'Modified Push-Ups (Girls)',
    subtitle: 'AI Side-Profile Rep & Back Alignment Counter',
    unit: 'reps',
    cameraEnabled: true,
    cameraAngleLabel: 'Side Profile (2m)',
    direction: 'higher_is_better',
    stepDelta: 1,
  },
  {
    id: 'curl_ups',
    battery: 'senior',
    title: 'Partial Curl-Ups',
    subtitle: 'AI Torso Angle & Knee Alignment Counter',
    unit: 'reps',
    cameraEnabled: true,
    cameraAngleLabel: 'Side Profile (2m)',
    direction: 'higher_is_better',
    stepDelta: 1,
  },
  {
    id: 'dash_50m',
    battery: 'senior',
    title: '50m Dash',
    subtitle: 'Camera Finish-Line Laser Tripwire + Photo Proof',
    unit: 's',
    cameraEnabled: true,
    cameraAngleLabel: 'Finish-Line Side Tripod (3m)',
    direction: 'lower_is_better',
    stepDelta: 0.1,
  },
  {
    id: 'run_600m',
    battery: 'senior',
    title: '600m Run / Walk',
    subtitle: 'Multi-Lane Ground Stopwatch (Up to 6 Runners)',
    unit: 's',
    cameraEnabled: false,
    cameraAngleLabel: 'Multi-Lane Stopwatch',
    direction: 'lower_is_better',
    stepDelta: 5,
  },
  {
    id: 'sit_reach_bmi',
    battery: 'senior',
    title: 'Sit & Reach + BMI',
    subtitle: 'Hamstring Flexibility (cm) + BMI Score',
    unit: 'cm',
    cameraEnabled: false,
    cameraAngleLabel: 'Flexibility Box + Stature',
    direction: 'higher_is_better',
    stepDelta: 1,
  },
];

export interface RepAuditEvent {
  index: number;
  timestampMs: number;
  minAngleDeg?: number;
  peakAngleDeg?: number;
  formAngleDeg?: number;
  event?: 'rep' | 'fall' | 'cycle' | 'finish_cross' | 'warning';
}

export interface SAIScoreEvaluation {
  testType: SAITestType;
  testTitle: string;
  age: number;
  gender: SAIGender;
  rawScore: number;
  unit: string;
  saiLevel: SAILevelCode;
  levelLabel: string;
  points: number;
  percentile: number;
  percentileOrdinal: string;
  badgeBg: string;
  badgeText: string;
  isUnmeasured?: boolean;
  bmiDetail?: {
    bmi: number;
    category: 'Underweight' | 'Healthy Weight' | 'Overweight' | 'Obese';
    healthyRange: string;
  };
}

export interface SAIAssessmentAuditPayload {
  id: string;
  studentId?: string;
  schoolId?: string;
  term?: string;
  studentName: string;
  rollNo: string;
  age: number;
  gender: SAIGender;
  testType: SAITestType;
  testTitle: string;
  rawScore: number;
  aiDetectedScore: number;
  unit: string;
  saiLevel: SAILevelCode;
  levelLabel: string;
  points: number;
  percentile: number;
  percentileOrdinal: string;
  repTimestampsAndMinAngles: RepAuditEvent[];
  teacherOverrideUsed: boolean;
  manualAdjustmentDelta: number;
  autoTerminated?: boolean;
  terminationReason?: string;
  finishLineSnapshotDataUrl?: string;
  bmiDetail?: SAIScoreEvaluation['bmiDetail'];
  weightKg?: number;
  heightCm?: number;
  cloudSynced?: boolean;
  simulationMode: boolean;
  timestamp: string;
}

/**
 * 6 cutoffs separating L1 | L2 | L3 | L4 | L5 | L6 | L7
 * - For higher_is_better: [c1, c2, c3, c4, c5, c6] strictly ascending.
 *   L1: < c1, L2: [c1, c2), L3: [c2, c3), L4: [c3, c4), L5: [c4, c5), L6: [c5, c6), L7: >= c6
 * - For lower_is_better: [c1, c2, c3, c4, c5, c6] strictly descending.
 *   L1: > c1, L2: (c2, c1], L3: (c3, c2], L4: (c4, c3], L5: (c5, c4], L6: (c6, c5], L7: <= c6
 */
type CutoffTuple = readonly [number, number, number, number, number, number];

// Official-aligned Khelo India & CBSE Age 5–18 Male/Female norm curves
const FLAMINGO_CUTOFFS: CutoffTuple = [14, 10, 7, 5, 3, 1]; // Falls in 60s (lower is better; <=1 is L7)

const PLATE_TAPPING_MALE: Record<number, CutoffTuple> = {
  5: [34, 30, 26, 23, 20, 17],
  6: [31, 27, 24, 21, 18.5, 16],
  7: [28, 24.5, 21.5, 19, 16.5, 14.5],
  8: [25, 22, 19.5, 17, 15, 13],
};

const PLATE_TAPPING_FEMALE: Record<number, CutoffTuple> = {
  5: [35, 31, 27, 24, 21, 18],
  6: [32, 28, 25, 22, 19, 16.5],
  7: [29, 25.5, 22.5, 19.5, 17, 15],
  8: [26, 23, 20, 17.5, 15.5, 13.5],
};

// Push-Ups (Male: Standard, Female: Modified) Ages 9-18
const PUSHUPS_MALE: Record<number, CutoffTuple> = {
  9: [4, 7, 10, 14, 18, 23],
  10: [5, 8, 12, 16, 20, 25],
  11: [6, 9, 13, 18, 22, 27],
  12: [7, 11, 15, 20, 25, 30],
  13: [8, 12, 17, 22, 27, 33],
  14: [10, 14, 19, 24, 30, 36],
  15: [12, 16, 21, 27, 33, 40],
  16: [13, 18, 23, 29, 36, 43],
  17: [14, 19, 25, 31, 38, 46],
  18: [15, 20, 26, 33, 40, 48],
};

const PUSHUPS_FEMALE: Record<number, CutoffTuple> = {
  9: [3, 6, 9, 12, 16, 20],
  10: [4, 7, 10, 14, 18, 22],
  11: [5, 8, 11, 15, 19, 24],
  12: [5, 9, 12, 16, 21, 26],
  13: [6, 10, 13, 18, 22, 27],
  14: [7, 11, 15, 19, 24, 29],
  15: [7, 12, 16, 20, 25, 30],
  16: [8, 12, 16, 21, 26, 32],
  17: [8, 13, 17, 22, 27, 33],
  18: [9, 14, 18, 23, 28, 34],
};

// Partial Curl-Ups in 30 seconds (single protocol everywhere) Ages 9-18
const CURLUPS_MALE: Record<number, CutoffTuple> = {
  9: [4, 7, 9, 12, 15, 18],
  10: [5, 8, 10, 13, 16, 20],
  11: [6, 8, 12, 14, 18, 21],
  12: [7, 9, 13, 16, 19, 23],
  13: [8, 10, 14, 17, 21, 25],
  14: [8, 12, 15, 19, 23, 26],
  15: [9, 13, 16, 20, 24, 28],
  16: [10, 13, 17, 21, 25, 29],
  17: [10, 14, 18, 22, 26, 30],
  18: [11, 14, 19, 23, 27, 31],
};

const CURLUPS_FEMALE: Record<number, CutoffTuple> = {
  9: [4, 6, 8, 11, 14, 16],
  10: [4, 7, 9, 12, 15, 18],
  11: [5, 8, 10, 13, 16, 19],
  12: [6, 8, 11, 14, 17, 20],
  13: [6, 9, 12, 15, 18, 21],
  14: [7, 9, 13, 16, 19, 23],
  15: [7, 10, 13, 16, 20, 24],
  16: [7, 10, 14, 17, 21, 25],
  17: [8, 11, 14, 18, 21, 25],
  18: [8, 12, 15, 18, 22, 26],
};

// 50m Dash (seconds, lower is better) Ages 9-18
const DASH50M_MALE: Record<number, CutoffTuple> = {
  9: [11.6, 10.6, 9.8, 9.1, 8.5, 7.9],
  10: [11.2, 10.2, 9.4, 8.8, 8.2, 7.6],
  11: [10.8, 9.8, 9.1, 8.5, 7.9, 7.4],
  12: [10.3, 9.4, 8.7, 8.1, 7.6, 7.1],
  13: [9.9, 9.0, 8.3, 7.8, 7.3, 6.8],
  14: [9.5, 8.6, 8.0, 7.5, 7.0, 6.6],
  15: [9.2, 8.3, 7.7, 7.2, 6.8, 6.4],
  16: [8.9, 8.1, 7.5, 7.0, 6.6, 6.2],
  17: [8.7, 7.9, 7.3, 6.9, 6.5, 6.1],
  18: [8.6, 7.8, 7.2, 6.8, 6.4, 6.0],
};

const DASH50M_FEMALE: Record<number, CutoffTuple> = {
  9: [12.1, 11.1, 10.3, 9.6, 9.0, 8.4],
  10: [11.7, 10.7, 9.9, 9.2, 8.6, 8.0],
  11: [11.4, 10.4, 9.6, 9.0, 8.4, 7.8],
  12: [11.0, 10.1, 9.3, 8.7, 8.2, 7.6],
  13: [10.7, 9.8, 9.1, 8.5, 8.0, 7.5],
  14: [10.5, 9.6, 8.9, 8.3, 7.8, 7.3],
  15: [10.3, 9.4, 8.8, 8.2, 7.7, 7.2],
  16: [10.2, 9.3, 8.7, 8.1, 7.6, 7.1],
  17: [10.1, 9.2, 8.6, 8.0, 7.5, 7.0],
  18: [10.0, 9.1, 8.5, 7.9, 7.4, 6.9],
};

// 600m Run/Walk (seconds, lower is better) Ages 9-18
const RUN600M_MALE: Record<number, CutoffTuple> = {
  9: [230, 205, 185, 168, 152, 138],
  10: [220, 196, 176, 160, 145, 132],
  11: [210, 188, 168, 152, 138, 126],
  12: [200, 178, 160, 145, 132, 120],
  13: [190, 168, 150, 136, 124, 114],
  14: [182, 160, 144, 130, 118, 108],
  15: [175, 154, 138, 124, 113, 104],
  16: [170, 150, 134, 120, 110, 101],
  17: [166, 146, 130, 117, 107, 98],
  18: [164, 144, 128, 115, 105, 96],
};

const RUN600M_FEMALE: Record<number, CutoffTuple> = {
  9: [245, 220, 198, 180, 164, 150],
  10: [236, 212, 190, 172, 156, 142],
  11: [228, 204, 184, 166, 150, 136],
  12: [222, 198, 178, 160, 146, 132],
  13: [216, 192, 172, 156, 142, 128],
  14: [212, 188, 168, 152, 138, 125],
  15: [208, 184, 165, 149, 135, 122],
  16: [205, 182, 163, 147, 133, 120],
  17: [202, 180, 161, 145, 131, 118],
  18: [200, 178, 159, 143, 129, 116],
};

// Sit & Reach (cm, higher is better) Ages 9-18
const SIT_REACH_MALE: Record<number, CutoffTuple> = {
  9: [12, 16, 20, 24, 28, 32],
  10: [12, 16, 20, 24, 29, 33],
  11: [13, 17, 21, 25, 30, 34],
  12: [14, 18, 22, 26, 31, 35],
  13: [15, 19, 23, 28, 33, 37],
  14: [16, 20, 25, 30, 35, 39],
  15: [17, 21, 26, 31, 36, 41],
  16: [18, 22, 27, 32, 37, 42],
  17: [19, 23, 28, 33, 38, 43],
  18: [19, 24, 29, 34, 39, 44],
};

const SIT_REACH_FEMALE: Record<number, CutoffTuple> = {
  9: [14, 18, 22, 26, 30, 34],
  10: [15, 19, 23, 27, 31, 35],
  11: [16, 20, 24, 28, 32, 36],
  12: [17, 21, 25, 29, 34, 38],
  13: [18, 22, 26, 31, 35, 40],
  14: [19, 23, 28, 32, 37, 42],
  15: [20, 24, 29, 34, 38, 43],
  16: [21, 25, 30, 35, 39, 44],
  17: [21, 26, 31, 36, 40, 45],
  18: [22, 26, 31, 36, 41, 46],
};

// IAP/WHO India Pediatric BMI Healthy Bands [underweightMax, healthyMin, healthyIdeal, healthyMax, overweightMax]
const BMI_NORMS: Record<number, { minHealthy: number; ideal: number; maxHealthy: number; obese: number }> = {
  5: { minHealthy: 13.6, ideal: 15.4, maxHealthy: 17.4, obese: 19.3 },
  6: { minHealthy: 13.7, ideal: 15.6, maxHealthy: 17.8, obese: 19.9 },
  7: { minHealthy: 13.9, ideal: 15.9, maxHealthy: 18.4, obese: 20.8 },
  8: { minHealthy: 14.1, ideal: 16.3, maxHealthy: 19.1, obese: 21.8 },
  9: { minHealthy: 14.4, ideal: 16.8, maxHealthy: 19.9, obese: 22.8 },
  10: { minHealthy: 14.7, ideal: 17.3, maxHealthy: 20.8, obese: 24.0 },
  11: { minHealthy: 15.1, ideal: 17.9, maxHealthy: 21.6, obese: 25.0 },
  12: { minHealthy: 15.6, ideal: 18.5, maxHealthy: 22.4, obese: 26.0 },
  13: { minHealthy: 16.2, ideal: 19.2, maxHealthy: 23.2, obese: 26.8 },
  14: { minHealthy: 16.8, ideal: 19.9, maxHealthy: 23.8, obese: 27.6 },
  15: { minHealthy: 17.4, ideal: 20.5, maxHealthy: 24.3, obese: 28.2 },
  16: { minHealthy: 17.9, ideal: 21.1, maxHealthy: 24.7, obese: 28.8 },
  17: { minHealthy: 18.3, ideal: 21.6, maxHealthy: 24.9, obese: 29.3 },
  18: { minHealthy: 18.5, ideal: 22.0, maxHealthy: 25.0, obese: 30.0 },
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function formatOrdinal(n: number): string {
  const rounded = Math.round(n);
  const mod100 = rounded % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${rounded}th`;
  switch (rounded % 10) {
    case 1: return `${rounded}st`;
    case 2: return `${rounded}nd`;
    case 3: return `${rounded}rd`;
    default: return `${rounded}th`;
  }
}

function lookupAgeRow(table: Record<number, CutoffTuple>, age: number, minAge: number, maxAge: number): CutoffTuple {
  const clampedAge = clamp(Math.round(age), minAge, maxAge);
  return table[clampedAge] || table[minAge];
}

function getCutoffsForTest(testType: SAITestType, age: number, gender: SAIGender): { cutoffs: CutoffTuple; direction: 'higher_is_better' | 'lower_is_better'; outerSpan: number } {
  const isMale = gender === 'Male';
  switch (testType) {
    case 'flamingo':
      return { cutoffs: FLAMINGO_CUTOFFS, direction: 'lower_is_better', outerSpan: 6 };
    case 'plate_tapping': {
      // Scale smoothly if someone outside 5-8 runs it
      const clampedAge = clamp(Math.round(age), 5, 8);
      const cutoffs = isMale ? PLATE_TAPPING_MALE[clampedAge] : PLATE_TAPPING_FEMALE[clampedAge];
      return { cutoffs, direction: 'lower_is_better', outerSpan: 6 };
    }
    case 'pushups':
      return {
        cutoffs: lookupAgeRow(isMale ? PUSHUPS_MALE : PUSHUPS_FEMALE, age, 9, 18),
        direction: 'higher_is_better',
        outerSpan: 8,
      };
    case 'curl_ups':
      return {
        cutoffs: lookupAgeRow(isMale ? CURLUPS_MALE : CURLUPS_FEMALE, age, 9, 18),
        direction: 'higher_is_better',
        outerSpan: 10,
      };
    case 'dash_50m':
      return {
        cutoffs: lookupAgeRow(isMale ? DASH50M_MALE : DASH50M_FEMALE, age, 9, 18),
        direction: 'lower_is_better',
        outerSpan: 1.5,
      };
    case 'run_600m':
      return {
        cutoffs: lookupAgeRow(isMale ? RUN600M_MALE : RUN600M_FEMALE, age, 9, 18),
        direction: 'lower_is_better',
        outerSpan: 30,
      };
    case 'sit_reach_bmi':
    default:
      return {
        cutoffs: lookupAgeRow(isMale ? SIT_REACH_MALE : SIT_REACH_FEMALE, age, 9, 18),
        direction: 'higher_is_better',
        outerSpan: 8,
      };
  }
}

export function evaluateBMI(weightKg: number, heightCm: number, age: number): {
  bmi: number;
  category: 'Underweight' | 'Healthy Weight' | 'Overweight' | 'Obese';
  healthyRange: string;
  saiLevel: SAILevelCode;
  percentile: number;
} {
  const safeHeightM = Math.max(0.5, heightCm / 100);
  const bmi = Number((weightKg / (safeHeightM * safeHeightM)).toFixed(1));
  const clampedAge = clamp(Math.round(age), 5, 18);
  const norm = BMI_NORMS[clampedAge] || BMI_NORMS[12];
  const healthyRange = `${norm.minHealthy}–${norm.maxHealthy} kg/m²`;

  let category: 'Underweight' | 'Healthy Weight' | 'Overweight' | 'Obese' = 'Healthy Weight';
  if (bmi < norm.minHealthy) category = 'Underweight';
  else if (bmi <= norm.maxHealthy) category = 'Healthy Weight';
  else if (bmi < norm.obese) category = 'Overweight';
  else category = 'Obese';

  // Distance from ideal BMI maps smoothly onto SAI Levels L1–L7
  const diff = Math.abs(bmi - norm.ideal);
  let saiLevel: SAILevelCode = 'L7';
  let t = 0.5;

  if (diff <= 0.8) {
    saiLevel = 'L7';
    t = clamp((0.8 - diff) / 0.8, 0, 1);
  } else if (diff <= 1.8) {
    saiLevel = 'L6';
    t = clamp((1.8 - diff) / 1.0, 0, 1);
  } else if (diff <= 3.0) {
    saiLevel = 'L5';
    t = clamp((3.0 - diff) / 1.2, 0, 1);
  } else if (diff <= 4.5) {
    saiLevel = 'L4';
    t = clamp((4.5 - diff) / 1.5, 0, 1);
  } else if (diff <= 6.2) {
    saiLevel = 'L3';
    t = clamp((6.2 - diff) / 1.7, 0, 1);
  } else if (diff <= 8.5) {
    saiLevel = 'L2';
    t = clamp((8.5 - diff) / 2.3, 0, 1);
  } else {
    saiLevel = 'L1';
    t = clamp((12 - diff) / 3.5, 0, 1);
  }

  const def = SAI_LEVEL_DEFINITIONS[saiLevel];
  const percentile = clamp(Math.round(def.pMin + t * (def.pMax - def.pMin)), 1, 99);

  return { bmi, category, healthyRange, saiLevel, percentile };
}

export function evaluateSAIScore(params: {
  testType: SAITestType;
  rawScore: number;
  age: number;
  gender: SAIGender;
  weightKg?: number;
  heightCm?: number;
  autoTerminated?: boolean;
}): SAIScoreEvaluation {
  const age = clamp(Math.round(params.age || 12), 5, 18);
  const gender: SAIGender = params.gender === 'Female' ? 'Female' : 'Male';
  const meta = SAI_TEST_CATALOG.find((t) => t.id === params.testType) || SAI_TEST_CATALOG[0];
  const testTitle = gender === 'Female' && meta.femaleTitle ? meta.femaleTitle : meta.title;

  if (params.testType === 'bmi') {
    // Empty/invalid BMI is Not Recorded — never default to a healthy-looking 18.0
    const hasBmi = (params.weightKg && params.heightCm && params.weightKg > 0 && params.heightCm > 0) ||
      (Number.isFinite(params.rawScore) && params.rawScore >= 8 && params.rawScore <= 60);
    if (!hasBmi) {
      return {
        testType: 'bmi', testTitle, age, gender, rawScore: 0, unit: meta.unit,
        saiLevel: 'L1', levelLabel: 'Not Recorded', points: 0, percentile: 0,
        percentileOrdinal: 'Pending', badgeBg: '#334155', badgeText: '#E2E8F0',
        isUnmeasured: true,
      };
    }
    const bmiVal = params.rawScore > 0 ? Number(params.rawScore.toFixed(1)) : 0;
    const norm = BMI_NORMS[age] || BMI_NORMS[12];
    const evalRes = params.weightKg && params.heightCm
      ? evaluateBMI(params.weightKg, params.heightCm, age)
      : (() => {
          const fakeWeight = bmiVal * Math.pow(1.45, 2);
          return evaluateBMI(fakeWeight, 145, age);
        })();

    const def = SAI_LEVEL_DEFINITIONS[evalRes.saiLevel];
    return {
      testType: 'bmi',
      testTitle,
      age,
      gender,
      rawScore: evalRes.bmi,
      unit: meta.unit,
      saiLevel: evalRes.saiLevel,
      levelLabel: def.label,
      points: def.points,
      percentile: evalRes.percentile,
      percentileOrdinal: `${formatOrdinal(evalRes.percentile)} Percentile`,
      badgeBg: def.badgeBg,
      badgeText: def.badgeText,
      bmiDetail: {
        bmi: evalRes.bmi,
        category: evalRes.category,
        healthyRange: `${norm.minHealthy}–${norm.maxHealthy} kg/m²`,
      },
    };
  }

  const { cutoffs, direction, outerSpan } = getCutoffsForTest(params.testType, age, gender);
  const [c1, c2, c3, c4, c5, c6] = cutoffs;
  const raw = Number.isFinite(params.rawScore) ? params.rawScore : 0;

  // Guard: timed speed/endurance tests with 0s mean no finish was recorded (never 99th percentile!)
  const isTimedZero =
    (params.testType === 'plate_tapping' || params.testType === 'dash_50m' || params.testType === 'run_600m') &&
    raw <= 0;

  const isInvalidNegative = raw < 0 && params.testType !== 'sit_reach_bmi';
  if (isInvalidNegative || isTimedZero) {
    return {
      testType: params.testType,
      testTitle,
      age,
      gender,
      rawScore: 0,
      unit: meta.unit,
      saiLevel: 'L1',
      levelLabel: 'Not Recorded',
      points: 0,
      percentile: 0,
      percentileOrdinal: 'Pending',
      badgeBg: '#334155',
      badgeText: '#E2E8F0',
      isUnmeasured: true,
    };
  }

  let saiLevel: SAILevelCode = 'L1';
  let bandProgress = 0.5;

  if (params.autoTerminated && params.testType === 'flamingo') {
    saiLevel = 'L1';
    bandProgress = 0.1;
  } else if (direction === 'higher_is_better') {
    if (raw < c1) {
      saiLevel = 'L1';
      const low = Math.max(0, c1 - outerSpan);
      bandProgress = c1 > low ? clamp((raw - low) / (c1 - low), 0, 1) : 0.2;
    } else if (raw < c2) {
      saiLevel = 'L2';
      bandProgress = clamp((raw - c1) / Math.max(0.001, c2 - c1), 0, 1);
    } else if (raw < c3) {
      saiLevel = 'L3';
      bandProgress = clamp((raw - c2) / Math.max(0.001, c3 - c2), 0, 1);
    } else if (raw < c4) {
      saiLevel = 'L4';
      bandProgress = clamp((raw - c3) / Math.max(0.001, c4 - c3), 0, 1);
    } else if (raw < c5) {
      saiLevel = 'L5';
      bandProgress = clamp((raw - c4) / Math.max(0.001, c5 - c4), 0, 1);
    } else if (raw < c6) {
      saiLevel = 'L6';
      bandProgress = clamp((raw - c5) / Math.max(0.001, c6 - c5), 0, 1);
    } else {
      saiLevel = 'L7';
      bandProgress = clamp((raw - c6) / Math.max(0.001, outerSpan), 0, 1);
    }
  } else {
    // lower_is_better (c1 > c2 > c3 > c4 > c5 > c6)
    if (raw > c1) {
      saiLevel = 'L1';
      const worst = c1 + outerSpan;
      bandProgress = clamp((worst - raw) / Math.max(0.001, worst - c1), 0, 1);
    } else if (raw > c2) {
      saiLevel = 'L2';
      bandProgress = clamp((c1 - raw) / Math.max(0.001, c1 - c2), 0, 1);
    } else if (raw > c3) {
      saiLevel = 'L3';
      bandProgress = clamp((c2 - raw) / Math.max(0.001, c2 - c3), 0, 1);
    } else if (raw > c4) {
      saiLevel = 'L4';
      bandProgress = clamp((c3 - raw) / Math.max(0.001, c3 - c4), 0, 1);
    } else if (raw > c5) {
      saiLevel = 'L5';
      bandProgress = clamp((c4 - raw) / Math.max(0.001, c4 - c5), 0, 1);
    } else if (raw > c6) {
      saiLevel = 'L6';
      bandProgress = clamp((c5 - raw) / Math.max(0.001, c5 - c6), 0, 1);
    } else {
      saiLevel = 'L7';
      const floorBest = Math.max(0, c6 - outerSpan);
      bandProgress = c6 > floorBest ? clamp((c6 - raw) / (c6 - floorBest), 0, 1) : 1;
    }
  }

  const def = SAI_LEVEL_DEFINITIONS[saiLevel];
  const percentile = clamp(Math.round(def.pMin + bandProgress * (def.pMax - def.pMin)), 1, 99);

  let bmiDetail: SAIScoreEvaluation['bmiDetail'];
  if (params.testType === 'sit_reach_bmi' && params.weightKg && params.heightCm) {
    const bmiEval = evaluateBMI(params.weightKg, params.heightCm, age);
    bmiDetail = {
      bmi: bmiEval.bmi,
      category: bmiEval.category,
      healthyRange: bmiEval.healthyRange,
    };
  }

  return {
    testType: params.testType,
    testTitle,
    age,
    gender,
    rawScore: Number(raw.toFixed(meta.unit === 's' || meta.unit === 'kg/m²' ? 2 : 1)),
    unit: meta.unit,
    saiLevel,
    levelLabel: def.label,
    points: def.points,
    percentile,
    percentileOrdinal: `${formatOrdinal(percentile)} Percentile`,
    badgeBg: def.badgeBg,
    badgeText: def.badgeText,
    ...(bmiDetail ? { bmiDetail } : {}),
  };
}

export const AI_CAMERA_STORAGE_KEY = 'smartpe_ai_camera_assessments_v1';

export function buildAssessmentAuditPayload(input: {
  studentId?: string;
  schoolId?: string;
  term?: string;
  studentName: string;
  rollNo: string;
  age: number;
  gender: SAIGender;
  testType: SAITestType;
  aiDetectedScore: number;
  finalRawScore: number;
  repTimestampsAndMinAngles: RepAuditEvent[];
  simulationMode: boolean;
  autoTerminated?: boolean;
  terminationReason?: string;
  finishLineSnapshotDataUrl?: string;
  weightKg?: number;
  heightCm?: number;
}): SAIAssessmentAuditPayload {
  const evaluation = evaluateSAIScore({
    testType: input.testType,
    rawScore: input.finalRawScore,
    age: input.age,
    gender: input.gender,
    weightKg: input.weightKg,
    heightCm: input.heightCm,
    autoTerminated: input.autoTerminated,
  });

  const delta = Number((input.finalRawScore - input.aiDetectedScore).toFixed(2));
  const teacherOverrideUsed = Math.abs(delta) > 0.001;

  return {
    id: `sai_cam_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    ...(input.studentId ? { studentId: input.studentId } : {}),
    ...(input.schoolId ? { schoolId: input.schoolId } : {}),
    ...(input.term ? { term: input.term } : {}),
    studentName: input.studentName.trim() || `Student ${input.rollNo || '1'}`,
    rollNo: input.rollNo.trim() || '1',
    age: evaluation.age,
    gender: evaluation.gender,
    testType: evaluation.testType,
    testTitle: evaluation.testTitle,
    rawScore: evaluation.rawScore,
    aiDetectedScore: input.aiDetectedScore,
    unit: evaluation.unit,
    saiLevel: evaluation.saiLevel,
    levelLabel: evaluation.levelLabel,
    points: evaluation.points,
    percentile: evaluation.percentile,
    percentileOrdinal: evaluation.percentileOrdinal,
    repTimestampsAndMinAngles: input.repTimestampsAndMinAngles.slice(0, 200),
    teacherOverrideUsed,
    manualAdjustmentDelta: delta,
    ...(input.autoTerminated ? { autoTerminated: true, terminationReason: input.terminationReason } : {}),
    ...(input.finishLineSnapshotDataUrl ? { finishLineSnapshotDataUrl: input.finishLineSnapshotDataUrl } : {}),
    ...(evaluation.bmiDetail ? { bmiDetail: evaluation.bmiDetail } : {}),
    ...(input.weightKg ? { weightKg: input.weightKg } : {}),
    ...(input.heightCm ? { heightCm: input.heightCm } : {}),
    simulationMode: input.simulationMode,
    timestamp: new Date().toISOString(),
  };
}

export function loadSavedAssessmentsFromLocal(): SAIAssessmentAuditPayload[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(AI_CAMERA_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function persistAssessmentRecord(
  payload: SAIAssessmentAuditPayload,
  onSaveAssessment?: (payload: SAIAssessmentAuditPayload) => void | Promise<void>
): Promise<SAIAssessmentAuditPayload[]> {
  const existing = loadSavedAssessmentsFromLocal();
  // Strip heavy base64 snapshot if storage approaches limits; keep lightweight proof
  const compactPayload: SAIAssessmentAuditPayload = { ...payload };
  const next = [compactPayload, ...existing].slice(0, 300);

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(AI_CAMERA_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Fallback without snapshot image if localStorage quota exceeded
    const leanPayload: SAIAssessmentAuditPayload = { ...compactPayload, finishLineSnapshotDataUrl: undefined };
    const leanList = [leanPayload, ...existing.slice(0, 100)];
    try {
      window.localStorage.setItem(AI_CAMERA_STORAGE_KEY, JSON.stringify(leanList));
    } catch {
      // Ignore storage quota failure cleanly
    }
  }

  // Demo simulation must never enter school records: local preview only.
  if (onSaveAssessment && !payload.simulationMode) {
    await onSaveAssessment(payload);
  }

  return loadSavedAssessmentsFromLocal();
}

export function formatSecondsAsMinSec(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function mapDbTestIdToSAITestType(dbTestId?: string | null): SAITestType | null {
  if (!dbTestId) return null;
  const normalized = dbTestId.trim().toLowerCase();
  switch (normalized) {
    case 'flamingo':
      return 'flamingo';
    case 'plate_tapping':
      return 'plate_tapping';
    case 'bmi':
      return 'bmi';
    case 'pushups':
      return 'pushups';
    case 'curl_ups':
      return 'curl_ups';
    case 'sprint_50m':
    case 'dash_50m':
      return 'dash_50m';
    case 'run_600m':
      return 'run_600m';
    case 'sit_reach':
    case 'sit_reach_bmi':
      return 'sit_reach_bmi';
    default:
      return null;
  }
}

export function buildFirestoreResultsFromAICamera(params: {
  payload: SAIAssessmentAuditPayload;
  studentId: string;
  teacherId: string;
  schoolId: string;
  term: string;
  weightKg?: number;
  heightCm?: number;
}): FitnessResult[] {
  const { payload, studentId, teacherId, schoolId } = params;
  if (payload.simulationMode) return []; // Demo simulation is never a real record
  const term = (params.term || payload.term || 'Baseline').trim() || 'Baseline';
  const termSlug = term.replace(/\s+/g, '_');
  const effectiveSchoolId = schoolId || `personal_${teacherId}`;
  const dateIso = payload.timestamp || new Date().toISOString();
  const saiRating = `${payload.saiLevel} - ${payload.levelLabel}`;
  const weightKg = params.weightKg ?? payload.weightKg;
  const heightCm = params.heightCm ?? payload.heightCm;

  const makeRecord = (
    testId: string,
    testName: string,
    value: string,
    unit: string,
    rating: string,
    percentile: number
  ): FitnessResult => ({
    id: `${studentId}_${testId}_${termSlug}`,
    teacherId,
    schoolId: effectiveSchoolId,
    studentId,
    testId,
    testName,
    value,
    unit,
    date: dateIso,
    term,
    rating,
    percentile,
  });

  switch (payload.testType) {
    case 'flamingo':
      return [makeRecord('flamingo', 'Flamingo Balance', String(payload.rawScore), 'count', saiRating, payload.percentile)];
    case 'plate_tapping':
      return [makeRecord('plate_tapping', 'Plate Tapping', String(payload.rawScore), 'seconds', saiRating, payload.percentile)];
    case 'bmi': {
      const hasAnthropometry = Boolean(weightKg && heightCm && weightKg > 0 && heightCm > 0);
      const bmiVal = hasAnthropometry ? `${weightKg}/${heightCm}` : String(payload.rawScore);
      const bmiCategory =
        payload.bmiDetail?.category ||
        (hasAnthropometry ? evaluateBMI(weightKg!, heightCm!, payload.age).category : saiRating);
      return [makeRecord('bmi', 'BMI (Height & Weight)', bmiVal, 'kg/m²', bmiCategory, payload.percentile)];
    }
    case 'pushups':
      return [
        makeRecord(
          'pushups',
          'Push-Ups (Boys) / Modified Push-Ups (Girls)',
          String(payload.rawScore),
          'count',
          saiRating,
          payload.percentile
        ),
      ];
    case 'curl_ups':
      return [
        makeRecord(
          'curl_ups',
          'Sit-Ups / Partial Curl-Ups',
          String(payload.rawScore),
          'count',
          saiRating,
          payload.percentile
        ),
      ];
    case 'dash_50m':
      return [makeRecord('sprint_50m', '50m Sprint', String(payload.rawScore), 'seconds', saiRating, payload.percentile)];
    case 'run_600m':
      return [
        makeRecord(
          'run_600m',
          '600m Run/Walk',
          formatSecondsAsMinSec(payload.rawScore),
          'min:sec',
          saiRating,
          payload.percentile
        ),
      ];
    case 'sit_reach_bmi': {
      const records: FitnessResult[] = [
        makeRecord('sit_reach', 'Sit & Reach', String(payload.rawScore), 'cm', saiRating, payload.percentile),
      ];
      if (weightKg && heightCm && weightKg > 0 && heightCm > 0) {
        const bmiEval = evaluateBMI(weightKg, heightCm, payload.age);
        records.push(
          makeRecord(
            'bmi',
            'BMI (Height & Weight)',
            `${weightKg}/${heightCm}`,
            'kg/m²',
            bmiEval.category,
            payload.percentile
          )
        );
      }
      return records;
    }
  }
}
