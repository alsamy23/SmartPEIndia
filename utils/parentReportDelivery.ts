import type { FitnessResult, Student } from '../types.ts';

/** Practical delivery helpers: print-slip paging, sorting, bulk progress. */
export const SLIPS_PER_A4_PAGE = 12; // 3 columns x 4 rows
export type SlipSort = 'roll' | 'name';

export function sortStudentsForSlips(students: Student[], sort: SlipSort): Student[] {
  return [...students].sort((a, b) => sort === 'name'
    ? a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    : String(a.rollNumber || '').localeCompare(String(b.rollNumber || ''), undefined, { numeric: true })
      || a.name.localeCompare(b.name));
}

export function chunkSlips<T>(items: T[], perPage = SLIPS_PER_A4_PAGE): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += perPage) pages.push(items.slice(i, i + perPage));
  return pages;
}

/** How many recorded results each student has (0 = no assessment yet). */
export function resultCountByStudent(results: FitnessResult[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const r of results) counts[r.studentId] = (counts[r.studentId] || 0) + 1;
  return counts;
}

export interface BulkGenerateSummary { total: number; success: number; failedIds: string[] }
export function summarizeBulk(total: number, successIds: string[], failedIds: string[]): BulkGenerateSummary {
  return { total, success: successIds.length, failedIds: [...failedIds] };
}
export const bulkProgressPercent = (done: number, total: number): number =>
  total <= 0 ? 0 : Math.min(100, Math.round((done / total) * 100));
