import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Regression: logged-out practical award list showed a previous login's
// saved school students (device cache/draft). Logged out must be empty.
const svc = readFileSync(new URL('../services/fitnessService.ts', import.meta.url), 'utf8');
const hub = readFileSync(new URL('../components/PracticalAssessmentHub.tsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../components/practical/ExaminerModePanel.tsx', import.meta.url), 'utf8');

let passed = 0;
const check = (name: string, fn: () => void) => { fn(); passed++; console.log(`ok - ${name}`); };

check('subscribeToStudents logged out returns empty, no cache', () => {
  const i = svc.indexOf('subscribeToStudents:');
  assert.ok(svc.slice(i, i + 400).includes('if (!auth.currentUser) { callback([]);'));
});
check('subscribeToPracticalAssessments logged out returns empty', () => {
  const i = svc.indexOf('subscribeToPracticalAssessments:');
  assert.ok(svc.slice(i, i + 300).includes('if (!auth.currentUser) { callback([]);'));
});
check('practical hub logged out clears roster and blocks export', () => {
  assert.ok(hub.includes('setStudents([])'));
  assert.ok(hub.includes('Login to download your school award list'));
  assert.ok(hub.includes('Login to export your school marks'));
});
check('class 12 board only, no class 11 option', () => {
  assert.ok(!hub.includes('<option value="11">'));
  assert.ok(hub.includes('Class 12 (Board Practical)'));
});
check('examiner visible save/print/pdf/share actions', () => {
  for (const t of ['Save', 'Print award list', 'Download PDF', 'Share', 'saveNow', 'downloadPdf', 'shareMarks'])
    assert.ok(panel.includes(t), t);
});
check('no real student names hard-coded in practical sources', () => {
  for (const src of [svc, hub, panel]) assert.ok(!/Shraddha Children/i.test(src));
});
console.log(`practical-privacy: ${passed} checks passed`);
