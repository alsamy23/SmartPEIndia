import assert from 'node:assert/strict';
import {
  applyKeypadKey,
  buildStudentsFromNames,
  classProgress,
  defaultSessionForDate,
  defaultTestsForGrade,
  groupClasses,
  nextRollNumber,
  parsePastedNames,
  setupChecklist,
  teacherNextStep,
} from '../utils/teacherFlow.ts';
import type { FitnessResult, KIFTBattery, Student } from '../types.ts';

let passed = 0;
const check = (name: string, fn: () => void) => {
  fn();
  passed++;
  console.log(`ok - ${name}`);
};

const student = (id: string, name: string, grade = '6', section = 'A', roll = '1'): Student => ({
  id, name, grade, section, rollNumber: roll, age: 11, ageSource: 'grade_estimate',
  teacherId: 't1', schoolId: 's1',
});
const result = (studentId: string, term: string, value = '20'): FitnessResult => ({
  id: `${studentId}-${term}`, studentId, teacherId: 't1', schoolId: 's1',
  testId: 'curlups', testName: 'Curl Ups', value, unit: 'reps',
  date: '2026-07-10', term, academicYear: '2026–2027',
});

check('paste names: numbering, bullets, blanks, header, EXAMPLE, duplicates', () => {
  const names = parsePastedNames(
    'Name\n1. Aarav Sharma\n2) Meera Nair\n3 - Kabir Singh\n• Diya Patel\n\nEXAMPLE - Delete\nAarav Sharma\n  Zara Khan (8)\nRohan Verma, 9\n',
  );
  assert.deepEqual(names, ['Aarav Sharma', 'Meera Nair', 'Kabir Singh', 'Diya Patel', 'Zara Khan', 'Rohan Verma']);
});

check('paste names: CSV-ish lines keep name field only', () => {
  assert.deepEqual(parsePastedNames('Aarav,6,A\nMeera,6,A'), ['Aarav', 'Meera']);
  assert.deepEqual(parsePastedNames(''), []);
});

check('auto roll continues after highest existing roll', () => {
  assert.equal(nextRollNumber(['1', '2', '10']), 11);
  assert.equal(nextRollNumber([]), 1);
  assert.equal(nextRollNumber(['A-3', undefined, '']), 4);
});

check('build students: minimal fields, labelled age estimate, duplicate skip', () => {
  let n = 0;
  const { students, skippedDuplicates } = buildStudentsFromNames({
    names: ['Aarav Sharma', 'Meera Nair', 'Existing Kid'],
    grade: '6', section: 'a', teacherId: 't1', schoolId: 's1',
    existingInClass: [student('x', 'Existing Kid', '6', 'A', '7')],
    idFactory: () => `id-${++n}`,
  });
  assert.equal(students.length, 2);
  assert.deepEqual(skippedDuplicates, ['Existing Kid']);
  assert.equal(students[0].rollNumber, '8');
  assert.equal(students[1].rollNumber, '9');
  assert.equal(students[0].section, 'A');
  assert.equal(students[0].age, 11);
  assert.equal(students[0].ageSource, 'grade_estimate');
  assert.equal(students[0].gender, undefined);
  assert.ok(!('dob' in students[0]));
});

check('group classes sorted by class then roll', () => {
  const groups = groupClasses([
    student('1', 'B', '6', 'A', '2'),
    student('2', 'A', '6', 'A', '1'),
    student('3', 'C', '5', 'B', '1'),
  ]);
  assert.deepEqual(groups.map((g) => g.key), ['5-B', '6-A']);
  assert.deepEqual(groups[1].students.map((s) => s.name), ['A', 'B']);
});

check('default session by academic calendar', () => {
  assert.equal(defaultSessionForDate(new Date(2026, 3, 15)).value, 'Baseline'); // Apr
  assert.equal(defaultSessionForDate(new Date(2026, 8, 30)).value, 'Baseline'); // Sep
  assert.equal(defaultSessionForDate(new Date(2026, 9, 1)).value, 'Term 2'); // Oct
  assert.equal(defaultSessionForDate(new Date(2026, 11, 31)).value, 'Term 2'); // Dec
  assert.equal(defaultSessionForDate(new Date(2027, 0, 10)).value, 'Term 3'); // Jan
  assert.equal(defaultSessionForDate(new Date(2027, 2, 31)).value, 'Term 3'); // Mar
});

check('default tests by class age group battery', () => {
  const batteries = [
    { category: 'Primary', grades: ['1', '2', '3'], objective: '', tests: [{ id: 'flamingo', name: 'Flamingo', unit: 'count', description: '' }] },
    { category: 'Middle School', grades: ['6', '7', '8'], objective: '', tests: [{ id: 'curlups', name: 'Curl Ups', unit: 'reps', description: '' }] },
  ] as KIFTBattery[];
  assert.equal(defaultTestsForGrade('6', batteries)[0].id, 'curlups');
  assert.equal(defaultTestsForGrade('2', batteries)[0].id, 'flamingo');
  assert.deepEqual(defaultTestsForGrade('99', batteries), []);
});

check('next step: no students -> add class', () => {
  const step = teacherNextStep([], [], new Date(2026, 6, 1));
  assert.equal(step.id, 'add_class');
});

check('next step: students without baseline -> baseline for that class', () => {
  const students = [student('1', 'A'), student('2', 'B', '6', 'A', '2')];
  const step = teacherNextStep(students, [result('1', 'Baseline')], new Date(2026, 6, 1));
  assert.equal(step.id, 'baseline');
  assert.equal(step.classKey, '6-A');
  assert.equal(step.session?.value, 'Baseline');
});

check('next step: baseline done in Term 2 season -> term test', () => {
  const students = [student('1', 'A')];
  const step = teacherNextStep(students, [result('1', 'Baseline')], new Date(2026, 10, 15));
  assert.equal(step.id, 'term_test');
  assert.equal(step.session?.value, 'Term 2');
});

check('next step: all done -> report', () => {
  const students = [student('1', 'A')];
  const step = teacherNextStep(
    students,
    [result('1', 'Baseline'), result('1', 'Term 2')],
    new Date(2026, 10, 15),
  );
  assert.equal(step.id, 'done');
  assert.equal(step.tab, 'fitness-reports');
});

check('class progress counts baseline/latest honestly', () => {
  const students = [student('1', 'A'), student('2', 'B', '6', 'A', '2')];
  const [progress] = classProgress(students, [result('1', 'Baseline'), result('1', 'Term 2')], '2026–2027');
  assert.equal(progress.totalStudents, 2);
  assert.equal(progress.baselineDone, 1);
  assert.equal(progress.latestDone, 1);
  assert.equal(progress.pendingBaseline, 1);
});

check('setup checklist reflects routine', () => {
  assert.deepEqual(setupChecklist([], []).map((s) => s.done), [false, false, false, false]);
  const students = [student('1', 'A')];
  assert.deepEqual(
    setupChecklist(students, [result('1', 'Baseline')], new Date(2026, 6, 1)).map((s) => s.done),
    [true, true, true, true],
  );
});

check('keypad: digits, decimal, colon, slash, back, clear, guards', () => {
  assert.equal(applyKeypadKey('', '2'), '2');
  assert.equal(applyKeypadKey('2', ':'), '2:');
  assert.equal(applyKeypadKey('2:', '4'), '2:4');
  assert.equal(applyKeypadKey('2:45', '.'), '2:45.');
  assert.equal(applyKeypadKey('2:45.', '.'), '2:45.');
  assert.equal(applyKeypadKey('39', '/'), '39/');
  assert.equal(applyKeypadKey('39/148', '/'), '39/148');
  assert.equal(applyKeypadKey('8.9', '.'), '8.9');
  assert.equal(applyKeypadKey('8.9', 'back'), '8.');
  assert.equal(applyKeypadKey('8.9', 'clear'), '');
  assert.equal(applyKeypadKey('', '.'), '');
});

console.log(`\n${passed} teacher-flow tests passed`);
