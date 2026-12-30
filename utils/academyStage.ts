/**
 * Academy 6-skill monthly rating + developmental stage logic.
 *
 * Pure and unit-testable (no Firebase / DOM). Owner direction
 * (2026-12-29): small coaches tap 6 skills once a month; SmartPE turns
 * that into a parent-friendly stage report. Progress is always against
 * the child's own baseline — never a ranking against other children.
 * Stages are coaching guidance, not talent prediction or medical advice.
 * Text records only; no DOB, medical details, photos, or video.
 */

export type AcademySkillCategory =
  | 'technical' | 'tactical' | 'physical' | 'gameBehaviour' | string;

export interface AcademyTemplateSkill {
  id: string;
  name: string;
  category: AcademySkillCategory;
  isCore?: boolean;
}

export interface AcademySkillRating {
  skillId: string;
  skillName: string;
  category: string;
  /** Coach tap rating, 1 (learning) to 5 (excellent). */
  score: number;
}

export interface AcademyMonthlyRating {
  /** Deterministic: one record per player per month (correction-safe). */
  id: string;
  playerId: string;
  playerName: string;
  batchName: string;
  sport: string;
  /** YYYY-MM */
  month: string;
  skills: AcademySkillRating[];
  average: number;
  createdAt: string;
  updatedAt: string;
}

export const RATING_LEVEL_WORDS: Record<number, string> = {
  1: 'Learning',
  2: 'Getting there',
  3: 'Improving',
  4: 'Good',
  5: 'Excellent',
};

export const STAGE_DISCLAIMER =
  'This stage is only coaching guidance — not talent prediction or medical advice. ' +
  'Progress is measured from the child\'s own baseline, not ranked against other children.';

export interface AcademyStage {
  index: number; // 1..5
  name: string;
  parentMeaning: string;
  focus: string;
}

export const ACADEMY_STAGES: AcademyStage[] = [
  {
    index: 1,
    name: 'Movement Foundation',
    parentMeaning: 'Learning movement — running, jumping and balance.',
    focus: 'Agility, balance, coordination, speed and fun games.',
  },
  {
    index: 2,
    name: 'Learning Skills',
    parentMeaning: 'The basic skills of the sport are becoming strong.',
    focus: 'Core technique and small-sided games.',
  },
  {
    index: 3,
    name: 'Understanding Training',
    parentMeaning: 'Training discipline and fitness are improving.',
    focus: 'Fitness base, tactical basics and a regular practice habit.',
  },
  {
    index: 4,
    name: 'Competition Ready',
    parentMeaning: 'Learning to perform under match pressure.',
    focus: 'Match intelligence, understanding the role and decisions under pressure.',
  },
  {
    index: 5,
    name: 'Active for Life',
    parentMeaning: 'Fitness has become a habit.',
    focus: 'Lifelong activity, recreational play and a healthy routine.',
  },
];

export const STAGE_LEVELS = [
  { index: 1, name: 'Beginning', english: 'Beginning' },
  { index: 2, name: 'Developing', english: 'Developing' },
  { index: 3, name: 'Confident', english: 'Confident' },
] as const;

/**
 * Choose the core 6 from an existing sport template: 3 technical skills
 * spaced across the core list (so e.g. cricket covers batting, bowling,
 * fielding rather than three batting skills), then one tactical, one
 * physical, and one game-behaviour skill. Falls back gracefully when a
 * template is smaller or categories are missing.
 */
export function selectCoreSixSkills<T extends AcademyTemplateSkill>(
  skills: T[],
): T[] {
  if (!skills.length) return [];
  const core = skills.filter((s) => s.isCore);
  const pool = core.length >= 6 ? core : skills;
  const picked: T[] = [];
  const take = (skill: T | undefined) => {
    if (skill && !picked.some((p) => p.id === skill.id) && picked.length < 6) {
      picked.push(skill);
    }
  };

  const technical = pool.filter((s) => s.category === 'technical');
  if (technical.length) {
    // Spaced picks across the technical list for subdomain coverage.
    const positions = [0, Math.floor(technical.length / 2), technical.length - 1];
    for (const pos of positions) take(technical[pos]);
  }
  for (const category of ['tactical', 'physical', 'gameBehaviour']) {
    take(pool.find((s) => s.category === category));
  }
  // Fill any gaps from the core pool, then from the full template.
  for (const skill of pool) take(skill);
  for (const skill of skills) take(skill);
  return picked.slice(0, 6);
}

export function ratingAverage(skills: Array<{ score: number }>): number {
  const valid = skills
    .map((s) => s.score)
    .filter((n) => Number.isFinite(n) && n >= 1 && n <= 5);
  if (!valid.length) return 0;
  return Math.round((valid.reduce((a, b) => a + b, 0) / valid.length) * 100) / 100;
}

export function monthlyRatingId(playerId: string, month: string): string {
  return `rating_${month}_${playerId}`;
}

export function buildMonthlyRating(input: {
  playerId: string;
  playerName: string;
  batchName: string;
  sport: string;
  month: string;
  skills: AcademySkillRating[];
  now?: string;
  existing?: AcademyMonthlyRating | null;
}): AcademyMonthlyRating {
  const now = input.now || new Date().toISOString();
  const skills = input.skills.map((s) => ({
    ...s,
    score: Math.max(1, Math.min(5, Math.round(s.score))),
  }));
  return {
    id: monthlyRatingId(input.playerId, input.month),
    playerId: input.playerId,
    playerName: input.playerName,
    batchName: input.batchName,
    sport: input.sport,
    month: input.month,
    skills,
    average: ratingAverage(skills),
    createdAt: input.existing?.createdAt || now,
    updatedAt: now,
  };
}

/** YYYY-MM for a YYYY-MM-DD date (or today). */
export function monthKey(dateStr?: string): string {
  const d = dateStr && /^\d{4}-\d{2}/.test(dateStr)
    ? dateStr.slice(0, 7)
    : new Date().toISOString().slice(0, 7);
  return d;
}

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return m >= 1 && m <= 12 ? `${names[m - 1]} ${y}` : month;
}

export interface StageResult {
  stage: AcademyStage;
  level: (typeof STAGE_LEVELS)[number];
  /** 0-100 readiness used for stage/level placement. */
  readiness: number;
  average: number;
  attendancePercent: number | null;
  attendanceRecorded: boolean;
}

/**
 * Stage from rating average + attendance consistency.
 * Skill carries 85% weight, attendance 15% — regular attendance matters, but
 * attendance alone can never push a beginner into a high stage. When
 * attendance is not recorded, stage uses rating only and says so.
 */
export function calculateStage(input: {
  average: number;
  attendancePercent?: number | null;
}): StageResult {
  const average = Math.max(1, Math.min(5, input.average || 1));
  const skillPercent = ((average - 1) / 4) * 100;
  const attendanceRecorded =
    input.attendancePercent !== null && input.attendancePercent !== undefined &&
    Number.isFinite(input.attendancePercent);
  const attendancePercent = attendanceRecorded
    ? Math.max(0, Math.min(100, input.attendancePercent as number))
    : null;
  const readiness = attendanceRecorded
    ? Math.round((skillPercent * 0.85 + (attendancePercent as number) * 0.15) * 10) / 10
    : Math.round(skillPercent * 10) / 10;

  const stageIndex = Math.min(5, Math.floor(readiness / 20) + 1);
  const withinStage = readiness - (stageIndex - 1) * 20; // 0..20
  const levelIndex = withinStage < 20 / 3 ? 1 : withinStage < 40 / 3 ? 2 : 3;

  return {
    stage: ACADEMY_STAGES[stageIndex - 1],
    level: STAGE_LEVELS[levelIndex - 1],
    readiness,
    average,
    attendancePercent,
    attendanceRecorded,
  };
}

export interface PlayerRatingHistory {
  /** Earliest rating — labelled Baseline automatically. */
  baseline: AcademyMonthlyRating | null;
  latest: AcademyMonthlyRating | null;
  all: AcademyMonthlyRating[];
  isBaselineOnly: boolean;
}

export function playerRatingHistory(
  ratings: AcademyMonthlyRating[],
  playerId: string,
): PlayerRatingHistory {
  const all = ratings
    .filter((r) => r.playerId === playerId)
    .sort((a, b) => a.month.localeCompare(b.month) || a.createdAt.localeCompare(b.createdAt));
  return {
    baseline: all[0] || null,
    latest: all[all.length - 1] || null,
    all,
    isBaselineOnly: all.length === 1,
  };
}

export interface SkillProgressRow {
  skillId: string;
  skillName: string;
  baselineScore: number | null;
  latestScore: number | null;
  delta: number | null;
}

export interface StageReportData {
  playerId: string;
  playerName: string;
  batchName: string;
  sport: string;
  baselineMonth: string | null;
  latestMonth: string | null;
  isBaselineOnly: boolean;
  rows: SkillProgressRow[];
  baselineAverage: number | null;
  latestAverage: number | null;
  averageDelta: number | null;
  improvedSkills: number;
  attendancePercent: number | null;
  stage: StageResult | null;
  nextFocus: { skillName: string; score: number; tip: string } | null;
  disclaimer: string;
}

const FOCUS_TIPS: Array<{ match: RegExp; tip: string }> = [
  { match: /pass/i, tip: '10 minutes of wall passing at home or on the ground, or passing practice with a partner.' },
  { match: /dribbl|ball control|first touch/i, tip: 'Slow dribbling between cones or bottles, with both feet, 10 minutes daily.' },
  { match: /shoot|smash|strike/i, tip: 'Practise slowly at a target with correct technique — power comes later.' },
  { match: /bat|bowl|field/i, tip: 'Repeat the technique with shadow practice and a soft ball, and remember the coach\'s cue.' },
  { match: /serve/i, tip: '20 slow serves daily with the correct toss and grip, into the target box.' },
  { match: /footwork|agility|speed|sprint|movement/i, tip: 'Short ladder and cone drills and skipping, 3 days a week.' },
  { match: /stamina|fitness|endurance|strength|core/i, tip: '15-20 minutes of active play, skipping or light running daily.' },
  { match: /decision|awareness|position|tactical|reading|game/i, tip: 'While watching a match, ask the coach — what was the right decision in this situation?' },
  { match: /discipline|listening|team|respect|composure|focus/i, tip: 'Listen carefully to the coach in practice and encourage team-mates.' },
];

export function focusTip(skillName: string): string {
  return FOCUS_TIPS.find((t) => t.match.test(skillName))?.tip
    || 'Repeat the drill given by the coach for 10-15 minutes, 3 days a week.';
}

export function buildStageReport(input: {
  playerId: string;
  playerName: string;
  batchName: string;
  sport: string;
  ratings: AcademyMonthlyRating[];
  attendancePercent?: number | null;
}): StageReportData {
  const history = playerRatingHistory(input.ratings, input.playerId);
  const { baseline, latest } = history;
  const attendancePercent =
    input.attendancePercent === undefined ? null : input.attendancePercent;

  const skillIds: string[] = [];
  for (const r of [baseline, latest]) {
    r?.skills.forEach((s) => { if (!skillIds.includes(s.skillId)) skillIds.push(s.skillId); });
  }
  const rows: SkillProgressRow[] = skillIds.map((skillId) => {
    const b = baseline?.skills.find((s) => s.skillId === skillId);
    const l = latest?.skills.find((s) => s.skillId === skillId);
    return {
      skillId,
      skillName: l?.skillName || b?.skillName || skillId,
      baselineScore: b ? b.score : null,
      latestScore: l ? l.score : null,
      delta: b && l && baseline !== latest ? l.score - b.score : null,
    };
  });

  const latestAverage = latest ? latest.average : null;
  const baselineAverage = baseline ? baseline.average : null;
  const averageDelta = baseline && latest && baseline !== latest
    ? Math.round((latest.average - baseline.average) * 100) / 100
    : null;

  let nextFocus: StageReportData['nextFocus'] = null;
  if (latest?.skills.length) {
    const weakest = [...latest.skills].sort((a, b) => a.score - b.score)[0];
    nextFocus = {
      skillName: weakest.skillName,
      score: weakest.score,
      tip: focusTip(weakest.skillName),
    };
  }

  return {
    playerId: input.playerId,
    playerName: input.playerName,
    batchName: input.batchName,
    sport: input.sport,
    baselineMonth: baseline?.month || null,
    latestMonth: latest?.month || null,
    isBaselineOnly: history.isBaselineOnly,
    rows,
    baselineAverage,
    latestAverage,
    averageDelta,
    improvedSkills: rows.filter((r) => (r.delta || 0) > 0).length,
    attendancePercent,
    stage: latestAverage !== null
      ? calculateStage({ average: latestAverage, attendancePercent })
      : null,
    nextFocus,
    disclaimer: STAGE_DISCLAIMER,
  };
}

/** English WhatsApp share text for one player's stage report. */
export function stageReportShareText(report: StageReportData): string {
  const lines: string[] = [
    `🏃 ${report.playerName} — Progress Report (SmartPE India)`,
    `Batch: ${report.batchName}`,
  ];
  if (!report.stage || report.latestAverage === null) {
    lines.push('Skill rating is not done yet. The first rating will be the baseline.');
    return lines.join('\n');
  }
  lines.push(
    `Stage: ${report.stage.stage.name} · Level: ${report.stage.level.name}`,
    report.stage.stage.parentMeaning,
  );
  if (report.isBaselineOnly) {
    lines.push(
      `Baseline rating (${monthLabel(report.baselineMonth || '')}): ${report.latestAverage}/5. ` +
      'Progress from this baseline will show in the next rating.',
    );
  } else if (report.averageDelta !== null) {
    const arrow = report.averageDelta > 0 ? '📈' : report.averageDelta < 0 ? '📉' : '➡️';
    lines.push(
      `${arrow} Baseline ${report.baselineAverage}/5 (${monthLabel(report.baselineMonth || '')}) ` +
      `→ Now ${report.latestAverage}/5 (${monthLabel(report.latestMonth || '')})`,
    );
    if (report.improvedSkills > 0) {
      lines.push(`${report.improvedSkills} skill${report.improvedSkills === 1 ? '' : 's'} improved. 👏`);
    }
  }
  lines.push(
    report.attendancePercent !== null
      ? `Attendance: ${report.attendancePercent}%`
      : 'Attendance: not recorded yet.',
  );
  if (report.nextFocus) {
    lines.push(`Next focus: ${report.nextFocus.skillName}. ${report.nextFocus.tip}`);
  }
  lines.push('', report.disclaimer, 'Powered by SmartPE India · smartpeindia.app');
  return lines.join('\n');
}

export interface MonthlyRatingDue {
  due: boolean;
  month: string;
  ratedCount: number;
  totalPlayers: number;
  /** True when nobody in scope has ever been rated (baseline pending). */
  baselinePending: boolean;
}

/** Is this month's rating still due for the given players? */
export function monthlyRatingDue(input: {
  ratings: AcademyMonthlyRating[];
  playerIds: string[];
  month: string;
}): MonthlyRatingDue {
  const ids = new Set(input.playerIds);
  const ratedThisMonth = new Set(
    input.ratings
      .filter((r) => r.month === input.month && ids.has(r.playerId))
      .map((r) => r.playerId),
  );
  const everRated = input.ratings.some((r) => ids.has(r.playerId));
  return {
    due: input.playerIds.length > 0 && ratedThisMonth.size < input.playerIds.length,
    month: input.month,
    ratedCount: ratedThisMonth.size,
    totalPlayers: input.playerIds.length,
    baselinePending: input.playerIds.length > 0 && !everRated,
  };
}
