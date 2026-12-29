import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildConfirmation,
  buildRevocation,
  classKey,
  CONSENT_GATE_VERSION,
  evaluateConsent,
  parseConsentRecord,
  pickGoverningConsentRecord,
} from '../utils/consentGate.ts';
import {
  ageFromDob,
  ageFromGrade,
  formatAgeLabel,
  resolveAge,
} from '../utils/studentAge.ts';

const confirmed = (overrides: Record<string, unknown> = {}) =>
  buildConfirmation({
    schoolId: 'school_1',
    scopes: ['student_records', 'fitness_recording', 'camera'],
    confirmedByUid: 'uid_teacher',
    confirmedByName: 'PE Teacher',
    confirmedByEmail: 'teacher@example.school',
    confirmedAt: '2026-12-29T10:00:00.000Z',
    ...overrides,
  } as Parameters<typeof buildConfirmation>[0]);

test('no record blocks add/import/fitness/camera, existing viewing unaffected', () => {
  for (const action of ['add_student', 'import_students', 'record_fitness', 'camera'] as const) {
    const d = evaluateConsent(null, action);
    assert.equal(d.allowed, false, action);
    assert.equal(d.reason, 'missing');
    assert.match(d.message, /Existing records stay visible/);
  }
});

test('confirmation records who, when, scope, version and allows covered actions', () => {
  const rec = confirmed();
  assert.equal(rec.version, CONSENT_GATE_VERSION);
  assert.equal(rec.confirmedByUid, 'uid_teacher');
  assert.equal(rec.confirmedAt, '2026-12-29T10:00:00.000Z');
  assert.equal(rec.classKeys, 'all');
  for (const action of ['add_student', 'import_students', 'record_fitness', 'camera'] as const) {
    assert.equal(evaluateConsent(rec, action, { classKey: '6-A' }).allowed, true, action);
  }
});

test('scope granularity: records-only confirmation does not unlock camera', () => {
  const rec = confirmed({ scopes: ['student_records'] });
  assert.equal(evaluateConsent(rec, 'add_student').allowed, true);
  const cam = evaluateConsent(rec, 'camera');
  assert.equal(cam.allowed, false);
  assert.equal(cam.reason, 'scope_not_covered');
  assert.equal(evaluateConsent(rec, 'record_fitness').allowed, false);
});

test('class-scoped confirmation only covers listed classes', () => {
  const rec = confirmed({ classKeys: ['6-A', '6-B'] });
  assert.equal(evaluateConsent(rec, 'add_student', { classKey: classKey('6', 'a') }).allowed, true);
  const other = evaluateConsent(rec, 'add_student', { classKey: classKey('7', 'A') });
  assert.equal(other.allowed, false);
  assert.equal(other.reason, 'class_not_covered');
  // No class supplied (e.g. opening the import dialog) is not class-blocked;
  // per-row checks happen before saving.
  assert.equal(evaluateConsent(rec, 'import_students').allowed, true);
});

test('revocation blocks new adds/recording but keeps the record readable', () => {
  const revoked = buildRevocation(confirmed(), {
    revokedByUid: 'uid_admin',
    revokedByName: 'Principal',
    revokedAt: '2026-12-30T09:00:00.000Z',
  });
  assert.equal(revoked.status, 'revoked');
  assert.equal(revoked.confirmedByUid, 'uid_teacher'); // history preserved
  for (const action of ['add_student', 'record_fitness', 'camera'] as const) {
    const d = evaluateConsent(revoked, action);
    assert.equal(d.allowed, false, action);
    assert.equal(d.reason, 'revoked');
    assert.match(d.message, /not deleted/);
  }
  // Re-confirming after revocation works again.
  assert.equal(evaluateConsent(confirmed(), 'add_student').allowed, true);
});

test('outdated version requires re-confirmation', () => {
  const old = confirmed({ version: 'v0-2025-01-01' });
  const d = evaluateConsent(old, 'add_student');
  assert.equal(d.allowed, false);
  assert.equal(d.reason, 'outdated_version');
});

test('buildConfirmation rejects anonymous / scopeless confirmations', () => {
  assert.throws(() => buildConfirmation({ schoolId: '', scopes: ['camera'], confirmedByUid: 'u' }));
  assert.throws(() => buildConfirmation({ schoolId: 's', scopes: [], confirmedByUid: 'u' }));
  assert.throws(() => buildConfirmation({ schoolId: 's', scopes: ['camera'], confirmedByUid: '' }));
});

test('parseConsentRecord validates persisted shapes', () => {
  assert.deepEqual(parseConsentRecord(confirmed())?.schoolId, 'school_1');
  assert.equal(parseConsentRecord(null), null);
  assert.equal(parseConsentRecord({ status: 'confirmed' }), null);
  assert.equal(parseConsentRecord({ ...confirmed(), scopes: ['bogus'] }), null);
  assert.equal(parseConsentRecord({ ...confirmed(), confirmedAt: 'not-a-date' }), null);
  assert.equal(parseConsentRecord({ ...confirmed(), classKeys: [] }), null);
});

test('governing record: latest revocation beats older confirmation, and vice versa', () => {
  const older = confirmed({ confirmedAt: '2026-12-29T10:00:00.000Z' });
  const revoked = buildRevocation(older, {
    revokedByUid: 'uid_admin',
    revokedAt: '2026-12-30T10:00:00.000Z',
  });
  assert.equal(pickGoverningConsentRecord([older, revoked])?.status, 'revoked');
  const reconfirmed = confirmed({ confirmedAt: '2026-12-31T10:00:00.000Z' });
  assert.equal(pickGoverningConsentRecord([revoked, reconfirmed])?.status, 'confirmed');
  assert.equal(pickGoverningConsentRecord([null, undefined]), null);
});

test('classKey normalises grade/section', () => {
  assert.equal(classKey('6', 'a'), '6-A');
  assert.equal(classKey('Class 10', ' B '), '10-B');
  assert.equal(classKey('', ''), '');
});

// --- No fabricated DOB -------------------------------------------------------

test('age from real DOB only; invalid/future DOB yields no age', () => {
  const ref = new Date(2026, 11, 29);
  assert.equal(ageFromDob('2014-05-15', ref), 12);
  assert.equal(ageFromDob('15/05/2014', ref), 12);
  assert.equal(ageFromDob('', ref), null);
  assert.equal(ageFromDob(undefined, ref), null);
  assert.equal(ageFromDob('31/02/2014', ref), null);
  assert.equal(ageFromDob('2030-01-01', ref), null);
});

test('resolveAge never invents a DOB from age or grade', () => {
  const ref = new Date(2026, 11, 29);
  assert.deepEqual(
    resolveAge({ manualAge: 12, grade: '7', referenceDate: ref }),
    { age: 12, ageSource: 'manual', dob: '' },
  );
  assert.deepEqual(
    resolveAge({ grade: '7', referenceDate: ref }),
    { age: 12, ageSource: 'grade_estimate', dob: '' },
  );
  assert.deepEqual(
    resolveAge({ dob: '2014-05-15', manualAge: 99, referenceDate: ref }),
    { age: 12, ageSource: 'dob', dob: '2014-05-15' },
  );
  assert.deepEqual(
    resolveAge({ referenceDate: ref }),
    { age: null, ageSource: 'unknown', dob: '' },
  );
  // An invalid entered DOB is dropped, not replaced with an invented one.
  assert.equal(resolveAge({ dob: 'not-a-date', grade: '6', referenceDate: ref }).dob, '');
});

test('ageFromGrade covers classes and early years, rejects nonsense', () => {
  assert.equal(ageFromGrade('1'), 6);
  assert.equal(ageFromGrade('Class 12'), 17);
  assert.equal(ageFromGrade('UKG'), 5);
  assert.equal(ageFromGrade('13'), null);
  assert.equal(ageFromGrade(''), null);
});

test('formatAgeLabel marks estimates as estimates', () => {
  assert.equal(formatAgeLabel(12, 'manual'), '12 yrs');
  assert.match(formatAgeLabel(12, 'grade_estimate'), /estimated from class/);
  assert.equal(formatAgeLabel(0, 'unknown'), 'Age not recorded');
});

test('no estimated-DOB fabrication remains in owned/service/coaching code', () => {
  const files = [
    'components/StudentManagement.tsx',
    'components/FitnessTests.tsx',
    'components/fitness/AICameraFitnessModule.tsx',
    'components/coaching/StudentImportModal.tsx',
    'components/coaching/PlayerDirectory.tsx',
    'components/SportsCoachingAssessment.tsx',
    'services/academyService.ts',
    'utils/consentGate.ts',
    'utils/studentAge.ts',
  ];
  for (const file of files) {
    const text = fs.readFileSync(path.join(process.cwd(), file), 'utf8');
    assert.ok(!/-05-15/.test(text), `${file} still fabricates a 15-May DOB`);
    assert.ok(!/dob:\s*['"]20\d\d-01-01['"]/.test(text), `${file} still defaults a DOB`);
    assert.ok(!/dob:\s*\w+\.joiningDate/.test(text), `${file} still stores joining date as DOB`);
  }
});

test('data minimisation: student entry collects no exact DOB or medical details', () => {
  const studentMgmt = fs.readFileSync(path.join(process.cwd(), 'components/StudentManagement.tsx'), 'utf8');
  assert.ok(!studentMgmt.includes('type="date"'), 'student form must not ask for date of birth');
  assert.ok(!/DOB \(optional/.test(studentMgmt), 'import template must not ask for DOB');
  const importModal = fs.readFileSync(path.join(process.cwd(), 'components/coaching/StudentImportModal.tsx'), 'utf8');
  assert.ok(!importModal.includes('Parent Contact,Medical Notes'), 'academy import template must not collect contact/medical');
  const legal = fs.readFileSync(path.join(process.cwd(), 'utils/legalCopy.ts'), 'utf8');
  assert.ok(!legal.includes('date of birth if entered'), 'privacy copy must not claim DOB is collected');
  assert.match(legal, /exact date of birth is not collected/);
  assert.match(legal, /one school-level declaration/);
  assert.match(legal, /delete a student, a class, or all records/);
});
