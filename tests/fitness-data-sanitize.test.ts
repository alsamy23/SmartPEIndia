import assert from 'node:assert';
import { safeStudent, safeResult, safeTeam, normalizeReportData } from '../utils/fitnessDataSanitize.ts';
import { errorCategory, errorCodeFor } from '../utils/errorReport.ts';

// Malformed legacy shapes from a 350-student register must never throw
const students = Array.from({ length: 350 }, (_, i) => safeStudent(
  i % 5 === 0 ? null : i % 5 === 1 ? { id: i, name: { name: 'Asha' }, grade: 7, section: null, rollNumber: 12 }
  : i % 5 === 2 ? { id: `s${i}`, grade: 'VII', section: 'A' }
  : { id: `s${i}`, name: `Student ${i}`, grade: 'I-A', rollNumber: String(i) }));
assert.equal(students.length, 350);
assert.ok(students.every(s => typeof s.name === 'string' && typeof s.grade === 'string'));
const results = [
  safeResult({ studentId: 's1', testName: null, value: { value: '14.2' }, date: { seconds: 1767225600 } }),
  safeResult({ studentId: 's2', testId: 'pushups', value: 20, date: 'not-a-date' }),
  safeResult(null), safeResult({ date: { toDate: () => new Date('2026-12-01') }, value: [1, 2] }),
];
assert.equal(results[0].value, '14.2'); assert.ok(results[0].date.startsWith('2026'));
assert.equal(results[1].date, ''); assert.equal(results[2].testName, 'Test');
assert.equal(safeTeam({ name: 'A', studentIds: 's1,s2' }).studentIds.length, 0);
assert.deepEqual(safeTeam({ studentIds: [1, 's2', null] }).studentIds, ['1', 's2']);
// Report shapes for every scope normalize to render-safe fields
for (const d of [null, {}, { title: 5, terms: 'Baseline', byTerm: [], strengths: 'x' },
  { studentResults: [null, { value: {} }], latestByTest: [] }]) {
  const n = normalizeReportData(d);
  assert.ok(Array.isArray(n.terms) && Array.isArray(n.strengths) && Array.isArray(n.studentResults));
  assert.ok(n.byTerm && typeof n.byTerm === 'object' && typeof n.title === 'string');
}
// Safe diagnosis category + deterministic code
assert.equal(errorCategory("Cannot read properties of undefined (reading 'map')"), 'missing data field');
assert.equal(errorCategory('Failed to fetch dynamically imported module'), 'app update (stale file)');
assert.equal(errorCodeFor('x'), errorCodeFor('x'));
console.log('fitness-data-sanitize tests passed');
