import type { FitnessResult, Student } from '../types.ts';
import { getAcademicYearLabel } from './academicYear.ts';

/** Test sessions. Stored `term` values stay backward compatible:
 *  'Baseline' (labelled Baseline (Term 1)), 'Term 2', 'Term 3'.
 *  Legacy 'Term 1' / 'Final' results remain readable in comparisons. */
export const TEST_SESSIONS = [
  { value: 'Baseline', label: 'Baseline (Term 1)' },
  { value: 'Term 2', label: 'Term 2' },
  { value: 'Term 3', label: 'Term 3' },
] as const;

export function sessionLabel(term?: string): string {
  if (!term || term === 'Baseline') return 'Baseline (Term 1)';
  if (term === 'Term 1') return 'Term 1 (earlier record)';
  if (term === 'Final') return 'Final (earlier record)';
  return term;
}

const TERM_ORDER: Record<string, number> = { Baseline: 0, 'Term 1': 1, 'Term 2': 2, 'Term 3': 3, Final: 4 };
export const termOrder = (term?: string): number => TERM_ORDER[term || 'Baseline'] ?? 0;
const isBaselineTerm = (term?: string) => !term || term === 'Baseline';

export function resultAcademicYear(r: FitnessResult): string {
  if (r.academicYear) {
    // Stored labels vary ("2026-2027", "2026–27", "2026-27"); canonicalize
    // so existing baseline is not hidden by a separator mismatch.
    const m = String(r.academicYear).match(/(\d{4})\D+(\d{2,4})/);
    if (m) {
      const start = Number(m[1]);
      return `${start}–${start + 1}`;
    }
    return r.academicYear;
  }
  const d = r.date ? new Date(r.date) : null;
  return d && !Number.isNaN(d.getTime()) ? getAcademicYearLabel(d) : getAcademicYearLabel();
}

export type Direction = 'lower' | 'higher' | 'neutral';
const LOWER = ['sprint', 'shuttle', 'run_', 'plate', 'flamingo', 'dash', '600m', '800m', '1000m'];
const NEUTRAL = ['bmi', 'height', 'weight'];
export function testDirection(testId = '', testName = ''): Direction {
  const key = `${testId} ${testName}`.toLowerCase();
  if (NEUTRAL.some(k => key.includes(k))) return 'neutral';
  if (LOWER.some(k => key.includes(k))) return 'lower';
  return 'higher';
}

/** Parse "2:38" (min:sec), "8.9", "20 reps" -> number; blank/invalid -> null (never estimated). */
export function parseResultValue(value?: string | number | null): number | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  if (!s || /not tested|absent|—|-$/i.test(s)) return null;
  const time = s.match(/^(\d+):([0-5]?\d)(?:\.(\d+))?$/);
  if (time) return Number(time[1]) * 60 + Number(time[2]) + (time[3] ? Number(`0.${time[3]}`) : 0);
  const n = parseFloat(s.replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : null;
}

export type ComparisonStatus = 'improved' | 'same' | 'needs_attention' | 'not_tested' | 'baseline_only' | 'recorded';
export interface ComparisonRow {
  studentId: string; studentName: string; rollNumber: string; grade: string; section: string;
  testId: string; testName: string; unit: string; direction: Direction;
  baselineValue: string | null; baselineTerm: string | null;
  latestValue: string | null; latestTerm: string | null;
  change: number | null; improvementPct: number | null; status: ComparisonStatus;
}
export interface TestAverage {
  testId: string; testName: string; unit: string; pairedStudents: number;
  baselineAverage: number | null; latestAverage: number | null; status: ComparisonStatus;
}
export interface BaselineComparison {
  rows: ComparisonRow[]; averages: TestAverage[];
  counts: Record<ComparisonStatus, number>;
  topImprovers: { studentId: string; studentName: string; averageImprovementPct: number; testsImproved: number }[];
  studentsWithBaseline: number; studentsWithLatest: number; totalStudents: number;
}

const EPS = 1e-9;
export function compareValues(direction: Direction, baseline: number, latest: number): ComparisonStatus {
  if (direction === 'neutral') return 'recorded';
  const diff = latest - baseline;
  if (Math.abs(diff) <= EPS) return 'same';
  const better = direction === 'lower' ? diff < 0 : diff > 0;
  return better ? 'improved' : 'needs_attention';
}

export function buildBaselineComparison(
  students: Student[], results: FitnessResult[], academicYear?: string,
): BaselineComparison {
  const yearResults = academicYear ? results.filter(r => resultAcademicYear(r) === academicYear) : results;
  const byStudent = new Map<string, FitnessResult[]>();
  for (const r of yearResults) {
    if (!r.studentId || r.studentId === 'manual_entry') continue;
    const list = byStudent.get(r.studentId) || [];
    list.push(r); byStudent.set(r.studentId, list);
  }
  const rows: ComparisonRow[] = [];
  const counts: Record<ComparisonStatus, number> = { improved: 0, same: 0, needs_attention: 0, not_tested: 0, baseline_only: 0, recorded: 0 };
  let studentsWithBaseline = 0, studentsWithLatest = 0;
  const improverAgg = new Map<string, { name: string; pcts: number[]; improved: number }>();

  for (const student of students) {
    const mine = byStudent.get(student.id) || [];
    const testIds = [...new Set(mine.map(r => r.testId || r.testName))];
    let hasBase = false, hasLatest = false;
    for (const testId of testIds) {
      const forTest = mine.filter(r => (r.testId || r.testName) === testId)
        .sort((a, b) => termOrder(a.term) - termOrder(b.term) || String(a.date).localeCompare(String(b.date)));
      // Teachers often enter their first (baseline) data under whatever
      // session the calendar defaulted to (e.g. Term 2 in December).
      // Earliest entered result IS their baseline — show it, never hide it
      // as "Not tested" just because the term label differs.
      const baseline = forTest.find(r => isBaselineTerm(r.term)) || forTest[0] || null;
      const later = forTest.filter(r => r !== baseline && termOrder(r.term) >= termOrder(baseline?.term));
      const latest = later.length ? later[later.length - 1] : null;
      const ref = latest || baseline || forTest[0];
      const direction = testDirection(ref.testId, ref.testName);
      const baseNum = baseline ? parseResultValue(baseline.value) : null;
      const lateNum = latest ? parseResultValue(latest.value) : null;
      let status: ComparisonStatus; let change: number | null = null; let pct: number | null = null;
      if (baseNum === null && lateNum === null) status = 'not_tested';
      else if (baseNum !== null && lateNum === null) status = 'baseline_only';
      else if (baseNum === null) status = 'not_tested'; // no baseline to compare against — honest, not estimated
      else {
        change = lateNum! - baseNum;
        status = compareValues(direction, baseNum, lateNum!);
        if (baseNum !== 0 && direction !== 'neutral') {
          pct = ((direction === 'lower' ? -change : change) / Math.abs(baseNum)) * 100;
        }
      }
      if (baseline && baseNum !== null) hasBase = true;
      if (latest && lateNum !== null) hasLatest = true;
      counts[status]++;
      if (pct !== null && status === 'improved') {
        const agg = improverAgg.get(student.id) || { name: student.name, pcts: [], improved: 0 };
        agg.pcts.push(pct); agg.improved++; improverAgg.set(student.id, agg);
      }
      rows.push({
        studentId: student.id, studentName: student.name, rollNumber: student.rollNumber || '',
        grade: student.grade || '', section: student.section || '',
        testId, testName: ref.testName || testId, unit: ref.unit || '', direction,
        baselineValue: baseline && baseNum !== null ? baseline.value : null,
        baselineTerm: baseline ? sessionLabel(baseline.term) : null,
        latestValue: latest && lateNum !== null ? latest.value : null,
        latestTerm: latest ? sessionLabel(latest.term) : null,
        change, improvementPct: pct, status,
      });
    }
    if (hasBase) studentsWithBaseline++;
    if (hasLatest) studentsWithLatest++;
  }

  const averages: TestAverage[] = [];
  for (const testId of [...new Set(rows.map(r => r.testId))]) {
    const paired = rows.filter(r => r.testId === testId && r.baselineValue !== null && r.latestValue !== null);
    const ref = rows.find(r => r.testId === testId)!;
    const avg = (vals: (number | null)[]) => vals.length ? vals.reduce((a, b) => a! + b!, 0)! / vals.length : null;
    const baseAvg = avg(paired.map(r => parseResultValue(r.baselineValue)));
    const lateAvg = avg(paired.map(r => parseResultValue(r.latestValue)));
    averages.push({
      testId, testName: ref.testName, unit: ref.unit, pairedStudents: paired.length,
      baselineAverage: baseAvg, latestAverage: lateAvg,
      status: baseAvg === null || lateAvg === null ? 'not_tested' : compareValues(ref.direction, baseAvg, lateAvg),
    });
  }

  const topImprovers = [...improverAgg.entries()]
    .map(([studentId, a]) => ({ studentId, studentName: a.name, testsImproved: a.improved, averageImprovementPct: a.pcts.reduce((x, y) => x + y, 0) / a.pcts.length }))
    .sort((a, b) => b.averageImprovementPct - a.averageImprovementPct).slice(0, 5);

  return { rows, averages, counts, topImprovers, studentsWithBaseline, studentsWithLatest, totalStudents: students.length };
}

export const STATUS_LABEL: Record<ComparisonStatus, string> = {
  improved: 'Improved', same: 'Same', needs_attention: 'Needs attention',
  not_tested: 'Not tested', baseline_only: 'Baseline only', recorded: 'Recorded',
};

export function comparisonCsv(c: BaselineComparison, classLabel: string, academicYear: string): string {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    [esc(`Baseline comparison — ${classLabel}`), esc(`Academic year ${academicYear}`)].join(','),
    ['Roll', 'Student', 'Class', 'Test', 'Unit', 'Baseline (Term 1)', 'Latest', 'Latest session', 'Change', 'Status'].map(esc).join(','),
    ...c.rows.map(r => [r.rollNumber, r.studentName, `${r.grade}${r.section ? '-' + r.section : ''}`, r.testName, r.unit,
      r.baselineValue ?? 'Not tested', r.latestValue ?? 'Not tested', r.latestTerm ?? '',
      r.change === null ? '' : r.change.toFixed(2), STATUS_LABEL[r.status]].map(esc).join(',')),
  ];
  return lines.join('\n');
}
