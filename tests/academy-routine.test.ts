import assert from 'node:assert/strict';
import {
  academyChecklist, academyNextStep, batchAttendancePercent,
  buildAttendanceSession, planPastePlayers, playerAttendanceStats,
  sessionPercent,
} from '../utils/academyRoutine.ts';

// Paste names: numbering tolerated, duplicates in batch skipped, rolls continue
const plan = planPastePlayers({
  text: '1. Aarav Sharma\nMeera Patel\n2) Kabir Singh\nAarav Sharma\n\nRiya Verma',
  existingNames: ['Meera Patel'],
  existingRolls: [1, 2, 5],
});
assert.deepEqual(plan.toAdd, [
  { name: 'Aarav Sharma', rollNo: 6 },
  { name: 'Kabir Singh', rollNo: 7 },
  { name: 'Riya Verma', rollNo: 8 },
]);
assert.deepEqual(plan.skippedDuplicates, ['Meera Patel']);

// Attendance: all-present default, absent tap only
const s1 = buildAttendanceSession({
  batchName: 'Morning Batch', date: '2026-12-29',
  playerIds: ['a', 'b', 'c', 'd'], absentIds: ['c'],
  now: '2026-12-29T02:00:00.000Z',
});
assert.deepEqual(s1.presentIds, ['a', 'b', 'd']);
assert.equal(s1.total, 4);
assert.equal(sessionPercent(s1), 75);
assert.equal(s1.id, 'att_2026-12-29_morning-batch');

// Unknown absent id never corrupts the register
const s2 = buildAttendanceSession({
  batchName: 'Morning Batch', date: '2026-12-30',
  playerIds: ['a', 'b'], absentIds: ['ghost'],
});
assert.deepEqual(s2.absentIds, []);
assert.equal(sessionPercent(s2), 100);

// Empty register: percent is null, never a guessed number
assert.equal(sessionPercent(buildAttendanceSession({
  batchName: 'X', date: '2026-12-29', playerIds: [], absentIds: [],
})), null);

// Player + batch percentages across sessions
const stats = playerAttendanceStats([s1, s2]);
assert.equal(stats.get('a')?.percent, 100);
assert.equal(stats.get('c')?.percent, 0);
assert.equal(batchAttendancePercent([s1, s2], 'Morning Batch'), 83);
assert.equal(batchAttendancePercent([s1], 'Other Batch'), null);

// Checklist / next step routine order
const empty = academyChecklist({
  hasProfile: false, batchCount: 0, playerCount: 0, sessions: [], today: '2026-12-29',
});
assert.equal(academyNextStep(empty), 'profile');
assert.equal(academyNextStep({ ...empty, profile: true }), 'batch');
assert.equal(academyNextStep({ ...empty, profile: true, batch: true }), 'players');
assert.equal(academyNextStep({ ...empty, profile: true, batch: true, players: true }), 'attendance');
assert.equal(academyNextStep({
  profile: true, batch: true, players: true, attendanceToday: true,
}), 'done');
const withToday = academyChecklist({
  hasProfile: true, batchCount: 1, playerCount: 4, sessions: [s1], today: '2026-12-29',
});
assert.equal(withToday.attendanceToday, true);

console.log('academy-routine: all assertions passed');
