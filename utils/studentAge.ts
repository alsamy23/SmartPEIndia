/**
 * Age / DOB handling — pure logic (no Firebase / DOM imports).
 *
 * Audit finding (2026-12-29, privacy #5): a missing date of birth was
 * invented (a made-up 15-May birthday) and flowed into reports and cloud
 * records as if real. Rule from now on:
 *   - DOB is optional and is only ever stored exactly as entered.
 *   - Age comes from a real DOB, else a manually entered age, else an
 *     estimate from class/grade that is labelled as an estimate.
 *   - Nothing here ever fabricates a date of birth.
 */

export type AgeSource = 'dob' | 'manual' | 'grade_estimate' | 'unknown';

export interface ResolvedAge {
  /** Null when age is genuinely unknown — callers must not invent one. */
  age: number | null;
  ageSource: AgeSource;
  /** The DOB exactly as entered, or '' when not provided/invalid. */
  dob: string;
}

const MIN_PLAUSIBLE_AGE = 2;
const MAX_PLAUSIBLE_AGE = 80;

/** Parse a DOB in YYYY-MM-DD or DD/MM/YYYY (also DD-MM-YYYY) form. */
export function parseDob(dob?: string | null): Date | null {
  if (!dob || typeof dob !== 'string') return null;
  const clean = dob.trim();
  if (!clean) return null;
  let year: number, month: number, day: number;
  const ymd = clean.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  const dmy = clean.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (ymd) {
    year = Number(ymd[1]); month = Number(ymd[2]); day = Number(ymd[3]);
  } else if (dmy) {
    day = Number(dmy[1]); month = Number(dmy[2]); year = Number(dmy[3]);
  } else {
    return null;
  }
  const date = new Date(year, month - 1, day);
  // Reject overflow dates such as 31/02/2015 rolling into March.
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date;
}

/** Exact age from a real DOB, or null when DOB is missing/invalid/future. */
export function ageFromDob(dob?: string | null, referenceDate: Date = new Date()): number | null {
  const date = parseDob(dob);
  if (!date || date.getTime() > referenceDate.getTime()) return null;
  let age = referenceDate.getFullYear() - date.getFullYear();
  const m = referenceDate.getMonth() - date.getMonth();
  if (m < 0 || (m === 0 && referenceDate.getDate() < date.getDate())) age -= 1;
  if (age < MIN_PLAUSIBLE_AGE || age > MAX_PLAUSIBLE_AGE) return null;
  return age;
}

/**
 * Typical age for a class/grade, used ONLY as a labelled estimate when no
 * DOB or manual age exists (Class 1 ≈ 6 … Class 12 ≈ 17).
 */
export function ageFromGrade(grade?: string | number | null): number | null {
  if (grade === null || grade === undefined) return null;
  const raw = String(grade).trim().toUpperCase();
  if (!raw) return null;
  if (raw.includes('NURSERY')) return 3;
  if (raw.includes('LKG') || raw.includes('KG-1') || raw.includes('KG1')) return 4;
  if (raw.includes('UKG') || raw.includes('KG')) return 5;
  const num = parseInt(raw.replace(/[^0-9]/g, ''), 10);
  if (Number.isNaN(num) || num < 1 || num > 12) return null;
  return num + 5;
}

export function resolveAge(input: {
  dob?: string | null;
  manualAge?: number | string | null;
  grade?: string | number | null;
  referenceDate?: Date;
}): ResolvedAge {
  const dobAge = ageFromDob(input.dob, input.referenceDate);
  if (dobAge !== null) {
    return { age: dobAge, ageSource: 'dob', dob: String(input.dob).trim() };
  }
  const manual = Number(input.manualAge);
  if (Number.isFinite(manual) && manual >= MIN_PLAUSIBLE_AGE && manual <= MAX_PLAUSIBLE_AGE) {
    // A manual age never turns into a DOB.
    return { age: Math.floor(manual), ageSource: 'manual', dob: '' };
  }
  const estimate = ageFromGrade(input.grade);
  if (estimate !== null) {
    return { age: estimate, ageSource: 'grade_estimate', dob: '' };
  }
  return { age: null, ageSource: 'unknown', dob: '' };
}

/** Display label that never presents an estimate as exact. */
export function formatAgeLabel(
  age?: number | null,
  ageSource?: AgeSource | string | null,
): string {
  if (!age || !Number.isFinite(age) || age <= 0) return 'Age not recorded';
  if (ageSource === 'grade_estimate') return `~${age} yrs (estimated from class)`;
  return `${age} yrs`;
}
