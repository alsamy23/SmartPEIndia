import assert from 'node:assert/strict';
import {
  buildParentReportSnapshot, generateParentReportToken, isValidParentReportToken,
  parentReportExpiry, parentReportPath, parentReportState, parentReportUrl,
  parentReportWhatsAppUrl, practiceTips,
} from '../utils/parentReport.ts';
import { isSpaOnlyPath } from '../utils/appRoutes.ts';
import type { FitnessResult, Student } from '../types.ts';

const stu: Student = { id: 'stu1', name: 'Asha Kumar', rollNumber: '1', grade: '6', section: 'A', age: 11, schoolId: 's1', teacherId: 't1' };
const other: Student = { ...stu, id: 'stu2', name: 'Bala Raj', rollNumber: '2' };
const res = (studentId: string, testId: string, testName: string, value: string, term: string, unit = 'sec'): FitnessResult =>
  ({ id: `${studentId}-${testId}-${term}`, studentId, teacherId: 't1', schoolId: 's1', testId, testName, value, unit, date: '2026-06-01', term, academicYear: '2026–2027' });

let passed = 0; const check = (name: string, fn: () => void) => { fn(); passed++; console.log('ok', name); };

check('token: 43-char base64url, valid, unique-ish, path/url', () => {
  const fixed = generateParentReportToken((n) => new Uint8Array(n).fill(7));
  assert.equal(fixed.length, 43);
  assert.ok(isValidParentReportToken(fixed));
  assert.ok(!isValidParentReportToken('short'));
  assert.ok(!isValidParentReportToken('a'.repeat(40) + '/evil'));
  assert.ok(!isValidParentReportToken(null));
  const a = generateParentReportToken(); const b = generateParentReportToken();
  assert.notEqual(a, b);
  assert.equal(parentReportPath(fixed), `/parent-report/${fixed}`);
  assert.equal(parentReportUrl(fixed, 'https://smartpeindia.app/'), `https://smartpeindia.app/parent-report/${fixed}`);
});

check('expiry default 120 days, selectable, clamped', () => {
  const start = new Date('2026-12-29T00:00:00Z');
  assert.equal(parentReportExpiry(start).toISOString(), '2027-04-28T00:00:00.000Z');
  assert.equal(parentReportExpiry(start, 30).toISOString(), '2027-01-28T00:00:00.000Z');
  assert.equal(parentReportExpiry(start, 9999).getTime() - start.getTime(), 365 * 86400000);
});

check('state: active / expired / revoked / missing', () => {
  const now = new Date('2026-12-29T00:00:00Z');
  assert.equal(parentReportState(null, now), 'missing');
  assert.equal(parentReportState({ revoked: true, expiresAt: '2027-12-29T00:00:00Z' }, now), 'revoked');
  assert.equal(parentReportState({ revoked: false, expiresAt: '2026-12-28T00:00:00Z' }, now), 'expired');
  assert.equal(parentReportState({ revoked: false, expiresAt: '2027-04-28T00:00:00Z' }, now), 'active');
  assert.equal(parentReportState({ revoked: false, expiresAt: null }, now), 'expired');
});

check('snapshot: minimal fields, only own student, no DOB/medical/other students', () => {
  const snapshot = buildParentReportSnapshot({
    student: stu,
    results: [
      res('stu1', 'sprint_50m', '50m Sprint', '9.0', 'Baseline'),
      res('stu1', 'sprint_50m', '50m Sprint', '8.5', 'Term 2'),
      res('stu1', 'curl_ups', 'Partial Curl-Ups', '20', 'Baseline', 'reps'),
      res('stu1', 'curl_ups', 'Partial Curl-Ups', '15', 'Term 2', 'reps'),
      res('stu2', 'sprint_50m', '50m Sprint', '7.0', 'Baseline'),
      res('stu2', 'sprint_50m', '50m Sprint', '6.5', 'Term 2'),
    ],
    schoolName: 'Green Valley School', schoolId: 's1', academicYear: '2026–2027',
    createdByUid: 'teacher1', generatedAt: new Date('2026-12-29T00:00:00Z'),
  });
  assert.equal(snapshot.studentName, 'Asha Kumar');
  assert.equal(snapshot.grade, '6'); assert.equal(snapshot.section, 'A');
  assert.equal(snapshot.results.length, 2);
  assert.equal(snapshot.results.find((r) => r.testName === '50m Sprint')!.status, 'improved');
  assert.equal(snapshot.results.find((r) => r.testName === 'Partial Curl-Ups')!.status, 'needs_attention');
  assert.equal(snapshot.summary.improved, 1);
  assert.equal(snapshot.summary.needsAttention, 1);
  assert.equal(snapshot.expiresAt, '2027-04-28T00:00:00.000Z');
  assert.equal(snapshot.revoked, false);
  const serialized = JSON.stringify(snapshot);
  assert.ok(!serialized.includes('Bala'));
  assert.ok(!/dob|dateOfBirth|medical|phone|age/i.test(serialized.replace('academicYear', '')));
  assert.deepEqual(Object.keys(snapshot).sort(), [
    'academicYear', 'createdByUid', 'expiresAt', 'generatedAt', 'grade', 'results',
    'revoked', 'schoolId', 'schoolName', 'section', 'studentId', 'studentName', 'summary', 'version',
  ]);
});

check('snapshot: no results yet stays honest empty, baseline-only kept', () => {
  const empty = buildParentReportSnapshot({
    student: other, results: [], schoolName: 'S', schoolId: 's1',
    academicYear: '2026–2027', createdByUid: 't1',
  });
  assert.equal(empty.results.length, 0);
  const baselineOnly = buildParentReportSnapshot({
    student: stu, results: [res('stu1', 'sprint_50m', '50m Sprint', '9.0', 'Baseline')],
    schoolName: 'S', schoolId: 's1', academicYear: '2026–2027', createdByUid: 't1',
  });
  assert.equal(baselineOnly.results[0].status, 'baseline_only');
  assert.equal(baselineOnly.results[0].latestValue, null);
});

check('practice tips per weak area + whatsapp share without stored number', () => {
  const tips = practiceTips([
    { testName: 'Partial Curl-Ups', unit: 'reps', baselineValue: '20', baselineTerm: 'Baseline (Term 1)', latestValue: '15', latestTerm: 'Term 2', status: 'needs_attention' },
    { testName: '50m Sprint', unit: 'sec', baselineValue: '9', baselineTerm: 'Baseline (Term 1)', latestValue: '8.5', latestTerm: 'Term 2', status: 'improved' },
  ]);
  assert.equal(tips.length, 1);
  assert.ok(tips[0].includes('curl-ups'));
  const url = parentReportWhatsAppUrl({ studentName: 'Asha Kumar', schoolName: 'Green Valley School', url: 'https://smartpeindia.app/parent-report/abc' });
  assert.ok(url.startsWith('https://wa.me/?text='));
  assert.ok(decodeURIComponent(url).includes('Asha Kumar'));
  assert.ok(!/wa\.me\/\d/.test(url));
});

check('route: parent-report is SPA-only, unknown paths still 404', () => {
  assert.ok(isSpaOnlyPath('/parent-report/AbC_123-xyz'));
  assert.ok(isSpaOnlyPath('/parent-report/AbC_123-xyz/'));
  assert.ok(!isSpaOnlyPath('/parent-report'));
  assert.ok(!isSpaOnlyPath('/some-unknown-page'));
});

console.log(`${passed}/7 parent-report tests passed`);
