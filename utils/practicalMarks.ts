import type { PracticalAssessment } from '../types.ts';

/**
 * CBSE Class 12 PE practical (30 marks): Fitness 6 + Yoga 7 + Game 7 +
 * Record File 5 + Viva 5.
 *
 * Blank vs zero: a component the teacher has not entered is `null`
 * (not assessed). An explicit 0 typed by the teacher is the number 0
 * and counts as entered. Never convert blank to 0.
 */
export const PRACTICAL_SCORE_FIELDS = [
  { field: 'fitnessTestScore', max: 6, label: 'Fitness' },
  { field: 'yogicPracticesScore', max: 7, label: 'Yoga' },
  { field: 'gameProficiencyScore', max: 7, label: 'Game / Sport' },
  { field: 'recordFileScore', max: 5, label: 'Record File' },
  { field: 'vivaVoceScore', max: 5, label: 'Viva' }
] as const;

export type PracticalScoreField = (typeof PRACTICAL_SCORE_FIELDS)[number]['field'];
export type PracticalStatus = PracticalAssessment['status'];

export const practicalFieldLimit = (field: string) =>
  PRACTICAL_SCORE_FIELDS.find(f => f.field === field);

export type ParsedScore =
  | { ok: true; value: number | null }
  | { ok: false; error: string };

/** Parse one component mark. Blank -> null. Decimals allowed. No clamping. */
export const parsePracticalScore = (field: PracticalScoreField, raw: unknown): ParsedScore => {
  const limit = practicalFieldLimit(field);
  if (!limit) return { ok: false, error: 'Unknown marks field.' };
  if (raw === null || raw === undefined || (typeof raw === 'string' && raw.trim() === '')) {
    return { ok: true, value: null };
  }
  const text = typeof raw === 'string' ? raw.trim() : raw;
  // Reject things Number() would silently coerce ("5abc", "0x5", true, []).
  if (typeof text === 'string' && !/^-?\d+(\.\d+)?$/.test(text)) {
    return { ok: false, error: `${limit.label} marks must be a number between 0 and ${limit.max}.` };
  }
  const num = Number(text);
  if (!Number.isFinite(num)) {
    return { ok: false, error: `${limit.label} marks must be a number between 0 and ${limit.max}.` };
  }
  if (num < 0) return { ok: false, error: `${limit.label} marks cannot be below 0. Please check.` };
  if (num > limit.max) {
    return { ok: false, error: `${limit.label} marks cannot be more than ${limit.max}. Please check.` };
  }
  // Keep at most 2 decimal places so totals/words stay clean (27.5, 4.25).
  return { ok: true, value: Math.round(num * 100) / 100 };
};

type ScoreCarrier = Partial<Record<PracticalScoreField, number | null | undefined>> & {
  status?: string;
};

export const enteredPracticalFields = (a: ScoreCarrier | undefined | null): PracticalScoreField[] =>
  PRACTICAL_SCORE_FIELDS.filter(f => a?.[f.field] !== null && a?.[f.field] !== undefined).map(f => f.field);

export const missingPracticalLabels = (a: ScoreCarrier | undefined | null): string[] =>
  PRACTICAL_SCORE_FIELDS.filter(f => a?.[f.field] === null || a?.[f.field] === undefined).map(f => f.label);

export interface PracticalSummary {
  /** Sum of entered components only. */
  total: number;
  enteredCount: number;
  missing: string[];
  status: PracticalStatus;
  isComplete: boolean;
  isPartial: boolean;
  hasAnyMark: boolean;
}

export const summarizePractical = (a: ScoreCarrier | undefined | null): PracticalSummary => {
  const entered = enteredPracticalFields(a);
  const total = Math.round(
    PRACTICAL_SCORE_FIELDS.reduce((sum, f) => sum + (a?.[f.field] ?? 0), 0) * 100
  ) / 100;
  if (a?.status === 'absent') {
    return { total: 0, enteredCount: entered.length, missing: missingPracticalLabels(a), status: 'absent', isComplete: false, isPartial: false, hasAnyMark: entered.length > 0 };
  }
  const isComplete = entered.length === PRACTICAL_SCORE_FIELDS.length;
  const isPartial = entered.length > 0 && !isComplete;
  return {
    total,
    enteredCount: entered.length,
    missing: missingPracticalLabels(a),
    status: isComplete ? 'completed' : isPartial ? 'partial' : 'draft',
    isComplete,
    isPartial,
    hasAnyMark: entered.length > 0
  };
};

/**
 * Return a copy with total/status recomputed from entered components.
 * Throws on out-of-range / non-numeric stored values so bad marks are
 * never silently clamped or saved.
 */
export const normalizePracticalAssessment = (a: PracticalAssessment): PracticalAssessment => {
  const next: PracticalAssessment = { ...a };
  for (const { field, label, max } of PRACTICAL_SCORE_FIELDS) {
    const parsed = parsePracticalScore(field, a[field]);
    if (!parsed.ok) {
      throw new Error(`${a.studentName || 'Student'}: ${parsed.error} (max ${max} for ${label})`);
    }
    next[field] = parsed.value;
  }
  const summary = summarizePractical({ ...next, status: a.status });
  next.totalMarks = summary.total;
  next.status = summary.status;
  return next;
};

/** True when there is something worth saving (any entered mark, or absent). */
export const hasSavablePracticalMarks = (a: ScoreCarrier | undefined | null): boolean =>
  Boolean(a) && (a!.status === 'absent' || enteredPracticalFields(a).length > 0);

/**
 * Save All selection: every student in the full roster with entered marks
 * (or marked absent), regardless of any search/filter currently on screen.
 * Untouched students are excluded — they are never saved as 0.
 */
export const selectPracticalSaveAll = <S extends { id: string }>(
  roster: S[],
  assessments: Record<string, PracticalAssessment>
): PracticalAssessment[] =>
  roster
    .map(s => assessments[s.id])
    .filter((a): a is PracticalAssessment => hasSavablePracticalMarks(a))
    .map(normalizePracticalAssessment);

const ONES = [
  'Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen'
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

const integerToWords = (n: number): string => {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
  return String(n);
};

/** 27.5 -> "Twenty-seven point five". Never returns undefined. */
export const practicalMarksInWords = (num: number): string => {
  if (!Number.isFinite(num)) return 'Not Assessed';
  const rounded = Math.round(num * 100) / 100;
  const whole = Math.trunc(Math.abs(rounded));
  const frac = Math.round((Math.abs(rounded) - whole) * 100);
  let words = integerToWords(whole);
  if (frac > 0) {
    const digits = String(frac).padStart(2, '0').replace(/0+$/, '');
    words += ` point ${digits.split('').map(d => ONES[Number(d)].toLowerCase()).join(' ')}`;
  }
  return (rounded < 0 ? 'Minus ' : '') + words;
};

/**
 * Internal guide bands only. CBSE does not publish A1-E grade bands for
 * the 30-mark practical component alone (board grades are for the overall
 * subject), so these must be labelled as a school/internal guide, never
 * as an official CBSE grade.
 */
export const internalPracticalGuideBand = (
  total: number
): { grade: string; color: string; label: string } => {
  if (total >= 28) return { grade: 'A1', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', label: 'Outstanding (28-30)' };
  if (total >= 25) return { grade: 'A2', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Excellent (25-27)' };
  if (total >= 22) return { grade: 'B1', color: 'bg-indigo-100 text-indigo-800 border-indigo-300', label: 'Very Good (22-24)' };
  if (total >= 19) return { grade: 'B2', color: 'bg-indigo-50 text-indigo-700 border-indigo-200', label: 'Good (19-21)' };
  if (total >= 16) return { grade: 'C1', color: 'bg-amber-100 text-amber-800 border-amber-300', label: 'Average (16-18)' };
  if (total >= 13) return { grade: 'C2', color: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Fair (13-15)' };
  if (total >= 10) return { grade: 'D', color: 'bg-orange-100 text-orange-800 border-orange-300', label: 'Marginal (10-12)' };
  return { grade: 'E', color: 'bg-rose-100 text-rose-800 border-rose-300', label: 'Needs Improvement (<10)' };
};
