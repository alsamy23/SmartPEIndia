/**
 * Academy attendance storage — local-first text records, same architecture
 * as academy batches (localStorage + update event). One small JSON record
 * per batch per day; no photos, no video, nothing heavy for free-tier
 * storage. Backward compatible: new key, existing data untouched.
 */
import type { AcademyAttendanceSession } from '../utils/academyRoutine';
import { ACADEMY_DATA_UPDATED_EVENT } from './academyService';

const ATTENDANCE_KEY = 'smartpe_academy_attendance_v1';

function readAll(): AcademyAttendanceSession[] {
  try {
    const raw = localStorage.getItem(ATTENDANCE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(sessions: AcademyAttendanceSession[]): void {
  try {
    localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(sessions));
  } catch (e) {
    console.error('Failed to store academy attendance', e);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ACADEMY_DATA_UPDATED_EVENT));
  }
}

export const academyAttendanceService = {
  getSessions(): AcademyAttendanceSession[] {
    return readAll().sort((a, b) => b.date.localeCompare(a.date));
  },

  getSession(batchName: string, date: string): AcademyAttendanceSession | null {
    return readAll().find((s) => s.batchName === batchName && s.date === date) || null;
  },

  /** Save (or overwrite same batch+day) one attendance session. */
  saveSession(session: AcademyAttendanceSession): void {
    const rest = readAll().filter((s) => s.id !== session.id);
    writeAll([session, ...rest]);
  },

  deleteSession(id: string): void {
    writeAll(readAll().filter((s) => s.id !== id));
  },
};
