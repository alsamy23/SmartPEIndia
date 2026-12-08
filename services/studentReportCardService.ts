import type { PlayerProfileData } from './academyService.ts';
import type { StoredSkillAssessmentRecord } from './localAcademyStore.ts';
import type { SkillTrajectoryClassification } from './coachingAiService.ts';
import {
  loadSavedAssessmentsFromLocal,
  type SAIAssessmentAuditPayload,
} from './saiBenchmarkEngine.ts';
import type { FitnessResult } from '../types.ts';

export interface ReportCardDeltaItem {
  id: string;
  category: 'fitness' | 'sport_skill';
  title: string;
  unit: string;
  lowerIsBetter: boolean;
  baselineValue: number;
  baselineDate: string;
  latestValue: number;
  latestDate: string;
  deltaValue: number;
  deltaPercent: number;
  improved: boolean;
  sessionCount: number;
  latestFormScore?: number;
  latestLevelLabel?: string;
  latestPercentile?: number;
  latestAssessmentId?: string;
  hasLocalClip?: boolean;
}

export interface FourPillarSummary {
  fitnessAiScore: number;
  skillTestAiScore: number;
  formScore: number;
  coachRubricScore: number;
  overallCompositeScore: number;
}

export interface StudentReportCardData {
  player: PlayerProfileData;
  trajectoryStatus: SkillTrajectoryClassification;
  physicalFitnessTests: ReportCardDeltaItem[];
  sportSkillTests: ReportCardDeltaItem[];
  fourPillars: FourPillarSummary;
  baselineToLatestOverallDelta: number;
  nextTargetBenchmark: string;
  nextTargetHorizon: string;
  recommendedDrill: string;
  parentReportNote: string;
  personalDeltaSummary: string;
  technicalDiagnosis: string;
  totalSessions: number;
  generatedAt: string;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function normalizeName(name?: string): string {
  return (name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function canonicalFitnessTestKey(rawKey: string): string {
  const k = rawKey.trim().toLowerCase();
  if (k === 'sprint_50m' || k === 'dash_50m' || k === '50m dash' || k === '50m sprint') return 'dash_50m';
  if (k === 'sit_reach' || k === 'sit_reach_bmi') return 'sit_reach_bmi';
  if (k.includes('push')) return 'pushups';
  if (k.includes('curl') || k.includes('sit-up')) return 'curl_ups';
  if (k.includes('flamingo')) return 'flamingo';
  if (k.includes('plate')) return 'plate_tapping';
  if (k.includes('600m')) return 'run_600m';
  return k;
}

function isFitnessLowerBetter(testKey: string): boolean {
  return ['dash_50m', 'run_600m', 'flamingo', 'plate_tapping'].includes(testKey);
}

function parseNumericScore(raw: string | number | undefined): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Support min:sec like 2:15
  if (/^\d+:\d{1,2}$/.test(trimmed)) {
    const [m, s] = trimmed.split(':').map(Number);
    return m * 60 + s;
  }
  // Ignore weight/height slash strings
  if (trimmed.includes('/')) {
    const parts = trimmed.split('/').map(Number);
    if (parts.length === 2 && parts[0] > 0 && parts[1] > 50) {
      const hM = parts[1] / 100;
      return Number((parts[0] / (hM * hM)).toFixed(1));
    }
  }
  const parsed = parseFloat(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function computeSportTestDeltaSummary(
  assessments: StoredSkillAssessmentRecord[]
): ReportCardDeltaItem[] {
  const sorted = [...assessments].sort(
    (a, b) =>
      new Date(a.assessmentDate || a.createdAt).getTime() -
      new Date(b.assessmentDate || b.createdAt).getTime()
  );

  const grouped = new Map<string, StoredSkillAssessmentRecord[]>();
  for (const item of sorted) {
    const key = (
      item.testId ||
      item.standardizedSkillTest?.testName ||
      item.testName ||
      item.assessmentType ||
      'skill_overall'
    )
      .toLowerCase()
      .trim();
    const list = grouped.get(key) || [];
    list.push(item);
    grouped.set(key, list);
  }

  const results: ReportCardDeltaItem[] = [];
  grouped.forEach((entries, key) => {
    const first = entries[0];
    const latest = entries[entries.length - 1];
    const firstScore = first.standardizedSkillTest?.score ?? first.score ?? first.overallScore;
    const latestScore = latest.standardizedSkillTest?.score ?? latest.score ?? latest.overallScore;
    const lowerIsBetter = Boolean(
      latest.standardizedSkillTest?.lowerIsBetter ??
        latest.lowerIsBetter ??
        first.standardizedSkillTest?.lowerIsBetter ??
        first.lowerIsBetter
    );
    const unit =
      latest.standardizedSkillTest?.unit ||
      latest.unit ||
      first.standardizedSkillTest?.unit ||
      first.unit ||
      '/100';
    const title =
      latest.standardizedSkillTest?.testName ||
      latest.testName ||
      latest.assessmentType ||
      'Skill Assessment';

    const rawDiff = Number((latestScore - firstScore).toFixed(2));
    const improvementShift = lowerIsBetter ? firstScore - latestScore : latestScore - firstScore;
    const deltaPercent =
      entries.length >= 2 && Math.abs(firstScore) > 0.0001
        ? Number(((improvementShift / Math.abs(firstScore)) * 100).toFixed(1))
        : 0;

    results.push({
      id: key,
      category: 'sport_skill',
      title,
      unit,
      lowerIsBetter,
      baselineValue: Number(firstScore.toFixed(2)),
      baselineDate: first.assessmentDate || first.createdAt.split('T')[0],
      latestValue: Number(latestScore.toFixed(2)),
      latestDate: latest.assessmentDate || latest.createdAt.split('T')[0],
      deltaValue: rawDiff,
      deltaPercent,
      improved: entries.length >= 2 ? improvementShift > 0 : true,
      sessionCount: entries.length,
      latestFormScore:
        latest.standardizedSkillTest?.mobileAiFormScore ?? latest.formScore ?? undefined,
      latestLevelLabel: latest.developmentLevel,
      latestAssessmentId: latest.id,
      hasLocalClip: Boolean(latest.hasLocalClip || latest.videoClipAssessmentId),
    });
  });

  return results;
}

export function computePhysicalFitnessSummary(
  studentName: string,
  studentId: string,
  saiAssessments: SAIAssessmentAuditPayload[],
  offlineFitnessResults: FitnessResult[] = []
): { items: ReportCardDeltaItem[]; fitnessAiScore: number | null } {
  const targetNormName = normalizeName(studentName);

  interface NormalizedFitnessEntry {
    testKey: string;
    title: string;
    unit: string;
    lowerIsBetter: boolean;
    value: number;
    date: string;
    percentile?: number;
    levelLabel?: string;
  }

  const entries: NormalizedFitnessEntry[] = [];

  for (const sai of saiAssessments) {
    const idMatch = Boolean(studentId && sai.studentId && sai.studentId === studentId);
    const nameMatch = Boolean(
      targetNormName && normalizeName(sai.studentName) === targetNormName
    );
    if (!idMatch && !nameMatch) continue;
    if (!Number.isFinite(sai.rawScore)) continue;

    const testKey = canonicalFitnessTestKey(sai.testType);
    entries.push({
      testKey,
      title: sai.testTitle || sai.testType,
      unit: sai.unit,
      lowerIsBetter: isFitnessLowerBetter(testKey),
      value: sai.rawScore,
      date: (sai.timestamp || '').split('T')[0] || 'Recorded',
      percentile: sai.percentile,
      levelLabel: `${sai.saiLevel} · ${sai.levelLabel}`,
    });
  }

  for (const res of offlineFitnessResults) {
    const idMatch = Boolean(studentId && res.studentId === studentId);
    if (!idMatch) continue;
    const val = parseNumericScore(res.value);
    if (val === null) continue;
    const testKey = canonicalFitnessTestKey(res.testId || res.testName);
    entries.push({
      testKey,
      title: res.testName || res.testId,
      unit: res.unit || '',
      lowerIsBetter: isFitnessLowerBetter(testKey),
      value: val,
      date: (res.date || '').split('T')[0] || res.term || 'Recorded',
      percentile: res.percentile,
      levelLabel: res.rating,
    });
  }

  const grouped = new Map<string, NormalizedFitnessEntry[]>();
  for (const e of entries) {
    const list = grouped.get(e.testKey) || [];
    list.push(e);
    grouped.set(e.testKey, list);
  }

  const items: ReportCardDeltaItem[] = [];
  const percentiles: number[] = [];

  grouped.forEach((list, testKey) => {
    const sorted = [...list].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    const first = sorted[0];
    const latest = sorted[sorted.length - 1];
    const rawDiff = Number((latest.value - first.value).toFixed(2));
    const improvementShift = latest.lowerIsBetter
      ? first.value - latest.value
      : latest.value - first.value;
    const deltaPercent =
      sorted.length >= 2 && Math.abs(first.value) > 0.0001
        ? Number(((improvementShift / Math.abs(first.value)) * 100).toFixed(1))
        : 0;

    if (typeof latest.percentile === 'number' && latest.percentile > 0) {
      percentiles.push(latest.percentile);
    }

    items.push({
      id: testKey,
      category: 'fitness',
      title: latest.title,
      unit: latest.unit,
      lowerIsBetter: latest.lowerIsBetter,
      baselineValue: Number(first.value.toFixed(2)),
      baselineDate: first.date,
      latestValue: Number(latest.value.toFixed(2)),
      latestDate: latest.date,
      deltaValue: rawDiff,
      deltaPercent,
      improved: sorted.length >= 2 ? improvementShift > 0 : true,
      sessionCount: sorted.length,
      latestLevelLabel: latest.levelLabel,
      latestPercentile: latest.percentile,
    });
  });

  const fitnessAiScore =
    percentiles.length > 0
      ? Math.round(percentiles.reduce((a, b) => a + b, 0) / percentiles.length)
      : items.length > 0
      ? 65
      : null;

  return { items, fitnessAiScore };
}

export function collectLocalPhysicalFitnessRecords(
  studentId: string,
  studentName: string
): { saiAssessments: SAIAssessmentAuditPayload[]; offlineFitnessResults: FitnessResult[] } {
  const saiAssessments = loadSavedAssessmentsFromLocal();
  const offlineFitnessResults: FitnessResult[] = [];

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (!key || !key.startsWith('smartpe_offline_results_')) continue;
        const raw = window.localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (
              item &&
              (item.studentId === studentId ||
                normalizeName(item.studentName) === normalizeName(studentName))
            ) {
              offlineFitnessResults.push(item as FitnessResult);
            }
          }
        }
      }
    }
  } catch {
    // Ignore localStorage parsing errors safely
  }

  return { saiAssessments, offlineFitnessResults };
}

export function buildStudentReportCardData(params: {
  player: PlayerProfileData;
  skillAssessments: StoredSkillAssessmentRecord[];
  saiAssessments?: SAIAssessmentAuditPayload[];
  offlineFitnessResults?: FitnessResult[];
}): StudentReportCardData {
  const { player, skillAssessments } = params;
  const saiList = params.saiAssessments || [];
  const offlineList = params.offlineFitnessResults || [];

  const sortedSkills = [...skillAssessments].sort(
    (a, b) =>
      new Date(a.assessmentDate || a.createdAt).getTime() -
      new Date(b.assessmentDate || b.createdAt).getTime()
  );

  const sportSkillTests = computeSportTestDeltaSummary(sortedSkills);
  const { items: physicalFitnessTests, fitnessAiScore: rawFitnessScore } =
    computePhysicalFitnessSummary(player.name, player.id, saiList, offlineList);

  const firstSkill = sortedSkills[0] || null;
  const latestSkill = sortedSkills[sortedSkills.length - 1] || null;

  // 4 Pillars Calculation (0–100 scale)
  const fitnessAiScore = clamp(
    Math.round(rawFitnessScore ?? latestSkill?.domainScores?.physical ?? 0),
    0,
    100
  );

  const skillTestAiScore = clamp(Math.round(latestSkill?.overallScore ?? 0), 0, 100);

  const recordedFormScores = sortedSkills
    .map((a) => a.standardizedSkillTest?.mobileAiFormScore ?? a.formScore)
    .filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
  const formScore = clamp(
    Math.round(
      recordedFormScores.length > 0
        ? recordedFormScores.reduce((acc, v) => acc + v, 0) / recordedFormScores.length
        : latestSkill?.domainScores?.technical ?? 0
    ),
    0,
    100
  );

  const rubricValues = latestSkill ? Object.values(latestSkill.skillRatings || {}) : [];
  const coachRubricScore = clamp(
    rubricValues.length > 0
      ? Math.round(
          (rubricValues.reduce((acc, v) => acc + v, 0) / rubricValues.length / 5) * 100
        )
      : latestSkill?.overallScore ?? 0,
    0,
    100
  );

  const activePillars = [fitnessAiScore, skillTestAiScore, formScore, coachRubricScore].filter(
    (v) => v > 0
  );
  const overallCompositeScore =
    activePillars.length > 0
      ? Math.round(activePillars.reduce((a, b) => a + b, 0) / activePillars.length)
      : 0;

  const evalBlock = latestSkill?.sportsScientistEvaluation;
  const allDeltas = [...sportSkillTests, ...physicalFitnessTests]
    .filter((d) => d.sessionCount >= 2)
    .map((d) => d.deltaPercent);
  const avgTestDelta =
    allDeltas.length > 0 ? allDeltas.reduce((a, b) => a + b, 0) / allDeltas.length : 0;

  let trajectoryStatus: SkillTrajectoryClassification = 'Steady Progress';
  if (evalBlock?.trajectoryStatus || evalBlock?.trajectory) {
    trajectoryStatus = evalBlock.trajectoryStatus || evalBlock.trajectory;
  } else if (allDeltas.length > 0) {
    if (avgTestDelta >= 10) trajectoryStatus = 'Significant Improvement';
    else if (avgTestDelta >= 2) trajectoryStatus = 'Steady Progress';
    else if (avgTestDelta > -3) trajectoryStatus = 'Plateaued';
    else trajectoryStatus = 'Needs Focused Attention';
  } else if (skillTestAiScore >= 85) {
    trajectoryStatus = 'Significant Improvement';
  } else if (skillTestAiScore > 0 && skillTestAiScore < 50) {
    trajectoryStatus = 'Needs Focused Attention';
  }

  const baselineToLatestOverallDelta =
    sortedSkills.length >= 2 && firstSkill && latestSkill
      ? latestSkill.overallScore - firstSkill.overallScore
      : Number(avgTestDelta.toFixed(1));

  const nextTargetBenchmark =
    evalBlock?.nextTestTarget ||
    evalBlock?.nextRetestTarget?.targetScore ||
    (sportSkillTests[0]
      ? sportSkillTests[0].lowerIsBetter
        ? `${Number((sportSkillTests[0].latestValue * 0.94).toFixed(2))} ${sportSkillTests[0].unit}`
        : `${Math.round(sportSkillTests[0].latestValue * 1.12)} ${sportSkillTests[0].unit}`
      : '85+ / 100 Composite Score');

  const nextTargetHorizon =
    evalBlock?.nextRetestTarget?.targetHorizon || 'Monthly Re-Test';

  const recommendedDrill =
    evalBlock?.recommendedDrill ||
    evalBlock?.prescribedCorrectiveDrill?.setupAndExecution ||
    latestSkill?.coachRecommendation ||
    '3x weekly focused 15-minute skill precision and agility ladder sessions.';

  const parentReportNote =
    evalBlock?.parentReportNote ||
    evalBlock?.encouragingParentNote ||
    `${player.name} is building measurable consistency across physical conditioning and technical sport skill execution.`;

  const personalDeltaSummary =
    evalBlock?.personalDeltaSummary ||
    evalBlock?.baselineComparisonSummary ||
    (sortedSkills.length >= 2
      ? `Overall skill development moved from ${firstSkill?.overallScore}/100 to ${latestSkill?.overallScore}/100 across ${sortedSkills.length} cycles.`
      : 'Baseline profile established across physical fitness and technical skill metrics.');

  const technicalDiagnosis =
    evalBlock?.technicalDiagnosis ||
    evalBlock?.objectiveVsQualitativeCrossCheck ||
    latestSkill?.coachObservation ||
    'Objective test pace and coach 1–5 skill observations are aligned.';

  return {
    player,
    trajectoryStatus,
    physicalFitnessTests,
    sportSkillTests,
    fourPillars: {
      fitnessAiScore,
      skillTestAiScore,
      formScore,
      coachRubricScore,
      overallCompositeScore,
    },
    baselineToLatestOverallDelta,
    nextTargetBenchmark,
    nextTargetHorizon,
    recommendedDrill,
    parentReportNote,
    personalDeltaSummary,
    technicalDiagnosis,
    totalSessions: sortedSkills.length + physicalFitnessTests.reduce((acc, i) => acc + i.sessionCount, 0),
    generatedAt: new Date().toISOString().split('T')[0],
  };
}
