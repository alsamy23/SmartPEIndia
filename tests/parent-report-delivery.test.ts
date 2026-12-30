import assert from 'node:assert/strict';
import { bulkProgressPercent, chunkSlips, resultCountByStudent, sortStudentsForSlips, summarizeBulk } from '../utils/parentReportDelivery.ts';
import type { FitnessResult, Student } from '../types.ts';
const s = (id: string, name: string, roll: string): Student => ({ id, name, rollNumber: roll, grade: '6', section: 'A', age: 11, schoolId: 's1', teacherId: 't1' });
let passed = 0; const check = (n: string, fn: () => void) => { fn(); passed++; console.log('ok', n); };
check('sort roll numeric then name; name sort', () => {
  const list = [s('1', 'Zoya', '10'), s('2', 'Asha', '2'), s('3', 'Bala', '2')];
  assert.deepEqual(sortStudentsForSlips(list, 'roll').map((x) => x.id), ['2', '3', '1']);
  assert.deepEqual(sortStudentsForSlips(list, 'name').map((x) => x.name), ['Asha', 'Bala', 'Zoya']);
});
check('chunk 12 per A4 page', () => {
  assert.deepEqual(chunkSlips(Array.from({ length: 25 }, (_, i) => i)).map((p) => p.length), [12, 12, 1]);
  assert.deepEqual(chunkSlips([]), []);
});
check('result counts + bulk summary/progress', () => {
  const r = (studentId: string): FitnessResult => ({ id: studentId, studentId, teacherId: 't', schoolId: 's', testId: 'x', testName: 'Sprint', value: '9', unit: 'sec', date: '2026-06-01', term: 'Baseline' });
  assert.deepEqual(resultCountByStudent([r('a'), r('a'), r('b')]), { a: 2, b: 1 });
  assert.deepEqual(summarizeBulk(3, ['a', 'b'], ['c']), { total: 3, success: 2, failedIds: ['c'] });
  assert.equal(bulkProgressPercent(1, 4), 25); assert.equal(bulkProgressPercent(9, 4), 100); assert.equal(bulkProgressPercent(1, 0), 0);
});
console.log(`${passed} passed`);
