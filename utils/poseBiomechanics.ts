import { RepAuditEvent, SAIGender, SAITestType } from '../services/saiBenchmarkEngine.ts';

export interface PoseLandmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

// Canonical MediaPipe Pose 33-landmark indices
export const POSE_IDX = {
  NOSE: 0,
  LEFT_EAR: 7,
  RIGHT_EAR: 8,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;

export const SKELETON_CONNECTIONS: ReadonlyArray<readonly [number, number]> = [
  [11, 12], // shoulders
  [11, 13], [13, 15], // left arm
  [12, 14], [14, 16], // right arm
  [11, 23], [12, 24], // torso sides
  [23, 24], // hips
  [23, 25], [25, 27], // left leg
  [24, 26], [26, 28], // right leg
  [7, 11], [8, 12], // ear to shoulder
];

/**
 * Deterministic vector angle theta = arccos((BA . BC) / (|BA| |BC|)) in degrees [0, 180].
 */
export function calculateVectorAngle(a: PoseLandmark, b: PoseLandmark, c: PoseLandmark): number {
  const bax = a.x - b.x;
  const bay = a.y - b.y;
  const bcx = c.x - b.x;
  const bcy = c.y - b.y;

  const magBA = Math.hypot(bax, bay);
  const magBC = Math.hypot(bcx, bcy);
  const denom = magBA * magBC;
  if (denom < 1e-6) return 180;

  const dot = bax * bcx + bay * bcy;
  const cosTheta = Math.max(-1, Math.min(1, dot / denom));
  return (Math.acos(cosTheta) * 180) / Math.PI;
}

/**
 * 3-frame rolling smoothing filter to suppress sunlight noise and uniform fabric jitter.
 */
export class RollingValueSmoother {
  private buffer: number[] = [];
  private readonly windowSize: number;

  constructor(windowSize = 3) {
    this.windowSize = Math.max(1, windowSize);
  }

  push(val: number): number {
    if (!Number.isFinite(val)) return this.current();
    this.buffer.push(val);
    if (this.buffer.length > this.windowSize) {
      this.buffer.shift();
    }
    return this.current();
  }

  current(): number {
    if (this.buffer.length === 0) return 0;
    const sum = this.buffer.reduce((acc, v) => acc + v, 0);
    return sum / this.buffer.length;
  }

  reset(): void {
    this.buffer = [];
  }
}

function pickProfileSide(landmarks: PoseLandmark[]): 'left' | 'right' {
  const leftVis =
    (landmarks[POSE_IDX.LEFT_SHOULDER]?.visibility ?? 0.6) +
    (landmarks[POSE_IDX.LEFT_ELBOW]?.visibility ?? 0.6) +
    (landmarks[POSE_IDX.LEFT_HIP]?.visibility ?? 0.6);
  const rightVis =
    (landmarks[POSE_IDX.RIGHT_SHOULDER]?.visibility ?? 0.6) +
    (landmarks[POSE_IDX.RIGHT_ELBOW]?.visibility ?? 0.6) +
    (landmarks[POSE_IDX.RIGHT_HIP]?.visibility ?? 0.6);
  return leftVis >= rightVis ? 'left' : 'right';
}

export function areBodyLandmarksReady(landmarks: PoseLandmark[] | undefined, testType: SAITestType): boolean {
  if (!landmarks || landmarks.length < 29) return false;
  const checkIdx = (idx: number) => {
    const lm = landmarks[idx];
    return Boolean(lm && (lm.visibility === undefined || lm.visibility >= 0.25));
  };

  if (testType === 'plate_tapping') {
    return checkIdx(11) && checkIdx(12) && (checkIdx(15) || checkIdx(16));
  }
  if (testType === 'dash_50m') {
    return checkIdx(11) && checkIdx(12) && checkIdx(23) && checkIdx(24);
  }
  if (testType === 'pushups' || testType === 'curl_ups') {
    return (
      (checkIdx(11) || checkIdx(12)) &&
      (checkIdx(23) || checkIdx(24)) &&
      (checkIdx(25) || checkIdx(26) || checkIdx(27) || checkIdx(28))
    );
  }
  return (checkIdx(11) || checkIdx(12)) && (checkIdx(23) || checkIdx(24)) && (checkIdx(27) || checkIdx(28));
}

export interface TrackerFrameOutput {
  countOrValue: number;
  secondaryMetric?: number;
  skeletonState: 'ready' | 'active' | 'warning';
  statusText: string;
  speakWarning?: string;
  eventTriggered?: 'rep' | 'fall' | 'cycle' | 'finish_cross' | 'warning';
  autoPauseTimer?: boolean;
  autoTerminate?: boolean;
  terminationReason?: string;
  debugAngle?: number;
  debugFormAngle?: number;
  torsoMidpoint?: { x: number; y: number };
  activeWrist?: { x: number; y: number };
  activeZone?: 'left' | 'right' | 'center';
}

// =========================================================================
// 1. PUSH-UPS / MODIFIED PUSH-UPS TRACKER (Ages 9–18)
// =========================================================================
export class PushUpTracker {
  private stage: 'UP' | 'DOWN' = 'UP';
  private reps = 0;
  private minElbowInRep = 180;
  private minFormInRep = 180;
  private lastWarningAt = 0;
  private elbowSmoother = new RollingValueSmoother(3);
  private formSmoother = new RollingValueSmoother(3);
  public readonly repEvents: RepAuditEvent[] = [];

  update(landmarks: PoseLandmark[], timestampMs: number, isModified: boolean): TrackerFrameOutput {
    const side = pickProfileSide(landmarks);
    const shoulder = landmarks[side === 'left' ? POSE_IDX.LEFT_SHOULDER : POSE_IDX.RIGHT_SHOULDER];
    const elbow = landmarks[side === 'left' ? POSE_IDX.LEFT_ELBOW : POSE_IDX.RIGHT_ELBOW];
    const wrist = landmarks[side === 'left' ? POSE_IDX.LEFT_WRIST : POSE_IDX.RIGHT_WRIST];
    const hip = landmarks[side === 'left' ? POSE_IDX.LEFT_HIP : POSE_IDX.RIGHT_HIP];
    const ankleRef = landmarks[side === 'left' ? POSE_IDX.LEFT_ANKLE : POSE_IDX.RIGHT_ANKLE];
    const kneeRef = landmarks[side === 'left' ? POSE_IDX.LEFT_KNEE : POSE_IDX.RIGHT_KNEE];
    const primaryLower = isModified ? kneeRef : ankleRef;
    const lowerRef =
      primaryLower && (primaryLower.visibility === undefined || primaryLower.visibility >= 0.25)
        ? primaryLower
        : kneeRef;

    const rawElbow = calculateVectorAngle(shoulder, elbow, wrist);
    const lowerVisible = lowerRef && (lowerRef.visibility === undefined || lowerRef.visibility >= 0.25);
    const rawForm = lowerVisible ? calculateVectorAngle(shoulder, hip, lowerRef) : 170;
    const elbowAngle = this.elbowSmoother.push(rawElbow);
    const formAngle = this.formSmoother.push(rawForm);

    // Form Check: Plank >= 155 deg recommended; below 150 deg triggers sag warning and blocks rep count
    if (formAngle < 150) {
      let speakWarning: string | undefined;
      if (timestampMs - this.lastWarningAt > 3500) {
        this.lastWarningAt = timestampMs;
        speakWarning = 'Keep back straight';
      }
      return {
        countOrValue: this.reps,
        skeletonState: 'warning',
        statusText: `Hip Sag Detected (${Math.round(formAngle)}°) — Straighten Back`,
        speakWarning,
        eventTriggered: speakWarning ? 'warning' : undefined,
        debugAngle: Math.round(elbowAngle),
        debugFormAngle: Math.round(formAngle),
      };
    }

    const plankHealthy = formAngle >= 155;
    if (this.stage === 'UP') {
      if (elbowAngle <= 95 && plankHealthy) {
        this.stage = 'DOWN';
        this.minElbowInRep = elbowAngle;
        this.minFormInRep = formAngle;
      }
    } else if (this.stage === 'DOWN') {
      this.minElbowInRep = Math.min(this.minElbowInRep, elbowAngle);
      this.minFormInRep = Math.min(this.minFormInRep, formAngle);
      if (elbowAngle > 155 && plankHealthy) {
        this.stage = 'UP';
        this.reps += 1;
        this.repEvents.push({
          index: this.reps,
          timestampMs: Math.round(timestampMs),
          minAngleDeg: Number(this.minElbowInRep.toFixed(1)),
          formAngleDeg: Number(this.minFormInRep.toFixed(1)),
          event: 'rep',
        });
        return {
          countOrValue: this.reps,
          skeletonState: 'active',
          statusText: `Valid Rep #${this.reps} (${Math.round(this.minElbowInRep)}° Depth)`,
          eventTriggered: 'rep',
          debugAngle: Math.round(elbowAngle),
          debugFormAngle: Math.round(formAngle),
        };
      }
    }

    return {
      countOrValue: this.reps,
      skeletonState: this.stage === 'DOWN' ? 'active' : 'ready',
      statusText:
        this.stage === 'DOWN'
          ? `Push Up to Lockout (${Math.round(elbowAngle)}°)`
          : `Lower Chest to 90° (${Math.round(elbowAngle)}°)`,
      debugAngle: Math.round(elbowAngle),
      debugFormAngle: Math.round(formAngle),
    };
  }
}

// =========================================================================
// 2. PARTIAL CURL-UPS TRACKER (Ages 9–18)
// =========================================================================
export class PartialCurlUpTracker {
  private stage: 'DOWN' | 'UP' = 'DOWN';
  private reps = 0;
  private peakTorsoAngle = 0;
  private lastWarningAt = 0;
  private torsoSmoother = new RollingValueSmoother(3);
  private kneeSmoother = new RollingValueSmoother(3);
  public readonly repEvents: RepAuditEvent[] = [];

  update(landmarks: PoseLandmark[], timestampMs: number): TrackerFrameOutput {
    const side = pickProfileSide(landmarks);
    const ear = landmarks[side === 'left' ? POSE_IDX.LEFT_EAR : POSE_IDX.RIGHT_EAR];
    const shoulder = landmarks[side === 'left' ? POSE_IDX.LEFT_SHOULDER : POSE_IDX.RIGHT_SHOULDER];
    const hip = landmarks[side === 'left' ? POSE_IDX.LEFT_HIP : POSE_IDX.RIGHT_HIP];
    const knee = landmarks[side === 'left' ? POSE_IDX.LEFT_KNEE : POSE_IDX.RIGHT_KNEE];
    const ankle = landmarks[side === 'left' ? POSE_IDX.LEFT_ANKLE : POSE_IDX.RIGHT_ANKLE];

    const rawKneeAngle = calculateVectorAngle(hip, knee, ankle);
    const kneeAngle = this.kneeSmoother.push(rawKneeAngle);

    // Torso-to-floor inclination angle using Hip -> Shoulder vector (plus slight ear-shoulder blend)
    const dx = Math.abs(shoulder.x - hip.x);
    const dy = Math.max(0, hip.y - shoulder.y); // y increases downward in normalized image coords
    const torsoAngleRad = Math.atan2(dy, Math.max(1e-4, dx));
    const earFactor = ear ? Math.max(0, hip.y - ear.y) * 0.1 : 0;
    const rawTorsoDeg = Math.min(90, (torsoAngleRad * 180) / Math.PI + earFactor * 5);
    const torsoAngle = this.torsoSmoother.push(rawTorsoDeg);

    // Form check: knees bent between 80° and 110° (soft tolerance band 75–115° before warning)
    const kneesValid = kneeAngle >= 75 && kneeAngle <= 115;
    if (!kneesValid) {
      let speakWarning: string | undefined;
      if (timestampMs - this.lastWarningAt > 4000) {
        this.lastWarningAt = timestampMs;
        speakWarning = 'Keep knees bent at 90 degrees';
      }
      return {
        countOrValue: this.reps,
        skeletonState: 'warning',
        statusText: `Bend Knees 80°–110° (Current ${Math.round(kneeAngle)}°)`,
        speakWarning,
        eventTriggered: speakWarning ? 'warning' : undefined,
        debugAngle: Math.round(torsoAngle),
        debugFormAngle: Math.round(kneeAngle),
      };
    }

    if (this.stage === 'DOWN') {
      if (torsoAngle >= 35) {
        this.stage = 'UP';
        this.peakTorsoAngle = torsoAngle;
      }
    } else if (this.stage === 'UP') {
      this.peakTorsoAngle = Math.max(this.peakTorsoAngle, torsoAngle);
      if (torsoAngle < 15) {
        this.stage = 'DOWN';
        this.reps += 1;
        this.repEvents.push({
          index: this.reps,
          timestampMs: Math.round(timestampMs),
          peakAngleDeg: Number(this.peakTorsoAngle.toFixed(1)),
          formAngleDeg: Number(kneeAngle.toFixed(1)),
          event: 'rep',
        });
        return {
          countOrValue: this.reps,
          skeletonState: 'active',
          statusText: `Curl-Up #${this.reps} Recorded (Peak ${Math.round(this.peakTorsoAngle)}°)`,
          eventTriggered: 'rep',
          debugAngle: Math.round(torsoAngle),
          debugFormAngle: Math.round(kneeAngle),
        };
      }
    }

    return {
      countOrValue: this.reps,
      skeletonState: this.stage === 'UP' ? 'active' : 'ready',
      statusText:
        this.stage === 'UP'
          ? `Lower Shoulders to Mat (${Math.round(torsoAngle)}°)`
          : `Curl Up to 35°+ (${Math.round(torsoAngle)}°)`,
      debugAngle: Math.round(torsoAngle),
      debugFormAngle: Math.round(kneeAngle),
    };
  }
}

// =========================================================================
// 3. FLAMINGO BALANCE TRACKER (Ages 5–8)
// =========================================================================
export class FlamingoBalanceTracker {
  private isBalancing = false;
  private hasStartedOnce = false;
  private falls = 0;
  private balanceAccumulatedMs = 0;
  private lastTimestampMs: number | null = null;
  private ankleDiffSmoother = new RollingValueSmoother(3);
  public readonly repEvents: RepAuditEvent[] = [];

  update(landmarks: PoseLandmark[], timestampMs: number): TrackerFrameOutput {
    const leftAnkle = landmarks[POSE_IDX.LEFT_ANKLE];
    const rightAnkle = landmarks[POSE_IDX.RIGHT_ANKLE];
    const rawDiff = Math.abs(leftAnkle.y - rightAnkle.y);
    const ankleDiff = this.ankleDiffSmoother.push(rawDiff);

    const deltaMs = this.lastTimestampMs !== null ? Math.max(0, Math.min(250, timestampMs - this.lastTimestampMs)) : 0;
    this.lastTimestampMs = timestampMs;

    if (!this.isBalancing && ankleDiff > 0.08) {
      this.isBalancing = true;
      this.hasStartedOnce = true;
    } else if (this.isBalancing && ankleDiff <= 0.03) {
      this.isBalancing = false;
      this.falls += 1;
      this.repEvents.push({
        index: this.falls,
        timestampMs: Math.round(timestampMs),
        minAngleDeg: Number((ankleDiff * 100).toFixed(1)),
        event: 'fall',
      });

      // SAI Official Rule: >15 falls within the first 30 seconds -> auto-terminate
      if (this.balanceAccumulatedMs <= 30000 && this.falls > 15) {
        return {
          countOrValue: this.falls,
          secondaryMetric: this.balanceAccumulatedMs,
          skeletonState: 'warning',
          statusText: 'Test Terminated: >15 Falls in First 30s (SAI Rule)',
          speakWarning: 'Test stopped. Over 15 falls in 30 seconds.',
          eventTriggered: 'fall',
          autoPauseTimer: true,
          autoTerminate: true,
          terminationReason: 'SAI Rule: Exceeded 15 balance falls within first 30 seconds',
        };
      }

      return {
        countOrValue: this.falls,
        secondaryMetric: this.balanceAccumulatedMs,
        skeletonState: 'warning',
        statusText: `Fall #${this.falls} Detected — Timer Paused`,
        speakWarning: `Fall ${this.falls}`,
        eventTriggered: 'fall',
        autoPauseTimer: true,
      };
    }

    if (this.isBalancing) {
      this.balanceAccumulatedMs += deltaMs;
    }

    return {
      countOrValue: this.falls,
      secondaryMetric: this.balanceAccumulatedMs,
      skeletonState: this.isBalancing ? 'active' : 'ready',
      statusText: this.isBalancing
        ? `Balancing Stable (Lift Δ ${(ankleDiff * 100).toFixed(1)}%)`
        : this.hasStartedOnce
        ? 'Foot Down — Lift Leg to Resume 60s Timer'
        : 'Lift One Leg to Auto-Start 60s Timer',
      autoPauseTimer: !this.isBalancing,
    };
  }
}

// =========================================================================
// 4. PLATE TAPPING TRACKER (Ages 5–8)
// =========================================================================
export class PlateTappingTracker {
  private lastZone: 'left' | 'right' | null = null;
  private startZone: 'left' | 'right' | null = null;
  private taps = 0;
  private cycles = 0;
  private startedAtMs: number | null = null;
  private wristXSmoother = new RollingValueSmoother(3);
  public readonly repEvents: RepAuditEvent[] = [];

  update(landmarks: PoseLandmark[], timestampMs: number): TrackerFrameOutput {
    const lw = landmarks[POSE_IDX.LEFT_WRIST];
    const rw = landmarks[POSE_IDX.RIGHT_WRIST];
    // Choose whichever wrist has higher visibility or is positioned higher/more active
    const useRight = (rw?.visibility ?? 0.5) >= (lw?.visibility ?? 0.5);
    const active = useRight ? rw : lw;
    const x = this.wristXSmoother.push(active.x);
    const y = active.y;

    let currentZone: 'left' | 'right' | 'center' = 'center';
    if (y >= 0.15 && y <= 0.90) {
      if (x <= 0.38) currentZone = 'left';
      else if (x >= 0.62) currentZone = 'right';
    }

    if (currentZone === 'left' || currentZone === 'right') {
      if (this.lastZone === null) {
        this.lastZone = currentZone;
        this.startZone = currentZone;
        this.startedAtMs = timestampMs;
        this.taps = 1;
      } else if (currentZone !== this.lastZone) {
        this.lastZone = currentZone;
        this.taps += 1;

        if (currentZone === this.startZone) {
          this.cycles += 1;
          const elapsedSec = this.startedAtMs !== null ? (timestampMs - this.startedAtMs) / 1000 : 0;
          this.repEvents.push({
            index: this.cycles,
            timestampMs: Math.round(timestampMs - (this.startedAtMs ?? timestampMs)),
            event: 'cycle',
          });

          if (this.cycles >= 25) {
            return {
              countOrValue: Number(elapsedSec.toFixed(2)),
              secondaryMetric: this.cycles,
              skeletonState: 'active',
              statusText: `25 Cycles Complete in ${elapsedSec.toFixed(2)}s!`,
              eventTriggered: 'cycle',
              autoTerminate: true,
              activeWrist: { x, y },
              activeZone: currentZone,
            };
          }

          return {
            countOrValue: Number(elapsedSec.toFixed(2)),
            secondaryMetric: this.cycles,
            skeletonState: 'active',
            statusText: `Cycle ${this.cycles}/25 (${this.taps} Taps)`,
            eventTriggered: 'cycle',
            activeWrist: { x, y },
            activeZone: currentZone,
          };
        }
      }
    }

    const elapsedSec = this.startedAtMs !== null ? (timestampMs - this.startedAtMs) / 1000 : 0;
    return {
      countOrValue: Number(elapsedSec.toFixed(2)),
      secondaryMetric: this.cycles,
      skeletonState: this.startedAtMs !== null ? 'active' : 'ready',
      statusText:
        this.startedAtMs === null
          ? 'Touch Left or Right Disc Target to Auto-Start'
          : `Cycle ${this.cycles}/25 · ${elapsedSec.toFixed(2)}s`,
      activeWrist: { x, y },
      activeZone: currentZone,
    };
  }
}

// =========================================================================
// 5. 50M DASH FINISH-LINE TRIPWIRE TRACKER (Ages 9–18)
// =========================================================================
export class SprintTripwireTracker {
  private gunTimestampMs: number | null = null;
  private initialSide: 'left' | 'right' | null = null;
  private finished = false;
  private finishTimeSec = 0;
  private torsoXSmoother = new RollingValueSmoother(3);
  public readonly repEvents: RepAuditEvent[] = [];

  startGun(timestampMs: number): void {
    this.gunTimestampMs = timestampMs;
    this.initialSide = null;
    this.finished = false;
    this.finishTimeSec = 0;
    this.torsoXSmoother.reset();
  }

  update(landmarks: PoseLandmark[], timestampMs: number): TrackerFrameOutput {
    const ls = landmarks[POSE_IDX.LEFT_SHOULDER];
    const rs = landmarks[POSE_IDX.RIGHT_SHOULDER];
    const lh = landmarks[POSE_IDX.LEFT_HIP];
    const rh = landmarks[POSE_IDX.RIGHT_HIP];

    const rawMidX = (ls.x + rs.x + lh.x + rh.x) / 4;
    const midY = (ls.y + rs.y + lh.y + rh.y) / 4;
    const midX = this.torsoXSmoother.push(rawMidX);

    if (this.gunTimestampMs === null) {
      return {
        countOrValue: 0,
        skeletonState: 'ready',
        statusText: 'Tap "Start Gun (Beep)" When Runner Is on Start Line',
        torsoMidpoint: { x: midX, y: midY },
      };
    }

    if (this.finished) {
      return {
        countOrValue: this.finishTimeSec,
        skeletonState: 'active',
        statusText: `Finish Line Crossed: ${this.finishTimeSec.toFixed(2)}s`,
        torsoMidpoint: { x: midX, y: midY },
      };
    }

    const elapsedSec = Math.max(0, (timestampMs - this.gunTimestampMs) / 1000);

    // Establish initial runner side away from center line (0.50)
    if (this.initialSide === null) {
      if (midX < 0.45) this.initialSide = 'left';
      else if (midX > 0.55) this.initialSide = 'right';
    }

    const crossedFromLeft = this.initialSide === 'left' && midX >= 0.5;
    const crossedFromRight = this.initialSide === 'right' && midX <= 0.5;
    const directCross = this.initialSide === null && elapsedSec >= 0.8 && Math.abs(midX - 0.5) <= 0.04;

    if (elapsedSec >= 0.3 && (crossedFromLeft || crossedFromRight || directCross)) {
      this.finished = true;
      this.finishTimeSec = Number(elapsedSec.toFixed(2));
      this.repEvents.push({
        index: 1,
        timestampMs: Math.round(elapsedSec * 1000),
        event: 'finish_cross',
      });
      return {
        countOrValue: this.finishTimeSec,
        skeletonState: 'active',
        statusText: `Finish Tripwire Triggered: ${this.finishTimeSec.toFixed(2)}s`,
        eventTriggered: 'finish_cross',
        autoTerminate: true,
        torsoMidpoint: { x: midX, y: midY },
      };
    }

    return {
      countOrValue: Number(elapsedSec.toFixed(2)),
      skeletonState: 'active',
      statusText: `Sprint Active · Torso @ ${Math.round(midX * 100)}% (Tripwire 50%)`,
      torsoMidpoint: { x: midX, y: midY },
    };
  }
}

// =========================================================================
// 6. REALISTIC SIMULATION LANDMARK GENERATOR (DEMO MODE)
// =========================================================================
function createEmptyPose(): PoseLandmark[] {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.95 }));
}

export function generateSimulatedPoseLandmarks(
  testType: SAITestType,
  elapsedMs: number,
  gender: SAIGender
): PoseLandmark[] {
  const pose = createEmptyPose();

  if (testType === 'pushups') {
    const isModified = gender === 'Female';
    // 2.2s per push-up cycle
    const phase = (elapsedMs % 2200) / 2200;
    const dip = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2); // 0 (UP) -> 1 (DOWN) -> 0 (UP)

    const wristX = 0.25;
    const wristY = 0.78;
    const ankleX = 0.82;
    const ankleY = 0.78;
    const kneeX = 0.68;
    const kneeY = isModified ? 0.78 : 0.78 - 0.08 * (1 - dip * 0.45);
    const hipX = 0.56;
    const shoulderX = 0.31;

    // Keep straight line between anchor (ankle/knee) -> hip -> shoulder
    const anchorX = isModified ? kneeX : ankleX;
    const anchorY = isModified ? kneeY : ankleY;
    const shoulderY = 0.46 + dip * 0.22; // lowers chest sharply down to wrist level
    const slope = (shoulderY - anchorY) / (shoulderX - anchorX);
    const hipY = anchorY + slope * (hipX - anchorX);

    // Elbow flexes outward as shoulder drops
    const elbowX = shoulderX - 0.06 - dip * 0.09;
    const elbowY = (shoulderY + wristY) / 2;

    const setSide = (s: number, e: number, w: number, h: number, k: number, a: number) => {
      pose[s] = { x: shoulderX, y: shoulderY, visibility: 0.99 };
      pose[e] = { x: elbowX, y: elbowY, visibility: 0.99 };
      pose[w] = { x: wristX, y: wristY, visibility: 0.99 };
      pose[h] = { x: hipX, y: hipY, visibility: 0.99 };
      pose[k] = { x: kneeX, y: kneeY, visibility: 0.99 };
      pose[a] = { x: ankleX, y: ankleY, visibility: 0.99 };
    };
    setSide(11, 13, 15, 23, 25, 27);
    setSide(12, 14, 16, 24, 26, 28);
    pose[7] = { x: shoulderX - 0.05, y: shoulderY - 0.04, visibility: 0.95 };
    pose[8] = { x: shoulderX - 0.05, y: shoulderY - 0.04, visibility: 0.95 };
    return pose;
  }

  if (testType === 'curl_ups') {
    const phase = (elapsedMs % 2000) / 2000;
    const curl = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2); // 0 (DOWN 6 deg) -> 1 (UP 45 deg)
    const torsoDeg = 6 + curl * 42;
    const rad = (torsoDeg * Math.PI) / 180;

    const hipX = 0.50;
    const hipY = 0.76;
    const torsoLen = 0.28;
    const shoulderX = hipX - Math.cos(rad) * torsoLen;
    const shoulderY = hipY - Math.sin(rad) * torsoLen;

    // 90-degree bent knee
    const kneeX = 0.68;
    const kneeY = 0.56;
    const ankleX = 0.84;
    const ankleY = 0.76;

    const setSide = (ear: number, s: number, e: number, w: number, h: number, k: number, a: number) => {
      pose[ear] = { x: shoulderX - 0.05, y: shoulderY - 0.05, visibility: 0.96 };
      pose[s] = { x: shoulderX, y: shoulderY, visibility: 0.99 };
      pose[e] = { x: shoulderX + 0.08, y: shoulderY + 0.06, visibility: 0.96 };
      pose[w] = { x: shoulderX + 0.18, y: shoulderY + 0.05, visibility: 0.96 };
      pose[h] = { x: hipX, y: hipY, visibility: 0.99 };
      pose[k] = { x: kneeX, y: kneeY, visibility: 0.99 };
      pose[a] = { x: ankleX, y: ankleY, visibility: 0.99 };
    };
    setSide(7, 11, 13, 15, 23, 25, 27);
    setSide(8, 12, 14, 16, 24, 26, 28);
    return pose;
  }

  if (testType === 'flamingo') {
    // Stable single-leg balance with a brief intentional tap/fall every ~14 seconds
    const cycleMs = elapsedMs % 14000;
    const isFalling = cycleMs > 12500;
    const lift = isFalling ? 0.01 : 0.14;

    pose[11] = { x: 0.43, y: 0.30, visibility: 0.98 };
    pose[12] = { x: 0.57, y: 0.30, visibility: 0.98 };
    pose[13] = { x: 0.36, y: 0.40, visibility: 0.96 };
    pose[14] = { x: 0.64, y: 0.40, visibility: 0.96 };
    pose[15] = { x: 0.32, y: 0.48, visibility: 0.96 };
    pose[16] = { x: 0.68, y: 0.48, visibility: 0.96 };
    pose[23] = { x: 0.45, y: 0.54, visibility: 0.99 };
    pose[24] = { x: 0.55, y: 0.54, visibility: 0.99 };
    pose[25] = { x: 0.45, y: 0.70, visibility: 0.99 };
    pose[26] = { x: 0.58, y: 0.68 - lift * 0.3, visibility: 0.99 };
    pose[27] = { x: 0.45, y: 0.86, visibility: 0.99 };
    pose[28] = { x: 0.56, y: 0.86 - lift, visibility: 0.99 };
    pose[7] = { x: 0.47, y: 0.22, visibility: 0.95 };
    pose[8] = { x: 0.53, y: 0.22, visibility: 0.95 };
    return pose;
  }

  if (testType === 'plate_tapping') {
    // Fast alternating left <-> right wrist sweeps (1 cycle ~ 680ms)
    const phase = (elapsedMs % 680) / 680;
    const sweep = Math.cos(phase * Math.PI * 2); // +1 right, -1 left
    const wristX = 0.5 + sweep * 0.25; // swings between 0.25 (left disc) and 0.75 (right disc)
    const wristY = 0.58 - Math.abs(Math.sin(phase * Math.PI * 2)) * 0.08;

    pose[11] = { x: 0.41, y: 0.34, visibility: 0.99 };
    pose[12] = { x: 0.59, y: 0.34, visibility: 0.99 };
    pose[13] = { x: 0.44, y: 0.48, visibility: 0.98 };
    pose[14] = { x: 0.58 + sweep * 0.08, y: 0.46, visibility: 0.98 };
    pose[15] = { x: 0.50, y: 0.58, visibility: 0.60 }; // non-dominant resting center
    pose[16] = { x: wristX, y: wristY, visibility: 0.99 }; // tapping wrist
    pose[23] = { x: 0.43, y: 0.66, visibility: 0.95 };
    pose[24] = { x: 0.57, y: 0.66, visibility: 0.95 };
    pose[7] = { x: 0.47, y: 0.24, visibility: 0.95 };
    pose[8] = { x: 0.53, y: 0.24, visibility: 0.95 };
    return pose;
  }

  if (testType === 'dash_50m') {
    // Runner sprints from left (x=0.12) across center finish line (0.50) over ~7.2s
    const progress = Math.min(1, elapsedMs / 7200);
    const runnerX = 0.14 + progress * 0.48; // crosses 0.50 around ~5.4s–7.2s
    const stride = Math.sin(elapsedMs / 95) * 0.07;

    pose[11] = { x: runnerX - 0.02, y: 0.34, visibility: 0.99 };
    pose[12] = { x: runnerX + 0.02, y: 0.34, visibility: 0.99 };
    pose[13] = { x: runnerX - 0.05, y: 0.45, visibility: 0.95 };
    pose[14] = { x: runnerX + 0.05, y: 0.43, visibility: 0.95 };
    pose[15] = { x: runnerX - 0.04, y: 0.52, visibility: 0.92 };
    pose[16] = { x: runnerX + 0.07, y: 0.48, visibility: 0.92 };
    pose[23] = { x: runnerX - 0.02, y: 0.56, visibility: 0.99 };
    pose[24] = { x: runnerX + 0.02, y: 0.56, visibility: 0.99 };
    pose[25] = { x: runnerX - stride, y: 0.72, visibility: 0.97 };
    pose[26] = { x: runnerX + stride, y: 0.70, visibility: 0.97 };
    pose[27] = { x: runnerX - stride * 1.4, y: 0.86, visibility: 0.95 };
    pose[28] = { x: runnerX + stride * 1.4, y: 0.84, visibility: 0.95 };
    pose[7] = { x: runnerX, y: 0.24, visibility: 0.95 };
    pose[8] = { x: runnerX + 0.02, y: 0.24, visibility: 0.95 };
    return pose;
  }

  return pose;
}
