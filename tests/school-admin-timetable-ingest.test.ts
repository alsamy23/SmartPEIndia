import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  classifyTimetableFile,
  isSaveableTimetableSlot,
  parseTimetableText,
  sanitizeTimetableSlots,
} from '../utils/timetableIngest.ts';

// Regression guard for the SchoolAdmin fake-OCR bug: PDF/DOCX timetable
// uploads were never read, a sample timetable was substituted, logged as
// OCR success, and its invented slots could be saved to Firestore.

test('PDF/DOCX/DOC/image uploads are unsupported, never read as text', () => {
  for (const file of [
    { name: 'master-timetable.pdf', type: 'application/pdf', size: 2048 },
    { name: 'master-timetable.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: 2048 },
    { name: 'master-timetable.doc', type: 'application/msword', size: 2048 },
    { name: 'timetable-photo.jpg', type: 'image/jpeg', size: 2048 },
    { name: 'timetable-photo.png', type: 'image/png', size: 2048 },
    { name: 'timetable.xlsx', type: 'application/vnd.ms-excel', size: 2048 },
    { name: 'TIMETABLE.PDF', type: '', size: 2048 },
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
});

test('empty files fail honestly instead of falling back to a sample', () => {
  const result = classifyTimetableFile({ name: 'timetable.txt', type: 'text/plain', size: 0 });
  assert.equal(result.kind, 'empty');
  if (result.kind === 'empty') assert.match(result.message, /no slots were created/);
});

test('only plain text / CSV files are classified as readable', () => {
  assert.equal(classifyTimetableFile({ name: 't.txt', type: 'text/plain', size: 10 }).kind, 'text');
  assert.equal(classifyTimetableFile({ name: 't.csv', type: 'text/csv', size: 10 }).kind, 'text');
  assert.equal(classifyTimetableFile({ name: 't.csv', type: '', size: 10 }).kind, 'text');
});

test('documented text format parses only the supplied slots', () => {
  const slots = parseTimetableText(
    ['COACH Priya Sharma:', 'Monday Period 3: Grade 10B - Yoga', 'Tuesday Period 2: Grade 11A - Badminton'].join('\n'),
  );
  assert.deepEqual(slots, [
    { coach: 'Priya Sharma', day: 'Monday', period: 3, assignment: 'Grade 10B - Yoga' },
    { coach: 'Priya Sharma', day: 'Tuesday', period: 2, assignment: 'Grade 11A - Badminton' },
  ]);
});

test('CSV rows parse; unparseable text yields zero slots, not a sample', () => {
  assert.deepEqual(parseTimetableText('Amit Singh, Wednesday, Period 4, Grade 6B - Soccer'), [
    { coach: 'Amit Singh', day: 'Wednesday', period: 4, assignment: 'Grade 6B - Soccer' },
  ]);
  assert.deepEqual(parseTimetableText(''), []);
  assert.deepEqual(parseTimetableText('hello world, this is not a timetable'), []);
  assert.deepEqual(parseTimetableText('Monday Period 1: Grade 9A - Football'), []); // no coach heading
});

test('AI/parser output is sanitized: missing fields dropped, never invented', () => {
  const slots = sanitizeTimetableSlots([
    { coach: 'Priya Sharma', day: 'monday', period: 3, assignment: 'Grade 10B - Yoga' },
    { day: 'Monday', period: 1, assignment: 'Grade 9A - Football' }, // no coach
    { coach: 'Amit Singh', period: 1, assignment: 'Grade 9A - Football' }, // no day
    { coach: 'Amit Singh', day: 'Funday', period: 1, assignment: 'Grade 9A - Football' },
    { coach: 'Amit Singh', day: 'Monday', period: 99, assignment: 'Grade 9A - Football' },
    { coach: 'Amit Singh', day: 'Monday', period: 1 }, // no assignment
    'not an object',
    null,
  ]);
  assert.deepEqual(slots, [
    { coach: 'Priya Sharma', day: 'Monday', period: 3, assignment: 'Grade 10B - Yoga' },
  ]);
  assert.deepEqual(sanitizeTimetableSlots('nope'), []);
  assert.deepEqual(sanitizeTimetableSlots([]), []);
});

test('only complete rows are saveable to Firestore', () => {
  assert.equal(isSaveableTimetableSlot({ coach: 'Priya Sharma', day: 'Monday', period: 3, assignment: 'Yoga' }), true);
  assert.equal(isSaveableTimetableSlot({ coach: '', day: 'Monday', period: 1, assignment: '' }), false);
  assert.equal(isSaveableTimetableSlot({ coach: '  ', day: 'Monday', period: 1, assignment: 'Yoga' }), false);
});

test('SchoolAdmin has no sample timetable, fake OCR, or OCR-success path', () => {
  const source = fs.readFileSync(path.resolve('components/SchoolAdmin.tsx'), 'utf8');
  for (const banned of [
    'getSampleTimetableText',
    'Run Sample CBSE Timetable',
    'CBSE_PE_MASTER_CLASS_GRID_2026',
    'GREENWOOD HIGH',
    'COACH RAJESH KUMAR',
    'Simulating scanning OCR',
    'Successfully extracted text nodes via document OCR scan',
    'SECURE OCR EXTRACTION SUCCESSFUL',
    'OCR DEEP SCAN TERMINAL',
    'handleOCRFileIngestion',
    'parseOCRTimetableText',
  ]) {
    assert.ok(!source.includes(banned), `SchoolAdmin must not contain: ${banned}`);
  }
  // Honest unsupported state + manual entry path are present, and saving is
  // gated on complete rows.
  assert.match(source, /cannot be read yet/);
  assert.match(source, /classifyTimetableFile\(file\)/);
  assert.match(source, /Add Row Manually/);
  assert.match(source, /isSaveableTimetableSlot\(slot\)/);
  assert.match(source, /Not imported — no slots were created/);
});
