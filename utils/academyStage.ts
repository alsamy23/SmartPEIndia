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
  /** Coach tap rating, 1 (seekh raha hai) to 5 (bahut badhiya). */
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
  1: 'Seekh raha hai',
  2: 'Thoda aa raha hai',
  3: 'Theek ho raha hai',
  4: 'Achha hai',
  5: 'Bahut badhiya',
};

export const STAGE_DISCLAIMER =
  'Ye stage sirf coaching guidance hai — talent prediction ya medical advice nahi. ' +
  'Progress bachche ke apne baseline se hai, doosre bachcho se ranking nahi.';

export interface AcademyStage {
  index: number; // 1..5
  name: string;
  parentMeaning: string;
  focus: string;
}

export const ACADEMY_STAGES: AcademyStage[] = [
  {
    index: 1,
    name: 'Khel-Kood Foundation',
    parentMeaning: 'Movement seekh raha hai — bhaagna, koodna, balance.',
    focus: 'Agility, balance, coordination, speed aur fun games.',
  },
  {
    index: 2,
    name: 'Skill Seekhna',
    parentMeaning: 'Sport ki basic skill pakki ho rahi hai.',
    focus: 'Core technique aur chhote-sided games.',
  },
  {
    index: 3,
    name: 'Training Samajhna',
    parentMeaning: 'Training ka discipline aur fitness badh raha hai.',
    focus: 'Fitness base, tactical basics aur regular practice habit.',
  },
  {
    index: 4,
    name: 'Competition Ready',
    parentMeaning: 'Match pressure mein perform karna seekh raha hai.',
    focus: 'Match intelligence, role samajhna aur pressure mein decision.',
  },
  {
    index: 5,
    name: 'Active for Life',
    parentMeaning: 'Fitness habit ban gayi hai.',
    focus: 'Lifelong activity, recreational play aur healthy routine.',
  },
];

export const STAGE_LEVELS = [
  { index: 1, name: 'Shuruaat', english: 'Beginning' },
  { index: 2, name: 'Badh raha hai', english: 'Developing' },
  { index: 3, name: 'Pakka', english: 'Confident' },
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
 * Skill carries 85% weight, attendance 15% — regular aana matters, but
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
  { match: /pass/i, tip: 'Ghar/ground par wall passing ya partner ke saath 10 minute passing practice.' },
  { match: /dribbl|ball control|first touch/i, tip: 'Cones/bottles ke beech slow dribble, dono pairon se, roz 10 minute.' },
  { match: /shoot|smash|strike/i, tip: 'Target par slow, sahi technique se practice — power baad mein.' },
  { match: /bat|bowl|field/i, tip: 'Shadow practice aur soft-ball se technique repeat karo, coach ki cue yaad rakho.' },
  { match: /serve/i, tip: 'Roz 20 slow serves sahi toss/grip ke saath, target box mein.' },
  { match: /footwork|agility|speed|sprint|movement/i, tip: 'Chhote ladder/cone drills aur skipping, hafte mein 3 din.' },
  { match: /stamina|fitness|endurance|strength|core/i, tip: 'Roz 15-20 minute active play, skipping ya halki running.' },
  { match: /decision|awareness|position|tactical|reading|game/i, tip: 'Match dekhte waqt coach se poochho — is situation mein sahi decision kya tha?' },
  { match: /discipline|listening|team|respect|composure|focus/i, tip: 'Practice mein coach ki baat dhyaan se sunna aur team-mates ko encourage karna.' },
];

export function focusTip(skillName: string): string {
  return FOCUS_TIPS.find((t) => t.match.test(skillName))?.tip
    || 'Coach ki batayi drill hafte mein 3 din, 10-15 minute repeat karo.';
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

/** Hinglish WhatsApp share text for one player's stage report. */
export function stageReportShareText(report: StageReportData): string {
  const lines: string[] = [
    `🏃 ${report.playerName} — Progress Report (SmartPE India)`,
    `Batch: ${report.batchName}`,
  ];
  if (!report.stage || report.latestAverage === null) {
    lines.push('Abhi skill rating nahi hui hai. Pehli rating baseline hogi.');
    return lines.join('\n');
  }
  lines.push(
    `Stage: ${report.stage.stage.name} · Level: ${report.stage.level.name} (${report.stage.level.english})`,
    report.stage.stage.parentMeaning,
  );
  if (report.isBaselineOnly) {
    lines.push(
      `Baseline rating (${monthLabel(report.baselineMonth || '')}): ${report.latestAverage}/5. ` +
      'Agli rating mein is baseline se progress dikhega.',
    );
  } else if (report.averageDelta !== null) {
    const arrow = report.averageDelta > 0 ? '📈' : report.averageDelta < 0 ? '📉' : '➡️';
    lines.push(
      `${arrow} Baseline ${report.baselineAverage}/5 (${monthLabel(report.baselineMonth || '')}) ` +
      `→ Ab ${report.latestAverage}/5 (${monthLabel(report.latestMonth || '')})`,
    );
    if (report.improvedSkills > 0) {
      lines.push(`${report.improvedSkills} skill mein improvement hua hai. 👏`);
    }
  }
  lines.push(
    report.attendancePercent !== null
      ? `Attendance: ${report.attendancePercent}%`
      : 'Attendance: abhi record nahi hai.',
  );
  if (report.nextFocus) {
    lines.push(`Agla focus: ${report.nextFocus.skillName}. ${report.nextFocus.tip}`);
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
