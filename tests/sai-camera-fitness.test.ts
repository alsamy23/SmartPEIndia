import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildAssessmentAuditPayload,
  buildFirestoreResultsFromAICamera,
  evaluateBMI,
  evaluateSAIScore,
  formatSecondsAsMinSec,
  mapDbTestIdToSAITestType,
} from '../services/saiBenchmarkEngine.ts';
import {
  areBodyLandmarksReady,
  calculateVectorAngle,
  FlamingoBalanceTracker,
  generateSimulatedPoseLandmarks,
  PartialCurlUpTracker,
  PlateTappingTracker,
  POSE_IDX,
  PoseLandmark,
  PushUpTracker,
  SprintTripwireTracker,
} from '../utils/poseBiomechanics.ts';

function makeBlankPose(): PoseLandmark[] {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.99 }));
}

describe('SAI Khelo India Benchmark Engine', () => {
  it('maps Age 5-18 M/F raw scores across L1-L7 with interpolated percentiles and points', () => {
    const low = evaluateSAIScore({ testType: 'pushups', rawScore: 4, age: 12, gender: 'Male' });
    assert.equal(low.saiLevel, 'L1');
    assert.equal(low.points, 2);
    assert.ok(low.percentile >= 5 && low.percentile <= 15);

    const mid = evaluateSAIScore({ testType: 'pushups', rawScore: 22, age: 12, gender: 'Male' });
    assert.equal(mid.saiLevel, 'L5');
    assert.equal(mid.points, 8);
    assert.ok(mid.percentile >= 70 && mid.percentile <= 85);

    const top = evaluateSAIScore({ testType: 'dash_50m', rawScore: 6.4, age: 14, gender: 'Male' });
    assert.equal(top.saiLevel, 'L7');
    assert.equal(top.points, 10);
    assert.ok(top.percentile >= 95 && top.percentile <= 99);

    const girlMod = evaluateSAIScore({ testType: 'pushups', rawScore: 28, age: 14, gender: 'Female' });
    assert.equal(girlMod.saiLevel, 'L6');
    assert.match(girlMod.testTitle, /Modified Push-Ups/i);
  });

  it('marks 0s timed speed/endurance scores as unmeasured instead of L7 99th percentile', () => {
    for (const testType of ['dash_50m', 'plate_tapping', 'run_600m'] as const) {
      const res = evaluateSAIScore({ testType, rawScore: 0, age: 13, gender: 'Male' });
      assert.equal(res.isUnmeasured, true);
      assert.equal(res.percentile, 0);
      assert.equal(res.points, 0);
      assert.equal(res.levelLabel, 'Not Recorded');
      assert.equal(res.percentileOrdinal, 'Pending');
    }
  });

  it('evaluates pediatric BMI for ages 5-18 and builds zero-video verification audit log', () => {
    const bmi = evaluateBMI(40, 150, 12);
    assert.equal(bmi.category, 'Healthy Weight');
    assert.ok(bmi.bmi > 17 && bmi.bmi < 19);

    const audit = buildAssessmentAuditPayload({
      studentName: 'Rohan Kumar',
      rollNo: '14',
      age: 12,
      gender: 'Male',
      testType: 'pushups',
      aiDetectedScore: 20,
      finalRawScore: 21,
      repTimestampsAndMinAngles: [{ index: 1, timestampMs: 1800, minAngleDeg: 88.4, formAngleDeg: 171.2, event: 'rep' }],
      simulationMode: true,
    });

    assert.equal(audit.teacherOverrideUsed, true);
    assert.equal(audit.manualAdjustmentDelta, 1);
    assert.equal(audit.repTimestampsAndMinAngles.length, 1);
    assert.equal(audit.saiLevel, 'L5');
  });

  it('maps all 8 SAI assessments to exact School Database FitnessResult schemas', () => {
    assert.equal(mapDbTestIdToSAITestType('sprint_50m'), 'dash_50m');
    assert.equal(mapDbTestIdToSAITestType('sit_reach'), 'sit_reach_bmi');
    assert.equal(formatSecondsAsMinSec(145), '2:25');

    const dashPayload = buildAssessmentAuditPayload({
      studentName: 'Aarav',
      rollNo: '10',
      age: 14,
      gender: 'Male',
      testType: 'dash_50m',
      aiDetectedScore: 6.4,
      finalRawScore: 6.4,
      repTimestampsAndMinAngles: [],
      simulationMode: false,
    });
    const dashDocs = buildFirestoreResultsFromAICamera({
      payload: dashPayload,
      studentId: 'stu_1',
      teacherId: 'teacher_1',
      schoolId: 'school_1',
      term: 'Term 1',
    });
    assert.equal(dashDocs.length, 1);
    assert.equal(dashDocs[0].id, 'stu_1_sprint_50m_Term_1');
    assert.equal(dashDocs[0].testId, 'sprint_50m');
    assert.equal(dashDocs[0].value, '6.4');
    assert.equal(dashDocs[0].unit, 'seconds');
    assert.match(dashDocs[0].rating || '', /^L7 - Sports Fit/);

    const runPayload = buildAssessmentAuditPayload({
      studentName: 'Aarav',
      rollNo: '10',
      age: 14,
      gender: 'Male',
      testType: 'run_600m',
      aiDetectedScore: 145,
      finalRawScore: 145,
      repTimestampsAndMinAngles: [],
      simulationMode: false,
    });
    const runDocs = buildFirestoreResultsFromAICamera({
      payload: runPayload,
      studentId: 'stu_1',
      teacherId: 'teacher_1',
      schoolId: 'school_1',
      term: 'Baseline',
    });
    assert.equal(runDocs[0].testId, 'run_600m');
    assert.equal(runDocs[0].value, '2:25');
    assert.equal(runDocs[0].unit, 'min:sec');

    const sitReachPayload = buildAssessmentAuditPayload({
      studentName: 'Diya',
      rollNo: '12',
      age: 13,
      gender: 'Female',
      testType: 'sit_reach_bmi',
      aiDetectedScore: 26,
      finalRawScore: 26,
      repTimestampsAndMinAngles: [],
      simulationMode: false,
      weightKg: 42,
      heightCm: 150,
    });
    const sitReachDocs = buildFirestoreResultsFromAICamera({
      payload: sitReachPayload,
      studentId: 'stu_2',
      teacherId: 'teacher_1',
      schoolId: 'school_1',
      term: 'Term 2',
      weightKg: 42,
      heightCm: 150,
    });
    assert.equal(sitReachDocs.length, 2);
    assert.equal(sitReachDocs[0].id, 'stu_2_sit_reach_Term_2');
    assert.equal(sitReachDocs[0].testId, 'sit_reach');
    assert.equal(sitReachDocs[0].value, '26');
    assert.equal(sitReachDocs[1].id, 'stu_2_bmi_Term_2');
    assert.equal(sitReachDocs[1].testId, 'bmi');
    assert.equal(sitReachDocs[1].value, '42/150');
    assert.equal(sitReachDocs[1].rating, 'Healthy Weight');
  });
});

describe('Deterministic Pose Biomechanics State Machines', () => {
  it('computes exact vector angles via arccos formula', () => {
    const rightAngle = calculateVectorAngle({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 });
    assert.ok(Math.abs(rightAngle - 90) < 0.01);

    const straightLine = calculateVectorAngle({ x: 0, y: 0 }, { x: 0.5, y: 0 }, { x: 1, y: 0 });
    assert.ok(Math.abs(straightLine - 180) < 0.01);
  });

  it('recognizes push-up and curl-up body readiness even when ankles are partially cropped out', () => {
    const croppedPose = makeBlankPose();
    croppedPose[POSE_IDX.LEFT_ANKLE] = { x: 0.9, y: 0.95, visibility: 0.05 };
    croppedPose[POSE_IDX.RIGHT_ANKLE] = { x: 0.9, y: 0.95, visibility: 0.05 };
    croppedPose[POSE_IDX.LEFT_KNEE] = { x: 0.72, y: 0.76, visibility: 0.75 };

    assert.equal(areBodyLandmarksReady(croppedPose, 'pushups'), true);
    assert.equal(areBodyLandmarksReady(croppedPose, 'curl_ups'), true);
  });

  it('counts valid Push-Ups and rejects hip-sag frames without counting', () => {
    const tracker = new PushUpTracker();
    let reps = 0;

    // 3 full simulated cycles -> should count 2-3 valid reps
    for (let ms = 0; ms <= 5500; ms += 50) {
      const pose = generateSimulatedPoseLandmarks('pushups', ms, 'Male');
      const out = tracker.update(pose, ms, false);
      reps = out.countOrValue;
    }
    assert.ok(reps >= 2, `Expected >=2 valid pushups, got ${reps}`);

    // Now inject severe hip sag (<150 deg plank) during elbow extension -> must warn and NOT increment
    const sagPose = makeBlankPose();
    sagPose[POSE_IDX.LEFT_SHOULDER] = { x: 0.3, y: 0.4, visibility: 0.99 };
    sagPose[POSE_IDX.LEFT_ELBOW] = { x: 0.3, y: 0.6, visibility: 0.99 };
    sagPose[POSE_IDX.LEFT_WRIST] = { x: 0.3, y: 0.8, visibility: 0.99 };
    sagPose[POSE_IDX.LEFT_HIP] = { x: 0.55, y: 0.78, visibility: 0.99 }; // severe sag
    sagPose[POSE_IDX.LEFT_ANKLE] = { x: 0.85, y: 0.60, visibility: 0.99 };
    sagPose[POSE_IDX.RIGHT_SHOULDER] = { ...sagPose[POSE_IDX.LEFT_SHOULDER], visibility: 0.2 };

    let warnOut;
    for (let i = 0; i < 4; i++) {
      warnOut = tracker.update(sagPose, 6000 + i * 50, false);
    }
    assert.equal(warnOut?.skeletonState, 'warning');
    assert.equal(warnOut?.countOrValue, reps);
  });

  it('counts Partial Curl-Ups when knees stay bent 80-110 deg and torso crosses 35->15 deg', () => {
    const tracker = new PartialCurlUpTracker();
    let reps = 0;
    for (let ms = 0; ms <= 5000; ms += 50) {
      const pose = generateSimulatedPoseLandmarks('curl_ups', ms, 'Female');
      reps = tracker.update(pose, ms).countOrValue;
    }
    assert.ok(reps >= 2, `Expected >=2 curl-ups, got ${reps}`);
  });

  it('tracks Flamingo Balance lifts/falls and auto-terminates when falls exceed 15 within 30s', () => {
    const tracker = new FlamingoBalanceTracker();
    let terminated = false;
    let falls = 0;
    let t = 0;

    // 16 rapid lift -> drop cycles within first 16 seconds
    for (let cycle = 0; cycle < 16; cycle++) {
      const lifted = makeBlankPose();
      lifted[POSE_IDX.LEFT_ANKLE] = { x: 0.45, y: 0.86, visibility: 0.99 };
      lifted[POSE_IDX.RIGHT_ANKLE] = { x: 0.55, y: 0.70, visibility: 0.99 }; // diff 0.16 > 0.08
      for (let f = 0; f < 4; f++) {
        t += 40;
        tracker.update(lifted, t);
      }

      const dropped = makeBlankPose();
      dropped[POSE_IDX.LEFT_ANKLE] = { x: 0.45, y: 0.86, visibility: 0.99 };
      dropped[POSE_IDX.RIGHT_ANKLE] = { x: 0.55, y: 0.855, visibility: 0.99 }; // diff 0.005 <= 0.03
      for (let f = 0; f < 4; f++) {
        t += 40;
        const out = tracker.update(dropped, t);
        falls = out.countOrValue;
        if (out.autoTerminate) terminated = true;
      }
    }

    assert.equal(falls, 16);
    assert.equal(terminated, true);
  });

  it('completes Plate Tapping at 25 cycles (50 taps) and freezes 50m Dash on center tripwire cross', () => {
    const plate = new PlateTappingTracker();
    let plateDone = false;
    let cycles = 0;
    for (let ms = 0; ms <= 22000; ms += 40) {
      const pose = generateSimulatedPoseLandmarks('plate_tapping', ms, 'Male');
      const out = plate.update(pose, ms);
      cycles = out.secondaryMetric ?? 0;
      if (out.autoTerminate) {
        plateDone = true;
        break;
      }
    }
    assert.equal(plateDone, true);
    assert.equal(cycles, 25);

    const sprint = new SprintTripwireTracker();
    sprint.startGun(1000);
    let crossed = false;
    let sprintTime = 0;
    for (let ms = 1000; ms <= 9500; ms += 40) {
      const pose = generateSimulatedPoseLandmarks('dash_50m', ms - 1000, 'Male');
      const out = sprint.update(pose, ms);
      if (out.autoTerminate) {
        crossed = true;
        sprintTime = out.countOrValue;
        break;
      }
    }
    assert.equal(crossed, true);
    assert.ok(sprintTime >= 4.0 && sprintTime <= 8.5, `Unexpected sprint time ${sprintTime}`);
  });

  it('permits MediaPipe jsDelivr and storage.googleapis.com in Vercel and Firebase CSP', () => {
    const vercelCsp =
      JSON.parse(fs.readFileSync(path.resolve('vercel.json'), 'utf8')).headers[0].headers.find(
        (h: any) => h.key === 'Content-Security-Policy'
      )?.value || '';
    const firebaseCsp =
      JSON.parse(fs.readFileSync(path.resolve('firebase.json'), 'utf8')).hosting.headers[0].headers.find(
        (h: any) => h.key === 'Content-Security-Policy'
      )?.value || '';

    for (const csp of [vercelCsp, firebaseCsp]) {
      assert.match(csp, /https:\/\/cdn\.jsdelivr\.net/);
      assert.match(csp, /https:\/\/storage\.googleapis\.com/);
      assert.match(csp, /'wasm-unsafe-eval'/);
    }
  });
});
