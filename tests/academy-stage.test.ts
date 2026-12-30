import assert from 'node:assert/strict';
import {
  buildMonthlyRating, buildStageReport, calculateStage, monthKey,
  monthlyRatingDue, playerRatingHistory, ratingAverage,
  selectCoreSixSkills, stageReportShareText,
} from '../utils/academyStage.ts';
import { academyNextStep } from '../utils/academyRoutine.ts';
import { SPORT_TEMPLATES } from '../services/academyService.ts';

// Core 6 from every existing sport template: exactly 6, unique, balanced
for (const template of Object.values(SPORT_TEMPLATES)) {
  const six = selectCoreSixSkills(template.skills);
  assert.equal(six.length, 6, `${template.id} core six count`);
  assert.equal(new Set(six.map((s) => s.id)).size, 6, `${template.id} unique`);
  assert.ok(six.every((s) => s.isCore), `${template.id} all core`);
  const categories = new Set(six.map((s) => s.category));
  assert.ok(categories.has('technical'), `${template.id} technical`);
  assert.ok(categories.has('tactical'), `${template.id} tactical`);
  assert.ok(categories.has('physical'), `${template.id} physical`);
  assert.ok(categories.has('gameBehaviour'), `${template.id} behaviour`);
}
// Cricket spaced technical picks cover batting + bowling subdomains
const cricketSix = selectCoreSixSkills(SPORT_TEMPLATES.cricket.skills);
assert.ok(cricketSix.some((s) => /bat/i.test(s.name)), 'cricket batting covered');
assert.ok(cricketSix.some((s) => /bowl/i.test(s.name)), 'cricket bowling covered');

// Small / empty templates fall back gracefully, never invent skills
assert.equal(selectCoreSixSkills([]).length, 0);
assert.equal(selectCoreSixSkills([
  { id: 'a', name: 'A', category: 'technical' },
  { id: 'b', name: 'B', category: 'physical' },
]).length, 2);

// Rating average + deterministic monthly record (correction overwrites)
assert.equal(ratingAverage([{ score: 2 }, { score: 3 }, { score: 4 }]), 3);
assert.equal(ratingAverage([]), 0);
const skills = (scores: number[]) => scores.map((score, i) => ({
  skillId: `s${i + 1}`, skillName: `Skill ${i + 1}`,
  category: 'technical', score,
}));
const baseline = buildMonthlyRating({
  playerId: 'p1', playerName: 'Aarav', batchName: 'Morning',
  sport: 'football', month: '2026-12', skills: skills([1, 2, 2, 3, 2, 2]),
  now: '2026-12-29T00:00:00.000Z',
});
assert.equal(baseline.id, 'rating_2026-12_p1');
assert.equal(baseline.average, 2);
const corrected = buildMonthlyRating({
  playerId: 'p1', playerName: 'Aarav', batchName: 'Morning',
  sport: 'football', month: '2026-12', skills: skills([2, 2, 2, 3, 2, 2]),
  now: '2026-12-30T00:00:00.000Z', existing: baseline,
});
assert.equal(corrected.createdAt, baseline.createdAt);
assert.equal(corrected.updatedAt, '2026-12-30T00:00:00.000Z');

// Stage engine: skill-led, attendance helps but cannot carry a beginner
const beginner = calculateStage({ average: 1, attendancePercent: 100 });
assert.equal(beginner.stage.name, 'Movement Foundation');
assert.equal(beginner.level.name, 'Confident'); // regular aana counts within stage
const developing = calculateStage({ average: 2, attendancePercent: 80 });
assert.equal(developing.stage.name, 'Learning Skills');
const training = calculateStage({ average: 3, attendancePercent: 80 });
assert.equal(training.stage.name, 'Understanding Training');
const competition = calculateStage({ average: 4, attendancePercent: 80 });
assert.equal(competition.stage.name, 'Competition Ready');
const active = calculateStage({ average: 5, attendancePercent: 90 });
assert.equal(active.stage.name, 'Active for Life');
assert.equal(active.level.name, 'Confident');
// Poor attendance lowers level even with top skills
const irregular = calculateStage({ average: 5, attendancePercent: 0 });
assert.ok(irregular.readiness < active.readiness);
// No attendance recorded: rating-only, honestly flagged, never guessed
const noAttendance = calculateStage({ average: 3, attendancePercent: null });
assert.equal(noAttendance.attendanceRecorded, false);
assert.equal(noAttendance.attendancePercent, null);
assert.equal(noAttendance.readiness, 50);

// Baseline is earliest rating automatically; progress vs own baseline
const latest = buildMonthlyRating({
  playerId: 'p1', playerName: 'Aarav', batchName: 'Morning',
  sport: 'football', month: '2027-01', skills: skills([3, 3, 2, 4, 3, 3]),
  now: '2027-01-29T00:00:00.000Z',
});
const history = playerRatingHistory([latest, baseline], 'p1');
assert.equal(history.baseline?.month, '2026-12');
assert.equal(history.latest?.month, '2027-01');
assert.equal(history.isBaselineOnly, false);
assert.equal(playerRatingHistory([baseline], 'p1').isBaselineOnly, true);
assert.equal(playerRatingHistory([baseline], 'ghost').baseline, null);

const report = buildStageReport({
  playerId: 'p1', playerName: 'Aarav', batchName: 'Morning',
  sport: 'football', ratings: [baseline, latest], attendancePercent: 85,
});
assert.equal(report.baselineAverage, 2);
assert.equal(report.latestAverage, 3);
assert.equal(report.averageDelta, 1);
assert.equal(report.improvedSkills, 5);
assert.equal(report.rows.length, 6);
assert.equal(report.rows[0].delta, 2);
assert.equal(report.nextFocus?.skillName, 'Skill 3'); // weakest latest skill
assert.match(report.disclaimer, /talent prediction/);
assert.match(report.disclaimer, /not ranked/);

// Baseline-only report: no fake progress delta
const baselineReport = buildStageReport({
  playerId: 'p1', playerName: 'Aarav', batchName: 'Morning',
  sport: 'football', ratings: [baseline], attendancePercent: null,
});
assert.equal(baselineReport.isBaselineOnly, true);
assert.equal(baselineReport.averageDelta, null);
assert.equal(baselineReport.rows[0].delta, null);
assert.match(stageReportShareText(baselineReport), /Baseline rating/);
assert.match(stageReportShareText(baselineReport), /Attendance: not recorded yet/);

// No rating yet: honest empty report, no invented stage
const emptyReport = buildStageReport({
  playerId: 'p9', playerName: 'Meera', batchName: 'Morning',
  sport: 'football', ratings: [baseline], attendancePercent: 90,
});
assert.equal(emptyReport.stage, null);
assert.match(stageReportShareText(emptyReport), /Skill rating is not done yet/);

// WhatsApp share text: English, baseline -> now, disclaimer, no ranking
const share = stageReportShareText(report);
assert.match(share, /Aarav — Progress Report/);
assert.match(share, /Baseline 2\/5/);
assert.match(share, /Now 3\/5/);
assert.match(share, /Attendance: 85%/);
assert.match(share, /Next focus: Skill 3/);
assert.match(share, /Powered by SmartPE India/);

// Monthly due logic for academy home next step
assert.equal(monthKey('2026-12-29'), '2026-12');
const dueNone = monthlyRatingDue({
  ratings: [], playerIds: ['p1', 'p2'], month: '2026-12',
});
assert.deepEqual(
  [dueNone.due, dueNone.ratedCount, dueNone.baselinePending],
  [true, 0, true],
);
const duePartial = monthlyRatingDue({
  ratings: [baseline], playerIds: ['p1', 'p2'], month: '2026-12',
});
assert.deepEqual(
  [duePartial.due, duePartial.ratedCount, duePartial.baselinePending],
  [true, 1, false],
);
const dueDone = monthlyRatingDue({
  ratings: [baseline], playerIds: ['p1'], month: '2026-12',
});
assert.equal(dueDone.due, false);
assert.equal(monthlyRatingDue({
  ratings: [], playerIds: [], month: '2026-12',
}).due, false);

// Home next step: attendance first, then monthly rating, then done
const ready = {
  profile: true, batch: true, players: true, attendanceToday: true,
};
assert.equal(academyNextStep({ ...ready, ratingThisMonth: false }), 'rating');
assert.equal(academyNextStep({ ...ready, ratingThisMonth: true }), 'done');
assert.equal(
  academyNextStep({ ...ready, attendanceToday: false, ratingThisMonth: false }),
  'attendance',
);
assert.equal(academyNextStep(ready), 'done'); // older callers unaffected

console.log('academy-stage: all assertions passed');
