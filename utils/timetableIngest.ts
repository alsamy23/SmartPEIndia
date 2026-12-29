// Honest timetable ingestion for SchoolAdmin.
//
// There is NO PDF / Word (.doc/.docx) / image OCR reader in this app: no OCR
// engine and no document-parsing library is bundled. Those files must never
// be "read", never be replaced with sample data, and never produce slots
// that can be saved. Only plain-text (.txt/.csv) files and pasted text are
// actually read and parsed here; everything else is reported unsupported so
// the admin can use the manual-entry path instead.

export interface TimetableSlotInput {
  coach: string;
  day: string;
  period: number;
  assignment: string;
}

export type TimetableFileClassification =
  | { kind: 'text' }
  | { kind: 'empty'; message: string }
  | { kind: 'unsupported'; message: string };

export const TIMETABLE_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export const TIMETABLE_MANUAL_ENTRY_HINT =
  'Use manual entry instead: paste the timetable as text, upload a .txt/.csv file, or add rows one by one in the grid below.';

export function unsupportedTimetableFileMessage(fileName: string): string {
  return (
    `"${fileName}" was not read. PDF, Word and image/photo timetable reading (OCR) ` +
    `is not available in SmartPE India yet, so no slots were created from this file ` +
    `and nothing from it can be saved. ${TIMETABLE_MANUAL_ENTRY_HINT}`
  );
}

const TEXT_EXTENSIONS = new Set(['txt', 'csv', 'text']);
const TEXT_MIME_TYPES = new Set(['text/plain', 'text/csv', 'text/x-csv', 'application/csv']);

/**
 * Decide, from name/type/size alone, whether a file can really be read.
 * Only plain text / CSV qualifies. PDF, DOC, DOCX, images and anything
 * else are unsupported — callers must show the message and create no slots.
 */
export function classifyTimetableFile(file: {
  name: string;
  type?: string;
  size: number;
}): TimetableFileClassification {
  if (!file.size) {
    return {
      kind: 'empty',
      message: `"${file.name}" is empty, so nothing was read and no slots were created. ${TIMETABLE_MANUAL_ENTRY_HINT}`,
    };
  }
  const extension = file.name.split('.').pop()?.trim().toLowerCase() || '';
  const mime = (file.type || '').trim().toLowerCase();
  if (TEXT_EXTENSIONS.has(extension) || TEXT_MIME_TYPES.has(mime)) {
    return { kind: 'text' };
  }
  return { kind: 'unsupported', message: unsupportedTimetableFileMessage(file.name) };
}

function normalizeDay(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const day = TIMETABLE_DAYS.find((d) => d.toLowerCase() === value.trim().toLowerCase());
  return day ?? null;
}

function normalizePeriod(value: unknown): number | null {
  const period = typeof value === 'number' ? value : parseInt(String(value ?? ''), 10);
  return Number.isInteger(period) && period >= 1 && period <= 8 ? period : null;
}

/**
 * Keep only slots that carry real coach/day/period/assignment values.
 * Missing fields are dropped, never filled in with invented defaults
 * (no placeholder coach, day or assignment is ever fabricated).
 */
export function sanitizeTimetableSlots(raw: unknown): TimetableSlotInput[] {
  if (!Array.isArray(raw)) return [];
  const slots: TimetableSlotInput[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const coach = typeof record.coach === 'string' ? record.coach.trim() : '';
    const assignment = typeof record.assignment === 'string' ? record.assignment.trim() : '';
    const day = normalizeDay(record.day);
    const period = normalizePeriod(record.period);
    if (!coach || !assignment || !day || period === null) continue;
    slots.push({ coach, day, period, assignment });
  }
  return slots;
}

/** A slot may only be saved when every field was really entered/parsed. */
export function isSaveableTimetableSlot(slot: TimetableSlotInput): boolean {
  return sanitizeTimetableSlots([slot]).length === 1;
}

/**
 * Deterministic parser for the documented plain-text formats:
 *
 *   COACH Priya Sharma:
 *   Monday Period 3: Grade 10B - Yoga
 *
 *   Priya Sharma, Monday, Period 3, Grade 10B - Yoga   (CSV row)
 *
 * Returns [] when nothing matches — callers must treat that as a failed
 * parse, not substitute any sample timetable.
 */
export function parseTimetableText(text: string): TimetableSlotInput[] {
  const results: TimetableSlotInput[] = [];
  let currentCoach = '';

  for (const rawLine of text.split('\n')) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    // CSV row: "Coach Name, Monday, Period 3, Grade 10B - Yoga"
    // (period field may also be a bare number: "Coach Name, Monday, 3, ...")
    const csvFields = trimmed.split(',').map((f) => f.trim());
    if (csvFields.length >= 4) {
      const day = normalizeDay(csvFields[1]);
      const periodMatch = csvFields[2].match(/^(?:period\s*)?(\d+)$/i);
      const period = periodMatch ? normalizePeriod(periodMatch[1]) : null;
      const assignment = csvFields.slice(3).join(', ').trim();
      if (csvFields[0] && day && period !== null && assignment) {
        results.push({ coach: csvFields[0], day, period, assignment });
        continue;
      }
    }

    // Coach heading, e.g. "COACH PRIYA SHARMA:" / "Coach Amit Singh"
    const coachMatch = trimmed.match(/^(?:COACH|INSTRUCTOR)\s+(.+?)\s*:?$/i);
    if (coachMatch && !/period/i.test(trimmed)) {
      currentCoach = coachMatch[1].trim();
      continue;
    }
    if (trimmed.endsWith(':') && trimmed.length < 50 && !/period/i.test(trimmed)) {
      currentCoach = trimmed.replace(/:$/, '').trim();
      continue;
    }

    // Schedule entries, possibly several separated by "; " or wide spacing:
    // "Monday Period 1: Grade 9A - Football"
    for (const part of trimmed.split(/; | {2,}/)) {
      const match = part
        .trim()
        .match(/(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b.*?Period\s*(\d+)\s*:\s*(.+)$/i);
      if (!match || !currentCoach) continue;
      const day = normalizeDay(match[1]);
      const period = normalizePeriod(match[2]);
      const assignment = match[3].trim();
      if (day && period !== null && assignment) {
        results.push({ coach: currentCoach, day, period, assignment });
      }
    }
  }

  return results;
}
