import assert from 'node:assert/strict';
import { buildBaselineComparison, comparisonCsv, parseResultValue, testDirection } from '../utils/baselineComparison.ts';
import type { FitnessResult, Student } from '../types.ts';

const stu = (id: string, name: string): Student => ({ id, name, rollNumber: id, grade: '6', section: 'A', age: 11, schoolId: 's1', teacherId: 't1' });
const res = (studentId: string, testId: string, testName: string, value: string, term: string, unit = 'sec'): FitnessResult =>
  ({ id: `${studentId}-${testId}-${term}`, studentId, teacherId: 't1', schoolId: 's1', testId, testName, value, unit, date: '2026-06-01', term, academicYear: '2026–2027' });

let passed = 0; const check = (name: string, fn: () => void) => { fn(); passed++; console.log('ok', name); };

check('direction: sprint/plate lower-better, jump/curl higher, BMI neutral', () => {
  assert.equal(testDirection('sprint_50m', '50m Sprint'), 'lower');
  assert.equal(testDirection('plate_tapping', 'Plate Tapping'), 'lower');
  assert.equal(testDirection('broad_jump', 'Standing Broad Jump'), 'higher');
  assert.equal(testDirection('bmi', 'BMI'), 'neutral');
});
check('parse min:sec and blanks', () => {
  assert.equal(parseResultValue('2:38'), 158);
  assert.equal(parseResultValue(''), null);
  assert.equal(parseResultValue('Not Tested'), null);
});
check('lower-better improvement + higher-better decline', () => {
  const c = buildBaselineComparison([stu('1', 'Asha'), stu('2', 'Bala')], [
    res('1', 'sprint_50m', '50m Sprint', '9.0', 'Baseline'), res('1', 'sprint_50m', '50m Sprint', '8.5', 'Term 2'),
    res('2', 'curl_ups', 'Partial Curl-Ups', '20', 'Baseline', 'reps'), res('2', 'curl_ups', 'Partial Curl-Ups', '15', 'Term 3', 'reps'),
  ], '2026–2027');
  assert.equal(c.rows.find(r => r.studentId === '1')!.status, 'improved');
  assert.equal(c.rows.find(r => r.studentId === '2')!.status, 'needs_attention');
  assert.equal(c.topImprovers[0].studentName, 'Asha');
});
check('earliest entered result is baseline even if saved as Term 2 (December default)', () => {
  const c = buildBaselineComparison([stu('1', 'Asha'), stu('2', 'Bala')], [
    res('1', 'sprint_50m', '50m Sprint', '9.0', 'Baseline'),
    res('2', 'sprint_50m', '50m Sprint', '8.5', 'Term 2'),
  ], '2026–2027');
  assert.equal(c.rows[0].status, 'baseline_only'); assert.equal(c.rows[0].latestValue, null);
  assert.equal(c.rows[1].status, 'baseline_only'); assert.equal(c.rows[1].baselineValue, '8.5'); assert.equal(c.studentsWithBaseline, 2);
  assert.equal(c.averages[0].pairedStudents, 0);
});
check('same value, class average paired only, legacy Final readable, year filter', () => {
  const c = buildBaselineComparison([stu('1', 'Asha'), stu('2', 'Bala')], [
    res('1', 'broad_jump', 'Standing Broad Jump', '150', 'Baseline', 'cm'), res('1', 'broad_jump', 'Standing Broad Jump', '150', 'Final', 'cm'),
    res('2', 'broad_jump', 'Standing Broad Jump', '140', 'Baseline', 'cm'), res('2', 'broad_jump', 'Standing Broad Jump', '160', 'Term 2', 'cm'),
    { ...res('2', 'broad_jump', 'Standing Broad Jump', '999', 'Term 3', 'cm'), academicYear: '2025–2026' },
  ], '2026–2027');
  assert.equal(c.counts.same, 1); assert.equal(c.counts.improved, 1);
  assert.equal(c.averages[0].baselineAverage, 145); assert.equal(c.averages[0].latestAverage, 155);
  assert.ok(comparisonCsv(c, 'Class 6-A', '2026–2027').includes('Not tested') === false);
});
console.log(`${passed}/5 baseline-comparison tests passed`);
