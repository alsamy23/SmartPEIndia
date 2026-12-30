/**
 * Academy simple-routine logic — pure, unit-testable (no Firebase / DOM).
 *
 * Owner direction (2026-12-29): small coaches (5-40 students) track nothing
 * because tools are complicated. Routine: profile -> batch -> paste names
 * -> 30-second attendance. Data minimal: name, batch, roll, attendance.
 * No exact date of birth, no medical details, text records only.
 */
import { parsePastedNames, nextRollNumber } from './teacherFlow.ts';

export { parsePastedNames };

export interface AcademyAttendanceSession {
  id: string;
  batchName: string;
  /** YYYY-MM-DD */
  date: string;
  presentIds: string[];
  absentIds: string[];
  /** Player count the session was taken for (snapshot, honest denominator). */
  total: number;
  createdAt: string;
  updatedAt: string;
}

export function attendanceSessionId(batchName: string, date: string): string {
  return `att_${date}_${batchName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

export function buildAttendanceSession(input: {
  batchName: string;
  date: string;
  playerIds: string[];
  absentIds: string[];
  now?: string;
  existing?: AcademyAttendanceSession | null;
}): AcademyAttendanceSession {
  const absent = new Set(input.absentIds.filter((id) => input.playerIds.includes(id)));
  const now = input.now || new Date().toISOString();
  return {
    id: attendanceSessionId(input.batchName, input.date),
    batchName: input.batchName,
    date: input.date,
    presentIds: input.playerIds.filter((id) => !absent.has(id)),
    absentIds: [...absent],
    total: input.playerIds.length,
    createdAt: input.existing?.createdAt || now,
    updatedAt: now,
  };
}

/** Present % for one session; null when nobody was on the register. */
export function sessionPercent(s: AcademyAttendanceSession): number | null {
  if (!s.total) return null;
  return Math.round((s.presentIds.length / s.total) * 100);
}

export interface PlayerAttendanceStat {
  playerId: string;
  sessions: number;
  present: number;
  percent: number | null;
}

export function playerAttendanceStats(
  sessions: AcademyAttendanceSession[],
): Map<string, PlayerAttendanceStat> {
  const map = new Map<string, PlayerAttendanceStat>();
  for (const s of sessions) {
    for (const id of [...s.presentIds, ...s.absentIds]) {
      const cur = map.get(id) || { playerId: id, sessions: 0, present: 0, percent: null };
      cur.sessions += 1;
      if (s.presentIds.includes(id)) cur.present += 1;
      cur.percent = cur.sessions ? Math.round((cur.present / cur.sessions) * 100) : null;
      map.set(id, cur);
    }
  }
  return map;
}

export function batchAttendancePercent(
  sessions: AcademyAttendanceSession[],
  batchName: string,
): number | null {
  const mine = sessions.filter((s) => s.batchName === batchName && s.total > 0);
  if (!mine.length) return null;
  const present = mine.reduce((a, s) => a + s.presentIds.length, 0);
  const total = mine.reduce((a, s) => a + s.total, 0);
  return total ? Math.round((present / total) * 100) : null;
}

export interface PastePlayersPlan {
  toAdd: Array<{ name: string; rollNo: number }>;
  skippedDuplicates: string[];
}

/** Plan paste-names add: dedupe vs existing batch names, auto roll numbers. */
export function planPastePlayers(input: {
  text: string;
  existingNames: string[];
  existingRolls: Array<string | number | undefined>;
}): PastePlayersPlan {
  const existing = new Set(input.existingNames.map((n) => n.trim().toLowerCase()));
  const names = parsePastedNames(input.text);
  let roll = nextRollNumber(input.existingRolls);
  const toAdd: PastePlayersPlan['toAdd'] = [];
  const skippedDuplicates: string[] = [];
  for (const name of names) {
    if (existing.has(name.toLowerCase())) {
      skippedDuplicates.push(name);
    } else {
      toAdd.push({ name, rollNo: roll++ });
    }
  }
  return { toAdd, skippedDuplicates };
}

export type AcademyNextStep =
  | 'profile' | 'batch' | 'players' | 'attendance' | 'rating' | 'done';

export interface AcademyChecklist {
  profile: boolean;
  batch: boolean;
  players: boolean;
  attendanceToday: boolean;
  /** This month's 6-skill rating done for every player (optional for
   *  older callers; undefined means rating step is not tracked). */
  ratingThisMonth?: boolean;
}

export function academyChecklist(input: {
  hasProfile: boolean;
  batchCount: number;
  playerCount: number;
  sessions: AcademyAttendanceSession[];
  today: string;
  ratingThisMonth?: boolean;
}): AcademyChecklist {
  return {
    profile: input.hasProfile,
    batch: input.batchCount > 0 || input.playerCount > 0,
    players: input.playerCount > 0,
    attendanceToday: input.sessions.some((s) => s.date === input.today),
    ratingThisMonth: input.ratingThisMonth,
  };
}

export function academyNextStep(c: AcademyChecklist): AcademyNextStep {
  if (!c.profile) return 'profile';
  if (!c.batch) return 'batch';
  if (!c.players) return 'players';
  if (!c.attendanceToday) return 'attendance';
  if (c.ratingThisMonth === false) return 'rating';
  return 'done';
}

export const NEXT_STEP_COPY: Record<AcademyNextStep, { title: string; hint: string }> = {
  profile: { title: 'Set academy profile', hint: 'Set the academy name once — in Academy Settings.' },
  batch: { title: 'Create your first batch', hint: 'Create a batch, for example Morning Batch or U-12.' },
  players: { title: 'Paste player names', hint: 'Paste names, one on each line. Roll numbers are automatic.' },
  attendance: { title: "Take today's attendance", hint: 'Everyone is present by default — tap only the absent players. 30 seconds.' },
  rating: { title: 'This month\'s 6-skill rating is pending', hint: '6 taps per player — the full batch takes about 5 minutes. The parent report is made automatically.' },
  done: { title: 'Today\'s work is done', hint: 'Attendance and rating are done. The stage report is ready to send to parents.' },
};
