/**
 * Teacher simple-flow logic — pure, unit-testable (no Firebase / DOM).
 *
 * Owner direction (2026-12-29): PE teachers avoid complicated things. A new
 * teacher after login must instantly know where to enter data and how to
 * create classes. This module holds the routine decisions so every surface
 * (home wizard, student register, quick test entry) agrees:
 *   1 Add class -> 2 Add students (paste names) -> 3 Baseline test -> Done.
 * Data stays minimal: name, class, section, roll, test result. No exact
 * date of birth, no medical details (age is a labelled class estimate).
 */
import type { FitnessResult, KIFTBattery, KIFTTest, Student } from '../types.ts';
import { classKey } from './consentGate.ts';
import { resolveAge } from './studentAge.ts';
import { getAcademicYearLabel } from './academicYear.ts';
import { resultAcademicYear, sessionLabel, termOrder } from './baselineComparison.ts';

/* ------------------------------------------------------------------ */
/* Paste-names bulk add                                                */
/* ------------------------------------------------------------------ */

/**
 * Parse a pasted class list: one name per line. Tolerates numbering
 * ("1. Aarav", "2) Meera", "3 - Kabir"), bullets, tabs, a trailing roll
 * in brackets, blank lines, an optional "Name" header and EXAMPLE rows.
 * Duplicates (case-insensitive) are dropped, order is preserved.
 */
export function parsePastedNames(text: string): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const rawLine of String(text || '').split(/\r?\n/)) {
    let line = rawLine.replace(/\t+/g, ' ').trim();
    if (!line) continue;
    // Strip list markers: "1.", "2)", "3 -", "•", "-", "*"
    line = line.replace(/^\d+\s*[.)\]:-]\s*/, '').replace(/^[•\-*]\s*/, '').trim();
    // "Aarav Sharma, 12" / "Aarav Sharma (12)" -> keep the name part only.
    line = line.replace(/\s*\(\d+\)\s*$/, '').replace(/,\s*\d+\s*$/, '').trim();
    // CSV-ish paste "Aarav,6,A" -> first field is the name.
    if (line.includes(',')) line = line.split(',')[0].trim();
    if (!line) continue;
    const lower = line.toLowerCase();
    if (lower === 'name' || lower === 'student name' || lower.startsWith('example')) continue;
    if (seen.has(lower)) continue;
    seen.add(lower);
    names.push(line.replace(/\s+/g, ' '));
  }
  return names;
}

/** Next free roll number for a class: continues after the highest numeric roll. */
export function nextRollNumber(existingRolls: Array<string | number | undefined>): number {
  let max = 0;
  for (const roll of existingRolls) {
    const n = parseInt(String(roll ?? '').replace(/[^0-9]/g, ''), 10);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return max + 1;
}

export interface PasteStudentsInput {
  names: string[];
  grade: string;
  section: string;
  teacherId: string;
  schoolId: string;
  /** Students already in this class, for roll continuation + duplicate skip. */
  existingInClass?: Student[];
  idFactory?: () => string;
}

export interface PasteStudentsResult {
  students: Student[];
  skippedDuplicates: string[];
}

/**
 * Build Student records from pasted names. Roll numbers auto-continue,
 * gender stays unset (optional, Khelo norms only), age is the labelled
 * class estimate — never an invented date of birth.
 */
export function buildStudentsFromNames(input: PasteStudentsInput): PasteStudentsResult {
  const grade = String(input.grade || '').trim();
  const section = String(input.section || '').trim().toUpperCase();
  const existing = input.existingInClass || [];
  const existingNames = new Set(existing.map((s) => s.name.trim().toLowerCase()));
  const resolved = resolveAge({ grade });
  let roll = nextRollNumber(existing.map((s) => s.rollNumber));
  const makeId = input.idFactory || (() => Math.random().toString(36).slice(2, 11));
  const students: Student[] = [];
  const skippedDuplicates: string[] = [];
  for (const name of input.names) {
    const clean = name.trim().replace(/\s+/g, ' ');
    if (!clean) continue;
    if (existingNames.has(clean.toLowerCase())) {
      skippedDuplicates.push(clean);
      continue;
    }
    existingNames.add(clean.toLowerCase());
    students.push({
      id: makeId(),
      name: clean,
      rollNumber: String(roll++),
      grade,
      section,
      age: resolved.age ?? 0,
      ageSource: resolved.ageSource,
      teacherId: input.teacherId,
      schoolId: input.schoolId,
      attendance: 0,
      performance: 'Average',
    });
  }
  return { students, skippedDuplicates };
}

/* ------------------------------------------------------------------ */
/* Classes + defaults                                                  */
/* ------------------------------------------------------------------ */

export interface ClassGroup {
  key: string; // "6-A"
  grade: string;
  section: string;
  label: string; // "Class 6-A"
  students: Student[];
}

const ROMAN_GRADES: Record<string, string> = {
  I: '1', II: '2', III: '3', IV: '4', V: '5', VI: '6', VII: '7',
  VIII: '8', IX: '9', X: '10', XI: '11', XII: '12',
};

/**
 * Normalize a stored grade to its number string. Registers in the wild use
 * Roman numerals ("I", "VII"), "Class 6", "6th", or grade+section combined
 * ("I-A", "6-A") — all must resolve to the same class/battery, otherwise
 * Quick Entry found no tests and wrongly said "Add students first".
 */
export function normalizeGradeNumber(grade?: string | number | null): string {
  let g = String(grade ?? '').trim().toUpperCase().replace(/^CLASS\s*/, '');
  g = g.split(/[-/\s]/)[0].replace(/(ST|ND|RD|TH)$/, '');
  if (ROMAN_GRADES[g]) return ROMAN_GRADES[g];
  const num = parseInt(g.replace(/[^0-9]/g, ''), 10);
  return Number.isFinite(num) && num > 0 ? String(num) : '';
}

/** Section from the section field, or embedded in grade ("I-A" -> "A"). */
export function normalizeSection(grade?: string | null, section?: string | null): string {
  const s = String(section ?? '').trim().toUpperCase().replace(/^SECTION\s*/, '');
  if (s) return s;
  const embedded = String(grade ?? '').trim().toUpperCase().match(/[-/]([A-Z])$/);
  return embedded ? embedded[1] : '';
}

/** Canonical class key "6-A" regardless of Roman/combined stored formats. */
export function normalizedClassKey(grade?: string | null, section?: string | null): string {
  const g = normalizeGradeNumber(grade);
  const s = normalizeSection(grade, section);
  if (!g) return classKey(grade, section);
  return s ? `${g}-${s}` : g;
}

export function groupClasses(students: Student[]): ClassGroup[] {
  const map = new Map<string, ClassGroup>();
  for (const s of students) {
    const key = normalizedClassKey(s.grade, s.section);
    if (!key) continue;
    const group = map.get(key) || {
      key,
      grade: normalizeGradeNumber(s.grade) || String(s.grade || '').trim(),
      section: normalizeSection(s.grade, s.section),
      label: `Class ${key}`,
      students: [],
    };
    group.students.push(s);
    map.set(key, group);
  }
  for (const group of map.values()) {
    group.students.sort((a, b) => {
      const ra = parseInt(String(a.rollNumber).replace(/[^0-9]/g, ''), 10);
      const rb = parseInt(String(b.rollNumber).replace(/[^0-9]/g, ''), 10);
      if (Number.isFinite(ra) && Number.isFinite(rb) && ra !== rb) return ra - rb;
      return a.name.localeCompare(b.name);
    });
  }
  return [...map.values()].sort((a, b) => {
    const ga = parseInt(a.grade.replace(/[^0-9]/g, ''), 10) || 0;
    const gb = parseInt(b.grade.replace(/[^0-9]/g, ''), 10) || 0;
    return ga - gb || a.section.localeCompare(b.section);
  });
}

export interface SessionChoice {
  value: string; // stored term value: Baseline | Term 2 | Term 3
  label: string;
}

/**
 * Default test session from the Indian academic calendar (Apr–Mar):
 * Apr–Sep baseline season, Oct–Dec Term 2, Jan–Mar Term 3.
 * The teacher can always change it — this only removes one decision.
 */
export function defaultSessionForDate(date: Date = new Date()): SessionChoice {
  const month = date.getMonth(); // 0 = Jan
  if (month >= 3 && month <= 8) return { value: 'Baseline', label: 'Baseline (Term 1)' };
  if (month >= 9) return { value: 'Term 2', label: 'Term 2' };
  return { value: 'Term 3', label: 'Term 3' };
}

/** Khelo battery for a class grade, from the batteries the app already ships. */
export function batteryForGrade(
  grade: string | number | undefined,
  batteries: KIFTBattery[],
): KIFTBattery | null {
  const num = normalizeGradeNumber(grade);
  if (!num) return null;
  return batteries.find((b) => b.grades.includes(num)) || null;
}

export function defaultTestsForGrade(
  grade: string | number | undefined,
  batteries: KIFTBattery[],
): KIFTTest[] {
  return batteryForGrade(grade, batteries)?.tests || [];
}

/* ------------------------------------------------------------------ */
/* Progress / next step                                                */
/* ------------------------------------------------------------------ */

export interface ClassProgress {
  key: string;
  label: string;
  grade: string;
  section: string;
  totalStudents: number;
  baselineDone: number; // students with >=1 baseline result this year
  latestDone: number; // students with >=1 later-term result this year
  pendingBaseline: number;
}

export function classProgress(
  students: Student[],
  results: FitnessResult[],
  academicYear: string = getAcademicYearLabel(),
): ClassProgress[] {
  const yearResults = results.filter((r) => resultAcademicYear(r) === academicYear);
  const baselineIds = new Set<string>();
  const latestIds = new Set<string>();
  // Earliest result per student+test counts as baseline even if entered
  // under Term 2 (December calendar default); later ones count as latest.
  const byStudentTest = new Map<string, FitnessResult[]>();
  for (const r of yearResults) {
    if (!r.studentId || r.studentId === 'manual_entry') continue;
    if (!String(r.value ?? '').trim()) continue;
    const key = `${r.studentId}::${r.testId || r.testName}`;
    byStudentTest.set(key, [...(byStudentTest.get(key) || []), r]);
  }
  for (const list of byStudentTest.values()) {
    const sorted = [...list].sort((a, b) => termOrder(a.term) - termOrder(b.term));
    baselineIds.add(sorted[0].studentId);
    if (sorted.length > 1) latestIds.add(sorted[0].studentId);
  }
  return groupClasses(students).map((group) => {
    const baselineDone = group.students.filter((s) => baselineIds.has(s.id)).length;
    return {
      key: group.key,
      label: group.label,
      grade: group.grade,
      section: group.section,
      totalStudents: group.students.length,
      baselineDone,
      latestDone: group.students.filter((s) => latestIds.has(s.id)).length,
      pendingBaseline: group.students.length - baselineDone,
    };
  });
}

export type TeacherStepId = 'add_class' | 'add_students' | 'baseline' | 'term_test' | 'done';

export interface TeacherNextStep {
  id: TeacherStepId;
  title: string;
  detail: string;
  actionLabel: string;
  /** Tab the action opens (quick entry is handled in place by the home card). */
  tab: string;
  classKey?: string;
  session?: SessionChoice;
}

/**
 * The one next action for the teacher. Never a menu of choices:
 * no students -> set up class; students but no baseline -> baseline test;
 * baseline done -> current term test / report; all done -> report.
 */
export function teacherNextStep(
  students: Student[],
  results: FitnessResult[],
  date: Date = new Date(),
): TeacherNextStep {
  const session = defaultSessionForDate(date);
  if (students.length === 0) {
    return {
      id: 'add_class',
      title: 'Step 1: Add your first class',
      detail: 'Pick class + section, paste student names one per line. Roll numbers are automatic. No date of birth needed.',
      actionLabel: 'Start setup',
      tab: 'dashboard',
    };
  }
  const progress = classProgress(students, results, getAcademicYearLabel(date));
  const pendingBaseline = progress.find((p) => p.pendingBaseline > 0);
  if (pendingBaseline) {
    return {
      id: 'baseline',
      title: `Baseline test pending — ${pendingBaseline.label}`,
      detail: `${pendingBaseline.pendingBaseline} of ${pendingBaseline.totalStudents} students have no baseline result yet. One test, student by student, big number pad.`,
      actionLabel: 'Enter baseline test',
      tab: 'fitness',
      classKey: pendingBaseline.key,
      session: { value: 'Baseline', label: 'Baseline (Term 1)' },
    };
  }
  if (session.value !== 'Baseline') {
    const pendingTerm = progress.find((p) => p.latestDone < p.totalStudents);
    if (pendingTerm) {
      return {
        id: 'term_test',
        title: `${session.label} test — ${pendingTerm.label}`,
        detail: `Baseline is done. Enter ${session.label} results for the same students to see improvement.`,
        actionLabel: `Enter ${session.label} test`,
        tab: 'fitness',
        classKey: pendingTerm.key,
        session,
      };
    }
  }
  return {
    id: 'done',
    title: 'All classes tested — see the report',
    detail: 'Baseline vs term comparison is ready: improved, same, needs attention, class averages.',
    actionLabel: 'Open report',
    tab: 'fitness-reports',
    session,
  };
}

/** Checklist state for the guided setup (1 class, 2 students, 3 baseline, 4 done). */
export function setupChecklist(students: Student[], results: FitnessResult[], date: Date = new Date()) {
  const hasStudents = students.length > 0;
  const progress = hasStudents ? classProgress(students, results, getAcademicYearLabel(date)) : [];
  const baselineComplete = hasStudents && progress.every((p) => p.pendingBaseline === 0);
  const anyBaseline = progress.some((p) => p.baselineDone > 0);
  return [
    { id: 'add_class', label: 'Class', done: hasStudents },
    { id: 'add_students', label: 'Students', done: hasStudents },
    { id: 'baseline', label: 'Baseline', done: baselineComplete, started: anyBaseline },
    { id: 'done', label: 'Report', done: baselineComplete },
  ] as const;
}

/* ------------------------------------------------------------------ */
/* Quick entry keypad                                                  */
/* ------------------------------------------------------------------ */

/** Big-pad key handling: digits, one decimal point, colon for min:sec, slash for BMI weight/height. */
export function applyKeypadKey(current: string, key: string): string {
  const value = String(current || '');
  if (key === 'back') return value.slice(0, -1);
  if (key === 'clear') return '';
  if (/^\d$/.test(key)) return value.length >= 8 ? value : value + key;
  if (key === '.' || key === ':' || key === '/') {
    if (!value || value.endsWith('.') || value.endsWith(':') || value.endsWith('/')) return value;
    if (key === '.' && value.split(/[:/]/).pop()?.includes('.')) return value;
    if ((key === ':' || key === '/') && (value.includes(':') || value.includes('/'))) return value;
    return value + key;
  }
  return value;
}

export { sessionLabel };
