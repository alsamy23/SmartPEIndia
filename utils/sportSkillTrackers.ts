import type { RepAuditEvent } from '../services/saiBenchmarkEngine.ts';
import {
  calculateVectorAngle,
  POSE_IDX,
  PoseLandmark,
  RollingValueSmoother,
  TrackerFrameOutput,
} from './poseBiomechanics.ts';

export type SportRepSubMode =
  | 'ball_mastery_foot'
  | 'stationary_dribble'
  | 'wall_volley_racket'
  | 'wall_volley_overhead'
  | 'cricket_drive'
  | 'high_knee_skip';

export interface MultiSportTrackerOutput extends TrackerFrameOutput {
  formScore: number;
  gateStage?: 'waiting_start' | 'running' | 'completed';
  currentAnchorX?: number;
  legsCompleted?: number;
  requiredLegs?: number;
}

/**
 * Computes a 0-100 posture / head-up alignment score from Pose landmarks.
 * Measures spine uprightness (ear-shoulder-hip verticality) and shoulder-hip levelness.
 */
export function computePostureHeadUpScore(landmarks: PoseLandmark[]): number {
  if (!landmarks || landmarks.length < 29) return 75;
  const ls = landmarks[POSE_IDX.LEFT_SHOULDER];
  const rs = landmarks[POSE_IDX.RIGHT_SHOULDER];
  const lh = landmarks[POSE_IDX.LEFT_HIP];
  const rh = landmarks[POSE_IDX.RIGHT_HIP];
  const le = landmarks[POSE_IDX.LEFT_EAR];
  const re = landmarks[POSE_IDX.RIGHT_EAR];

  const shoulderMidX = (ls.x + rs.x) / 2;
  const shoulderMidY = (ls.y + rs.y) / 2;
  const hipMidX = (lh.x + rh.x) / 2;
  const hipMidY = (lh.y + rh.y) / 2;
  const earMidX = (le.x + re.x) / 2;
  const earMidY = (le.y + re.y) / 2;

  // Spine vertical alignment: small horizontal lean relative to torso height is ideal
  const torsoHeight = Math.max(0.08, hipMidY - shoulderMidY);
  const torsoLeanRatio = Math.abs(shoulderMidX - hipMidX) / torsoHeight;
  const headDropRatio = Math.abs(earMidX - shoulderMidX) / torsoHeight;
  const headUpMargin = shoulderMidY - earMidY; // positive when head/ears sit above shoulders

  // Level shoulders & hips
  const shoulderTilt = Math.abs(ls.y - rs.y);
  const hipTilt = Math.abs(lh.y - rh.y);

  let score = 96;
  score -= Math.min(28, torsoLeanRatio * 42);
  score -= Math.min(20, headDropRatio * 34);
  if (headUpMargin < 0.03) score -= 18;
  score -= Math.min(18, (shoulderTilt + hipTilt) * 140);

  return Math.max(35, Math.min(100, Math.round(score)));
}

export function areMultiSportLandmarksReady(landmarks: PoseLandmark[] | undefined): boolean {
  if (!landmarks || landmarks.length < 29) return false;
  const vis = (idx: number) => {
    const lm = landmarks[idx];
    return Boolean(lm && (lm.visibility === undefined || lm.visibility >= 0.22));
  };
  return (vis(11) || vis(12)) && (vis(23) || vis(24)) && (vis(15) || vis(16) || vis(27) || vis(28));
}

// =========================================================================
// MODE A: VIRTUAL GATE TIMER TRACKER (0.01s Start Gate -> Finish Gate)
// Supports Football 12m Slalom, Basketball AAHPERD Dribble, Athletics 4x10m Shuttle, Cricket Shuttle
// =========================================================================
export class VirtualGateTimerTracker {
  private startGateX: number;
  private finishGateX: number;
  private requiredLegs: number;
  private stage: 'waiting_start' | 'running' | 'completed' = 'waiting_start';
  private startMs: number | null = null;
  private finishTimeSec = 0;
  private legsCompleted = 0;
  private nextTargetGate: 'start' | 'finish' = 'finish';
  private lastAnchorX: number | null = null;
  private anchorSmoother = new RollingValueSmoother(3);
  private postureSamples: number[] = [];
  public readonly repEvents: RepAuditEvent[] = [];

  constructor(options?: { startGateX?: number; finishGateX?: number; requiredLegs?: number }) {
    this.startGateX = this.clampGate(options?.startGateX ?? 0.22);
    this.finishGateX = this.clampGate(options?.finishGateX ?? 0.78);
    this.requiredLegs = Math.max(1, Math.min(4, Math.round(options?.requiredLegs ?? 1)));
  }

  private clampGate(v: number): number {
    return Math.max(0.08, Math.min(0.92, v));
  }

  setGates(startGateX: number, finishGateX: number): void {
    this.startGateX = this.clampGate(startGateX);
    this.finishGateX = this.clampGate(finishGateX);
  }

  getGates(): { startGateX: number; finishGateX: number; requiredLegs: number } {
    return {
      startGateX: this.startGateX,
      finishGateX: this.finishGateX,
      requiredLegs: this.requiredLegs,
    };
  }

  update(landmarks: PoseLandmark[], timestampMs: number): MultiSportTrackerOutput {
    const lh = landmarks[POSE_IDX.LEFT_HIP];
    const rh = landmarks[POSE_IDX.RIGHT_HIP];
    const la = landmarks[POSE_IDX.LEFT_ANKLE];
    const ra = landmarks[POSE_IDX.RIGHT_ANKLE];

    // Weighted hip + foot centroid for accurate gate line crossing
    const rawAnchorX = (lh.x * 0.35 + rh.x * 0.35 + la.x * 0.15 + ra.x * 0.15);
    const midY = (lh.y + rh.y) / 2;
    const anchorX = this.anchorSmoother.push(rawAnchorX);

    const framePosture = computePostureHeadUpScore(landmarks);
    if (this.stage === 'running') {
      this.postureSamples.push(framePosture);
    }
    const avgFormScore =
      this.postureSamples.length > 0
        ? Math.round(this.postureSamples.reduce((a, b) => a + b, 0) / this.postureSamples.length)
        : framePosture;

    if (this.stage === 'completed') {
      return {
        countOrValue: this.finishTimeSec,
        secondaryMetric: avgFormScore,
        formScore: avgFormScore,
        skeletonState: 'active',
        statusText: `Finish Gate Triggered: ${this.finishTimeSec.toFixed(2)}s`,
        gateStage: 'completed',
        currentAnchorX: anchorX,
        legsCompleted: this.legsCompleted,
        requiredLegs: this.requiredLegs,
        torsoMidpoint: { x: anchorX, y: midY },
      };
    }

    const movingLeftToRight = this.startGateX <= this.finishGateX;

    const crossedLine = (prev: number | null, curr: number, lineX: number, directionToHigher: boolean): boolean => {
      if (prev === null) return false;
      if (directionToHigher) {
        return prev < lineX && curr >= lineX;
      }
      return prev > lineX && curr <= lineX;
    };

    if (this.stage === 'waiting_start') {
      const crossedStart =
        crossedLine(this.lastAnchorX, anchorX, this.startGateX, movingLeftToRight) ||
        (this.lastAnchorX !== null && Math.abs(anchorX - this.startGateX) <= 0.025 && Math.abs(anchorX - this.lastAnchorX) > 0.004);

      this.lastAnchorX = anchorX;

      if (crossedStart) {
        this.stage = 'running';
        this.startMs = timestampMs;
        this.legsCompleted = 0;
        this.nextTargetGate = 'finish';
        this.postureSamples = [framePosture];
        this.repEvents.push({
          index: 0,
          timestampMs: 0,
          formAngleDeg: framePosture,
          event: 'cycle',
        });
        return {
          countOrValue: 0,
          secondaryMetric: avgFormScore,
          formScore: avgFormScore,
          skeletonState: 'active',
          statusText: 'Start Gate Crossed — Timer Running!',
          eventTriggered: 'cycle',
          gateStage: 'running',
          currentAnchorX: anchorX,
          legsCompleted: 0,
          requiredLegs: this.requiredLegs,
          torsoMidpoint: { x: anchorX, y: midY },
        };
      }

      return {
        countOrValue: 0,
        secondaryMetric: avgFormScore,
        formScore: avgFormScore,
        skeletonState: 'ready',
        statusText: `Cross Start Gate (${Math.round(this.startGateX * 100)}%) to Auto-Start Timer`,
        gateStage: 'waiting_start',
        currentAnchorX: anchorX,
        legsCompleted: 0,
        requiredLegs: this.requiredLegs,
        torsoMidpoint: { x: anchorX, y: midY },
      };
    }

    // stage === 'running'
    const elapsedSec = Math.max(0.01, (timestampMs - (this.startMs ?? timestampMs)) / 1000);
    const prevX = this.lastAnchorX;
    this.lastAnchorX = anchorX;

    const targetLineX = this.nextTargetGate === 'finish' ? this.finishGateX : this.startGateX;
    const expectHigher =
      this.nextTargetGate === 'finish' ? movingLeftToRight : !movingLeftToRight;

    const reachedTarget =
      elapsedSec >= 0.25 &&
      (crossedLine(prevX, anchorX, targetLineX, expectHigher) ||
        (expectHigher ? anchorX >= targetLineX : anchorX <= targetLineX));

    if (reachedTarget) {
      this.legsCompleted += 1;
      this.repEvents.push({
        index: this.legsCompleted,
        timestampMs: Math.round(elapsedSec * 1000),
        formAngleDeg: avgFormScore,
        event: this.legsCompleted >= this.requiredLegs ? 'finish_cross' : 'cycle',
      });

      if (this.legsCompleted >= this.requiredLegs) {
        this.stage = 'completed';
        this.finishTimeSec = Number(elapsedSec.toFixed(2));
        return {
          countOrValue: this.finishTimeSec,
          secondaryMetric: avgFormScore,
          formScore: avgFormScore,
          skeletonState: 'active',
          statusText: `Finish Gate Triggered: ${this.finishTimeSec.toFixed(2)}s`,
          eventTriggered: 'finish_cross',
          autoTerminate: true,
          gateStage: 'completed',
          currentAnchorX: anchorX,
          legsCompleted: this.legsCompleted,
          requiredLegs: this.requiredLegs,
          torsoMidpoint: { x: anchorX, y: midY },
        };
      }

      // Flip target gate for return leg
      this.nextTargetGate = this.nextTargetGate === 'finish' ? 'start' : 'finish';
      return {
        countOrValue: Number(elapsedSec.toFixed(2)),
        secondaryMetric: avgFormScore,
        formScore: avgFormScore,
        skeletonState: 'active',
        statusText: `Split ${this.legsCompleted}/${this.requiredLegs} (${elapsedSec.toFixed(2)}s) — Return to ${this.nextTargetGate.toUpperCase()} Gate`,
        eventTriggered: 'cycle',
        gateStage: 'running',
        currentAnchorX: anchorX,
        legsCompleted: this.legsCompleted,
        requiredLegs: this.requiredLegs,
        torsoMidpoint: { x: anchorX, y: midY },
      };
    }

    return {
      countOrValue: Number(elapsedSec.toFixed(2)),
      secondaryMetric: avgFormScore,
      formScore: avgFormScore,
      skeletonState: 'active',
      statusText: `Running Leg ${this.legsCompleted + 1}/${this.requiredLegs} · ${elapsedSec.toFixed(2)}s`,
      gateStage: 'running',
      currentAnchorX: anchorX,
      legsCompleted: this.legsCompleted,
      requiredLegs: this.requiredLegs,
      torsoMidpoint: { x: anchorX, y: midY },
    };
  }
}

// =========================================================================
// MODE B: REP & POSTURE COUNTER TRACKER (30s Countdown + Form/Head-Up 0-100)
// Supports Football Ball Mastery, Basketball Dribble, Badminton Miller Volley,
// Volleyball Wall Volley, Cricket Shadow Drive, Athletics High-Knee Cadence
// =========================================================================
export class SportRepPostureTracker {
  private readonly subMode: SportRepSubMode;
  private count = 0;
  private activeSide: 'left' | 'right' | null = null;
  private repPhase: 'IDLE' | 'PEAK' = 'IDLE';
  private postureSamples: number[] = [];
  private signalSmoother = new RollingValueSmoother(3);
  private secondarySmoother = new RollingValueSmoother(3);
  public readonly repEvents: RepAuditEvent[] = [];

  constructor(subMode: SportRepSubMode) {
    this.subMode = subMode;
  }

  update(landmarks: PoseLandmark[], timestampMs: number): MultiSportTrackerOutput {
    const framePosture = computePostureHeadUpScore(landmarks);
    this.postureSamples.push(framePosture);
    const avgFormScore = Math.round(
      this.postureSamples.reduce((a, b) => a + b, 0) / this.postureSamples.length
    );

    if (this.subMode === 'ball_mastery_foot') {
      const la = landmarks[POSE_IDX.LEFT_ANKLE];
      const ra = landmarks[POSE_IDX.RIGHT_ANKLE];
      const footHeightDiff = this.signalSmoother.push(la.y - ra.y); // negative => left foot higher; positive => right foot higher
      const minThreshold = 0.045;

      if (footHeightDiff < -minThreshold && this.activeSide !== 'left') {
        this.activeSide = 'left';
        this.count += 1;
        this.repEvents.push({
          index: this.count,
          timestampMs: Math.round(timestampMs),
          formAngleDeg: framePosture,
          event: 'rep',
        });
        return {
          countOrValue: this.count,
          secondaryMetric: avgFormScore,
          formScore: avgFormScore,
          skeletonState: 'active',
          statusText: `Touch #${this.count} (Left) · Head-Up ${avgFormScore}/100`,
          eventTriggered: 'rep',
          activeZone: 'left',
        };
      }

      if (footHeightDiff > minThreshold && this.activeSide !== 'right') {
        this.activeSide = 'right';
        this.count += 1;
        this.repEvents.push({
          index: this.count,
          timestampMs: Math.round(timestampMs),
          formAngleDeg: framePosture,
          event: 'rep',
        });
        return {
          countOrValue: this.count,
          secondaryMetric: avgFormScore,
          formScore: avgFormScore,
          skeletonState: 'active',
          statusText: `Touch #${this.count} (Right) · Head-Up ${avgFormScore}/100`,
          eventTriggered: 'rep',
          activeZone: 'right',
        };
      }

      return {
        countOrValue: this.count,
        secondaryMetric: avgFormScore,
        formScore: avgFormScore,
        skeletonState: 'ready',
        statusText: `Ball Mastery Active · ${this.count} Touches (Head-Up ${avgFormScore}/100)`,
      };
    }

    if (this.subMode === 'stationary_dribble') {
      const lw = landmarks[POSE_IDX.LEFT_WRIST];
      const rw = landmarks[POSE_IDX.RIGHT_WRIST];
      const lh = landmarks[POSE_IDX.LEFT_HIP];
      const rh = landmarks[POSE_IDX.RIGHT_HIP];
      const hipY = (lh.y + rh.y) / 2;
      // Track whichever wrist is actively pumping lower towards bounce zone
      const wristY = this.signalSmoother.push(Math.max(lw.y, rw.y));
      const relDepth = wristY - hipY; // positive when hand drives below hip level

      if (this.repPhase === 'IDLE' && relDepth >= 0.08) {
        this.repPhase = 'PEAK';
      } else if (this.repPhase === 'PEAK' && relDepth <= 0.025) {
        this.repPhase = 'IDLE';
        this.count += 1;
        this.repEvents.push({
          index: this.count,
          timestampMs: Math.round(timestampMs),
          formAngleDeg: framePosture,
          event: 'rep',
        });
        return {
          countOrValue: this.count,
          secondaryMetric: avgFormScore,
          formScore: avgFormScore,
          skeletonState: 'active',
          statusText: `Dribble #${this.count} · Stance Form ${avgFormScore}/100`,
          eventTriggered: 'rep',
        };
      }

      return {
        countOrValue: this.count,
        secondaryMetric: avgFormScore,
        formScore: avgFormScore,
        skeletonState: this.repPhase === 'PEAK' ? 'active' : 'ready',
        statusText: `Keep Eyes Up & Pound Dribble (${this.count} reps)`,
      };
    }

    if (this.subMode === 'wall_volley_racket') {
      const rw = landmarks[POSE_IDX.RIGHT_WRIST];
      const lw = landmarks[POSE_IDX.LEFT_WRIST];
      const rs = landmarks[POSE_IDX.RIGHT_SHOULDER];
      const ls = landmarks[POSE_IDX.LEFT_SHOULDER];
      const dominantRight = (rw.visibility ?? 0.5) >= (lw.visibility ?? 0.5);
      const wrist = dominantRight ? rw : lw;
      const shoulder = dominantRight ? rs : ls;
      const swingLift = this.signalSmoother.push(shoulder.y - wrist.y); // positive when racket wrist swings above shoulder height

      if (this.repPhase === 'IDLE' && swingLift >= 0.07) {
        this.repPhase = 'PEAK';
      } else if (this.repPhase === 'PEAK' && swingLift <= -0.02) {
        this.repPhase = 'IDLE';
        this.count += 1;
        this.repEvents.push({
          index: this.count,
          timestampMs: Math.round(timestampMs),
          formAngleDeg: framePosture,
          event: 'rep',
        });
        return {
          countOrValue: this.count,
          secondaryMetric: avgFormScore,
          formScore: avgFormScore,
          skeletonState: 'active',
          statusText: `Wall Volley #${this.count} · Balance ${avgFormScore}/100`,
          eventTriggered: 'rep',
        };
      }

      return {
        countOrValue: this.count,
        secondaryMetric: avgFormScore,
        formScore: avgFormScore,
        skeletonState: this.repPhase === 'PEAK' ? 'active' : 'ready',
        statusText: `Rally Active · ${this.count} Volleys (Form ${avgFormScore}/100)`,
      };
    }

    if (this.subMode === 'wall_volley_overhead') {
      const lw = landmarks[POSE_IDX.LEFT_WRIST];
      const rw = landmarks[POSE_IDX.RIGHT_WRIST];
      const ls = landmarks[POSE_IDX.LEFT_SHOULDER];
      const rs = landmarks[POSE_IDX.RIGHT_SHOULDER];
      const avgWristY = (lw.y + rw.y) / 2;
      const avgShoulderY = (ls.y + rs.y) / 2;
      const overheadLift = this.signalSmoother.push(avgShoulderY - avgWristY);

      if (this.repPhase === 'IDLE' && overheadLift >= 0.11) {
        this.repPhase = 'PEAK';
      } else if (this.repPhase === 'PEAK' && overheadLift <= 0.02) {
        this.repPhase = 'IDLE';
        this.count += 1;
        this.repEvents.push({
          index: this.count,
          timestampMs: Math.round(timestampMs),
          formAngleDeg: framePosture,
          event: 'rep',
        });
        return {
          countOrValue: this.count,
          secondaryMetric: avgFormScore,
          formScore: avgFormScore,
          skeletonState: 'active',
          statusText: `Volley #${this.count} · Platform Form ${avgFormScore}/100`,
          eventTriggered: 'rep',
        };
      }

      return {
        countOrValue: this.count,
        secondaryMetric: avgFormScore,
        formScore: avgFormScore,
        skeletonState: this.repPhase === 'PEAK' ? 'active' : 'ready',
        statusText: `Two-Hand Volley Active · ${this.count} Reps`,
      };
    }

    if (this.subMode === 'cricket_drive') {
      const lw = landmarks[POSE_IDX.LEFT_WRIST];
      const rw = landmarks[POSE_IDX.RIGHT_WRIST];
      const lk = landmarks[POSE_IDX.LEFT_KNEE];
      const la = landmarks[POSE_IDX.LEFT_ANKLE];
      const lh = landmarks[POSE_IDX.LEFT_HIP];
      const kneeFlex = this.secondarySmoother.push(calculateVectorAngle(lh, lk, la));
      const wristSwing = this.signalSmoother.push((landmarks[POSE_IDX.LEFT_SHOULDER].y + landmarks[POSE_IDX.RIGHT_SHOULDER].y) / 2 - (lw.y + rw.y) / 2);

      // Forward straight drive: high elbow/hands follow-through + bent front knee
      if (this.repPhase === 'IDLE' && wristSwing >= 0.06 && kneeFlex <= 162) {
        this.repPhase = 'PEAK';
      } else if (this.repPhase === 'PEAK' && wristSwing <= -0.04) {
        this.repPhase = 'IDLE';
        this.count += 1;
        this.repEvents.push({
          index: this.count,
          timestampMs: Math.round(timestampMs),
          minAngleDeg: Number(kneeFlex.toFixed(1)),
          formAngleDeg: framePosture,
          event: 'rep',
        });
        return {
          countOrValue: this.count,
          secondaryMetric: avgFormScore,
          formScore: avgFormScore,
          skeletonState: 'active',
          statusText: `Drive #${this.count} · Head Stability ${avgFormScore}/100`,
          eventTriggered: 'rep',
          debugFormAngle: Math.round(kneeFlex),
        };
      }

      return {
        countOrValue: this.count,
        secondaryMetric: avgFormScore,
        formScore: avgFormScore,
        skeletonState: this.repPhase === 'PEAK' ? 'active' : 'ready',
        statusText: `Shadow Drive Active · ${this.count} Reps (Head ${avgFormScore}/100)`,
        debugFormAngle: Math.round(kneeFlex),
      };
    }

    // high_knee_skip
    const lk = landmarks[POSE_IDX.LEFT_KNEE];
    const rk = landmarks[POSE_IDX.RIGHT_KNEE];
    const kneeDiff = this.signalSmoother.push(lk.y - rk.y);
    if (kneeDiff < -0.055 && this.activeSide !== 'left') {
      this.activeSide = 'left';
      this.count += 1;
      this.repEvents.push({
        index: this.count,
        timestampMs: Math.round(timestampMs),
        formAngleDeg: framePosture,
        event: 'rep',
      });
      return {
        countOrValue: this.count,
        secondaryMetric: avgFormScore,
        formScore: avgFormScore,
        skeletonState: 'active',
        statusText: `High Knee #${this.count} · Upright Form ${avgFormScore}/100`,
        eventTriggered: 'rep',
      };
    }
    if (kneeDiff > 0.055 && this.activeSide !== 'right') {
      this.activeSide = 'right';
      this.count += 1;
      this.repEvents.push({
        index: this.count,
        timestampMs: Math.round(timestampMs),
        formAngleDeg: framePosture,
        event: 'rep',
      });
      return {
        countOrValue: this.count,
        secondaryMetric: avgFormScore,
        formScore: avgFormScore,
        skeletonState: 'active',
        statusText: `High Knee #${this.count} · Upright Form ${avgFormScore}/100`,
        eventTriggered: 'rep',
      };
    }

    return {
      countOrValue: this.count,
      secondaryMetric: avgFormScore,
      formScore: avgFormScore,
      skeletonState: 'ready',
      statusText: `Sprint Cadence Active · ${this.count} Drives`,
    };
  }
}

// =========================================================================
// REALISTIC DEMO / SIMULATION GENERATOR FOR MULTI-SPORT TESTS
// =========================================================================
export function generateSimulatedMultiSportLandmarks(
  scoringMode: 'virtual_gate' | 'rep_posture',
  subMode: SportRepSubMode | undefined,
  elapsedMs: number,
  options?: { startGateX?: number; finishGateX?: number; requiredLegs?: number }
): PoseLandmark[] {
  const pose: PoseLandmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: 0.96,
  }));

  if (scoringMode === 'virtual_gate') {
    const startX = options?.startGateX ?? 0.22;
    const finishX = options?.finishGateX ?? 0.78;
    const legs = Math.max(1, options?.requiredLegs ?? 1);
    const totalMs = legs === 1 ? 6200 : 5400 * legs;
    const progress = Math.min(1, elapsedMs / totalMs);

    let xPos = startX - 0.08;
    if (legs === 1) {
      xPos = (startX - 0.08) + progress * (finishX - startX + 0.16);
    } else {
      // Out and back across legs
      const legProgress = progress * legs;
      const legIdx = Math.min(legs - 1, Math.floor(legProgress));
      const frac = legProgress - legIdx;
      const forward = legIdx % 2 === 0;
      const fromX = forward ? startX - 0.06 : finishX + 0.06;
      const toX = forward ? finishX + 0.06 : startX - 0.06;
      xPos = fromX + frac * (toX - fromX);
    }

    const stride = Math.sin(elapsedMs / 100) * 0.06;
    pose[POSE_IDX.LEFT_EAR] = { x: xPos - 0.01, y: 0.23, visibility: 0.96 };
    pose[POSE_IDX.RIGHT_EAR] = { x: xPos + 0.01, y: 0.23, visibility: 0.96 };
    pose[POSE_IDX.LEFT_SHOULDER] = { x: xPos - 0.02, y: 0.33, visibility: 0.99 };
    pose[POSE_IDX.RIGHT_SHOULDER] = { x: xPos + 0.02, y: 0.33, visibility: 0.99 };
    pose[POSE_IDX.LEFT_ELBOW] = { x: xPos - 0.05, y: 0.44, visibility: 0.95 };
    pose[POSE_IDX.RIGHT_ELBOW] = { x: xPos + 0.05, y: 0.44, visibility: 0.95 };
    pose[POSE_IDX.LEFT_WRIST] = { x: xPos - 0.06, y: 0.52, visibility: 0.95 };
    pose[POSE_IDX.RIGHT_WRIST] = { x: xPos + 0.06, y: 0.52, visibility: 0.95 };
    pose[POSE_IDX.LEFT_HIP] = { x: xPos - 0.02, y: 0.55, visibility: 0.99 };
    pose[POSE_IDX.RIGHT_HIP] = { x: xPos + 0.02, y: 0.55, visibility: 0.99 };
    pose[POSE_IDX.LEFT_KNEE] = { x: xPos - stride, y: 0.71, visibility: 0.98 };
    pose[POSE_IDX.RIGHT_KNEE] = { x: xPos + stride, y: 0.71, visibility: 0.98 };
    pose[POSE_IDX.LEFT_ANKLE] = { x: xPos - stride * 1.2, y: 0.86, visibility: 0.97 };
    pose[POSE_IDX.RIGHT_ANKLE] = { x: xPos + stride * 1.2, y: 0.86, visibility: 0.97 };
    return pose;
  }

  // Upright base athlete centered at x=0.50
  pose[POSE_IDX.LEFT_EAR] = { x: 0.47, y: 0.20, visibility: 0.97 };
  pose[POSE_IDX.RIGHT_EAR] = { x: 0.53, y: 0.20, visibility: 0.97 };
  pose[POSE_IDX.LEFT_SHOULDER] = { x: 0.42, y: 0.31, visibility: 0.99 };
  pose[POSE_IDX.RIGHT_SHOULDER] = { x: 0.58, y: 0.31, visibility: 0.99 };
  pose[POSE_IDX.LEFT_ELBOW] = { x: 0.36, y: 0.43, visibility: 0.97 };
  pose[POSE_IDX.RIGHT_ELBOW] = { x: 0.64, y: 0.43, visibility: 0.97 };
  pose[POSE_IDX.LEFT_WRIST] = { x: 0.35, y: 0.54, visibility: 0.97 };
  pose[POSE_IDX.RIGHT_WRIST] = { x: 0.65, y: 0.54, visibility: 0.97 };
  pose[POSE_IDX.LEFT_HIP] = { x: 0.44, y: 0.54, visibility: 0.99 };
  pose[POSE_IDX.RIGHT_HIP] = { x: 0.56, y: 0.54, visibility: 0.99 };
  pose[POSE_IDX.LEFT_KNEE] = { x: 0.44, y: 0.71, visibility: 0.98 };
  pose[POSE_IDX.RIGHT_KNEE] = { x: 0.56, y: 0.71, visibility: 0.98 };
  pose[POSE_IDX.LEFT_ANKLE] = { x: 0.44, y: 0.87, visibility: 0.98 };
  pose[POSE_IDX.RIGHT_ANKLE] = { x: 0.56, y: 0.87, visibility: 0.98 };

  const cycleWave = Math.sin((elapsedMs / 680) * Math.PI * 2); // ~1.47 Hz
  const slowWave = 0.5 - 0.5 * Math.cos(((elapsedMs % 1350) / 1350) * Math.PI * 2);

  if (subMode === 'ball_mastery_foot') {
    const lift = cycleWave * 0.08;
    pose[POSE_IDX.LEFT_ANKLE].y = 0.85 - Math.max(0, lift);
    pose[POSE_IDX.RIGHT_ANKLE].y = 0.85 - Math.max(0, -lift);
    pose[POSE_IDX.LEFT_KNEE].y = 0.70 - Math.max(0, lift * 0.6);
    pose[POSE_IDX.RIGHT_KNEE].y = 0.70 - Math.max(0, -lift * 0.6);
  } else if (subMode === 'stationary_dribble') {
    pose[POSE_IDX.RIGHT_WRIST].y = 0.54 + slowWave * 0.14;
    pose[POSE_IDX.RIGHT_ELBOW].y = 0.42 + slowWave * 0.07;
  } else if (subMode === 'wall_volley_racket') {
    pose[POSE_IDX.RIGHT_WRIST].y = 0.36 - slowWave * 0.19;
    pose[POSE_IDX.RIGHT_ELBOW].y = 0.39 - slowWave * 0.10;
  } else if (subMode === 'wall_volley_overhead') {
    pose[POSE_IDX.LEFT_WRIST].y = 0.31 - slowWave * 0.16;
    pose[POSE_IDX.RIGHT_WRIST].y = 0.31 - slowWave * 0.16;
    pose[POSE_IDX.LEFT_ELBOW].y = 0.38 - slowWave * 0.09;
    pose[POSE_IDX.RIGHT_ELBOW].y = 0.38 - slowWave * 0.09;
  } else if (subMode === 'cricket_drive') {
    pose[POSE_IDX.LEFT_WRIST].y = 0.41 - slowWave * 0.21;
    pose[POSE_IDX.RIGHT_WRIST].y = 0.42 - slowWave * 0.20;
    pose[POSE_IDX.LEFT_KNEE] = { x: 0.41, y: 0.71 - slowWave * 0.03, visibility: 0.99 };
    pose[POSE_IDX.LEFT_ANKLE] = { x: 0.45 + slowWave * 0.06, y: 0.87, visibility: 0.99 };
  } else if (subMode === 'high_knee_skip') {
    const drive = cycleWave * 0.11;
    pose[POSE_IDX.LEFT_KNEE].y = 0.70 - Math.max(0, drive);
    pose[POSE_IDX.RIGHT_KNEE].y = 0.70 - Math.max(0, -drive);
    pose[POSE_IDX.LEFT_ANKLE].y = 0.85 - Math.max(0, drive * 0.7);
    pose[POSE_IDX.RIGHT_ANKLE].y = 0.85 - Math.max(0, -drive * 0.7);
  }

  return pose;
}
