import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Download,
  Flag,
  History,
  Minus,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Timer,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  buildAssessmentAuditPayload,
  buildFirestoreResultsFromAICamera,
  evaluateBMI,
  evaluateSAIScore,
  loadSavedAssessmentsFromLocal,
  mapDbTestIdToSAITestType,
  persistAssessmentRecord,
  RepAuditEvent,
  SAI_TEST_CATALOG,
  SAIAssessmentAuditPayload,
  SAIGender,
  SAITestMetadata,
  SAITestType,
} from '../../services/saiBenchmarkEngine.ts';
import {
  areBodyLandmarksReady,
  FlamingoBalanceTracker,
  generateSimulatedPoseLandmarks,
  PartialCurlUpTracker,
  PlateTappingTracker,
  PoseLandmark,
  PushUpTracker,
  SKELETON_CONNECTIONS,
  SprintTripwireTracker,
  TrackerFrameOutput,
} from '../../utils/poseBiomechanics.ts';
import { loadPoseLandmarker, PoseLandmarkerLike } from '../../utils/mediapipePoseLoader.ts';
import { audioCueEngine } from '../../utils/audioCueEngine.ts';
import { downloadCsvFile } from '../../utils/safeBrowser.ts';
import { fitnessService, SchoolMember, Student } from '../../services/fitnessService.ts';
import { auth } from '../../services/firebase.ts';
import { FitnessResult } from '../../types.ts';
import { ConsentGateBanner, useConsentGate, LOCAL_DEVICE_SCHOOL_ID } from '../privacy/ConsentGateBanner.tsx';
import { classKey } from '../../utils/consentGate.ts';
import { ageFromGrade } from '../../utils/studentAge.ts';
import { toast } from '../../services/toast.ts';

export interface AICameraFitnessModuleProps {
  onSaveAssessment?: (payload: SAIAssessmentAuditPayload) => void | Promise<void>;
  onFirestoreSaved?: (results: FitnessResult[], payload: SAIAssessmentAuditPayload) => void;
  initialStudent?: {
    name?: string;
    rollNo?: string;
    age?: number;
    gender?: SAIGender;
  };
  sharedStudents?: Student[];
  sharedResults?: FitnessResult[];
  sharedUserProfile?: SchoolMember | null;
  initialStudentId?: string;
  initialTerm?: string;
  initialTestId?: string;
  onClose?: () => void;
}

type WorkflowStep = 1 | 2 | 3;
type CameraPhase =
  | 'initializing'
  | 'aligning'
  | 'countdown'
  | 'tracking'
  | 'waiting_gun'
  | 'error';

interface MultiLaneRunner {
  lane: number;
  rollNo: string;
  studentName: string;
  finishSec: number | null;
}

const PUSHUP_DURATION_SEC = 60;
const CURLUP_DURATION_SEC = 60;
const FLAMINGO_DURATION_SEC = 60;

export const AICameraFitnessModule: React.FC<AICameraFitnessModuleProps> = ({
  onSaveAssessment,
  onFirestoreSaved,
  initialStudent,
  sharedStudents,
  sharedResults,
  sharedUserProfile,
  initialStudentId,
  initialTerm,
  initialTestId,
  onClose,
}) => {
  // Auth & School Student Roster State
  const [authUid, setAuthUid] = useState<string | null>(() => auth.currentUser?.uid || null);
  const [dbStudents, setDbStudents] = useState<Student[]>(() => sharedStudents || []);
  const [dbResults, setDbResults] = useState<FitnessResult[]>(() => sharedResults || []);
  const [dbUserProfile, setDbUserProfile] = useState<SchoolMember | null>(() => sharedUserProfile ?? null);

  // Consent gate: demo simulation (no child filmed/recorded) is exempt;
  // real camera use and saving a child's result require a recorded
  // school-level consent declaration covering the camera scope.
  const consentMatchedStudent = dbStudents.find((st) => st.id === selectedDbStudentId);
  const consentSchoolId =
    consentMatchedStudent?.schoolId ||
    dbUserProfile?.schoolId ||
    (authUid ? `personal_${authUid}` : LOCAL_DEVICE_SCHOOL_ID);
  const consentGate = useConsentGate(consentSchoolId, {
    uid: authUid || 'not_signed_in',
    name: dbUserProfile?.displayName || auth.currentUser?.displayName || undefined,
    email: dbUserProfile?.email || auth.currentUser?.email || undefined,
  });
  const guardRecording = (action: 'camera' | 'record_fitness'): boolean => {
    const decision = consentGate.can(
      action,
      consentMatchedStudent ? classKey(consentMatchedStudent.grade, consentMatchedStudent.section) : undefined,
    );
    if (!decision.allowed) {
      toast.error(decision.message);
      setSaveFeedbackMsg(decision.message);
    }
    return decision.allowed;
  };
  const [selectedDbStudentId, setSelectedDbStudentId] = useState<string>(initialStudentId || '');
  const [selectedTerm, setSelectedTerm] = useState<string>(initialTerm || 'Baseline');
  const [selectedGradeFilter, setSelectedGradeFilter] = useState<string>('ALL');
  const [studentSearch, setStudentSearch] = useState<string>('');
  const [pendingOnlyFilter, setPendingOnlyFilter] = useState<boolean>(false);
  const [sessionTargetTestId, setSessionTargetTestId] = useState<SAITestType | null>(() =>
    mapDbTestIdToSAITestType(initialTestId)
  );
  const [showStep2Switcher, setShowStep2Switcher] = useState<boolean>(false);
  const [showManualDetails, setShowManualDetails] = useState<boolean>(false);
  const lastAppliedInitialStudentIdRef = useRef<string | undefined>(undefined);

  // Step 1 Student State
  const [step, setStep] = useState<WorkflowStep>(1);
  const [studentName, setStudentName] = useState(initialStudent?.name || '');
  const [rollNo, setRollNo] = useState(initialStudent?.rollNo || '1');
  const [age, setAge] = useState<number>(initialStudent?.age || 12);
  const [gender, setGender] = useState<SAIGender>(initialStudent?.gender || 'Male');

  // Module Modes & Audio
  const [simulationMode, setSimulationMode] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [savedRecords, setSavedRecords] = useState<SAIAssessmentAuditPayload[]>(() =>
    loadSavedAssessmentsFromLocal()
  );
  const [showHistoryDrawer, setShowHistoryDrawer] = useState<boolean>(false);
  const [saveFeedbackMsg, setSaveFeedbackMsg] = useState<string | null>(null);

  // Active Test State (Step 2)
  const [activeTest, setActiveTest] = useState<SAITestMetadata | null>(null);
  const [cameraPhase, setCameraPhase] = useState<CameraPhase>('initializing');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [modelStatus, setModelStatus] = useState<string>('Preparing AI Vision...');
  const [countdownNum, setCountdownNum] = useState<number>(3);

  // Live HUD Readouts
  const [hudPrimaryVal, setHudPrimaryVal] = useState<number>(0);
  const [hudTimerSec, setHudTimerSec] = useState<number>(0);
  const [hudStatusText, setHudStatusText] = useState<string>('Stand inside alignment guide');
  const [hudSkeletonState, setHudSkeletonState] = useState<'ready' | 'active' | 'warning'>('ready');
  const [hudDebugAngle, setHudDebugAngle] = useState<number | null>(null);
  const [hudFormAngle, setHudFormAngle] = useState<number | null>(null);
  const [timerPaused, setTimerPaused] = useState<boolean>(false);
  const [autoTerminatedInfo, setAutoTerminatedInfo] = useState<{ terminated: boolean; reason?: string }>({
    terminated: false,
  });

  // Non-camera test states: BMI, Sit & Reach + BMI, 600m Multi-Lane Stopwatch
  const [weightKg, setWeightKg] = useState<number>(42);
  const [heightCm, setHeightCm] = useState<number>(150);
  const [sitReachCm, setSitReachCm] = useState<number>(24);

  const [lanes, setLanes] = useState<MultiLaneRunner[]>([
    { lane: 1, rollNo: '1', studentName: '', finishSec: null },
    { lane: 2, rollNo: '2', studentName: '', finishSec: null },
    { lane: 3, rollNo: '3', studentName: '', finishSec: null },
    { lane: 4, rollNo: '4', studentName: '', finishSec: null },
    { lane: 5, rollNo: '5', studentName: '', finishSec: null },
    { lane: 6, rollNo: '6', studentName: '', finishSec: null },
  ]);
  const [raceRunning, setRaceRunning] = useState<boolean>(false);
  const [raceElapsedSec, setRaceElapsedSec] = useState<number>(0);
  const raceStartPerfRef = useRef<number | null>(null);
  const raceRafRef = useRef<number | null>(null);

  // Step 3 Result & Audit State
  const [aiDetectedScore, setAiDetectedScore] = useState<number>(0);
  const [adjustedRawScore, setAdjustedRawScore] = useState<number>(0);
  const [capturedActiveSeconds, setCapturedActiveSeconds] = useState<number>(0);
  const [repAuditEvents, setRepAuditEvents] = useState<RepAuditEvent[]>([]);
  const [finishLineSnapshot, setFinishLineSnapshot] = useState<string | undefined>(undefined);
  const [showAuditJson, setShowAuditJson] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Hardware & Tracking Refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const landmarkerRef = useRef<PoseLandmarkerLike | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);

  // Mutable live loop refs to avoid stale closures inside rAF
  const phaseRef = useRef<CameraPhase>('initializing');
  const activeTestRef = useRef<SAITestMetadata | null>(null);
  const genderRef = useRef<SAIGender>(gender);
  const simulationRef = useRef<boolean>(simulationMode);
  const trackerRef = useRef<{
    type: SAITestType;
    pushup?: PushUpTracker;
    curlup?: PartialCurlUpTracker;
    flamingo?: FlamingoBalanceTracker;
    plate?: PlateTappingTracker;
    sprint?: SprintTripwireTracker;
  } | null>(null);
  const simStartMsRef = useRef<number>(0);
  const activeStartMsRef = useRef<number>(0);
  const flamingoActiveMsRef = useRef<number>(0);
  const lastFrameMsRef = useRef<number>(0);
  const stableFramesRef = useRef<number>(0);
  const latestPrimaryRef = useRef<number>(0);
  const isFinishingRef = useRef<boolean>(false);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setAuthUid(u?.uid || null);
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (sharedStudents !== undefined) {
      setDbStudents(sharedStudents);
    }
  }, [sharedStudents]);

  useEffect(() => {
    if (sharedResults !== undefined) {
      setDbResults(sharedResults);
    }
  }, [sharedResults]);

  useEffect(() => {
    if (sharedUserProfile !== undefined) {
      setDbUserProfile(sharedUserProfile);
    }
  }, [sharedUserProfile]);

  useEffect(() => {
    if (initialTerm) {
      setSelectedTerm(initialTerm);
    }
  }, [initialTerm]);

  useEffect(() => {
    const mapped = mapDbTestIdToSAITestType(initialTestId);
    if (mapped) {
      setSessionTargetTestId(mapped);
    }
  }, [initialTestId]);

  useEffect(() => {
    if (!authUid) return;
    if (sharedStudents !== undefined && sharedResults !== undefined) return;
    let active = true;
    let unsubStudents: (() => void) | undefined;
    let unsubResults: (() => void) | undefined;

    const loadRoster = async () => {
      try {
        const member = sharedUserProfile ?? (await fitnessService.getSchoolMember(authUid));
        if (!active) return;
        setDbUserProfile(member);
        const isAdmin = member?.role === 'admin';
        if (sharedStudents === undefined) {
          unsubStudents = fitnessService.subscribeToStudents(
            authUid,
            member?.schoolId,
            isAdmin,
            (list) => {
              if (active) setDbStudents(list);
            }
          );
        }
        if (sharedResults === undefined) {
          unsubResults = fitnessService.subscribeToResults(
            authUid,
            member?.schoolId,
            isAdmin,
            (list) => {
              if (active) setDbResults(list);
            }
          );
        }
      } catch {
        // Offline / local fallback remains fully operational
      }
    };

    void loadRoster();
    return () => {
      active = false;
      unsubStudents?.();
      unsubResults?.();
    };
  }, [authUid, sharedStudents, sharedResults, sharedUserProfile]);

  const applyDbStudentSelection = useCallback(
    (studentId: string, sourceList: Student[] = dbStudents) => {
      setSelectedDbStudentId(studentId);
      if (!studentId) return;
      const found = sourceList.find((s) => s.id === studentId);
      if (found) {
        setStudentName(found.name);
        setRollNo(found.rollNumber || '1');
        const knownAge = Number(found.age) > 0 ? Number(found.age) : ageFromGrade(found.grade);
        if (knownAge) setAge(Math.min(18, Math.max(5, knownAge)));
        setGender(found.gender === 'Female' ? 'Female' : 'Male');
      }
    },
    [dbStudents]
  );

  useEffect(() => {
    if (!initialStudentId) return;
    if (lastAppliedInitialStudentIdRef.current === initialStudentId && selectedDbStudentId === initialStudentId) {
      return;
    }
    const found = dbStudents.find((s) => s.id === initialStudentId);
    if (found) {
      lastAppliedInitialStudentIdRef.current = initialStudentId;
      applyDbStudentSelection(found.id, dbStudents);
      if (found.grade) {
        setSelectedGradeFilter(String(found.grade).trim());
      }
    }
  }, [initialStudentId, dbStudents, selectedDbStudentId, applyDbStudentSelection]);

  const availableGrades = useMemo(() => {
    const set = new Set<string>();
    dbStudents.forEach((s) => {
      if (s.grade) set.add(String(s.grade).trim());
    });
    return Array.from(set).sort((a, b) => {
      const na = parseInt(a.replace(/\D/g, ''), 10);
      const nb = parseInt(b.replace(/\D/g, ''), 10);
      if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
      return a.localeCompare(b);
    });
  }, [dbStudents]);

  const gradeScopedStudents = useMemo(() => {
    const base =
      selectedGradeFilter === 'ALL'
        ? dbStudents
        : dbStudents.filter((s) => fitnessService.isGradeMatching(s.grade, selectedGradeFilter));
    return [...base].sort((a, b) => {
      const ra = parseInt(String(a.rollNumber || ''), 10);
      const rb = parseInt(String(b.rollNumber || ''), 10);
      if (!Number.isNaN(ra) && !Number.isNaN(rb) && ra !== rb) return ra - rb;
      return a.name.localeCompare(b.name);
    });
  }, [dbStudents, selectedGradeFilter]);

  const activeTargetTestType = activeTest?.id || sessionTargetTestId;

  const completedStudentIdsForTarget = useMemo(() => {
    const completed = new Set<string>();
    const normalizedTerm = selectedTerm.trim().toLowerCase();
    for (const r of dbResults) {
      if ((r.term || 'Baseline').trim().toLowerCase() !== normalizedTerm) continue;
      if (activeTargetTestType) {
        if (mapDbTestIdToSAITestType(r.testId) === activeTargetTestType) {
          completed.add(r.studentId);
        }
      } else {
        completed.add(r.studentId);
      }
    }
    // Also merge local saved records in case offline
    for (const rec of savedRecords) {
      if (!rec.studentId) continue;
      if ((rec.term || 'Baseline').trim().toLowerCase() !== normalizedTerm) continue;
      if (!activeTargetTestType || rec.testType === activeTargetTestType) {
        completed.add(rec.studentId);
      }
    }
    return completed;
  }, [dbResults, savedRecords, selectedTerm, activeTargetTestType]);

  const filteredDbStudents = useMemo(() => {
    const query = studentSearch.trim().toLowerCase();
    return gradeScopedStudents.filter((s) => {
      if (pendingOnlyFilter && completedStudentIdsForTarget.has(s.id)) {
        return false;
      }
      if (!query) return true;
      return (
        s.name.toLowerCase().includes(query) ||
        String(s.rollNumber || '')
          .toLowerCase()
          .includes(query) ||
        `${s.grade}-${s.section}`.toLowerCase().includes(query)
      );
    });
  }, [gradeScopedStudents, pendingOnlyFilter, completedStudentIdsForTarget, studentSearch]);

  const highlightedTestType = useMemo(
    () => sessionTargetTestId || mapDbTestIdToSAITestType(initialTestId),
    [sessionTargetTestId, initialTestId]
  );
  const highlightedTestMeta = useMemo(
    () => (highlightedTestType ? SAI_TEST_CATALOG.find((t) => t.id === highlightedTestType) || null : null),
    [highlightedTestType]
  );

  useEffect(() => {
    genderRef.current = gender;
  }, [gender]);

  useEffect(() => {
    simulationRef.current = simulationMode;
  }, [simulationMode]);

  useEffect(() => {
    audioCueEngine.setMuted(muted);
  }, [muted]);

  const stopCameraAndLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopRaceLoop = useCallback(() => {
    if (raceRafRef.current !== null) {
      cancelAnimationFrame(raceRafRef.current);
      raceRafRef.current = null;
    }
    setRaceRunning(false);
  }, []);

  // Battery-saver cleanup on unmount
  useEffect(() => {
    return () => {
      stopCameraAndLoop();
      stopRaceLoop();
    };
  }, [stopCameraAndLoop, stopRaceLoop]);

  const updatePhase = useCallback((next: CameraPhase) => {
    phaseRef.current = next;
    setCameraPhase(next);
  }, []);

  const finalizeToStep3 = useCallback(
    (params: {
      rawScore: number;
      events: RepAuditEvent[];
      activeDurationSec?: number;
      autoTerminated?: boolean;
      terminationReason?: string;
      snapshotDataUrl?: string;
    }) => {
      if (isFinishingRef.current) return;
      isFinishingRef.current = true;
      stopCameraAndLoop();
      stopRaceLoop();

      audioCueEngine.playFinish();
      const testMeta = activeTestRef.current;
      const roundedScore =
        testMeta?.unit === 's' || testMeta?.unit === 'kg/m²'
          ? Number(params.rawScore.toFixed(2))
          : Math.max(0, Math.round(params.rawScore));

      const inferredActiveSec =
        params.activeDurationSec !== undefined
          ? params.activeDurationSec
          : testMeta?.id === 'flamingo'
          ? flamingoActiveMsRef.current / 1000
          : activeStartMsRef.current > 0
          ? Math.max(0, (performance.now() - activeStartMsRef.current) / 1000)
          : 0;

      setAiDetectedScore(roundedScore);
      setAdjustedRawScore(roundedScore);
      setCapturedActiveSeconds(Number(inferredActiveSec.toFixed(1)));
      setRepAuditEvents(params.events);
      setFinishLineSnapshot(params.snapshotDataUrl);
      setAutoTerminatedInfo({
        terminated: Boolean(params.autoTerminated),
        reason: params.terminationReason,
      });
      setShowAuditJson(false);
      setShowStep2Switcher(false);
      setStep(3);
    },
    [stopCameraAndLoop, stopRaceLoop]
  );

  const getCurrentAuditEvents = useCallback((): RepAuditEvent[] => {
    const t = trackerRef.current;
    if (!t) return [];
    if (t.pushup) return [...t.pushup.repEvents];
    if (t.curlup) return [...t.curlup.repEvents];
    if (t.flamingo) return [...t.flamingo.repEvents];
    if (t.plate) return [...t.plate.repEvents];
    if (t.sprint) return [...t.sprint.repEvents];
    return [];
  }, []);

  const handleFinishNow = useCallback(() => {
    const testMeta = activeTestRef.current;
    if (!testMeta) return;
    let finalScore = latestPrimaryRef.current;
    if (testMeta.id === 'dash_50m' && phaseRef.current === 'tracking' && finalScore === 0) {
      finalScore = Number(((performance.now() - activeStartMsRef.current) / 1000).toFixed(2));
    }
    const activeDurSec =
      testMeta.id === 'flamingo'
        ? flamingoActiveMsRef.current / 1000
        : phaseRef.current === 'tracking' && activeStartMsRef.current > 0
        ? (performance.now() - activeStartMsRef.current) / 1000
        : 0;
    finalizeToStep3({
      rawScore: finalScore,
      events: getCurrentAuditEvents(),
      activeDurationSec: activeDurSec,
    });
  }, [finalizeToStep3, getCurrentAuditEvents]);

  const startCountdown = useCallback(() => {
    if (phaseRef.current === 'countdown' || phaseRef.current === 'tracking') return;
    updatePhase('countdown');
    setCountdownNum(3);
    setHudStatusText('Hold Still — Starting in 3...');
    audioCueEngine.playCountdownTick(false);
    audioCueEngine.speak('3');

    let remaining = 3;
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
    }

    countdownIntervalRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        setCountdownNum(remaining);
        setHudStatusText(`Get Ready — ${remaining}...`);
        audioCueEngine.playCountdownTick(false);
        audioCueEngine.speak(String(remaining));
      } else {
        if (countdownIntervalRef.current !== null) {
          window.clearInterval(countdownIntervalRef.current);
          countdownIntervalRef.current = null;
        }
        const now = performance.now();
        activeStartMsRef.current = now;
        simStartMsRef.current = now;
        flamingoActiveMsRef.current = 0;
        lastFrameMsRef.current = now;
        updatePhase('tracking');
        audioCueEngine.playCountdownTick(true);
        audioCueEngine.speak('Go!');
      }
    }, 1000);
  }, [updatePhase]);

  const triggerStartGun = useCallback(() => {
    if (!trackerRef.current?.sprint) return;
    const now = performance.now();
    audioCueEngine.unlock();
    audioCueEngine.playStartGun();
    audioCueEngine.speak('Go!');
    trackerRef.current.sprint.startGun(now);
    activeStartMsRef.current = now;
    simStartMsRef.current = now;
    updatePhase('tracking');
    setHudStatusText('Gun Fired! Waiting for Finish-Line Cross...');
  }, [updatePhase]);

  // Draw translucent silhouette guide + live landmarks on HTML5 Canvas
  const drawOverlayCanvas = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
      testType: SAITestType,
      landmarks: PoseLandmark[] | undefined,
      skeletonState: 'ready' | 'active' | 'warning',
      isMirrored: boolean,
      frameOutput?: TrackerFrameOutput
    ) => {
      ctx.clearRect(0, 0, width, height);

      // Draw video frame into canvas if live camera active
      const video = videoRef.current;
      if (!simulationRef.current && video && video.readyState >= 2) {
        ctx.save();
        if (isMirrored) {
          ctx.translate(width, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(video, 0, 0, width, height);
        ctx.restore();
      } else {
        // High-contrast outdoor synthetic backdrop in Simulation Mode
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, '#0F172A');
        grad.addColorStop(0.75, '#1E293B');
        grad.addColorStop(1, '#0B1120');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        // Ground horizon line
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, height * 0.86);
        ctx.lineTo(width, height * 0.86);
        ctx.stroke();
      }

      // Translucent alignment silhouette / target zones per test
      ctx.save();
      if (testType === 'plate_tapping') {
        const leftActive = frameOutput?.activeZone === 'left';
        const rightActive = frameOutput?.activeZone === 'right';
        const discY = height * 0.56;
        const leftX = width * 0.23;
        const rightX = width * 0.77;
        const radius = Math.min(width, height) * 0.14;

        // Left Disc
        ctx.fillStyle = leftActive ? 'rgba(132, 204, 22, 0.42)' : 'rgba(250, 204, 21, 0.18)';
        ctx.strokeStyle = leftActive ? '#84CC16' : '#FACC15';
        ctx.lineWidth = leftActive ? 5 : 3;
        ctx.beginPath();
        ctx.arc(leftX, discY, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Center Rect
        ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(width * 0.43, discY - radius * 0.75, width * 0.14, radius * 1.5);

        // Right Disc
        ctx.fillStyle = rightActive ? 'rgba(132, 204, 22, 0.42)' : 'rgba(250, 204, 21, 0.18)';
        ctx.strokeStyle = rightActive ? '#84CC16' : '#FACC15';
        ctx.lineWidth = rightActive ? 5 : 3;
        ctx.beginPath();
        ctx.arc(rightX, discY, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#F8FAFC';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('LEFT DISC', leftX, discY + radius + 22);
        ctx.fillText('RIGHT DISC', rightX, discY + radius + 22);
      } else if (testType === 'dash_50m') {
        // Laser Finish-Line Vertical Tripwire at center 50%
        const tripX = width * 0.5;
        ctx.strokeStyle = '#84CC16';
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.moveTo(tripX, 0);
        ctx.lineTo(tripX, height);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(132, 204, 22, 0.9)';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('FINISH TRIPWIRE', tripX, 24);
      } else {
        // Translucent alignment frame guide
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        if (testType === 'pushups' || testType === 'curl_ups') {
          ctx.strokeRect(width * 0.12, height * 0.28, width * 0.76, height * 0.58);
        } else {
          ctx.strokeRect(width * 0.26, height * 0.12, width * 0.48, height * 0.78);
        }
        ctx.setLineDash([]);
      }
      ctx.restore();

      // Render skeletal landmarks
      if (landmarks && landmarks.length >= 29) {
        const strokeColor =
          skeletonState === 'warning'
            ? '#EF4444'
            : skeletonState === 'active'
            ? '#84CC16'
            : '#38BDF8';

        const mapX = (nx: number) => (isMirrored && !simulationRef.current ? (1 - nx) * width : nx * width);
        const mapY = (ny: number) => ny * height;

        ctx.save();
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';

        for (const [aIdx, bIdx] of SKELETON_CONNECTIONS) {
          const a = landmarks[aIdx];
          const b = landmarks[bIdx];
          if (!a || !b) continue;
          if ((a.visibility ?? 1) < 0.25 || (b.visibility ?? 1) < 0.25) continue;
          ctx.beginPath();
          ctx.moveTo(mapX(a.x), mapY(a.y));
          ctx.lineTo(mapX(b.x), mapY(b.y));
          ctx.stroke();
        }

        // Joint nodes
        for (const idx of [7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) {
          const lm = landmarks[idx];
          if (!lm || (lm.visibility ?? 1) < 0.25) continue;
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(mapX(lm.x), mapY(lm.y), 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Torso midpoint crosshair for 50m Dash
        if (testType === 'dash_50m' && frameOutput?.torsoMidpoint) {
          const mx = mapX(frameOutput.torsoMidpoint.x);
          const my = mapY(frameOutput.torsoMidpoint.y);
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(mx, my, 9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    },
    []
  );

  // Main 30fps Computer Vision + Biomechanics rAF Loop
  const runVisionLoop = useCallback(() => {
    const testMeta = activeTestRef.current;
    if (!testMeta || isFinishingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) {
      rafRef.current = requestAnimationFrame(runVisionLoop);
      return;
    }
    if (!simulationRef.current && streamRef.current && videoRef.current && !videoRef.current.srcObject) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {});
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const now = performance.now();
    const dtMs = lastFrameMsRef.current > 0 ? Math.min(120, now - lastFrameMsRef.current) : 33;
    lastFrameMsRef.current = now;

    let detectedLandmarks: PoseLandmark[] | undefined;

    if (simulationRef.current) {
      const simClock =
        phaseRef.current === 'tracking' ? now - simStartMsRef.current : (now % 2400) * 0.25;
      detectedLandmarks = generateSimulatedPoseLandmarks(testMeta.id, simClock, genderRef.current);
    } else if (
      landmarkerRef.current &&
      videoRef.current &&
      videoRef.current.readyState >= 2 &&
      videoRef.current.videoWidth > 0
    ) {
      try {
        const res = landmarkerRef.current.detectForVideo(videoRef.current, now);
        if (res.landmarks && res.landmarks.length > 0) {
          detectedLandmarks = res.landmarks[0];
        }
      } catch {
        // Skip single-frame MediaPipe glitch gracefully
      }
    }

    let frameOutput: TrackerFrameOutput | undefined;
    const ready = areBodyLandmarksReady(detectedLandmarks, testMeta.id);

    // Alignment lock -> Auto-trigger 3-2-1 Countdown
    if (phaseRef.current === 'aligning') {
      if (ready) {
        stableFramesRef.current += 1;
        setHudStatusText('Body Locked! Hold Still...');
        if (stableFramesRef.current >= (simulationRef.current ? 10 : 18)) {
          startCountdown();
        }
      } else {
        stableFramesRef.current = 0;
        setHudStatusText(`Position Student: ${testMeta.cameraAngleLabel}`);
      }
    } else if (phaseRef.current === 'tracking' && detectedLandmarks && trackerRef.current) {
      const t = trackerRef.current;
      if (t.pushup) {
        frameOutput = t.pushup.update(detectedLandmarks, now, genderRef.current === 'Female');
        const elapsed = (now - activeStartMsRef.current) / 1000;
        const remain = Math.max(0, PUSHUP_DURATION_SEC - elapsed);
        setHudTimerSec(Number(remain.toFixed(1)));
        latestPrimaryRef.current = frameOutput.countOrValue;
        setHudPrimaryVal(frameOutput.countOrValue);
        if (frameOutput.eventTriggered === 'rep') {
          audioCueEngine.playRepSuccess();
          audioCueEngine.speak(String(frameOutput.countOrValue));
        } else if (frameOutput.speakWarning) {
          audioCueEngine.playWarning();
          audioCueEngine.speak(frameOutput.speakWarning);
        }
        if (remain <= 0) {
          finalizeToStep3({ rawScore: frameOutput.countOrValue, events: [...t.pushup.repEvents] });
          return;
        }
      } else if (t.curlup) {
        frameOutput = t.curlup.update(detectedLandmarks, now);
        const elapsed = (now - activeStartMsRef.current) / 1000;
        const remain = Math.max(0, CURLUP_DURATION_SEC - elapsed);
        setHudTimerSec(Number(remain.toFixed(1)));
        latestPrimaryRef.current = frameOutput.countOrValue;
        setHudPrimaryVal(frameOutput.countOrValue);
        if (frameOutput.eventTriggered === 'rep') {
          audioCueEngine.playRepSuccess();
          audioCueEngine.speak(String(frameOutput.countOrValue));
        } else if (frameOutput.speakWarning) {
          audioCueEngine.playWarning();
          audioCueEngine.speak(frameOutput.speakWarning);
        }
        if (remain <= 0) {
          finalizeToStep3({ rawScore: frameOutput.countOrValue, events: [...t.curlup.repEvents] });
          return;
        }
      } else if (t.flamingo) {
        frameOutput = t.flamingo.update(detectedLandmarks, now);
        const paused = Boolean(frameOutput.autoPauseTimer);
        setTimerPaused(paused);
        if (!paused) {
          flamingoActiveMsRef.current += dtMs;
        }
        const remain = Math.max(0, FLAMINGO_DURATION_SEC - flamingoActiveMsRef.current / 1000);
        setHudTimerSec(Number(remain.toFixed(1)));
        latestPrimaryRef.current = frameOutput.countOrValue;
        setHudPrimaryVal(frameOutput.countOrValue);

        if (frameOutput.eventTriggered === 'fall') {
          audioCueEngine.playWarning();
          if (frameOutput.speakWarning) audioCueEngine.speak(frameOutput.speakWarning);
        }
        if (frameOutput.autoTerminate || remain <= 0) {
          finalizeToStep3({
            rawScore: frameOutput.countOrValue,
            events: [...t.flamingo.repEvents],
            autoTerminated: frameOutput.autoTerminate,
            terminationReason: frameOutput.terminationReason,
          });
          return;
        }
      } else if (t.plate) {
        frameOutput = t.plate.update(detectedLandmarks, now);
        setHudTimerSec(frameOutput.countOrValue);
        latestPrimaryRef.current = frameOutput.countOrValue;
        setHudPrimaryVal(frameOutput.secondaryMetric ?? 0);
        if (frameOutput.eventTriggered === 'cycle') {
          audioCueEngine.playRepSuccess();
        }
        if (frameOutput.autoTerminate) {
          finalizeToStep3({
            rawScore: frameOutput.countOrValue,
            events: [...t.plate.repEvents],
          });
          return;
        }
      } else if (t.sprint) {
        frameOutput = t.sprint.update(detectedLandmarks, now);
        setHudTimerSec(frameOutput.countOrValue);
        latestPrimaryRef.current = frameOutput.countOrValue;
        setHudPrimaryVal(frameOutput.countOrValue);

        if (frameOutput.autoTerminate) {
          // Draw final frame with laser tripwire + skeleton and capture snapshot proof
          drawOverlayCanvas(
            ctx,
            canvas.width,
            canvas.height,
            testMeta.id,
            detectedLandmarks,
            'active',
            facingMode === 'user',
            frameOutput
          );
          let snapshot: string | undefined;
          try {
            snapshot = canvas.toDataURL('image/jpeg', 0.72);
          } catch {
            snapshot = undefined;
          }
          finalizeToStep3({
            rawScore: frameOutput.countOrValue,
            events: [...t.sprint.repEvents],
            snapshotDataUrl: snapshot,
          });
          return;
        }
      }
    } else if (phaseRef.current === 'waiting_gun' && detectedLandmarks && trackerRef.current?.sprint) {
      frameOutput = trackerRef.current.sprint.update(detectedLandmarks, now);
    }

    if (frameOutput) {
      setHudStatusText(frameOutput.statusText);
      setHudSkeletonState(frameOutput.skeletonState);
      setHudDebugAngle(frameOutput.debugAngle ?? null);
      setHudFormAngle(frameOutput.debugFormAngle ?? null);
    } else {
      setHudSkeletonState(ready ? 'ready' : 'ready');
    }

    drawOverlayCanvas(
      ctx,
      canvas.width,
      canvas.height,
      testMeta.id,
      detectedLandmarks,
      frameOutput?.skeletonState || 'ready',
      facingMode === 'user',
      frameOutput
    );

    rafRef.current = requestAnimationFrame(runVisionLoop);
  }, [drawOverlayCanvas, facingMode, finalizeToStep3, startCountdown]);

  const startCameraTest = useCallback(
    async (testMeta: SAITestMetadata, overrideFacing?: 'environment' | 'user', forceSim?: boolean) => {
      const willSimulate = forceSim !== undefined ? forceSim : simulationRef.current;
      if (!willSimulate && !guardRecording('camera')) {
        stopCameraAndLoop();
        return;
      }
      stopCameraAndLoop();
      isFinishingRef.current = false;
      audioCueEngine.unlock();

      activeTestRef.current = testMeta;
      setActiveTest(testMeta);
      setCameraError(null);
      setStep(2);
      setHudPrimaryVal(0);
      setHudDebugAngle(null);
      setHudFormAngle(null);
      setTimerPaused(false);
      latestPrimaryRef.current = 0;
      stableFramesRef.current = 0;
      flamingoActiveMsRef.current = 0;
      lastFrameMsRef.current = 0;

      activeStartMsRef.current = 0;
      setShowStep2Switcher(false);

      if (testMeta.id === 'pushups' || testMeta.id === 'curl_ups' || testMeta.id === 'flamingo') {
        setHudTimerSec(60);
      } else {
        setHudTimerSec(0);
      }

      trackerRef.current = {
        type: testMeta.id,
        ...(testMeta.id === 'pushups' ? { pushup: new PushUpTracker() } : {}),
        ...(testMeta.id === 'curl_ups' ? { curlup: new PartialCurlUpTracker() } : {}),
        ...(testMeta.id === 'flamingo' ? { flamingo: new FlamingoBalanceTracker() } : {}),
        ...(testMeta.id === 'plate_tapping' ? { plate: new PlateTappingTracker() } : {}),
        ...(testMeta.id === 'dash_50m' ? { sprint: new SprintTripwireTracker() } : {}),
      };

      const useSim = forceSim !== undefined ? forceSim : simulationRef.current;
      if (useSim) {
        updatePhase(testMeta.id === 'dash_50m' ? 'waiting_gun' : 'aligning');
        setModelStatus('Demo Simulation Active (Zero Camera Required)');
        rafRef.current = requestAnimationFrame(runVisionLoop);
        return;
      }

      updatePhase('initializing');
      setModelStatus('Starting Camera (640x480 @ 30fps)...');

      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Camera API unavailable in this browser. Enable Demo Simulation Mode below.');
        }

        const camFacing = overrideFacing || facingMode;
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: camFacing },
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 30 },
          },
          audio: false,
        });

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setModelStatus('Loading Google MediaPipe Pose Landmarker (GPU)...');
        if (!landmarkerRef.current) {
          landmarkerRef.current = await loadPoseLandmarker();
        }

        setModelStatus('AI Vision Ready');
        updatePhase(testMeta.id === 'dash_50m' ? 'waiting_gun' : 'aligning');
        rafRef.current = requestAnimationFrame(runVisionLoop);
      } catch (err: any) {
        stopCameraAndLoop();
        const msg =
          err?.name === 'NotAllowedError'
            ? 'Camera permission blocked. Allow camera access or tap "Switch to Demo Mode" to test scoring.'
            : err?.message || 'Unable to start camera or AI vision model.';
        setCameraError(msg);
        updatePhase('error');
      }
    },
    // guardRecording reads latest consent state via closure
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [facingMode, runVisionLoop, stopCameraAndLoop, updatePhase, consentGate, consentMatchedStudent]
  );

  const handleSelectTestCard = useCallback(
    (testMeta: SAITestMetadata, overrideStudent?: { name: string; rollNo: string }) => {
      audioCueEngine.unlock();
      setSessionTargetTestId(testMeta.id);
      if (testMeta.cameraEnabled) {
        void startCameraTest(testMeta);
        return;
      }
      if (!simulationRef.current && !guardRecording('record_fitness')) {
        return;
      }

      isFinishingRef.current = false;
      activeTestRef.current = testMeta;
      setActiveTest(testMeta);
      setShowStep2Switcher(false);
      setStep(2);

      if (testMeta.id === 'run_600m') {
        const laneRoll = overrideStudent?.rollNo ?? rollNo;
        const laneName = overrideStudent?.name ?? studentName;
        stopRaceLoop();
        setRaceElapsedSec(0);
        setLanes((prev) =>
          prev.map((l, idx) => ({
            ...l,
            rollNo: idx === 0 ? laneRoll : String((Number(laneRoll) || 1) + idx),
            studentName: idx === 0 ? laneName : '',
            finishSec: null,
          }))
        );
      }
    },
    [rollNo, startCameraTest, stopRaceLoop, studentName]
  );

  // Instant zero-reload student switcher while keeping camera/station open in Step 2
  const resetActiveCameraTrackerForNextStudent = useCallback(() => {
    const testMeta = activeTestRef.current;
    if (!testMeta || !testMeta.cameraEnabled) return;
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    isFinishingRef.current = false;
    activeStartMsRef.current = 0;
    simStartMsRef.current = 0;
    flamingoActiveMsRef.current = 0;
    stableFramesRef.current = 0;
    latestPrimaryRef.current = 0;
    setHudPrimaryVal(0);
    setHudDebugAngle(null);
    setHudFormAngle(null);
    setTimerPaused(false);
    setHudTimerSec(
      testMeta.id === 'pushups' || testMeta.id === 'curl_ups' || testMeta.id === 'flamingo' ? 60 : 0
    );
    trackerRef.current = {
      type: testMeta.id,
      ...(testMeta.id === 'pushups' ? { pushup: new PushUpTracker() } : {}),
      ...(testMeta.id === 'curl_ups' ? { curlup: new PartialCurlUpTracker() } : {}),
      ...(testMeta.id === 'flamingo' ? { flamingo: new FlamingoBalanceTracker() } : {}),
      ...(testMeta.id === 'plate_tapping' ? { plate: new PlateTappingTracker() } : {}),
      ...(testMeta.id === 'dash_50m' ? { sprint: new SprintTripwireTracker() } : {}),
    };
    if (phaseRef.current !== 'initializing' && phaseRef.current !== 'error') {
      updatePhase(testMeta.id === 'dash_50m' ? 'waiting_gun' : 'aligning');
      setHudStatusText(
        testMeta.id === 'dash_50m'
          ? 'Ready for Next Runner — Press Start Gun'
          : `Position Student: ${testMeta.cameraAngleLabel}`
      );
    }
  }, [updatePhase]);

  const stepStudentInRoster = useCallback(
    (delta: -1 | 1) => {
      const pool = filteredDbStudents.length > 0 ? filteredDbStudents : gradeScopedStudents;
      if (pool.length > 0) {
        const currentIdx = selectedDbStudentId ? pool.findIndex((s) => s.id === selectedDbStudentId) : -1;
        let nextIdx = 0;
        if (currentIdx === -1) {
          nextIdx = delta > 0 ? 0 : pool.length - 1;
        } else {
          nextIdx = (currentIdx + delta + pool.length) % pool.length;
        }
        applyDbStudentSelection(pool[nextIdx].id, pool);
      } else {
        const numericRoll = parseInt(rollNo, 10);
        const nextRoll = Number.isNaN(numericRoll) ? 1 : Math.max(1, numericRoll + delta);
        setRollNo(String(nextRoll));
        setStudentName('');
      }
      if (step === 2) {
        resetActiveCameraTrackerForNextStudent();
      }
    },
    [
      applyDbStudentSelection,
      filteredDbStudents,
      gradeScopedStudents,
      resetActiveCameraTrackerForNextStudent,
      rollNo,
      selectedDbStudentId,
      step,
    ]
  );

  const selectSpecificStudentInStep2 = useCallback(
    (student: Student) => {
      applyDbStudentSelection(student.id, dbStudents);
      setShowStep2Switcher(false);
      resetActiveCameraTrackerForNextStudent();
    },
    [applyDbStudentSelection, dbStudents, resetActiveCameraTrackerForNextStudent]
  );

  // Multi-lane 600m stopwatch handlers
  const handleStartRace600m = () => {
    audioCueEngine.unlock();
    audioCueEngine.playStartGun();
    audioCueEngine.speak('Runners go!');
    raceStartPerfRef.current = performance.now();
    setRaceRunning(true);

    const tick = () => {
      if (raceStartPerfRef.current === null) return;
      const elapsed = (performance.now() - raceStartPerfRef.current) / 1000;
      setRaceElapsedSec(Number(elapsed.toFixed(2)));
      raceRafRef.current = requestAnimationFrame(tick);
    };
    raceRafRef.current = requestAnimationFrame(tick);
  };

  const handleLaneFinish = (laneIdx: number) => {
    if (raceStartPerfRef.current === null) return;
    const splitSec = Number(((performance.now() - raceStartPerfRef.current) / 1000).toFixed(2));
    audioCueEngine.playRepSuccess();
    setLanes((prev) =>
      prev.map((l, i) => (i === laneIdx && l.finishSec === null ? { ...l, finishSec: splitSec } : l))
    );
  };

  const handleFlipCamera = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    if (activeTest?.cameraEnabled && !simulationMode) {
      void startCameraTest(activeTest, next, false);
    }
  };

  const handleToggleSimulation = () => {
    const nextSim = !simulationMode;
    setSimulationMode(nextSim);
    if (step === 2 && activeTest?.cameraEnabled) {
      void startCameraTest(activeTest, facingMode, nextSim);
    }
  };

  // Live Step 3 SAI Evaluation
  const step3Evaluation = useMemo(() => {
    if (!activeTest) return null;
    return evaluateSAIScore({
      testType: activeTest.id,
      rawScore: adjustedRawScore,
      age,
      gender,
      weightKg,
      heightCm,
      autoTerminated: autoTerminatedInfo.terminated,
    });
  }, [activeTest, adjustedRawScore, age, gender, weightKg, heightCm, autoTerminatedInfo.terminated]);

  const step3AuditPayload = useMemo(() => {
    if (!activeTest) return null;
    const matchedStudent = dbStudents.find((s) => s.id === selectedDbStudentId);
    const resolvedSchoolId =
      matchedStudent?.schoolId ||
      dbUserProfile?.schoolId ||
      (auth.currentUser ? `personal_${auth.currentUser.uid}` : undefined);

    return buildAssessmentAuditPayload({
      studentId: matchedStudent?.id,
      schoolId: resolvedSchoolId,
      term: selectedTerm,
      studentName,
      rollNo,
      age,
      gender,
      testType: activeTest.id,
      aiDetectedScore,
      finalRawScore: adjustedRawScore,
      repTimestampsAndMinAngles: repAuditEvents,
      simulationMode,
      autoTerminated: autoTerminatedInfo.terminated,
      terminationReason: autoTerminatedInfo.reason,
      finishLineSnapshotDataUrl: finishLineSnapshot,
      weightKg: activeTest.id === 'bmi' || activeTest.id === 'sit_reach_bmi' ? weightKg : undefined,
      heightCm: activeTest.id === 'bmi' || activeTest.id === 'sit_reach_bmi' ? heightCm : undefined,
    });
  }, [
    activeTest,
    dbStudents,
    dbUserProfile?.schoolId,
    selectedDbStudentId,
    selectedTerm,
    studentName,
    rollNo,
    age,
    gender,
    aiDetectedScore,
    adjustedRawScore,
    repAuditEvents,
    simulationMode,
    autoTerminatedInfo,
    finishLineSnapshot,
    weightKg,
    heightCm,
  ]);

  const isUnmeasuredCameraResult = useMemo(() => {
    if (!activeTest || !activeTest.cameraEnabled) return false;
    if (repAuditEvents.length > 0 || aiDetectedScore > 0 || adjustedRawScore > 0) return false;
    if (activeTest.id === 'flamingo' && capturedActiveSeconds >= 2) return false;
    return true;
  }, [activeTest, adjustedRawScore, aiDetectedScore, capturedActiveSeconds, repAuditEvents.length]);

  const isResultPendingMeasurement = Boolean(step3Evaluation?.isUnmeasured) || isUnmeasuredCameraResult;

  const handleSaveRecord = async (nextAction: 'continue_station' | 'return_to_tests') => {
    if (!step3AuditPayload || isResultPendingMeasurement) return;
    if (!step3AuditPayload.simulationMode) {
      const action = activeTest?.cameraEnabled ? 'camera' : 'record_fitness';
      if (!guardRecording(action)) return;
    }
    setIsSaving(true);
    try {
      const matchedStudent = dbStudents.find((s) => s.id === selectedDbStudentId);
      const currentUid = auth.currentUser?.uid;
      let cloudSynced = false;
      let cloudErrorNote: string | null = null;

      // Demo simulation results are preview only — never saved to school DB.
      if (step3AuditPayload.simulationMode) {
        setSaveFeedbackMsg('Demo simulation — preview only. This result was NOT saved to school records.');
        setTimeout(() => setSaveFeedbackMsg(null), 5000);
        setIsSaving(false);
        return;
      }
      if (currentUid && matchedStudent) {
        const effectiveSchoolId =
          matchedStudent.schoolId ||
          dbUserProfile?.schoolId ||
          `personal_${currentUid}`;

        const firestoreResults = buildFirestoreResultsFromAICamera({
          payload: step3AuditPayload,
          studentId: matchedStudent.id,
          teacherId: currentUid,
          schoolId: effectiveSchoolId,
          term: selectedTerm,
          weightKg:
            step3AuditPayload.testType === 'bmi' || step3AuditPayload.testType === 'sit_reach_bmi'
              ? weightKg
              : undefined,
          heightCm:
            step3AuditPayload.testType === 'bmi' || step3AuditPayload.testType === 'sit_reach_bmi'
              ? heightCm
              : undefined,
        });

        try {
          await Promise.all(firestoreResults.map((res) => fitnessService.saveResult(res)));
          cloudSynced = true;
          onFirestoreSaved?.(firestoreResults, { ...step3AuditPayload, cloudSynced: true });
        } catch (err: any) {
          console.warn('Firestore AI Camera sync failed, keeping local backup:', err);
          cloudErrorNote = err?.message || 'Cloud sync failed; saved locally on device.';
        }
      }

      const finalPayload: SAIAssessmentAuditPayload = {
        ...step3AuditPayload,
        cloudSynced,
      };
      const updated = await persistAssessmentRecord(finalPayload, onSaveAssessment);
      setSavedRecords(updated);

      if (cloudSynced && matchedStudent) {
        setSaveFeedbackMsg(
          `Saved ${matchedStudent.name} to School DB (${selectedTerm}) — ${finalPayload.saiLevel} (${finalPayload.percentileOrdinal})`
        );
      } else if (cloudErrorNote) {
        setSaveFeedbackMsg(
          `Saved Roll #${finalPayload.rollNo} locally (${finalPayload.saiLevel}). Cloud DB notice: ${cloudErrorNote}`
        );
      } else {
        setSaveFeedbackMsg(
          `Saved Roll #${finalPayload.rollNo} locally: ${finalPayload.saiLevel} (${finalPayload.percentileOrdinal})`
        );
      }
      setTimeout(() => setSaveFeedbackMsg(null), 5000);

      // Advance cleanly to next untested student in School Roster or increment roll number
      const currentTest = activeTest;
      let nextOverride: { name: string; rollNo: string } | undefined;
      if (matchedStudent) {
        const rosterPool = gradeScopedStudents.length > 0 ? gradeScopedStudents : dbStudents;
        const idx = rosterPool.findIndex((s) => s.id === matchedStudent.id);
        const upcomingCandidates =
          idx !== -1 ? [...rosterPool.slice(idx + 1), ...rosterPool.slice(0, idx)] : rosterPool;
        const nextPending = upcomingCandidates.find(
          (s) => s.id !== matchedStudent.id && !completedStudentIdsForTarget.has(s.id)
        );
        const nextFallback = idx !== -1 && idx + 1 < rosterPool.length ? rosterPool[idx + 1] : undefined;
        const nextStudent = nextPending || nextFallback;
        if (nextStudent) {
          applyDbStudentSelection(nextStudent.id, rosterPool);
          nextOverride = { name: nextStudent.name, rollNo: nextStudent.rollNumber || '1' };
        }
      } else {
        const numericRoll = parseInt(rollNo, 10);
        const nextRollStr = !Number.isNaN(numericRoll) ? String(numericRoll + 1) : rollNo;
        if (!Number.isNaN(numericRoll)) {
          setRollNo(nextRollStr);
        }
        setStudentName('');
        nextOverride = { name: '', rollNo: nextRollStr };
      }

      if (nextAction === 'continue_station' && currentTest) {
        handleSelectTestCard(currentTest, nextOverride);
      } else {
        setActiveTest(null);
        setStep(1);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportCsv = () => {
    if (savedRecords.length === 0) return;
    const headers = [
      'Timestamp',
      'Roll No',
      'Student Name',
      'Age',
      'Gender',
      'Test',
      'Raw Score',
      'Unit',
      'SAI Level',
      'Points',
      'Percentile',
      'Teacher Override',
      'Mode',
    ];
    const rows = savedRecords.map((r) => [
      r.timestamp,
      r.rollNo,
      r.studentName,
      r.age,
      r.gender,
      r.testTitle,
      r.rawScore,
      r.unit,
      r.saiLevel,
      r.points,
      r.percentile,
      r.teacherOverrideUsed ? 'Yes' : 'No',
      r.simulationMode ? 'Demo' : 'Camera/Field',
    ]);
    downloadCsvFile(
      `smartpe_sai_assessments_${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows
    );
  };

  const juniorTests = SAI_TEST_CATALOG.filter((t) => t.battery === 'junior');
  const seniorTests = SAI_TEST_CATALOG.filter((t) => t.battery === 'senior');
  const recommendedBattery = age <= 8 ? 'junior' : 'senior';
  const liveBmiPreview = useMemo(() => evaluateBMI(weightKg, heightCm, age), [weightKg, heightCm, age]);

  return (
    <div className="min-h-[82vh] pb-24 sm:pb-8 bg-[#0F172A] text-slate-100 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden font-sans">
      {/* Compact Top Field Bar (High-Contrast Outdoor Header) */}
      <header className="px-4 sm:px-6 py-3.5 bg-slate-900/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {step !== 1 && (
            <button
              type="button"
              onClick={() => {
                stopCameraAndLoop();
                stopRaceLoop();
                setStep(1);
                setActiveTest(null);
              }}
              className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 flex items-center justify-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer shrink-0"
              aria-label="Back to Test Selection"
            >
              <ArrowLeft size={18} />
              <span className="hidden sm:inline">Tests</span>
            </button>
          )}
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-black tracking-tight text-white truncate">
              SAI Khelo India AI Camera Assessment
            </h1>
            <p className="text-xs text-slate-400 truncate">
              Step {step} of 3 · {age <= 8 ? 'Junior Battery (Ages 5–8)' : 'Senior Battery (Ages 9–18)'} ·{' '}
              {simulationMode ? 'Demo Simulation Mode' : 'On-Device AI Pose Vision'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleSimulation}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
              simulationMode
                ? 'bg-[#84CC16] text-slate-950 border-[#84CC16]'
                : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
            }`}
          >
            <Sparkles size={15} />
            <span>{simulationMode ? 'Demo Mode On' : 'Demo Mode'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
            aria-label={muted ? 'Unmute Voice and Beeps' : 'Mute Voice and Beeps'}
            title={muted ? 'Unmute Voice & Beeps' : 'Mute Voice & Beeps'}
          >
            {muted ? <VolumeX size={18} className="text-amber-400" /> : <Volume2 size={18} className="text-[#84CC16]" />}
          </button>

          <button
            type="button"
            onClick={() => setShowHistoryDrawer((v) => !v)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            <History size={16} className="text-[#84CC16]" />
            <span>Saved ({savedRecords.length})</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={() => {
                stopCameraAndLoop();
                stopRaceLoop();
                onClose();
              }}
              className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Close Assessment Module"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </header>

      <div className="mx-4 sm:mx-6 mt-4">
        <ConsentGateBanner
          gate={consentGate}
          requiredScopes={['camera', 'fitness_recording']}
          existingStudentCount={dbStudents.length}
          dark
        />
      </div>

      {saveFeedbackMsg && (
        <div className="mx-4 sm:mx-6 mt-4 px-4 py-3 rounded-2xl bg-emerald-950/90 border border-emerald-600 text-emerald-200 text-sm font-bold flex items-center gap-2">
          <CheckCircle2 size={18} className="text-[#84CC16] shrink-0" />
          <span>{saveFeedbackMsg}</span>
        </div>
      )}

      {/* =================================================================== */}
      {/* STEP 1: FAST STATION & STUDENT QUEUE SELECTION                      */}
      {/* =================================================================== */}
      {step === 1 && (
        <div className="p-4 sm:p-6 space-y-6">
          {/* Fast Student Queue + Search + Class Filter */}
          <section className="bg-slate-800/80 border border-slate-700 rounded-2xl p-4 sm:p-5 space-y-4">
            {authUid && (
              <div className="space-y-3.5 pb-4 border-b border-slate-700/80">
                {/* Filter Toolbar: Class + Search + Pending Only + Term */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
                  <div className="lg:col-span-3">
                    <select
                      aria-label="Class or Grade Filter"
                      value={selectedGradeFilter}
                      onChange={(e) => {
                        const nextGrade = e.target.value;
                        setSelectedGradeFilter(nextGrade);
                        if (selectedDbStudentId) {
                          const stillMatches = dbStudents.some(
                            (s) =>
                              s.id === selectedDbStudentId &&
                              (nextGrade === 'ALL' || fitnessService.isGradeMatching(s.grade, nextGrade))
                          );
                          if (!stillMatches) {
                            setSelectedDbStudentId('');
                          }
                        }
                      }}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm font-bold focus:outline-none focus:border-[#84CC16]"
                    >
                      <option value="ALL">All Classes ({dbStudents.length})</option>
                      {availableGrades.map((g) => (
                        <option key={g} value={g}>
                          Class {g}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="lg:col-span-5 relative">
                    <Search
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Quick search student name or roll #..."
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-400 text-sm font-semibold focus:outline-none focus:border-[#84CC16]"
                    />
                  </div>

                  <div className="lg:col-span-2">
                    <button
                      type="button"
                      onClick={() => setPendingOnlyFilter((v) => !v)}
                      className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                        pendingOnlyFilter
                          ? 'bg-[#84CC16] text-slate-950 border-[#84CC16]'
                          : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {pendingOnlyFilter ? 'Showing Pending Only' : 'Pending Only'}
                    </button>
                  </div>

                  <div className="lg:col-span-2">
                    <select
                      aria-label="Assessment Term"
                      value={selectedTerm}
                      onChange={(e) => setSelectedTerm(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm font-bold focus:outline-none focus:border-[#84CC16]"
                    >
                      <option value="Baseline">Baseline</option>
                      <option value="Term 1">Term 1</option>
                      <option value="Term 2">Term 2</option>
                      <option value="Final">Final</option>
                    </select>
                  </div>
                </div>

                {/* 1-Tap Scrollable Student Queue Grid */}
                {gradeScopedStudents.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                      <span className="font-bold flex items-center gap-1.5">
                        <Users size={14} className="text-[#84CC16]" />
                        <span>
                          Tap Any Student ({filteredDbStudents.length} shown)
                          {activeTargetTestType
                            ? ` · ${
                                SAI_TEST_CATALOG.find((t) => t.id === activeTargetTestType)?.title || ''
                              } Status`
                            : ''}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDbStudentId('');
                          setShowManualDetails(true);
                        }}
                        className="text-xs font-bold text-[#84CC16] hover:underline cursor-pointer"
                      >
                        + Walk-Up / Manual Entry
                      </button>
                    </div>

                    {filteredDbStudents.length === 0 ? (
                      <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-700 text-xs text-slate-300 flex items-center justify-between gap-2">
                        <span>No students match your current search/pending filter.</span>
                        <button
                          type="button"
                          onClick={() => {
                            setStudentSearch('');
                            setPendingOnlyFilter(false);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 text-[#84CC16] font-bold cursor-pointer"
                        >
                          Clear Filters
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                        {filteredDbStudents.map((s) => {
                          const isSelected = selectedDbStudentId === s.id;
                          const isDone = completedStudentIdsForTarget.has(s.id);
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => applyDbStudentSelection(s.id, filteredDbStudents)}
                              className={`min-h-[52px] px-3.5 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                                isSelected
                                  ? 'bg-emerald-950/80 border-[#84CC16] ring-1 ring-[#84CC16]/60'
                                  : 'bg-slate-900/90 border-slate-700 hover:border-slate-500'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-sm font-extrabold text-white truncate">
                                  {s.name}
                                </div>
                                <div className="text-[11px] text-slate-400 tabular-nums truncate">
                                  Roll #{s.rollNumber || '-'} · Gr {s.grade}-{s.section} · {s.age}y ·{' '}
                                  {s.gender === 'Female' ? 'Girl' : 'Boy'}
                                </div>
                              </div>
                              <div className="shrink-0 flex items-center gap-1 text-[11px] font-bold">
                                {isDone ? (
                                  <span className="text-[#84CC16] flex items-center gap-1">
                                    <CheckCircle2 size={14} />
                                    <span>Done</span>
                                  </span>
                                ) : (
                                  <span className="text-slate-400">Pending</span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Active Student Summary + Toggleable Manual Details */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm">
                <span className="font-black text-white">
                  {studentName.trim() || `Walk-Up Student · Roll #${rollNo}`}
                </span>
                <span className="text-slate-400 tabular-nums">
                  · Roll #{rollNo} · Age {age} · {gender === 'Male' ? 'Boy' : 'Girl'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-bold ${
                    selectedDbStudentId ? 'text-[#84CC16]' : 'text-slate-400'
                  }`}
                >
                  <Cloud size={13} />
                  <span>{selectedDbStudentId ? `Syncs to ${selectedTerm}` : 'Local Device Only'}</span>
                </span>
              </div>

              {dbStudents.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowManualDetails((v) => !v)}
                  className="text-xs font-bold text-slate-300 hover:text-white underline cursor-pointer"
                >
                  {showManualDetails ? 'Hide Manual Edit' : 'Edit Roll / Age / Walk-Up'}
                </button>
              )}
            </div>

            {(showManualDetails || dbStudents.length === 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end pt-2 border-t border-slate-700/60">
                <div className="lg:col-span-4">
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">Student Name</label>
                  <input
                    type="text"
                    value={studentName}
                    onChange={(e) => {
                      setStudentName(e.target.value);
                      if (selectedDbStudentId) {
                        const linked = dbStudents.find((s) => s.id === selectedDbStudentId);
                        if (linked && linked.name !== e.target.value) {
                          setSelectedDbStudentId('');
                        }
                      }
                    }}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 text-sm font-semibold focus:outline-none focus:border-[#84CC16]"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">Roll No</label>
                  <input
                    type="text"
                    value={rollNo}
                    onChange={(e) => setRollNo(e.target.value)}
                    placeholder="14"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 text-sm font-bold tabular-nums focus:outline-none focus:border-[#84CC16]"
                  />
                </div>

                <div className="lg:col-span-3">
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">Age (Years)</label>
                  <select
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm font-bold tabular-nums focus:outline-none focus:border-[#84CC16]"
                  >
                    {Array.from({ length: 14 }, (_, i) => i + 5).map((yr) => (
                      <option key={yr} value={yr}>
                        {yr} Years {yr <= 8 ? '(Junior)' : '(Senior)'}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-3">
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">Gender</label>
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-900 border border-slate-700 rounded-xl">
                    {(['Male', 'Female'] as SAIGender[]).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGender(g)}
                        className={`min-h-[38px] rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                          gender === g
                            ? 'bg-[#84CC16] text-slate-950'
                            : 'text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {g === 'Male' ? 'Boy (Male)' : 'Girl (Female)'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {highlightedTestMeta && (
              <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-700/70">
                <div className="text-xs text-slate-300">
                  <span className="font-bold text-[#84CC16]">Active Station:</span>{' '}
                  {gender === 'Female' && highlightedTestMeta.femaleTitle
                    ? highlightedTestMeta.femaleTitle
                    : highlightedTestMeta.title}
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectTestCard(highlightedTestMeta)}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#84CC16] hover:bg-lime-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  {highlightedTestMeta.cameraEnabled ? <Camera size={15} /> : <Activity size={15} />}
                  <span>
                    Launch{' '}
                    {gender === 'Female' && highlightedTestMeta.femaleTitle
                      ? highlightedTestMeta.femaleTitle
                      : highlightedTestMeta.title}{' '}
                    for {studentName.trim() || `Roll #${rollNo}`}
                  </span>
                </button>
              </div>
            )}
          </section>

          {/* Battery Test Selection Grids */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Junior Battery (Ages 5–8) */}
            <section className="xl:col-span-5 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  Junior Battery · Ages 5–8
                </h2>
                <span className="text-xs font-semibold text-slate-400">
                  {recommendedBattery === 'junior' ? 'Recommended for Age' : 'Primary Protocol'}
                </span>
              </div>

              <div className="space-y-3">
                {juniorTests.map((t) => {
                  const isHighlighted = highlightedTestType === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleSelectTestCard(t)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer active:scale-[0.99] flex items-center justify-between gap-4 min-h-[76px] ${
                        isHighlighted
                          ? 'bg-slate-800 border-[#84CC16] ring-2 ring-[#84CC16]/40'
                          : recommendedBattery === 'junior'
                          ? 'bg-slate-800 border-slate-600 hover:border-[#84CC16]'
                          : 'bg-slate-800/60 border-slate-700/80 hover:border-[#84CC16]'
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="text-base font-extrabold text-white truncate">
                          {t.title}
                        </div>
                        <div className="text-xs text-slate-300 truncate">
                          {t.subtitle}
                        </div>
                        <div className="text-[11px] text-slate-400 font-medium">
                          {t.cameraEnabled ? `AI Camera · ${t.cameraAngleLabel}` : `Manual / Field · ${t.cameraAngleLabel}`}
                        </div>
                      </div>
                      <div className="shrink-0 min-h-[44px] px-4 rounded-xl bg-[#84CC16] text-slate-950 font-black text-xs flex items-center gap-1.5 whitespace-nowrap">
                        {t.cameraEnabled ? <Camera size={16} /> : <Activity size={16} />}
                        <span>Start</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Senior Battery (Ages 9–18) */}
            <section className="xl:col-span-7 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  Senior Battery · Ages 9–18
                </h2>
                <span className="text-xs font-semibold text-slate-400">
                  {recommendedBattery === 'senior' ? 'Recommended for Age' : 'Secondary Protocol'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {seniorTests.map((t) => {
                  const displayTitle = gender === 'Female' && t.femaleTitle ? t.femaleTitle : t.title;
                  const isHighlighted = highlightedTestType === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleSelectTestCard(t)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer active:scale-[0.99] flex flex-col justify-between gap-3 min-h-[124px] ${
                        isHighlighted
                          ? 'bg-slate-800 border-[#84CC16] ring-2 ring-[#84CC16]/40'
                          : recommendedBattery === 'senior'
                          ? 'bg-slate-800 border-slate-600 hover:border-[#84CC16]'
                          : 'bg-slate-800/60 border-slate-700/80 hover:border-[#84CC16]'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="text-base font-extrabold text-white">
                          {displayTitle}
                        </div>
                        <div className="text-xs text-slate-300 leading-snug">
                          {t.subtitle}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-slate-400 font-medium truncate">
                          {t.cameraAngleLabel}
                        </span>
                        <span className="shrink-0 min-h-[40px] px-3.5 rounded-xl bg-[#84CC16] text-slate-950 font-black text-xs inline-flex items-center gap-1.5 whitespace-nowrap">
                          {t.cameraEnabled ? <Camera size={15} /> : <Timer size={15} />}
                          <span>Start</span>
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* STEP 2A: ONE-CLICK AI CAMERA & HUD WITH ZERO-RELOAD STUDENT SWITCH  */}
      {/* =================================================================== */}
      {step === 2 && activeTest && activeTest.cameraEnabled && (
        <div className="p-4 sm:p-6 space-y-4">
          {/* Station Student Switcher Bar (Zero Camera Reload) */}
          <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => stepStudentInRoster(-1)}
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-900 hover:bg-slate-700 border border-slate-600 text-slate-100 flex items-center justify-center cursor-pointer shrink-0"
                  aria-label="Previous Student"
                  title="Previous Student"
                >
                  <ChevronLeft size={18} />
                </button>

                <div className="min-w-0">
                  <div className="text-sm font-black text-white truncate">
                    {studentName.trim() || `Student #${rollNo}`}
                  </div>
                  <div className="text-xs text-slate-300 tabular-nums truncate">
                    Roll #{rollNo} · Age {age} ({gender}) ·{' '}
                    <span className="text-[#84CC16] font-bold">
                      {gender === 'Female' && activeTest.femaleTitle ? activeTest.femaleTitle : activeTest.title}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => stepStudentInRoster(1)}
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-900 hover:bg-slate-700 border border-slate-600 text-slate-100 flex items-center justify-center cursor-pointer shrink-0"
                  aria-label="Next Student"
                  title="Next Student"
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              <div className="flex items-center gap-2">
                {dbStudents.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowStep2Switcher((v) => !v)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-[#84CC16] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Users size={14} />
                    <span>{showStep2Switcher ? 'Close List' : 'Switch Student'}</span>
                  </button>
                )}
                <span className="text-xs text-slate-400 hidden md:inline">{modelStatus}</span>
              </div>
            </div>

            {showStep2Switcher && (
              <div className="pt-2 border-t border-slate-700 space-y-2">
                <div className="relative">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Type name or roll # to switch instantly..."
                    className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-white placeholder-slate-400 focus:outline-none focus:border-[#84CC16]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                  {filteredDbStudents.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => selectSpecificStudentInStep2(s)}
                      className={`min-h-[44px] px-3 py-1.5 rounded-xl border text-left text-xs flex items-center justify-between gap-2 cursor-pointer ${
                        selectedDbStudentId === s.id
                          ? 'bg-emerald-950/80 border-[#84CC16] text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-slate-500'
                      }`}
                    >
                      <span className="font-bold truncate">
                        #{s.rollNumber || '-'} · {s.name}
                      </span>
                      {completedStudentIdsForTarget.has(s.id) && (
                        <CheckCircle2 size={14} className="text-[#84CC16] shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Live Video + Synced Canvas Stage */}
            <div className="lg:col-span-8 relative bg-slate-950 rounded-2xl border border-slate-700 overflow-hidden flex items-center justify-center min-h-[340px] sm:min-h-[440px]">
              <video
                ref={videoRef}
                playsInline
                muted
                className="hidden"
                width={640}
                height={480}
              />
              <canvas
                ref={canvasRef}
                width={640}
                height={480}
                className="w-full h-full max-h-[62vh] object-contain"
              />

              {/* Countdown Giant Overlay */}
              {cameraPhase === 'countdown' && (
                <div className="absolute inset-0 bg-slate-950/60 flex flex-col items-center justify-center pointer-events-none">
                  <div className="text-8xl font-black text-[#84CC16] tabular-nums">
                    {countdownNum}
                  </div>
                  <p className="text-base font-bold text-white mt-2">
                    Hold Position — Starting Test
                  </p>
                </div>
              )}

              {/* Camera / Model Error State with 1-Tap Simulation Fallback */}
              {cameraPhase === 'error' && (
                <div className="absolute inset-0 bg-slate-950/95 p-6 flex flex-col items-center justify-center text-center space-y-4">
                  <AlertTriangle size={40} className="text-amber-400" />
                  <h3 className="text-lg font-extrabold text-white">Camera Unavailable</h3>
                  <p className="text-sm text-slate-300 max-w-md">{cameraError}</p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => void startCameraTest(activeTest, facingMode, false)}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-bold border border-slate-600 cursor-pointer"
                    >
                      Retry Camera
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSimulationMode(true);
                        void startCameraTest(activeTest, facingMode, true);
                      }}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#84CC16] text-slate-950 text-sm font-black cursor-pointer"
                    >
                      Switch to Demo Simulation
                    </button>
                  </div>
                </div>
              )}

              {/* Bottom Scrim Status Message on Video */}
              {cameraPhase !== 'error' && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-4 py-3 flex items-center justify-between gap-3">
                  <span
                    className={`text-sm font-bold ${
                      hudSkeletonState === 'warning'
                        ? 'text-red-400'
                        : hudSkeletonState === 'active'
                        ? 'text-[#84CC16]'
                        : 'text-slate-100'
                    }`}
                  >
                    {hudStatusText}
                  </span>
                  {hudDebugAngle !== null && (
                    <span className="text-xs font-mono tabular-nums text-slate-300 shrink-0">
                      Joint {hudDebugAngle}°
                      {hudFormAngle !== null ? ` · Form ${hudFormAngle}°` : ''}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Oversized Outdoor Sunlight HUD & Phase-Aware Thumb Controls */}
            <div className="lg:col-span-4 flex flex-col justify-between gap-4 bg-slate-800/90 border border-slate-700 rounded-2xl p-4 sm:p-5">
              <div className="space-y-4">
                {/* Primary Oversized Counter */}
                <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 text-center">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wide">
                    {activeTest.id === 'flamingo'
                      ? 'Balance Falls'
                      : activeTest.id === 'plate_tapping'
                      ? 'Completed Cycles (Target 25)'
                      : activeTest.id === 'dash_50m'
                      ? 'Sprint Time (Seconds)'
                      : 'Valid Reps'}
                  </div>
                  <div className="text-6xl font-black text-[#84CC16] tabular-nums leading-none mt-2">
                    {activeTest.id === 'dash_50m'
                      ? hudTimerSec.toFixed(2)
                      : hudPrimaryVal}
                  </div>
                </div>

                {/* Secondary Timer Card */}
                {activeTest.id !== 'dash_50m' && (
                  <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-slate-400">
                        {activeTest.id === 'plate_tapping' ? 'Elapsed Time' : 'Test Timer'}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {cameraPhase !== 'tracking'
                          ? cameraPhase === 'countdown'
                            ? `Starting in ${countdownNum}...`
                            : 'Auto-starts when framed'
                          : activeTest.id === 'flamingo'
                          ? timerPaused
                            ? 'Paused (Foot Down)'
                            : 'Counting Balance'
                          : activeTest.id === 'plate_tapping'
                          ? 'Auto-stops at 25 cycles'
                          : '60s Countdown'}
                      </div>
                    </div>
                    <div
                      className={`text-4xl font-black tabular-nums ${
                        timerPaused ? 'text-amber-400' : 'text-white'
                      }`}
                    >
                      {activeTest.id === 'plate_tapping'
                        ? `${hudTimerSec.toFixed(2)}s`
                        : `${hudTimerSec.toFixed(1)}s`}
                    </div>
                  </div>
                )}

                {/* Quick Controls Row */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleFlipCamera}
                    disabled={simulationMode}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw size={15} />
                    <span>Flip Camera</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      stopCameraAndLoop();
                      stopRaceLoop();
                      setStep(1);
                      setActiveTest(null);
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft size={15} />
                    <span>Change Test</span>
                  </button>
                </div>
              </div>

              {/* Phase-Aware Primary Thumb-Zone CTA (Prevents premature 0-rep Finish!) */}
              <div className="pt-2 space-y-2">
                {cameraPhase === 'tracking' ? (
                  <button
                    type="button"
                    onClick={handleFinishNow}
                    className="w-full min-h-[54px] px-5 py-3.5 rounded-xl bg-[#84CC16] hover:bg-lime-400 text-slate-950 font-black text-base flex items-center justify-center gap-2 transition-transform active:scale-[0.99] cursor-pointer"
                  >
                    <Square size={18} />
                    <span>Finish & Score</span>
                  </button>
                ) : activeTest.id === 'dash_50m' && cameraPhase === 'waiting_gun' ? (
                  <button
                    type="button"
                    onClick={triggerStartGun}
                    className="w-full min-h-[54px] px-5 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-base flex items-center justify-center gap-2 transition-transform active:scale-[0.99] cursor-pointer"
                  >
                    <Flag size={18} />
                    <span>Start Gun (Beep)</span>
                  </button>
                ) : cameraPhase === 'countdown' ? (
                  <button
                    type="button"
                    disabled
                    className="w-full min-h-[54px] px-5 py-3.5 rounded-xl bg-slate-700 text-slate-200 font-black text-base flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <Timer size={18} />
                    <span>Starting in {countdownNum}...</span>
                  </button>
                ) : cameraPhase === 'initializing' ? (
                  <button
                    type="button"
                    disabled
                    className="w-full min-h-[54px] px-5 py-3.5 rounded-xl bg-slate-700 text-slate-300 font-bold text-sm flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <Camera size={18} />
                    <span>Preparing Camera & AI Model...</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startCountdown}
                    disabled={cameraPhase === 'error'}
                    className="w-full min-h-[54px] px-5 py-3.5 rounded-xl bg-[#84CC16] hover:bg-lime-400 disabled:opacity-40 text-slate-950 font-black text-base flex items-center justify-center gap-2 transition-transform active:scale-[0.99] cursor-pointer"
                  >
                    <Play size={18} />
                    <span>Start Counting Now</span>
                  </button>
                )}

                {cameraPhase !== 'tracking' && (
                  <button
                    type="button"
                    onClick={() =>
                      finalizeToStep3({
                        rawScore: 0,
                        events: [],
                        activeDurationSec: 0,
                      })
                    }
                    className="w-full min-h-[40px] text-xs font-bold text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    Or Enter Score Manually Without Camera
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* STEP 2B: BMI / SIT & REACH + BMI FIELD ENTRY                        */}
      {/* =================================================================== */}
      {step === 2 && activeTest && (activeTest.id === 'bmi' || activeTest.id === 'sit_reach_bmi') && (
        <div className="p-4 sm:p-6 max-w-3xl mx-auto space-y-5">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 space-y-5">
            <div>
              <h2 className="text-xl font-black text-white">{activeTest.title}</h2>
              <p className="text-xs text-slate-300 mt-1">
                {studentName.trim() || `Student #${rollNo}`} · Age {age} · {gender}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 space-y-2">
                <label className="block text-xs font-bold text-slate-300">Weight (kg)</label>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setWeightKg((w) => Math.max(10, Number((w - 0.5).toFixed(1))))}
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Decrease weight"
                  >
                    <Minus size={18} />
                  </button>
                  <input
                    type="number"
                    step="0.5"
                    value={weightKg}
                    onChange={(e) => setWeightKg(Math.max(5, Number(e.target.value) || 0))}
                    className="w-24 text-center bg-transparent text-3xl font-black text-[#84CC16] tabular-nums focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setWeightKg((w) => Math.min(180, Number((w + 0.5).toFixed(1))))}
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Increase weight"
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 space-y-2">
                <label className="block text-xs font-bold text-slate-300">Height (cm)</label>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setHeightCm((h) => Math.max(70, h - 1))}
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Decrease height"
                  >
                    <Minus size={18} />
                  </button>
                  <input
                    type="number"
                    value={heightCm}
                    onChange={(e) => setHeightCm(Math.max(50, Number(e.target.value) || 0))}
                    className="w-24 text-center bg-transparent text-3xl font-black text-[#84CC16] tabular-nums focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setHeightCm((h) => Math.min(220, h + 1))}
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Increase height"
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </div>
            </div>

            {activeTest.id === 'sit_reach_bmi' && (
              <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 space-y-2">
                <label className="block text-xs font-bold text-slate-300">
                  Sit & Reach Best Distance (cm)
                </label>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSitReachCm((v) => Math.max(0, Number((v - 0.5).toFixed(1))))}
                    className="min-h-[48px] min-w-[48px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Decrease sit and reach"
                  >
                    <Minus size={18} />
                  </button>
                  <input
                    type="number"
                    step="0.5"
                    value={sitReachCm}
                    onChange={(e) => setSitReachCm(Math.max(0, Number(e.target.value) || 0))}
                    className="w-28 text-center bg-transparent text-4xl font-black text-[#84CC16] tabular-nums focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setSitReachCm((v) => Math.min(60, Number((v + 0.5).toFixed(1))))}
                    className="min-h-[48px] min-w-[48px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Increase sit and reach"
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </div>
            )}

            <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-slate-400">Live BMI Calculation</div>
                <div className="text-2xl font-black text-white tabular-nums mt-0.5">
                  {liveBmiPreview.bmi} kg/m² · {liveBmiPreview.category}
                </div>
              </div>
              <div className="text-xs text-slate-300 tabular-nums">
                Healthy Range (Age {age}): {liveBmiPreview.healthyRange}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const scoreVal = activeTest.id === 'bmi' ? liveBmiPreview.bmi : sitReachCm;
                finalizeToStep3({ rawScore: scoreVal, events: [] });
              }}
              className="w-full min-h-[52px] px-5 py-3.5 rounded-xl bg-[#84CC16] hover:bg-lime-400 text-slate-950 font-black text-base cursor-pointer"
            >
              Finish & Score
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* STEP 2C: 600M RUN/WALK MULTI-LANE GROUND STOPWATCH                  */}
      {/* =================================================================== */}
      {step === 2 && activeTest && activeTest.id === 'run_600m' && (
        <div className="p-4 sm:p-6 space-y-5">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-slate-400">600m Run/Walk Multi-Lane Clock</div>
              <div className="text-5xl sm:text-6xl font-black text-[#84CC16] tabular-nums mt-1">
                {raceElapsedSec.toFixed(2)}s
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!raceRunning ? (
                <button
                  type="button"
                  onClick={handleStartRace600m}
                  className="min-h-[52px] px-6 py-3 rounded-xl bg-[#84CC16] hover:bg-lime-400 text-slate-950 font-black text-sm flex items-center gap-2 cursor-pointer"
                >
                  <Flag size={18} />
                  <span>Start Gun (Beep)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRaceLoop}
                  className="min-h-[52px] px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center gap-2 cursor-pointer"
                >
                  <Square size={18} />
                  <span>Stop Clock</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  stopRaceLoop();
                  setRaceElapsedSec(0);
                  setLanes((prev) => prev.map((l) => ({ ...l, finishSec: null })));
                }}
                className="min-h-[52px] px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw size={16} />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {lanes.map((lane, idx) => (
              <div
                key={lane.lane}
                className="bg-slate-800 border border-slate-700 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-white">Lane {lane.lane}</span>
                  <span className="text-xl font-black tabular-nums text-[#84CC16]">
                    {lane.finishSec !== null ? `${lane.finishSec.toFixed(2)}s` : '--.--s'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={lane.rollNo}
                    onChange={(e) =>
                      setLanes((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, rollNo: e.target.value } : x))
                      )
                    }
                    placeholder="Roll"
                    className="min-h-[40px] px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white tabular-nums"
                  />
                  <input
                    type="text"
                    value={lane.studentName}
                    onChange={(e) =>
                      setLanes((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, studentName: e.target.value } : x))
                      )
                    }
                    placeholder="Student Name"
                    className="col-span-2 min-h-[40px] px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white"
                  />
                </div>

                {lane.finishSec === null ? (
                  <button
                    type="button"
                    disabled={!raceRunning}
                    onClick={() => handleLaneFinish(idx)}
                    className="w-full min-h-[46px] rounded-xl bg-slate-700 hover:bg-[#84CC16] hover:text-slate-950 disabled:opacity-40 text-white font-black text-xs transition-colors cursor-pointer"
                  >
                    Tap When Lane {lane.lane} Finishes
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setRollNo(lane.rollNo);
                      if (lane.studentName) setStudentName(lane.studentName);
                      const matchedLaneStudent = filteredDbStudents.find(
                        (s) =>
                          (lane.studentName && s.name.toLowerCase() === lane.studentName.trim().toLowerCase()) ||
                          (lane.rollNo && String(s.rollNumber || '').trim() === lane.rollNo.trim())
                      );
                      if (matchedLaneStudent) {
                        applyDbStudentSelection(matchedLaneStudent.id, filteredDbStudents);
                      } else if (idx !== 0) {
                        setSelectedDbStudentId('');
                      }
                      finalizeToStep3({ rawScore: lane.finishSec!, events: [] });
                    }}
                    className="w-full min-h-[46px] rounded-xl bg-[#84CC16] hover:bg-lime-400 text-slate-950 font-black text-xs cursor-pointer"
                  >
                    Score Lane {lane.lane} ({lane.finishSec.toFixed(2)}s)
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* STEP 3: ONE-CLICK SCORE RECORD & SAI REPORT CARD                    */}
      {/* =================================================================== */}
      {step === 3 && activeTest && step3Evaluation && step3AuditPayload && (
        <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-5">
          {autoTerminatedInfo.terminated && (
            <div className="px-4 py-3 rounded-2xl bg-red-950/80 border border-red-700 text-red-200 text-sm font-bold flex items-center gap-2">
              <AlertTriangle size={18} className="text-red-400 shrink-0" />
              <span>{autoTerminatedInfo.reason || 'Test stopped early under SAI protocol rules.'}</span>
            </div>
          )}

          <div className="bg-slate-800 border border-slate-700 rounded-3xl p-5 sm:p-7 space-y-6">
            {/* Student & SAI Official Badge Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700 pb-5">
              <div>
                <div className="text-xs font-bold text-slate-400">
                  SAI-Aligned Khelo India Report Card
                </div>
                <h2 className="text-2xl font-black text-white mt-1">
                  {step3AuditPayload.studentName}
                </h2>
                <p className="text-sm text-slate-300 mt-0.5 tabular-nums">
                  Roll #{step3AuditPayload.rollNo} · Age {age} · {gender} · {step3Evaluation.testTitle}
                </p>
              </div>

              <div
                className="px-5 py-3 rounded-2xl text-center shrink-0"
                style={{
                  backgroundColor: isResultPendingMeasurement ? '#334155' : step3Evaluation.badgeBg,
                  color: isResultPendingMeasurement ? '#F1F5F9' : step3Evaluation.badgeText,
                }}
              >
                <div className="text-xs font-bold uppercase tracking-wide">
                  {isResultPendingMeasurement ? 'Pending Measurement' : `SAI Level ${step3Evaluation.saiLevel}`}
                </div>
                <div className="text-2xl font-black">
                  {isResultPendingMeasurement ? 'No Reps Captured' : step3Evaluation.levelLabel}
                </div>
                <div className="text-xs font-bold tabular-nums mt-0.5">
                  {isResultPendingMeasurement ? 'Retake or tap + below' : `${step3Evaluation.points} / 10 Points`}
                </div>
              </div>
            </div>

            {isResultPendingMeasurement && (
              <div className="px-4 py-3 rounded-2xl bg-amber-950/70 border border-amber-600/80 text-amber-100 text-xs sm:text-sm font-semibold flex items-start gap-2.5">
                <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Camera did not capture any completed reps or elapsed movement yet. Tap{' '}
                  <strong>Retake with Camera</strong> below or tap <strong>+</strong> to enter the student&apos;s score manually.
                </span>
              </div>
            )}

            {/* Primary Result + Teacher +1 / -1 Override */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-bold text-slate-400">Recorded Score</span>
                  <span className="text-xs text-slate-400 tabular-nums">
                    AI Detected: {aiDetectedScore} {step3Evaluation.unit}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setAdjustedRawScore((v) =>
                        Math.max(
                          0,
                          Number((v - activeTest.stepDelta).toFixed(activeTest.unit === 's' || activeTest.unit === 'kg/m²' ? 2 : 1))
                        )
                      )
                    }
                    className="min-h-[48px] min-w-[48px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-black flex items-center justify-center cursor-pointer"
                    aria-label="Decrease score"
                  >
                    <Minus size={20} />
                  </button>

                  <div className="text-center">
                    <div className="text-5xl font-black text-[#84CC16] tabular-nums leading-none">
                      {adjustedRawScore}
                    </div>
                    <div className="text-xs font-bold text-slate-400 mt-1">
                      {step3Evaluation.unit}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setAdjustedRawScore((v) =>
                        Number((v + activeTest.stepDelta).toFixed(activeTest.unit === 's' || activeTest.unit === 'kg/m²' ? 2 : 1))
                      )
                    }
                    className="min-h-[48px] min-w-[48px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-black flex items-center justify-center cursor-pointer"
                    aria-label="Increase score"
                  >
                    <Plus size={20} />
                  </button>
                </div>

                <div className="text-xs text-slate-400 text-center">
                  {step3AuditPayload.teacherOverrideUsed
                    ? `Teacher Override Applied (${step3AuditPayload.manualAdjustmentDelta > 0 ? '+' : ''}${step3AuditPayload.manualAdjustmentDelta})`
                    : 'Tap +/- if manual adjustment is needed'}
                </div>
              </div>

              {/* National Percentile Card */}
              <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 flex flex-col justify-between gap-3">
                <div className="text-xs font-bold text-slate-400">
                  Interpolated National Percentile
                </div>
                <div>
                  <div className="text-4xl font-black text-white tabular-nums">
                    {isResultPendingMeasurement ? 'Pending Score' : step3Evaluation.percentileOrdinal}
                  </div>
                  <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden mt-3">
                    <div
                      className="h-full bg-[#84CC16] transition-all"
                      style={{ width: `${isResultPendingMeasurement ? 0 : step3Evaluation.percentile}%` }}
                    />
                  </div>
                </div>
                {isResultPendingMeasurement ? (
                  <div className="text-xs text-slate-400">
                    Waiting for real camera measurement or manual score entry
                  </div>
                ) : step3Evaluation.bmiDetail ? (
                  <div className="text-xs text-slate-300 tabular-nums">
                    BMI {step3Evaluation.bmiDetail.bmi} kg/m² · {step3Evaluation.bmiDetail.category} (Norm{' '}
                    {step3Evaluation.bmiDetail.healthyRange})
                  </div>
                ) : (
                  <div className="text-xs text-slate-400">
                    Benchmarked against SAI Age {age} ({gender}) National Norms
                  </div>
                )}
              </div>
            </div>

            {/* Finish Line Photo Proof for 50m Dash */}
            {finishLineSnapshot && (
              <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 space-y-2">
                <div className="text-xs font-bold text-slate-300">
                  50m Finish-Line Tripwire Snapshot Proof
                </div>
                <img
                  src={finishLineSnapshot}
                  alt="50m dash finish-line crossing proof"
                  className="w-full max-h-60 object-contain rounded-xl bg-black"
                />
              </div>
            )}

            {/* Credibility Verification Audit Log Toggle */}
            <div className="border-t border-slate-700 pt-4">
              <button
                type="button"
                onClick={() => setShowAuditJson((v) => !v)}
                className="min-h-[40px] text-xs font-bold text-slate-300 hover:text-white flex items-center gap-2 cursor-pointer"
              >
                <ShieldCheck size={16} className="text-[#84CC16]" />
                <span>
                  {showAuditJson ? 'Hide' : 'Inspect'} Verification Audit Proof ({repAuditEvents.length} logged CV events)
                </span>
              </button>

              {showAuditJson && (
                <pre className="mt-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 overflow-x-auto max-h-56">
                  {JSON.stringify(
                    {
                      ...step3AuditPayload,
                      finishLineSnapshotDataUrl: step3AuditPayload.finishLineSnapshotDataUrl
                        ? '[JPEG_PROOF_ATTACHED]'
                        : undefined,
                    },
                    null,
                    2
                  )}
                </pre>
              )}
            </div>

            {/* Primary Save & Continuous Station Actions */}
            {isResultPendingMeasurement ? (
              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleSelectTestCard(activeTest)}
                  className="flex-1 min-h-[54px] px-6 py-3.5 rounded-xl bg-[#84CC16] hover:bg-lime-400 text-slate-950 font-black text-base flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera size={20} />
                  <span>Retake with Camera</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="min-h-[54px] px-5 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold text-sm cursor-pointer"
                >
                  Change Student / Test
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleSaveRecord('continue_station')}
                  className="flex-1 min-h-[54px] px-5 py-3.5 rounded-xl bg-[#84CC16] hover:bg-lime-400 disabled:opacity-60 text-slate-950 font-black text-base flex items-center justify-center gap-2 transition-transform active:scale-[0.99] cursor-pointer"
                >
                  <CheckCircle2 size={20} />
                  <span>
                    {isSaving
                      ? 'Saving...'
                      : selectedDbStudentId
                      ? 'Save & Test Next Student →'
                      : 'Save & Next Roll →'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleSaveRecord('return_to_tests')}
                  className="min-h-[54px] px-4 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-700 border border-slate-600 text-slate-100 font-bold text-sm cursor-pointer whitespace-nowrap"
                >
                  Save & Change Test
                </button>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSelectTestCard(activeTest)}
                  className="min-h-[54px] px-4 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw size={16} />
                  <span>Retake</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SAVED SESSION LOGS & CSV EXPORT DRAWER                              */}
      {/* =================================================================== */}
      {showHistoryDrawer && (
        <div className="fixed inset-0 z-50 bg-black/75 flex justify-end">
          <div className="w-full max-w-lg bg-slate-900 border-l border-slate-800 h-full flex flex-col">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-white">Saved Field Assessments</h3>
                <p className="text-xs text-slate-400 tabular-nums">
                  {savedRecords.length} records stored locally on device
                </p>
              </div>
              <div className="flex items-center gap-2">
                {savedRecords.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#84CC16] text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download size={14} />
                    <span>Export CSV</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowHistoryDrawer(false)}
                  className="min-h-[40px] min-w-[40px] rounded-lg bg-slate-800 text-slate-300 flex items-center justify-center cursor-pointer"
                  aria-label="Close Saved Records"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {savedRecords.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-sm">
                  No saved camera assessments yet. Complete a test to record scores here.
                </div>
              ) : (
                savedRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="bg-slate-800/80 border border-slate-700 rounded-xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-white truncate">
                        {rec.studentName} · Roll #{rec.rollNo}
                      </div>
                      <div className="text-xs text-slate-300 mt-0.5 truncate">
                        {rec.testTitle} · Age {rec.age} {rec.gender}
                      </div>
                      <div className="text-[11px] text-slate-400 tabular-nums mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span>{new Date(rec.timestamp).toLocaleString()}</span>
                        {rec.teacherOverrideUsed ? <span>· Manual Override</span> : null}
                        {rec.cloudSynced ? (
                          <span className="text-[#84CC16] font-bold">· School DB ({rec.term || 'Baseline'})</span>
                        ) : (
                          <span className="text-slate-400">· Local Device</span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-lg font-black text-[#84CC16] tabular-nums">
                        {rec.rawScore} {rec.unit}
                      </div>
                      <div className="text-xs font-bold text-slate-200 tabular-nums">
                        {rec.saiLevel} ({rec.points} pts) · {rec.percentileOrdinal}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AICameraFitnessModule;
