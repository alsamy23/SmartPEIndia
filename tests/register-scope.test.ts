import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { mergeRecordsById, ownRegisterScopeIds } from '../utils/registerScope.ts';
import { teacherNextStep } from '../utils/teacherFlow.ts';
import type { FitnessResult, Student } from '../types.ts';

let passed = 0;
const check = (name: string, fn: () => void) => { fn(); passed++; console.log(`ok - ${name}`); };

check('own scopes include real school + personal + legacy own ids, no other school', () => {
  assert.deepEqual(
    ownRegisterScopeIds('uid1', 'school_real'),
    ['school_real', 'personal_uid1', 'school_uid1', 'uid1'],
  );
  assert.deepEqual(
    ownRegisterScopeIds('uid1', 'personal_uid1'),
    ['personal_uid1', 'school_uid1', 'uid1'],
  );
});

check('merge own-scope records de-duplicates by id', () => {
  const merged = mergeRecordsById([
    [{ id: 'a' }, { id: 'b' }],
    [{ id: 'b' }, { id: 'c' }],
    [],
  ]);
  assert.deepEqual(merged.map((r) => r.id), ['a', 'b', 'c']);
});

check('owner case: 350 existing students + baseline never shows Step 1', () => {
  const students: Student[] = Array.from({ length: 350 }, (_, i) => ({
    id: `s${i}`,
    name: `Student ${i + 1}`,
    grade: String((i % 12) + 1),
    section: 'A',
    rollNumber: String(i + 1),
    age: 11,
    teacherId: 'owner',
    schoolId: 'school_real',
  }));
  const results: FitnessResult[] = students.map((s) => ({
    id: `r-${s.id}`,
    studentId: s.id,
    teacherId: 'owner',
    schoolId: 'school_real',
    testId: 'curlups',
    testName: 'Curl Ups',
    value: '20',
    unit: 'reps',
    date: '2026-12-10',
    term: 'Term 2',
    // Legacy hyphen label must still count as 2026–2027 baseline.
    academicYear: '2026-2027',
  }));
  const step = teacherNextStep(students, results, new Date(2027, 0, 2));
  assert.notEqual(step.id, 'add_class');
  assert.equal(step.id, 'term_test');
  assert.match(step.actionLabel, /Enter Term 3 test/);
});

check('service merges own scopes and super-admin resolves real school', () => {
  const src = fs.readFileSync(path.resolve('services/fitnessService.ts'), 'utf8');
  assert.equal(src.includes('virtualSuperMember'), false);
  assert.ok(src.includes('ownRegisterScopeIds(teacherId, effectiveSchoolId)'));
  assert.ok(src.includes('mergeRecordsById([...byScope.values()])'));
  assert.ok(src.includes('only\n      // emit after all scopes answered') || src.includes('emit after all scopes answered'));
});

console.log(`\n${passed} register-scope tests passed`);
