import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Camera,
  Video,
  Play,
  Square,
  RotateCcw,
  X,
  CheckCircle2,
  HardDrive,
  Trash2,
  Ruler,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Volume2,
  VolumeX,
  Crosshair,
  Timer,
  Activity,
  Sparkles,
} from 'lucide-react';
import { CoachingSportId, PlayerProfileData } from '../../services/academyService';
import { RepAuditEvent } from '../../services/saiBenchmarkEngine';
import {
  MULTI_SPORT_VIDEO_TESTS,
  SUPPORTED_VIDEO_SPORTS,
  SportSkillVideoTestDefinition,
  MultiSportVideoTestId,
  getVideoTestsForSport,
} from '../../services/sportSkillVideoTests';
import {
  localAcademyStore,
  buildGuidelineCacheKey,
  LocalVideoClipMetadata,
  LocalAcademyStorageStats,
} from '../../services/localAcademyStore';
import { loadPoseLandmarker, PoseLandmarkerLike } from '../../utils/mediapipePoseLoader';
import { PoseLandmark, SKELETON_CONNECTIONS } from '../../utils/poseBiomechanics';
import {
  VirtualGateTimerTracker,
  SportRepPostureTracker,
  areMultiSportLandmarksReady,
  generateSimulatedMultiSportLandmarks,
} from '../../utils/sportSkillTrackers';
import { audioCueEngine } from '../../utils/audioCueEngine';
import { showToast } from '../../services/toast';

export interface CapturedVideoAssessmentResult {
  test: SportSkillVideoTestDefinition;
  score: number;
  unit: string;
  lowerIsBetter: boolean;
  formScore: number;
  recordedBlob: Blob | null;
  mimeType: string;
  durationSec: number;
  repEvents: RepAuditEvent[];
  simulationMode: boolean;
}

interface MultiSportVideoAssessmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  player: PlayerProfileData | null;
  initialSport?: CoachingSportId;
  initialTestId?: MultiSportVideoTestId;
  onAssessmentCaptured: (result: CapturedVideoAssessmentResult) => void;
}

function getSupportedRecorderMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return 'video/webm';
  const candidates = ['video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
  for (const mime of candidates) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return 'video/webm';
}

export const MultiSportVideoAssessmentModal: React.FC<MultiSportVideoAssessmentModalProps> = ({
  isOpen,
  onClose,
  player,
  initialSport,
  initialTestId,
  onAssessmentCaptured,
}) => {
  const defaultSport: CoachingSportId =
    initialSport && SUPPORTED_VIDEO_SPORTS.includes(initialSport)
      ? initialSport
      : player?.sport && SUPPORTED_VIDEO_SPORTS.includes(player.sport)
      ? player.sport
      : 'football';

  const [selectedSport, setSelectedSport] = useState<CoachingSportId>(defaultSport);
  const sportTests = getVideoTestsForSport(selectedSport);
  const [selectedTestId, setSelectedTestId] = useState<MultiSportVideoTestId>(
    initialTestId || sportTests[0]?.id || 'fb_12m_slalom'
  );

  const activeTest: SportSkillVideoTestDefinition =
    MULTI_SPORT_VIDEO_TESTS.find((t) => t.id === selectedTestId) ||
    sportTests[0] ||
    MULTI_SPORT_VIDEO_TESTS[0];

  // Offline guideline cache state
  const [showSetupGuide, setShowSetupGuide] = useState<boolean>(true);
  const [guidelineCachedOffline, setGuidelineCachedOffline] = useState<boolean>(false);

  // Storage management drawer state
  const [showStorageManager, setShowStorageManager] = useState<boolean>(false);
  const [storageStats, setStorageStats] = useState<LocalAcademyStorageStats>({
    clipCount: 0,
    totalBytes: 0,
    totalMB: 0,
    guidelineCount: 0,
    assessmentCount: 0,
  });
  const [savedClipsMeta, setSavedClipsMeta] = useState<LocalVideoClipMetadata[]>([]);
  const [replayClipUrl, setReplayClipUrl] = useState<string | null>(null);
  const [replayClipLabel, setReplayClipLabel] = useState<string>('');

  // Video & Pose Engine state
  const [simulationMode, setSimulationMode] = useState<boolean>(true);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [modelLoading, setModelLoading] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Virtual Gate Calibration state
  const [startGateX, setStartGateX] = useState<number>(0.22);
  const [finishGateX, setFinishGateX] = useState<number>(0.78);
  const [gateLegs, setGateLegs] = useState<number>(activeTest.requiredGateLegs || 1);
  const [activeGatePlacement, setActiveGatePlacement] = useState<'start' | 'finish'>('start');

  // Trial execution state
  const [trialState, setTrialState] = useState<'idle' | 'running' | 'completed'>('idle');
  const [timeLeftSec, setTimeLeftSec] = useState<number>(activeTest.durationSec);
  const [liveScore, setLiveScore] = useState<number>(0);
  const [liveFormScore, setLiveFormScore] = useState<number>(90);
  const [statusBanner, setStatusBanner] = useState<string>('Ready to start trial');
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedMimeType, setRecordedMimeType] = useState<string>('video/webm');
  const [recordedPreviewUrl, setRecordedPreviewUrl] = useState<string | null>(null);
  const [recordedDurationSec, setRecordedDurationSec] = useState<number>(0);
  const [repEvents, setRepEvents] = useState<RepAuditEvent[]>([]);

  // Refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<PoseLandmarkerLike | null>(null);
  const rafRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<BlobPart[]>([]);
  const gateTrackerRef = useRef<VirtualGateTimerTracker | null>(null);
  const repTrackerRef = useRef<SportRepPostureTracker | null>(null);
  const trialStartMsRef = useRef<number>(0);
  const lastFrameMsRef = useRef<number>(0);
  const trialStateRef = useRef<'idle' | 'running' | 'completed'>('idle');
  const lastSavedVideoUrlRef = useRef<string | null>(null);
  const liveScoreRef = useRef<number>(0);
  const liveFormScoreRef = useRef<number>(90);
  const lastDisplayedTimeRef = useRef<number>(-1);
  const recordedPreviewUrlRef = useRef<string | null>(null);
  const replayClipUrlRef = useRef<string | null>(null);

  useEffect(() => {
    trialStateRef.current = trialState;
  }, [trialState]);

  useEffect(() => {
    liveScoreRef.current = liveScore;
  }, [liveScore]);

  useEffect(() => {
    liveFormScoreRef.current = liveFormScore;
  }, [liveFormScore]);

  useEffect(() => {
    recordedPreviewUrlRef.current = recordedPreviewUrl;
  }, [recordedPreviewUrl]);

  useEffect(() => {
    replayClipUrlRef.current = replayClipUrl;
  }, [replayClipUrl]);

  const refreshStorageInfo = useCallback(async () => {
    const [stats, clips] = await Promise.all([
      localAcademyStore.getStorageStats(),
      localAcademyStore.getAllVideoClipsMetadata(),
    ]);
    setStorageStats(stats);
    setSavedClipsMeta(clips);
  }, []);

  // Sync sport when modal opens
  useEffect(() => {
    if (!isOpen) return;
    if (initialSport && SUPPORTED_VIDEO_SPORTS.includes(initialSport)) {
      setSelectedSport(initialSport);
      const tests = getVideoTestsForSport(initialSport);
      if (tests.length > 0 && !initialTestId) {
        setSelectedTestId(tests[0].id);
      }
    }
    if (initialTestId) {
      const found = MULTI_SPORT_VIDEO_TESTS.find((t) => t.id === initialTestId);
      if (found) {
        setSelectedSport(found.sport);
        setSelectedTestId(found.id);
      }
    }
    refreshStorageInfo();
  }, [isOpen, initialSport, initialTestId, refreshStorageInfo]);

  // Cache selected test guideline automatically into IndexedDB for offline field access
  useEffect(() => {
    if (!isOpen) return;
    const playerAge = player?.age || 12;
    const key = buildGuidelineCacheKey(activeTest.sport, activeTest.id, playerAge);

    let cancelled = false;
    (async () => {
      const existing = await localAcademyStore.getGuideline(key);
      if (!existing) {
        await localAcademyStore.saveGuideline({
          key,
          sport: activeTest.sport,
          testId: activeTest.id,
          age: playerAge,
          guideline: activeTest.guideline,
          cameraPlacementDistance: activeTest.cameraPlacementDistance,
          updatedAt: new Date().toISOString(),
        });
      }
      if (!cancelled) {
        setGuidelineCachedOffline(true);
        refreshStorageInfo();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, activeTest, player?.age, refreshStorageInfo]);

  // Reset trial state when switching sport/test
  useEffect(() => {
    setGateLegs(activeTest.requiredGateLegs || 1);
    setTimeLeftSec(activeTest.durationSec);
    setTrialState('idle');
    setLiveScore(0);
    setLiveFormScore(92);
    setStatusBanner(
      activeTest.scoringMode === 'virtual_gate'
        ? 'Align Start & Finish gates on camera preview, then tap Start Trial'
        : `Ready for ${activeTest.durationSec}s Pose Rep & Posture Counter`
    );
    setRecordedBlob(null);
    if (recordedPreviewUrlRef.current) {
      URL.revokeObjectURL(recordedPreviewUrlRef.current);
      recordedPreviewUrlRef.current = null;
      setRecordedPreviewUrl(null);
    }
    setRepEvents([]);
  }, [activeTest.id]);

  // Keep tracker gates in sync when adjusted live
  useEffect(() => {
    if (gateTrackerRef.current) {
      gateTrackerRef.current.setGates(startGateX, finishGateX);
    }
  }, [startGateX, finishGateX]);

  const stopMediaRecorder = useCallback((): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const recorder = recorderRef.current;
      if (!recorder || recorder.state === 'inactive') {
        resolve(null);
        return;
      }

      const handleStop = () => {
        const mime = recorder.mimeType || getSupportedRecorderMimeType();
        const chunks = recordedChunksRef.current;
        recorderRef.current = null;
        if (!chunks || chunks.length === 0) {
          resolve(null);
          return;
        }
        const blob = new Blob(chunks, { type: mime });
        setRecordedMimeType(mime);
        setRecordedBlob(blob);
        const url = URL.createObjectURL(blob);
        setRecordedPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        resolve(blob);
      };

      recorder.onstop = handleStop;
      try {
        recorder.stop();
      } catch {
        resolve(null);
      }
    });
  }, []);

  const stopCameraAndLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      void stopMediaRecorder();
      stopCameraAndLoop();
      if (replayClipUrlRef.current) {
        URL.revokeObjectURL(replayClipUrlRef.current);
        replayClipUrlRef.current = null;
        setReplayClipUrl(null);
      }
      if (recordedPreviewUrlRef.current) {
        URL.revokeObjectURL(recordedPreviewUrlRef.current);
        recordedPreviewUrlRef.current = null;
        setRecordedPreviewUrl(null);
      }
      if (lastSavedVideoUrlRef.current) {
        URL.revokeObjectURL(lastSavedVideoUrlRef.current);
        lastSavedVideoUrlRef.current = null;
      }
    }
  }, [isOpen, stopCameraAndLoop, stopMediaRecorder]);

  useEffect(() => {
    return () => {
      if (replayClipUrlRef.current) URL.revokeObjectURL(replayClipUrlRef.current);
      if (recordedPreviewUrlRef.current) URL.revokeObjectURL(recordedPreviewUrlRef.current);
      if (lastSavedVideoUrlRef.current) URL.revokeObjectURL(lastSavedVideoUrlRef.current);
    };
  }, []);

  const finishTrial = useCallback(
    async (finalScore: number, finalFormScore: number, events: RepAuditEvent[]) => {
      if (trialStateRef.current === 'completed') return;
      trialStateRef.current = 'completed';
      setTrialState('completed');
      setLiveScore(finalScore);
      setLiveFormScore(finalFormScore);
      setRepEvents(events);
      const durationElapsed = Math.max(
        1,
        Number(((performance.now() - trialStartMsRef.current) / 1000).toFixed(1))
      );
      setRecordedDurationSec(durationElapsed);
      audioCueEngine.playFinish();
      await stopMediaRecorder();
    },
    [stopMediaRecorder]
  );

  // Canvas & Pose Processing Loop
  useEffect(() => {
    if (!isOpen) return;

    let active = true;

    const drawFrame = (nowMs: number) => {
      if (!active) return;
      const canvas = canvasRef.current;
      if (!canvas) {
        rafRef.current = requestAnimationFrame(drawFrame);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafRef.current = requestAnimationFrame(drawFrame);
        return;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // 1. Background: live camera feed OR crisp simulation court grid
      let landmarks: PoseLandmark[] | undefined;
      if (!simulationMode && cameraActive && videoRef.current && videoRef.current.readyState >= 2) {
        ctx.drawImage(videoRef.current, 0, 0, w, h);
        if (landmarkerRef.current && nowMs - lastFrameMsRef.current >= 28) {
          lastFrameMsRef.current = nowMs;
          try {
            const detected = landmarkerRef.current.detectForVideo(videoRef.current, nowMs);
            landmarks = detected?.landmarks?.[0] as PoseLandmark[] | undefined;
          } catch {
            // Skip transient frame detection error
          }
        }
      } else {
        // Simulation / Preview Backdrop
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(1, '#1e293b');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Court grid lines
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx <= w; gx += w / 8) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, h);
          ctx.stroke();
        }
        for (let gy = 0; gy <= h; gy += h / 6) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(w, gy);
          ctx.stroke();
        }

        const simElapsed =
          trialStateRef.current === 'running' ? Math.max(0, nowMs - trialStartMsRef.current) : nowMs * 0.4;
        landmarks = generateSimulatedMultiSportLandmarks(
          activeTest.scoringMode,
          activeTest.repSubMode,
          simElapsed,
          {
            startGateX,
            finishGateX,
            requiredLegs: gateLegs,
          }
        );
      }

      // 2. Draw Virtual Gate lines when in virtual_gate mode
      if (activeTest.scoringMode === 'virtual_gate') {
        const sx = Math.round(startGateX * w);
        const fx = Math.round(finishGateX * w);

        // Start gate line
        ctx.save();
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, h);
        ctx.stroke();
        ctx.fillStyle = '#10B981';
        ctx.fillRect(sx - 38, 10, 76, 22);
        ctx.fillStyle = '#022c22';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('START GATE', sx, 25);

        // Finish gate line
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(fx, 0);
        ctx.lineTo(fx, h);
        ctx.stroke();
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(fx - 40, 10, 80, 22);
        ctx.fillStyle = '#451a03';
        ctx.fillText('FINISH GATE', fx, 25);
        ctx.restore();
      }

      // 3. Evaluate Tracker when running
      let skelColor = '#38BDF8';
      if (trialStateRef.current === 'running') {
        const elapsedMs = nowMs - trialStartMsRef.current;

        if (activeTest.scoringMode === 'rep_posture') {
          const remaining = Math.max(0, activeTest.durationSec - elapsedMs / 1000);
          const roundedRemaining = Number(remaining.toFixed(1));
          if (roundedRemaining !== lastDisplayedTimeRef.current) {
            lastDisplayedTimeRef.current = roundedRemaining;
            setTimeLeftSec(roundedRemaining);
          }
          if (remaining <= 0 && repTrackerRef.current) {
            const finalOut = landmarks
              ? repTrackerRef.current.update(landmarks, elapsedMs)
              : null;
            void finishTrial(
              finalOut?.countOrValue ?? liveScoreRef.current,
              finalOut?.formScore ?? liveFormScoreRef.current,
              [...repTrackerRef.current.repEvents]
            );
          }
        }

        if (landmarks && areMultiSportLandmarksReady(landmarks)) {
          if (activeTest.scoringMode === 'virtual_gate' && gateTrackerRef.current) {
            const out = gateTrackerRef.current.update(landmarks, nowMs);
            liveScoreRef.current = out.countOrValue;
            liveFormScoreRef.current = out.formScore;
            setLiveScore(out.countOrValue);
            setLiveFormScore(out.formScore);
            setStatusBanner(out.statusText);
            if (out.eventTriggered === 'cycle') audioCueEngine.playStartGun();
            if (out.skeletonState === 'active') skelColor = '#10B981';
            if (out.autoTerminate) {
              void finishTrial(out.countOrValue, out.formScore, [...gateTrackerRef.current.repEvents]);
            }
          } else if (activeTest.scoringMode === 'rep_posture' && repTrackerRef.current) {
            const out = repTrackerRef.current.update(landmarks, elapsedMs);
            liveScoreRef.current = out.countOrValue;
            liveFormScoreRef.current = out.formScore;
            setLiveScore(out.countOrValue);
            setLiveFormScore(out.formScore);
            setStatusBanner(out.statusText);
            if (out.eventTriggered === 'rep') audioCueEngine.playRepSuccess();
            if (out.skeletonState === 'active') skelColor = '#10B981';
          }
        } else {
          setStatusBanner('Position full body inside camera frame...');
          skelColor = '#F59E0B';
        }
      }

      // 4. Draw Skeleton Overlay
      if (landmarks && landmarks.length >= 29) {
        ctx.save();
        ctx.strokeStyle = skelColor;
        ctx.lineWidth = 3;
        for (const [aIdx, bIdx] of SKELETON_CONNECTIONS) {
          const a = landmarks[aIdx];
          const b = landmarks[bIdx];
          if (!a || !b) continue;
          if ((a.visibility ?? 1) < 0.2 || (b.visibility ?? 1) < 0.2) continue;
          ctx.beginPath();
          ctx.moveTo(a.x * w, a.y * h);
          ctx.lineTo(b.x * w, b.y * h);
          ctx.stroke();
        }
        ctx.fillStyle = '#F8FAFC';
        for (const idx of [7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) {
          const pt = landmarks[idx];
          if (!pt || (pt.visibility ?? 1) < 0.2) continue;
          ctx.beginPath();
          ctx.arc(pt.x * w, pt.y * h, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafRef.current = requestAnimationFrame(drawFrame);
    };

    rafRef.current = requestAnimationFrame(drawFrame);
    return () => {
      active = false;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [
    isOpen,
    simulationMode,
    cameraActive,
    activeTest,
    startGateX,
    finishGateX,
    gateLegs,
    finishTrial,
  ]);

  const handleEnableLiveCamera = async () => {
    setCameraError(null);
    setModelLoading(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Browser camera access is unavailable on this device.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const landmarker = await loadPoseLandmarker();
      landmarkerRef.current = landmarker;
      setSimulationMode(false);
      setCameraActive(true);
      showToast('Live AI Camera & Pose Engine active', 'success');
    } catch (err: any) {
      const msg = err?.message || 'Camera permission denied or unavailable';
      setCameraError(msg);
      setSimulationMode(true);
      showToast('Camera unavailable — switched to Simulation Preview Mode', 'warning');
    } finally {
      setModelLoading(false);
    }
  };

  const handleStartTrial = () => {
    audioCueEngine.unlock();
    audioCueEngine.setMuted(isMuted);

    // Initialize tracker
    if (activeTest.scoringMode === 'virtual_gate') {
      gateTrackerRef.current = new VirtualGateTimerTracker({
        startGateX,
        finishGateX,
        requiredLegs: gateLegs,
      });
      repTrackerRef.current = null;
      setStatusBanner('Cross Start Gate to trigger 0.01s timer');
    } else {
      repTrackerRef.current = new SportRepPostureTracker(activeTest.repSubMode || 'ball_mastery_foot');
      gateTrackerRef.current = null;
      setStatusBanner(`${activeTest.durationSec}s Countdown Active — Perform Skill!`);
    }

    // Start local MediaRecorder capture of canvas stream (IndexedDB only — zero cloud upload)
    setRecordedBlob(null);
    if (recordedPreviewUrl) {
      URL.revokeObjectURL(recordedPreviewUrl);
      setRecordedPreviewUrl(null);
    }
    recordedChunksRef.current = [];
    try {
      const canvas = canvasRef.current;
      if (canvas && typeof canvas.captureStream === 'function' && typeof MediaRecorder !== 'undefined') {
        const canvasStream = canvas.captureStream(24);
        const mimeType = getSupportedRecorderMimeType();
        const recorder = new MediaRecorder(canvasStream, { mimeType });
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            recordedChunksRef.current.push(ev.data);
          }
        };
        recorder.start(250);
        recorderRef.current = recorder;
      }
    } catch (err) {
      console.warn('MediaRecorder local clip capture skipped:', err);
    }

    trialStartMsRef.current = performance.now();
    setTimeLeftSec(activeTest.durationSec);
    setLiveScore(0);
    setLiveFormScore(92);
    setRepEvents([]);
    trialStateRef.current = 'running';
    setTrialState('running');
    audioCueEngine.playCountdownTick(true);
  };

  const handleStopTrial = async () => {
    const score =
      activeTest.scoringMode === 'virtual_gate'
        ? liveScore > 0
          ? liveScore
          : Number(((performance.now() - trialStartMsRef.current) / 1000).toFixed(2))
        : liveScore;
    const events =
      activeTest.scoringMode === 'virtual_gate'
        ? [...(gateTrackerRef.current?.repEvents || [])]
        : [...(repTrackerRef.current?.repEvents || [])];
    await finishTrial(score, liveFormScore, events);
  };

  const handleResetTrial = async () => {
    await stopMediaRecorder();
    trialStateRef.current = 'idle';
    setTrialState('idle');
    setTimeLeftSec(activeTest.durationSec);
    setLiveScore(0);
    setLiveFormScore(92);
    setRecordedBlob(null);
    if (recordedPreviewUrl) {
      URL.revokeObjectURL(recordedPreviewUrl);
      setRecordedPreviewUrl(null);
    }
    setRepEvents([]);
    setStatusBanner('Ready to start trial');
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (activeTest.scoringMode !== 'virtual_gate') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const normX = Math.max(0.08, Math.min(0.92, (e.clientX - rect.left) / rect.width));
    if (activeGatePlacement === 'start') {
      setStartGateX(Number(normX.toFixed(2)));
      setActiveGatePlacement('finish');
      showToast(`Start Gate set to ${Math.round(normX * 100)}%. Tap again for Finish Gate.`, 'info');
    } else {
      setFinishGateX(Number(normX.toFixed(2)));
      setActiveGatePlacement('start');
      showToast(`Finish Gate set to ${Math.round(normX * 100)}%.`, 'info');
    }
  };

  const handleUseCapturedResult = () => {
    onAssessmentCaptured({
      test: activeTest,
      score: liveScore,
      unit: activeTest.unit,
      lowerIsBetter: activeTest.lowerIsBetter,
      formScore: liveFormScore,
      recordedBlob,
      mimeType: recordedMimeType,
      durationSec: recordedDurationSec || activeTest.durationSec,
      repEvents,
      simulationMode,
    });
    onClose();
  };

  const handlePlayStoredClip = async (clipMeta: LocalVideoClipMetadata) => {
    const rec = await localAcademyStore.getVideoClip(clipMeta.assessmentId);
    if (!rec?.blob) {
      showToast('Clip data not available on this browser', 'warning');
      return;
    }
    if (replayClipUrl) URL.revokeObjectURL(replayClipUrl);
    const url = URL.createObjectURL(rec.blob);
    setReplayClipUrl(url);
    setReplayClipLabel(`${clipMeta.playerName || 'Athlete'} · ${clipMeta.testName}`);
  };

  const handleDeleteClip = async (assessmentId: string) => {
    await localAcademyStore.deleteVideoClip(assessmentId);
    await refreshStorageInfo();
    showToast('Clip deleted from browser IndexedDB', 'info');
  };

  const handleClearOldClips = async () => {
    const res = await localAcademyStore.clearOldVideoClips(5);
    await refreshStorageInfo();
    showToast(
      res.deletedCount > 0
        ? `Cleared ${res.deletedCount} older clip(s), freed ${(res.freedBytes / (1024 * 1024)).toFixed(2)} MB`
        : '5 or fewer clips stored — nothing older to clear',
      'info'
    );
  };

  const handleClearAllClips = async () => {
    const res = await localAcademyStore.clearAllVideoClips();
    if (replayClipUrl) {
      URL.revokeObjectURL(replayClipUrl);
      setReplayClipUrl(null);
    }
    await refreshStorageInfo();
    showToast(`Cleared ${res.deletedCount} local video clip(s)`, 'info');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[260] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 text-white border border-slate-700 rounded-3xl max-w-5xl w-full max-h-[95vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header Bar */}
        <div className="px-5 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight text-white">
                Multi-Sport AI Video Assessment
              </h2>
              <p className="text-xs text-slate-400">
                {player ? `${player.name} · Age ${player.age} · ${player.position}` : 'Academy Athlete'} · Local Browser Video Only
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowStorageManager((v) => !v)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-bold text-slate-200 flex items-center gap-1.5"
            >
              <HardDrive className="w-3.5 h-3.5 text-amber-400" />
              <span className="tabular-nums">
                Manage Local Storage ({storageStats.clipCount} clips · {storageStats.totalMB} MB)
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !isMuted;
                setIsMuted(next);
                audioCueEngine.setMuted(next);
              }}
              className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-300"
              aria-label="Toggle audio cues"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-400 hover:text-white"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Manage Local Storage / Clear Old Clips Drawer */}
          {showStorageManager && (
            <div className="bg-slate-800/90 border border-slate-700 rounded-2xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-700 pb-3">
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-400">
                    Browser IndexedDB Local Video Storage (Never Uploaded to Cloud)
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
                    {storageStats.clipCount} Video Clips ({storageStats.totalMB} MB) · {storageStats.guidelineCount} Offline Guidelines · {storageStats.assessmentCount} Saved Assessments
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleClearOldClips}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear Old Clips (Keep 5)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAllClips}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black"
                  >
                    Clear All Clips
                  </button>
                </div>
              </div>

              {replayClipUrl && (
                <div className="bg-slate-950 rounded-xl p-3 border border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-400">Same-Device Playback: {replayClipLabel}</span>
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(replayClipUrl);
                        setReplayClipUrl(null);
                      }}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      Close Player
                    </button>
                  </div>
                  <video src={replayClipUrl} controls className="w-full max-h-56 rounded-lg bg-black" />
                </div>
              )}

              {savedClipsMeta.length === 0 ? (
                <p className="text-xs text-slate-400">No local video clips saved on this device yet.</p>
              ) : (
                <div className="max-h-44 overflow-y-auto space-y-1.5">
                  {savedClipsMeta.map((clip) => (
                    <div
                      key={clip.assessmentId}
                      className="flex items-center justify-between bg-slate-900/80 px-3 py-2 rounded-xl border border-slate-700 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">
                          {clip.playerName || 'Athlete'} · {clip.testName}
                        </p>
                        <p className="text-[11px] text-slate-400 tabular-nums">
                          {clip.durationSec}s · {(clip.sizeBytes / (1024 * 1024)).toFixed(2)} MB · {new Date(clip.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handlePlayStoredClip(clip)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold flex items-center gap-1"
                        >
                          <Play className="w-3 h-3" />
                          <span>Play</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClip(clip.assessmentId)}
                          className="p-1.5 text-slate-400 hover:text-rose-400"
                          aria-label="Delete clip"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 1. Sport Selector (6 Sports) & Standardized Test Selector */}
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {SUPPORTED_VIDEO_SPORTS.map((sp) => {
                const isSelected = selectedSport === sp;
                return (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => {
                      setSelectedSport(sp);
                      const nextTests = getVideoTestsForSport(sp);
                      if (nextTests[0]) setSelectedTestId(nextTests[0].id);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition border ${
                      isSelected
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    {sp}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {sportTests.map((t) => {
                const active = t.id === activeTest.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTestId(t.id)}
                    className={`text-left p-3.5 rounded-2xl border transition ${
                      active
                        ? 'bg-emerald-950/50 border-emerald-400'
                        : 'bg-slate-800/60 border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-white">{t.testName}</span>
                      <span className="text-[11px] font-bold text-amber-300 shrink-0">
                        {t.scoringMode === 'virtual_gate' ? 'Virtual Gate Timer' : `${t.durationSec}s Rep + Posture`}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      {t.standardReference} · {t.cameraAngleLabel}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Standardized Test Protocol & Ground Setup (<3 Mins) Card */}
          <div className="bg-slate-800/70 border border-slate-700 rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowSetupGuide((v) => !v)}
              className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-800 transition"
            >
              <div className="flex items-center gap-2.5">
                <Ruler className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <span className="text-xs font-black uppercase tracking-wider text-white">
                    Ground Setup &amp; Camera Guide (&lt;3 Mins)
                  </span>
                  <span className="text-xs text-slate-400 ml-2">
                    {activeTest.guideline.internationalStandardReference}
                    {guidelineCachedOffline ? ' · Cached Offline' : ''}
                  </span>
                </div>
              </div>
              {showSetupGuide ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </button>

            {showSetupGuide && (
              <div className="px-4 pb-4 pt-2 border-t border-slate-700/80 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="bg-slate-900/70 rounded-xl p-3 border border-slate-700/70 space-y-1.5">
                  <p className="font-black text-amber-300 uppercase text-[11px]">Dimensions &amp; Camera Placement</p>
                  <p className="text-slate-300 font-semibold">{activeTest.cameraPlacementDistance}</p>
                  <ul className="space-y-1 text-slate-300 list-disc list-inside">
                    {activeTest.guideline.equipmentAndMeasurements.groundMeasurementsMetricAndFeet.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>

                <div className="bg-slate-900/70 rounded-xl p-3 border border-slate-700/70 space-y-1.5">
                  <p className="font-black text-emerald-300 uppercase text-[11px]">Execution &amp; Scoring Rules</p>
                  <p className="text-slate-300">{activeTest.guideline.executionRules.officialTrials}</p>
                  <p className="text-slate-400">{activeTest.guideline.scoringAndBenchmarks.scoringFormula}</p>
                  <p className="text-[11px] text-slate-400">
                    Proficient: {activeTest.guideline.scoringAndBenchmarks.ranges.proficient} · Advanced:{' '}
                    {activeTest.guideline.scoringAndBenchmarks.ranges.advanced}
                  </p>
                </div>

                <div className="bg-slate-900/70 rounded-xl p-3 border border-slate-700/70 space-y-1.5">
                  <p className="font-black text-sky-300 uppercase text-[11px]">
                    5-Min Warm-Up: {activeTest.guideline.beginnerLeadUpGame.gameName}
                  </p>
                  <p className="text-slate-300">{activeTest.guideline.beginnerLeadUpGame.objective}</p>
                  <ul className="space-y-1 text-slate-400 list-disc list-inside">
                    {activeTest.guideline.beginnerLeadUpGame.rules.slice(0, 2).map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* 3. Live Video / Canvas Engine + Virtual Gate / Rep Telemetry */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            <div className="lg:col-span-2 space-y-3">
              {/* Camera Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-800/80 p-3 rounded-2xl border border-slate-700">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleEnableLiveCamera}
                    disabled={modelLoading}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition ${
                      !simulationMode && cameraActive
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-700 hover:bg-slate-600 text-white'
                    }`}
                  >
                    <Camera className="w-4 h-4" />
                    <span>{modelLoading ? 'Loading Pose AI...' : cameraActive ? 'Live Camera Active' : 'Use Live Camera'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      stopCameraAndLoop();
                      setSimulationMode(true);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition ${
                      simulationMode
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Simulation Preview</span>
                  </button>
                </div>

                {activeTest.scoringMode === 'virtual_gate' && (
                  <div className="flex items-center gap-2 text-xs">
                    <Crosshair className="w-3.5 h-3.5 text-emerald-400" />
                    <button
                      type="button"
                      onClick={() => setActiveGatePlacement('start')}
                      className={`px-2 py-1 rounded-lg font-bold ${
                        activeGatePlacement === 'start' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-700 text-slate-300'
                      }`}
                    >
                      Tap Start ({Math.round(startGateX * 100)}%)
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveGatePlacement('finish')}
                      className={`px-2 py-1 rounded-lg font-bold ${
                        activeGatePlacement === 'finish' ? 'bg-amber-400 text-slate-950' : 'bg-slate-700 text-slate-300'
                      }`}
                    >
                      Tap Finish ({Math.round(finishGateX * 100)}%)
                    </button>
                  </div>
                )}
              </div>

              {cameraError && (
                <p className="text-xs text-amber-300 bg-amber-950/40 border border-amber-700/50 rounded-xl px-3 py-2">
                  Camera fallback active: {cameraError}
                </p>
              )}

              {/* Canvas Viewport */}
              <div className="relative rounded-2xl overflow-hidden border border-slate-700 bg-slate-950">
                <video ref={videoRef} playsInline muted className="hidden" />
                <canvas
                  ref={canvasRef}
                  width={640}
                  height={360}
                  onClick={handleCanvasClick}
                  className={`w-full aspect-video block ${
                    activeTest.scoringMode === 'virtual_gate' ? 'cursor-crosshair' : ''
                  }`}
                />
                <div className="px-3 py-2 bg-slate-950/90 border-t border-slate-800 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-200">{statusBanner}</span>
                  <span className="text-slate-400 tabular-nums">
                    {activeTest.scoringMode === 'virtual_gate'
                      ? `Legs: ${gateLegs} · Precision 0.01s`
                      : `Countdown: ${timeLeftSec.toFixed(1)}s`}
                  </span>
                </div>
              </div>

              {/* Gate Fine-Tuning Sliders in Virtual Gate Mode */}
              {activeTest.scoringMode === 'virtual_gate' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-800/60 p-3 rounded-2xl border border-slate-700 text-xs">
                  <div>
                    <label className="font-bold text-emerald-300 block mb-1 tabular-nums">
                      Start Gate Position: {Math.round(startGateX * 100)}%
                    </label>
                    <input
                      type="range"
                      min={10}
                      max={85}
                      value={Math.round(startGateX * 100)}
                      onChange={(e) => setStartGateX(Number(e.target.value) / 100)}
                      className="w-full accent-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-amber-300 block mb-1 tabular-nums">
                      Finish Gate Position: {Math.round(finishGateX * 100)}%
                    </label>
                    <input
                      type="range"
                      min={15}
                      max={92}
                      value={Math.round(finishGateX * 100)}
                      onChange={(e) => setFinishGateX(Number(e.target.value) / 100)}
                      className="w-full accent-amber-400"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-300 block mb-1">Shuttle Passes</label>
                    <select
                      value={gateLegs}
                      onChange={(e) => setGateLegs(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-white"
                    >
                      <option value={1}>1 Pass (Start to Finish)</option>
                      <option value={2}>2 Legs (Out &amp; Back Shuttle)</option>
                      <option value={4}>4 Legs (4x10m Full Shuttle)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Right Telemetry & Clip Playback Column */}
            <div className="space-y-3 bg-slate-800/70 border border-slate-700 rounded-2xl p-4">
              <div className="flex items-center justify-between border-b border-slate-700 pb-2.5">
                <span className="text-xs font-black uppercase tracking-wider text-slate-300">
                  Live Assessment Metrics
                </span>
                <span className="text-xs font-bold text-emerald-400">
                  {activeTest.scoringMode === 'virtual_gate' ? 'Gate Timer' : '30s Rep + Form'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-slate-900 rounded-xl p-3 border border-slate-700">
                  <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                    <Timer className="w-3.5 h-3.5 text-amber-400" />
                    <span>{activeTest.scoringMode === 'virtual_gate' ? 'Elapsed Time' : 'Valid Reps'}</span>
                  </span>
                  <p className="text-2xl font-black text-white mt-1 tabular-nums">
                    {activeTest.scoringMode === 'virtual_gate' ? liveScore.toFixed(2) : liveScore}
                    <span className="text-xs text-slate-400 font-bold ml-1">{activeTest.unit}</span>
                  </p>
                </div>

                <div className="bg-slate-900 rounded-xl p-3 border border-slate-700">
                  <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Form / Head-Up</span>
                  </span>
                  <p className="text-2xl font-black text-emerald-400 mt-1 tabular-nums">
                    {liveFormScore}
                    <span className="text-xs text-slate-400 font-bold ml-0.5">/100</span>
                  </p>
                </div>
              </div>

              {/* Action Controls */}
              <div className="space-y-2 pt-1">
                {trialState === 'idle' && (
                  <button
                    type="button"
                    onClick={handleStartTrial}
                    className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition"
                  >
                    <Play className="w-4 h-4" />
                    <span>Start Video Assessment</span>
                  </button>
                )}

                {trialState === 'running' && (
                  <button
                    type="button"
                    onClick={handleStopTrial}
                    className="w-full py-3 bg-rose-600 hover:bg-rose-500 text-white font-black rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition"
                  >
                    <Square className="w-4 h-4" />
                    <span>Finish &amp; Score Trial</span>
                  </button>
                )}

                {trialState === 'completed' && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={handleUseCapturedResult}
                      className="w-full py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Use Score &amp; Pre-Fill Assessment</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetTrial}
                      className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Re-Run Trial</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Local Same-Device Video Preview (Never Uploaded) */}
              {recordedPreviewUrl && (
                <div className="pt-2 border-t border-slate-700 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-emerald-300">Captured Clip (Local Only)</span>
                    <span className="text-slate-400 tabular-nums">
                      {recordedBlob ? `${(recordedBlob.size / 1024).toFixed(0)} KB` : ''}
                    </span>
                  </div>
                  <video src={recordedPreviewUrl} controls className="w-full max-h-40 rounded-xl bg-black" />
                </div>
              )}

              <p className="text-[11px] text-slate-400 leading-relaxed pt-1 border-t border-slate-700/70">
                Video stays strictly in your browser&apos;s IndexedDB storage on this device. Only numeric scores &amp; 1–5 coach rubrics go to the Sports Scientist AI.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
