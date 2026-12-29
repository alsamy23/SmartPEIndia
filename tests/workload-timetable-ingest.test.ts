import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  classifyTimetableFile,
  parseTimetableText,
  sanitizeTimetableSlots,
} from '../utils/timetableIngest.ts';

// Regression guard for the DepartmentWorkloadPlanner fake-OCR bug:
// simulateOCRFileIngestion never read the uploaded file, waited on timers,
// then installed four hardcoded slots, logged them as an "AI OCR" success,
// and those invented slots could be saved to localStorage/Firestore.

const source = fs.readFileSync(
  path.resolve('components/DepartmentWorkloadPlanner.tsx'),
  'utf8',
);

test('PDF/Word/image/Excel uploads are unsupported, never read', () => {
  for (const file of [
    { name: 'coach-timetable.pdf', type: 'application/pdf', size: 2048 },
    { name: 'coach-timetable.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: 2048 },
    { name: 'coach-timetable.doc', type: 'application/msword', size: 2048 },
    { name: 'timetable-photo.jpg', type: 'image/jpeg', size: 2048 },
    { name: 'timetable-photo.png', type: 'image/png', size: 2048 },
    { name: 'coach-timetable.xlsx', type: 'application/vnd.ms-excel', size: 2048 },
  ]) {
    const result = classifyTimetableFile(file);
    assert.equal(result.kind, 'unsupported', file.name);
    if (result.kind === 'unsupported') {
      assert.match(result.message, /was not read/);
      assert.match(result.message, /no slots were created/);
      assert.match(result.message, /manual entry/i);
      assert.doesNotMatch(result.message, /success/i);
    }
  }
  assert.equal(classifyTimetableFile({ name: 't.txt', type: 'text/plain', size: 0 }).kind, 'empty');
  assert.equal(classifyTimetableFile({ name: 't.txt', type: 'text/plain', size: 10 }).kind, 'text');
  assert.equal(classifyTimetableFile({ name: 't.csv', type: 'text/csv', size: 10 }).kind, 'text');
});

test('shared deterministic formats parse only the supplied slots', () => {
  assert.deepEqual(
    parseTimetableText('COACH Priya Sharma:\nMonday Period 3: Grade 10B - Yoga'),
    [{ coach: 'Priya Sharma', day: 'Monday', period: 3, assignment: 'Grade 10B - Yoga' }],
  );
  assert.deepEqual(parseTimetableText('Priya Sharma, Tuesday, Period 2, Grade 11A - Badminton'), [
    { coach: 'Priya Sharma', day: 'Tuesday', period: 2, assignment: 'Grade 11A - Badminton' },
  ]);
  // Zero slots is a failed parse, never a substituted sample.
  assert.deepEqual(parseTimetableText(''), []);
  assert.deepEqual(parseTimetableText('not a timetable at all'), []);
});

test('AI fallback output is sanitized: incomplete slots dropped, never invented', () => {
  const slots = sanitizeTimetableSlots([
    { coach: 'Priya Sharma', day: 'Monday', period: 1, assignment: '9A - Football' },
    { coach: 'Priya Sharma', period: 1, assignment: '9A - Football' }, // no day
    { coach: 'Priya Sharma', day: 'Funday', period: 1, assignment: '9A - Football' },
    { coach: 'Priya Sharma', day: 'Monday', period: 99, assignment: '9A - Football' },
    { coach: 'Priya Sharma', day: 'Monday', period: 1 }, // no assignment
    null,
  ]);
  assert.deepEqual(slots, [
    { coach: 'Priya Sharma', day: 'Monday', period: 1, assignment: '9A - Football' },
  ]);
});

test('DepartmentWorkloadPlanner has no fake OCR, hardcoded slots, or OCR-success path', () => {
  for (const banned of [
    'simulateOCRFileIngestion',
    'ocrProgIndex',
    'ocrLogs',
    'ocrTimersRef',
    'Uploading schedule document to AI module',
    'Extracting text nodes & resolving handwriting variables',
    'Greenwood Period tables',
    "'Monday_1': 'Grade 9A Football'",
    "'Wednesday_3': 'Grade 10B Yoga'",
    "'Thursday_5': 'Grade 11S Athletics'",
    "'Friday_2': 'Grade 8C Badminton'",
    'via AI OCR',
    'AI OCR extraction',
    'AI OCR ENGINE PROBING',
    'Timetable PDF/Word OCR Ingest',
    'document OCR simulators',
    'drag-and-drop OCR text parsing',
    'Upload PDF/Word document file',
    'Accepts standard CBSE teacher schedules, exports or handwriting lists',
    // The old paste parser invented a default activity and reported
    // zero matches as success while wiping the editor.
    'activity = "P.E. Lesson"',
    'Text parsed! Matches found:',
  ]) {
    assert.ok(!source.includes(banned), `DepartmentWorkloadPlanner must not contain: ${banned}`);
  }
});

test('only real paths remain: txt/csv read, paste text, manual grid', () => {
  assert.match(source, /classifyTimetableFile\(file\)/);
  assert.match(source, /await file\.text\(\)/);
  assert.match(source, /accept="\.txt,\.csv,text\/plain,text\/csv,\.pdf,\.doc,\.docx,image\/\*"/);
  assert.match(source, /Manual Grid Editor/);
  assert.match(source, /Parse Paste Text/);
  assert.match(source, /cannot be read yet/);
  assert.match(source, /no OCR\/document reader/);
  assert.match(source, /Upload Text \/ CSV Timetable/);
});

test('unsupported/failed imports create no slots and leave existing rows untouched', () => {
  // The failure helper must never touch the editor timetable.
  const failBody = source.slice(
    source.indexOf('const failTimetableImport'),
    source.indexOf('const acceptParsedTimetable'),
  );
  assert.ok(failBody.length > 0);
  assert.ok(!failBody.includes('setEditorTimetable'), 'failure path must not change editor slots');
  assert.match(source, /no slots were created and your existing slots were left unchanged/);
  // Zero slots from the AI fallback is a failure, not a success.
  assert.match(source, /if \(slots\.length === 0\) \{\s*\n\s*failTimetableImport/);
  // Deterministic parsing runs before any AI call, and AI output is sanitized.
  assert.ok(
    source.indexOf('const deterministic = parseWorkloadTimetableText(text, teacherName);') <
      source.indexOf('Only return slots that are actually present in the text.'),
    'deterministic parse must precede the AI text-parser fallback',
  );
  assert.match(source, /sanitizeTimetableSlots\(/);
});
