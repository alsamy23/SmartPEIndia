import type { FitnessResult, Student } from '../types.ts';
import { groupClasses, normalizedClassKey } from './teacherFlow.ts';

/** Pure register-view logic shared by Report surfaces (350+ students). */
export const REGISTER_PAGE_SIZE = 50;

export interface RegisterSummary {
  totalStudents: number;
  classCount: number;
  totalResults: number;
  studentsWithResults: number;
  classes: { key: string; label: string; count: number; withResults: number }[];
  defaultClassKey: string; // class with most entered results, else first class
}

export function registerSummary(students: Student[], results: FitnessResult[]): RegisterSummary {
  const resultStudentIds = new Set(results.map((r) => r.studentId).filter(Boolean));
  const classes = groupClasses(students).map((g) => ({
    key: g.key,
    label: g.label,
    count: g.students.length,
    withResults: g.students.filter((s) => resultStudentIds.has(s.id)).length,
  }));
  const best = [...classes].sort((a, b) => b.withResults - a.withResults)[0];
  return {
    totalStudents: students.length,
    classCount: classes.length,
    totalResults: results.length,
    studentsWithResults: students.filter((s) => resultStudentIds.has(s.id)).length,
    classes,
    defaultClassKey: best && best.withResults > 0 ? best.key : classes[0]?.key || '',
  };
}

export function filterRegister(
  students: Student[],
  opts: { classKey?: string; query?: string } = {},
): Student[] {
  const q = String(opts.query || '').trim().toLowerCase();
  const sorted = groupClasses(students).flatMap((g) => g.students);
  // Students groupClasses could not key (blank grade) still belong in "all".
  const seen = new Set(sorted.map((s) => s.id));
  for (const s of students) if (!seen.has(s.id)) sorted.push(s);
  return sorted.filter((s) => {
    if (opts.classKey && opts.classKey !== 'ALL' && normalizedClassKey(s.grade, s.section) !== opts.classKey) return false;
    if (!q) return true;
    return (
      String(s.name||'').toLowerCase().includes(q) ||
      String(s.rollNumber || '').toLowerCase().includes(q) ||
      normalizedClassKey(s.grade, s.section).toLowerCase().includes(q) ||
      `class ${normalizedClassKey(s.grade, s.section)}`.includes(q)
    );
  });
}

export function pageOf<T>(items: T[], visibleCount: number): { page: T[]; hasMore: boolean; remaining: number } {
  const page = items.slice(0, Math.max(0, visibleCount));
  return { page, hasMore: items.length > page.length, remaining: items.length - page.length };
}

export function resultCountMap(results: FitnessResult[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const r of results) if (r.studentId) map.set(r.studentId, (map.get(r.studentId) || 0) + 1);
  return map;
}
