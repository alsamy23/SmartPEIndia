import assert from 'node:assert/strict';
import { filterRegister, pageOf, REGISTER_PAGE_SIZE, registerSummary } from '../utils/registerView.ts';
import type { FitnessResult, Student } from '../types.ts';

let passed = 0;
const check = (name: string, fn: () => void) => { fn(); passed++; console.log('ok', name); };
const stu = (id: string, grade: string, section = 'A', roll = '1'): Student =>
  ({ id, name: `Student ${id}`, rollNumber: roll, grade, section, teacherId: 't', schoolId: 's' } as Student);
const res = (studentId: string): FitnessResult =>
  ({ id: `r-${studentId}`, studentId, teacherId: 't', schoolId: 's', testId: 'x', testName: 'X', value: '1', unit: '', rating: '', term: 'Baseline', date: '2026-12-01' } as FitnessResult);

check('Roman and numeric grades merge into one class', () => {
  const s = registerSummary([stu('1', 'VII'), stu('2', '7'), stu('3', 'I'), stu('4', '1')], []);
  assert.equal(s.totalStudents, 4);
  assert.equal(s.classCount, 2);
  assert.deepEqual(s.classes.map((c) => c.key), ['1-A', '7-A']);
});

check('default class is the one with entered results, not alphabetical first', () => {
  const students = [stu('1', 'I'), stu('2', 'VII'), stu('3', 'VI')];
  const s = registerSummary(students, [res('2')]);
  assert.equal(s.defaultClassKey, '7-A');
  assert.equal(s.studentsWithResults, 1);
});

check('350 students: counts match, list paginates at 50, search + class filter work', () => {
  const students = Array.from({ length: 350 }, (_, i) =>
    stu(String(i), ['I', 'VI', 'VII', '8', '9'][i % 5], 'A', String(i + 1)));
  const s = registerSummary(students, students.slice(0, 10).map((x) => res(x.id)));
  assert.equal(s.totalStudents, 350);
  assert.equal(s.classCount, 5);
  const all = filterRegister(students, { classKey: 'ALL' });
  assert.equal(all.length, 350);
  const page = pageOf(all, REGISTER_PAGE_SIZE);
  assert.equal(page.page.length, 50);
  assert.equal(page.remaining, 300);
  assert.equal(filterRegister(students, { classKey: '7-A' }).length, 70);
  assert.equal(filterRegister(students, { query: 'student 349' }).length, 1);
});

console.log(`${passed} passed`);
