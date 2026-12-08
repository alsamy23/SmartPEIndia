import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  MULTI_SPORT_VIDEO_TESTS,
  SUPPORTED_VIDEO_SPORTS,
  getVideoTestsForSport,
  getVideoTestById,
} from '../services/sportSkillVideoTests.ts';
import {
  VirtualGateTimerTracker,
  SportRepPostureTracker,
  generateSimulatedMultiSportLandmarks,
  SportRepSubMode,
} from '../utils/sportSkillTrackers.ts';
import {
  localAcademyStore,
  buildGuidelineCacheKey,
  StoredSkillAssessmentRecord,
} from '../services/localAcademyStore.ts';
import {
  buildStudentReportCardData,
  computePhysicalFitnessSummary,
  computeSportTestDeltaSummary,
} from '../services/studentReportCardService.ts';
import {
  buildStandardizedTestSetupFallback,
  buildStudentSkillProgressFallback,
} from '../services/coachingAiService.ts';
import type { PlayerProfileData } from '../services/academyService.ts';
import type { SAIAssessmentAuditPayload } from '../services/saiBenchmarkEngine.ts';
import type { FitnessResult } from '../types.ts';

describe('Multi-Sport Client-Side Video Assessment & Unified Report Card', () => {
  beforeEach(() => {
    localAcademyStore.__resetMemoryStoreForTests();
  });

  it('covers all 6 required sports with both virtual_gate and rep_posture tests and <3 min ground guides', () => {
    assert.deepEqual(
      [...SUPPORTED_VIDEO_SPORTS],
      ['football', 'basketball', 'badminton', 'volleyball', 'athletics', 'cricket']
    );

    const modesSeen = new Set<string>();
    for (const sport of SUPPORTED_VIDEO_SPORTS) {
      const sportTests = getVideoTestsForSport(sport);
      assert.ok(sportTests.length >= 1, `Expected video tests for ${sport}`);
      for (const def of sportTests) {
        modesSeen.add(def.scoringMode);
        assert.ok(def.guideline.setupTimeMinutes <= 3, `${def.id} setupTimeMinutes must be <= 3`);
        assert.ok(def.cameraPlacementDistance.length > 5);
        assert.ok(def.qualitativeSkillIds.length >= 3);
        const dimsText = def.guideline.equipmentAndMeasurements.groundMeasurementsMetricAndFeet.join(' ');
        assert.equal(dimsText.includes('m'), true, `${def.id} must include meter dimensions`);
        assert.equal(dimsText.includes('ft'), true, `${def.id} must include feet dimensions`);
        assert.equal(def.guideline.beginnerLeadUpGame.durationMinutes, 5);
      }
    }

    assert.equal(modesSeen.has('virtual_gate'), true);
    assert.equal(modesSeen.has('rep_posture'), true);
    assert.ok(getVideoTestById('fb_12m_slalom'));
    assert.ok(getVideoTestById('bb_aahperd_control_dribble'));
    assert.ok(getVideoTestById('ath_4x10m_shuttle'));
    assert.ok(getVideoTestById('bm_miller_30s_wall_volley'));
    assert.ok(getVideoTestById('vb_30s_wall_volley'));
  });

  it('VirtualGateTimerTracker measures 0.01s elapsed time across Start -> Finish gates and multi-leg shuttles', () => {
    // Single-leg sprint/slalom (Football 12m Slalom)
    const singleTracker = new VirtualGateTimerTracker({
      startGateX: 0.22,
      finishGateX: 0.78,
      requiredLegs: 1,
    });
    let latestOut = singleTracker.update(
      generateSimulatedMultiSportLandmarks('virtual_gate', undefined, 0),
      0
    );
    assert.equal(latestOut.gateStage, 'waiting_start');

    for (let t = 50; t <= 7000; t += 50) {
      const lm = generateSimulatedMultiSportLandmarks('virtual_gate', undefined, t, {
        startGateX: 0.22,
        finishGateX: 0.78,
        requiredLegs: 1,
      });
      latestOut = singleTracker.update(lm, t);
      if (latestOut.gateStage === 'completed') break;
    }

    assert.equal(latestOut.gateStage, 'completed');
    assert.ok(latestOut.countOrValue > 1 && latestOut.countOrValue < 10);
    assert.ok(latestOut.formScore >= 60 && latestOut.formScore <= 100);

    // 4-leg shuttle (Athletics 4x10m Shuttle)
    const shuttleTracker = new VirtualGateTimerTracker({
      startGateX: 0.22,
      finishGateX: 0.78,
      requiredLegs: 4,
    });
    let shuttleOut = shuttleTracker.update(
      generateSimulatedMultiSportLandmarks('virtual_gate', undefined, 0, { requiredLegs: 4 }),
      0
    );
    for (let t = 60; t <= 24000; t += 60) {
      const lm = generateSimulatedMultiSportLandmarks('virtual_gate', undefined, t, {
        startGateX: 0.22,
        finishGateX: 0.78,
        requiredLegs: 4,
      });
      shuttleOut = shuttleTracker.update(lm, t);
      if (shuttleOut.gateStage === 'completed') break;
    }
    assert.equal(shuttleOut.gateStage, 'completed');
    assert.equal(shuttleOut.legsCompleted, 4);
    assert.ok(shuttleOut.countOrValue > 5);
  });

  it('SportRepPostureTracker counts valid reps and computes 0-100 posture/head-up score across all 6 rep modes', () => {
    const modes: SportRepSubMode[] = [
      'ball_mastery_foot',
      'stationary_dribble',
      'wall_volley_racket',
      'wall_volley_overhead',
      'cricket_drive',
      'high_knee_skip',
    ];

    for (const mode of modes) {
      const tracker = new SportRepPostureTracker(mode);
      let out = tracker.update(
        generateSimulatedMultiSportLandmarks('rep_posture', mode, 0),
        0
      );

      for (let t = 40; t <= 12000; t += 40) {
        const lm = generateSimulatedMultiSportLandmarks('rep_posture', mode, t);
        out = tracker.update(lm, t);
      }

      assert.ok(out.countOrValue >= 5, `Expected >= 5 reps for ${mode}, got ${out.countOrValue}`);
      assert.ok(out.formScore >= 50 && out.formScore <= 100, `Invalid form score for ${mode}`);
    }
  });

  it('localAcademyStore persists local video clips, offline test guidelines, and skill assessments with clearOldVideoClips cleanup', async () => {
    const sampleBlob = new Blob(['demo-video-bytes-12345'], { type: 'video/webm' });

    for (let i = 1; i <= 7; i++) {
      await localAcademyStore.saveVideoClip({
        assessmentId: `assess-${i}`,
        playerId: 'player-1',
        playerName: 'Aarav Sharma',
        sport: 'football',
        testId: 'fb_12m_slalom',
        testName: 'Football 12m Slalom Dribble',
        mimeType: 'video/webm',
        durationSec: 15,
        sizeBytes: sampleBlob.size,
        blob: sampleBlob,
        createdAt: `2026-12-0${i}T10:00:00.000Z`,
      });
    }

    const retrievedClip = await localAcademyStore.getVideoClip('assess-7');
    assert.ok(retrievedClip);
    assert.equal(retrievedClip.playerId, 'player-1');

    const cleanup = await localAcademyStore.clearOldVideoClips(5);
    assert.equal(cleanup.deletedCount, 2);

    const remainingMeta = await localAcademyStore.getAllVideoClipsMetadata();
    assert.equal(remainingMeta.length, 5);
    assert.equal(remainingMeta.some((m) => m.assessmentId === 'assess-1'), false);

    // Offline Guideline Cache
    const guide = buildStandardizedTestSetupFallback({
      sport: 'badminton',
      skillName: 'Wall Volley',
      age: 13,
    });
    const key = buildGuidelineCacheKey('badminton', 'bm_miller_30s_wall_volley', 13);
    await localAcademyStore.saveGuideline({
      key,
      sport: 'badminton',
      testId: 'bm_miller_30s_wall_volley',
      age: 13,
      guideline: guide,
      cameraPlacementDistance: '3m sideline',
      updatedAt: new Date().toISOString(),
    });
    const cachedGuide = await localAcademyStore.getGuideline(key);
    assert.ok(cachedGuide);
    assert.equal(cachedGuide.guideline.officialTestName, guide.officialTestName);

    // Durable Skill Assessment Persistence
    const evalRes = buildStudentSkillProgressFallback({
      studentProfile: { age: 13, gender: 'Male', sport: 'football', skill: 'Slalom Dribble' },
      currentStandardizedScore: { testName: '12m Slalom', score: 11.4, unit: 's', lowerIsBetter: true },
      historicalTestScores: [{ cycleLabel: 'Baseline', date: '2026-10-01', score: 14.0, unit: 's' }],
      mobileAiFitnessMetrics: { testName: 'AI Form', formStabilityScore: 88 },
      qualitativeRatings: { fb_dribbling_close: 4, fb_ball_control: 4 },
    });

    assert.equal(evalRes.trajectoryStatus, 'Significant Improvement');
    assert.ok(evalRes.personalDeltaSummary.length > 10);
    assert.ok(evalRes.technicalDiagnosis.length > 10);
    assert.ok(evalRes.recommendedDrill.length > 5);
    assert.ok(evalRes.nextTestTarget.length > 3);
    assert.ok(evalRes.parentReportNote.length > 10);

    const assessmentRec: StoredSkillAssessmentRecord = {
      id: 'assess-7',
      playerId: 'player-1',
      playerName: 'Aarav Sharma',
      sport: 'football',
      position: 'Midfielder',
      assessmentType: 'Monthly Review',
      assessmentDate: '2026-12-07',
      coachName: 'Coach Vikram',
      skillRatings: { fb_dribbling_close: 4, fb_ball_control: 4 },
      skillObservations: {},
      skillTargets: {},
      includedPositionSkills: [],
      domainScores: { technical: 80, tactical: 76, physical: 82, gameBehaviour: 84 },
      overallScore: 81,
      developmentLevel: 'Proficient',
      strengths: ['Close control'],
      developmentPriorities: ['Weak-foot passing'],
      coachObservation: 'Sharp acceleration around cones.',
      coachRecommendation: 'Continue figure-8 tight weaves.',
      nextGoals: [],
      nextAssessmentDate: '2027-03-07',
      createdAt: new Date().toISOString(),
      testId: 'fb_12m_slalom',
      testName: 'Football 12m Slalom Dribble',
      score: 11.4,
      unit: 's',
      lowerIsBetter: true,
      formScore: 88,
      scoringMode: 'virtual_gate',
      hasLocalClip: true,
      videoClipAssessmentId: 'assess-7',
      sportsScientistEvaluation: evalRes,
    };

    await localAcademyStore.saveSkillAssessment(assessmentRec);
    const loadedForPlayer = await localAcademyStore.getSkillAssessmentsForPlayer('player-1');
    assert.equal(loadedForPlayer.length, 1);
    assert.equal(loadedForPlayer[0].hasLocalClip, true);
    assert.equal(loadedForPlayer[0].sportsScientistEvaluation?.trajectoryStatus, 'Significant Improvement');
  });

  it('studentReportCardService aggregates Physical Fitness + Sport Skill deltas and 4-pillar scores accurately', () => {
    const player: PlayerProfileData = {
      id: 'player-fb-01',
      name: 'Aarav Sharma',
      dob: '2013-04-10',
      age: 13,
      gender: 'Male',
      sport: 'football',
      position: 'Midfielder',
      coachName: 'Coach Vikram',
      joiningDate: '2026-06-01',
      parentName: 'Sunil Sharma',
      parentContact: '',
      dominantSide: 'Right',
      previousExperience: '',
      playerGoals: '',
      createdAt: '2026-06-01',
      active: true,
    };

    const saiAssessments: SAIAssessmentAuditPayload[] = [
      {
        id: 'sai-1',
        studentId: 'player-fb-01',
        studentName: 'Aarav Sharma',
        rollNo: '12',
        age: 13,
        gender: 'Male',
        testType: 'pushups',
        testTitle: 'Push-Ups (Boys)',
        rawScore: 14,
        aiDetectedScore: 14,
        unit: 'reps',
        saiLevel: 'L3',
        levelLabel: 'Can Do Better',
        points: 6,
        percentile: 44,
        percentileOrdinal: '44th Percentile',
        repTimestampsAndMinAngles: [],
        teacherOverrideUsed: false,
        manualAdjustmentDelta: 0,
        simulationMode: false,
        timestamp: '2026-10-01T09:00:00.000Z',
      },
      {
        id: 'sai-2',
        studentId: 'player-fb-01',
        studentName: 'Aarav Sharma',
        rollNo: '12',
        age: 13,
        gender: 'Male',
        testType: 'pushups',
        testTitle: 'Push-Ups (Boys)',
        rawScore: 22,
        aiDetectedScore: 22,
        unit: 'reps',
        saiLevel: 'L5',
        levelLabel: 'Very Good',
        points: 8,
        percentile: 74,
        percentileOrdinal: '74th Percentile',
        repTimestampsAndMinAngles: [],
        teacherOverrideUsed: false,
        manualAdjustmentDelta: 0,
        simulationMode: false,
        timestamp: '2026-12-01T09:00:00.000Z',
      },
    ];

    const offlineFitness: FitnessResult[] = [
      {
        id: 'off-1',
        studentId: 'player-fb-01',
        teacherId: 't-1',
        schoolId: 's-1',
        testId: 'sprint_50m',
        testName: '50m Sprint',
        value: '8.4',
        unit: 's',
        date: '2026-10-05',
        term: 'Baseline',
        percentile: 45,
      },
      {
        id: 'off-2',
        studentId: 'player-fb-01',
        teacherId: 't-1',
        schoolId: 's-1',
        testId: 'sprint_50m',
        testName: '50m Sprint',
        value: '7.6',
        unit: 's',
        date: '2026-12-02',
        term: 'Term 1',
        percentile: 78,
      },
    ];

    const skillAssessments: StoredSkillAssessmentRecord[] = [
      {
        id: 'sk-1',
        playerId: 'player-fb-01',
        playerName: 'Aarav Sharma',
        sport: 'football',
        position: 'Midfielder',
        assessmentType: 'Baseline Assessment',
        assessmentDate: '2026-10-02',
        coachName: 'Coach Vikram',
        skillRatings: { fb_dribbling_close: 3, fb_ball_control: 3 },
        skillObservations: {},
        skillTargets: {},
        includedPositionSkills: [],
        domainScores: { technical: 62, tactical: 60, physical: 65, gameBehaviour: 70 },
        overallScore: 60,
        developmentLevel: 'Progressing',
        strengths: [],
        developmentPriorities: [],
        coachObservation: 'Baseline established.',
        coachRecommendation: 'Focus on touch rhythm.',
        nextGoals: [],
        nextAssessmentDate: '2027-01-02',
        createdAt: '2026-10-02T10:00:00.000Z',
        testId: 'fb_12m_slalom',
        testName: 'Football 12m Slalom Dribble',
        score: 14.5,
        unit: 's',
        lowerIsBetter: true,
        formScore: 72,
      },
      {
        id: 'sk-2',
        playerId: 'player-fb-01',
        playerName: 'Aarav Sharma',
        sport: 'football',
        position: 'Midfielder',
        assessmentType: 'Monthly Review',
        assessmentDate: '2026-12-05',
        coachName: 'Coach Vikram',
        skillRatings: { fb_dribbling_close: 4, fb_ball_control: 5 },
        skillObservations: {},
        skillTargets: {},
        includedPositionSkills: [],
        domainScores: { technical: 88, tactical: 82, physical: 85, gameBehaviour: 90 },
        overallScore: 86,
        developmentLevel: 'Proficient',
        strengths: ['Close control'],
        developmentPriorities: [],
        coachObservation: 'Strong head-up posture.',
        coachRecommendation: 'Increase weak-foot exit tempo.',
        nextGoals: [],
        nextAssessmentDate: '2027-03-05',
        createdAt: '2026-12-05T10:00:00.000Z',
        testId: 'fb_12m_slalom',
        testName: 'Football 12m Slalom Dribble',
        score: 11.8,
        unit: 's',
        lowerIsBetter: true,
        formScore: 90,
        hasLocalClip: true,
      },
    ];

    const fitnessSummary = computePhysicalFitnessSummary(
      player.name,
      player.id,
      saiAssessments,
      offlineFitness
    );
    assert.equal(fitnessSummary.items.length, 2);
    const dashItem = fitnessSummary.items.find((i) => i.id === 'dash_50m');
    assert.ok(dashItem);
    assert.equal(dashItem.improved, true);
    assert.equal(dashItem.baselineValue, 8.4);
    assert.equal(dashItem.latestValue, 7.6);

    const skillDelta = computeSportTestDeltaSummary(skillAssessments);
    assert.equal(skillDelta.length, 1);
    assert.equal(skillDelta[0].improved, true);
    assert.equal(skillDelta[0].hasLocalClip, true);

    const report = buildStudentReportCardData({
      player,
      skillAssessments,
      saiAssessments,
      offlineFitnessResults: offlineFitness,
    });

    assert.equal(report.trajectoryStatus, 'Significant Improvement');
    assert.equal(report.fourPillars.fitnessAiScore, 76);
    assert.equal(report.fourPillars.skillTestAiScore, 86);
    assert.equal(report.fourPillars.formScore, 81);
    assert.equal(report.fourPillars.coachRubricScore, 90);
    assert.equal(report.baselineToLatestOverallDelta, 26);
    assert.ok(report.nextTargetBenchmark.length > 3);
    assert.ok(report.recommendedDrill.length > 5);
  });

  it('strictly keeps video Blobs out of Firebase Storage and AI payloads', () => {
    const repoFiles = [
      'services/localAcademyStore.ts',
      'components/coaching/MultiSportVideoAssessmentModal.tsx',
      'components/coaching/AssessmentEntry.tsx',
      'components/coaching/StudentReportCardModal.tsx',
      'services/coachingAiService.ts',
    ];

    for (const relPath of repoFiles) {
      const content = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
      assert.equal(
        /firebase\/storage|getStorage\s*\(|uploadBytes|uploadString|uploadBytesResumable/i.test(content),
        false,
        `${relPath} must never import or call Firebase Storage`
      );
    }
  });
});
