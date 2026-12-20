import React, { useState, useEffect, useMemo } from 'react';
import { 
  Trophy, 
  Sparkles, 
  Check, 
  ChevronRight, 
  User, 
  Calendar, 
  ShieldCheck, 
  Target, 
  Activity, 
  TrendingUp, 
  Save, 
  Printer, 
  ArrowLeft,
  Plus,
  Trash2,
  HelpCircle,
  Clock,
  Layers,
  Sliders,
  CheckCircle2,
  Filter,
  Search,
  Video,
  HardDrive,
  Star
} from 'lucide-react';
import { VoiceTranscribeButton } from '../VoiceTranscribeButton';
import { 
  academyService, 
  ACADEMY_DATA_UPDATED_EVENT,
  PlayerProfileData, 
  PlayerAssessmentRecord, 
  CoachingSportId, 
  AssessmentType, 
  SPORT_TEMPLATES, 
  COACHING_SCALE_LABELS, 
  calculateDevelopmentScore, 
  getDevelopmentLevel, 
  getDevelopmentLevelColor,
  detectAgeCategory,
  TrainingGoal
} from '../../services/academyService';
import { 
  SkillPresetType, 
  getPresetSkillIdsForSport, 
  SKILL_PRESETS_META 
} from '../../services/coachingSkillsDatabase';
import { SkillSelectionModal } from './SkillSelectionModal';
import { StudentPrivacyNotice, validateUnitMeasurement } from '../common/ToolUsabilityBar';
import {
  MultiSportVideoAssessmentModal,
  CapturedVideoAssessmentResult
} from './MultiSportVideoAssessmentModal';
import {
  localAcademyStore,
  LocalAcademyStorageStats,
  StoredSkillAssessmentRecord
} from '../../services/localAcademyStore';
import { SportSkillVideoTestDefinition } from '../../services/sportSkillVideoTests';
import {
  generateAiCoachingRecommendations,
  evaluateStudentSkillProgress,
  StudentSkillProgressEvaluationResult
} from '../../services/coachingAiService';
import { showToast } from '../../services/toast';

interface AssessmentEntryProps {
  initialPlayerId?: string;
  initialAssessmentId?: string;
  initialVideoMode?: boolean;
  onSaved?: (assessment: PlayerAssessmentRecord) => void;
  onCancel?: () => void;
  onViewReport?: (player: PlayerProfileData, assessment: PlayerAssessmentRecord) => void;
  onAddAthlete?: () => void;
}

export const AssessmentEntry: React.FC<AssessmentEntryProps> = ({
  initialPlayerId,
  initialAssessmentId,
  initialVideoMode = false,
  onSaved,
  onCancel,
  onViewReport,
  onAddAthlete
}) => {
  const [players, setPlayers] = useState<PlayerProfileData[]>([]);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(initialPlayerId || '');
  const [ageCategoryFilter, setAgeCategoryFilter] = useState<string>('all');
  
  // Assessment fields
  const [sport, setSport] = useState<CoachingSportId>('football');
  const [position, setPosition] = useState<string>('Midfielder');
  const [assessmentType, setAssessmentType] = useState<AssessmentType>('Monthly Review');
  const todayIso = new Date().toISOString().split('T')[0];
  const computeThreeMonthsLater = (isoDate: string): string => {
    const d = new Date(isoDate || new Date());
    d.setMonth(d.getMonth() + 3);
    return d.toISOString().split('T')[0];
  };
  const [assessmentDate, setAssessmentDate] = useState<string>(todayIso);
  const [coachName, setCoachName] = useState<string>('');
  const [nextAssessmentDate, setNextAssessmentDate] = useState<string>(() => computeThreeMonthsLater(todayIso));

  // Skill Scope & Selection
  const [skillScope, setSkillScope] = useState<SkillPresetType>('core');
  const [activeSkillIds, setActiveSkillIds] = useState<string[]>([]);
  const [isSkillModalOpen, setIsSkillModalOpen] = useState<boolean>(false);
  const [syncToAthleteProfile, setSyncToAthleteProfile] = useState<boolean>(true);

  // Skill ratings (1 to 5)
  const [skillRatings, setSkillRatings] = useState<Record<string, number>>({});
  const [skillObservations, setSkillObservations] = useState<Record<string, string>>({});
  const [skillTargets, setSkillTargets] = useState<Record<string, string>>({});
  
  // Positional skill toggle
  const [includedPositionSkills, setIncludedPositionSkills] = useState<string[]>([]);

  // Qualitative notes
  const [coachObservation, setCoachObservation] = useState<string>('');
  const [coachRecommendation, setCoachRecommendation] = useState<string>('');
  
  // AI Suggestions
  const [isGeneratingAi, setIsGeneratingAi] = useState<boolean>(false);
  const [aiSuggestions, setAiSuggestions] = useState<PlayerAssessmentRecord['aiSuggestions'] | null>(null);

  // Task 2: Standardized Objective Metric + Mobile AI Form Score + Sports Scientist Progress Evaluation
  const [stdTestName, setStdTestName] = useState<string>('Slalom Dribble & Ball Control');
  const [stdSkillName, setStdSkillName] = useState<string>('Ball Control & Agility');
  const [stdTestScore, setStdTestScore] = useState<string>('');
  const [stdTestUnit, setStdTestUnit] = useState<string>('seconds');
  const [stdLowerIsBetter, setStdLowerIsBetter] = useState<boolean>(true);
  const [mobileAiFormScore, setMobileAiFormScore] = useState<string>('');
  const [mobileAiTestName, setMobileAiTestName] = useState<string>('SAI AI Form Check');
  const [isEvaluatingProgress, setIsEvaluatingProgress] = useState<boolean>(false);
  const [scientistEval, setScientistEval] = useState<StudentSkillProgressEvaluationResult | null>(null);

  // Multi-Sport Video Assessment & Browser IndexedDB State (Never Cloud Video)
  const [isVideoModalOpen, setIsVideoModalOpen] = useState<boolean>(
    () => Boolean(initialVideoMode) && academyService.getPlayers().length > 0
  );
  const [capturedTestDef, setCapturedTestDef] = useState<SportSkillVideoTestDefinition | null>(null);
  const [capturedScoringMode, setCapturedScoringMode] = useState<'virtual_gate' | 'rep_posture' | 'manual'>('manual');
  const [pendingVideoBlob, setPendingVideoBlob] = useState<Blob | null>(null);
  const [pendingVideoMimeType, setPendingVideoMimeType] = useState<string>('video/webm');
  const [pendingVideoDurationSec, setPendingVideoDurationSec] = useState<number>(30);
  const [pendingVideoPreviewUrl, setPendingVideoPreviewUrl] = useState<string | null>(null);
  const [highlightedSkillIds, setHighlightedSkillIds] = useState<string[]>([]);
  const [storageStats, setStorageStats] = useState<LocalAcademyStorageStats>({
    clipCount: 0,
    totalBytes: 0,
    totalMB: 0,
    guidelineCount: 0,
    assessmentCount: 0
  });
  const [savedAssessmentRecord, setSavedAssessmentRecord] = useState<StoredSkillAssessmentRecord | null>(null);

  // Goals
  const [nextGoals, setNextGoals] = useState<TrainingGoal[]>([]);

  // Filter category in evaluation screen
  const [activePillarFilter, setActivePillarFilter] = useState<'all' | 'technical' | 'tactical' | 'physical' | 'gameBehaviour'>('all');
  const [searchSkillQuery, setSearchSkillQuery] = useState<string>('');

  // Load players & local IndexedDB stats
  useEffect(() => {
    const syncPlayers = () => {
      const list = academyService.getPlayers();
      setPlayers(list);
      setSelectedPlayerId(prev => {
        if (prev && list.some(p => p.id === prev)) return prev;
        if (initialPlayerId && list.some(p => p.id === initialPlayerId)) return initialPlayerId;
        return list.length > 0 ? list[0].id : '';
      });
    };
    syncPlayers();
    window.addEventListener(ACADEMY_DATA_UPDATED_EVENT, syncPlayers);
    localAcademyStore.getStorageStats().then(setStorageStats).catch(() => {});
    return () => {
      window.removeEventListener(ACADEMY_DATA_UPDATED_EVENT, syncPlayers);
    };
  }, [initialPlayerId]);

  useEffect(() => {
    return () => {
      if (pendingVideoPreviewUrl) {
        URL.revokeObjectURL(pendingVideoPreviewUrl);
      }
    };
  }, [pendingVideoPreviewUrl]);

  // Removed effect that overwrote saved nextAssessmentDate when loading initialAssessmentId

  // When player changes, populate default sport and position
  const selectedPlayer = useMemo(() => {
    return players.find(p => p.id === selectedPlayerId) || null;
  }, [players, selectedPlayerId]);

  const filteredPlayers = useMemo(() => {
    if (ageCategoryFilter === 'all') return players;
    return players.filter(p => {
      const cat = p.ageCategory || detectAgeCategory(p.age, p.dob);
      return cat === ageCategoryFilter;
    });
  }, [players, ageCategoryFilter]);

  const currentTemplate = SPORT_TEMPLATES[sport] || SPORT_TEMPLATES.football;
  const allSportSkills = currentTemplate.skills || [];

  // Initialize or synchronize skill list when player or sport changes
  useEffect(() => {
    if (selectedPlayer) {
      setSport(selectedPlayer.sport);
      setPosition(selectedPlayer.position);
      if (selectedPlayer.coachName) {
        setCoachName(selectedPlayer.coachName);
      }

      // Check if existing assessment passed
      if (initialAssessmentId) {
        const existing = academyService.getAssessments().find(a => a.id === initialAssessmentId);
        if (existing) {
          setSport(existing.sport);
          setPosition(existing.position);
          setAssessmentType(existing.assessmentType);
          setAssessmentDate(existing.assessmentDate);
          setCoachName(existing.coachName);
          setSkillRatings(existing.skillRatings);
          setSkillObservations(existing.skillObservations || {});
          setSkillTargets(existing.skillTargets || {});
          setIncludedPositionSkills(existing.includedPositionSkills || []);
          setCoachObservation(existing.coachObservation || '');
          setCoachRecommendation(existing.coachRecommendation || '');
          setNextGoals(existing.nextGoals || []);
          setNextAssessmentDate(existing.nextAssessmentDate || '');
          if (existing.standardizedSkillTest) {
            setStdTestName(existing.standardizedSkillTest.testName);
            setStdSkillName(existing.standardizedSkillTest.skillName);
            setStdTestScore(String(existing.standardizedSkillTest.score));
            setStdTestUnit(existing.standardizedSkillTest.unit);
            setStdLowerIsBetter(Boolean(existing.standardizedSkillTest.lowerIsBetter));
            setMobileAiFormScore(
              existing.standardizedSkillTest.mobileAiFormScore !== undefined
                ? String(existing.standardizedSkillTest.mobileAiFormScore)
                : ''
            );
            if (existing.standardizedSkillTest.mobileAiTestName) {
              setMobileAiTestName(existing.standardizedSkillTest.mobileAiTestName);
            }
          }
          if (existing.sportsScientistEvaluation) {
            const ev = existing.sportsScientistEvaluation;
            setScientistEval({
              ...ev,
              trajectoryStatus: ev.trajectoryStatus || ev.trajectory,
              personalDeltaSummary: ev.personalDeltaSummary || ev.baselineComparisonSummary,
              technicalDiagnosis: ev.technicalDiagnosis || ev.objectiveVsQualitativeCrossCheck,
              recommendedDrill: ev.recommendedDrill || ev.prescribedCorrectiveDrill.setupAndExecution,
              nextTestTarget: ev.nextTestTarget || ev.nextRetestTarget.targetScore,
              parentReportNote: ev.parentReportNote || ev.encouragingParentNote
            });
          }
          
          if (existing.assessedSkillIds && existing.assessedSkillIds.length > 0) {
            setActiveSkillIds(existing.assessedSkillIds);
            setSkillScope('custom');
          } else {
            setActiveSkillIds(Object.keys(existing.skillRatings));
          }
          return;
        }
      }

      // Set skill scope based on athlete profile
      const template = SPORT_TEMPLATES[selectedPlayer.sport] || SPORT_TEMPLATES.football;
      let targetSkillIds: string[] = [];

      if (selectedPlayer.selectedSkillIds && selectedPlayer.selectedSkillIds.length > 0) {
        targetSkillIds = selectedPlayer.selectedSkillIds;
        setSkillScope(selectedPlayer.skillPlanPreset || 'custom');
      } else {
        // Default to Core 10-12 skills
        targetSkillIds = getPresetSkillIdsForSport(
          selectedPlayer.sport, 
          'core', 
          template.skills, 
          template.positions, 
          selectedPlayer.position
        );
        setSkillScope('core');
      }

      setActiveSkillIds(targetSkillIds);

      // Initialize default ratings for the selected skills
      const initialRatings: Record<string, number> = {};
      targetSkillIds.forEach(id => {
        const sObj = template.skills.find(s => s.id === id);
        initialRatings[id] = sObj?.defaultScore || 3;
      });

      setSkillRatings(initialRatings);
    } else {
      setActiveSkillIds([]);
      setSkillRatings({});
    }
  }, [selectedPlayer, initialAssessmentId]);

  // Handle Preset Scope Changes
  const handleSelectScopePreset = (preset: SkillPresetType) => {
    setSkillScope(preset);
    const ids = getPresetSkillIdsForSport(
      sport, 
      preset, 
      allSportSkills, 
      currentTemplate.positions, 
      position
    );
    setActiveSkillIds(ids);

    // Update ratings object: keep existing ratings, initialize new ones with defaultScore
    setSkillRatings(prev => {
      const nextRatings: Record<string, number> = {};
      ids.forEach(id => {
        if (prev[id] !== undefined) {
          nextRatings[id] = prev[id];
        } else {
          const sObj = allSportSkills.find(s => s.id === id);
          nextRatings[id] = sObj?.defaultScore || 3;
        }
      });
      return nextRatings;
    });

    showToast(`Switched to ${preset === 'master40' ? 'All 40 Skills' : preset === 'core' ? 'Core 12 Skills' : 'Development 20 Skills'}`, 'info');
  };

  const handleApplyCustomSkills = (newSkillIds: string[], preset: SkillPresetType, savedToProfile?: boolean) => {
    setActiveSkillIds(newSkillIds);
    setSkillScope(preset);

    setSkillRatings(prev => {
      const nextRatings: Record<string, number> = {};
      newSkillIds.forEach(id => {
        if (prev[id] !== undefined) {
          nextRatings[id] = prev[id];
        } else {
          const sObj = allSportSkills.find(s => s.id === id);
          nextRatings[id] = sObj?.defaultScore || 3;
        }
      });
      return nextRatings;
    });

    if (savedToProfile) {
      setPlayers(academyService.getPlayers());
    }
  };

  // Real-time score calculations over actively assessed skills
  const { domainScores, overallScore, developmentLevel, strengths, developmentPriorities } = useMemo(() => {
    // Only calculate domain breakdown using active rated skills
    const filteredRatings: Record<string, number> = {};
    activeSkillIds.forEach(id => {
      if (skillRatings[id] !== undefined) {
        filteredRatings[id] = skillRatings[id];
      }
    });

    const dScores = academyService.calculateDomainBreakdown(sport, filteredRatings);
    const allRatings = Object.values(filteredRatings);
    const oScore = calculateDevelopmentScore(allRatings);
    const dLevel = getDevelopmentLevel(oScore);
    const { strengths: str, developmentPriorities: prio } = academyService.calculateStrengthsAndPriorities(sport, filteredRatings);

    return {
      domainScores: dScores,
      overallScore: oScore,
      developmentLevel: dLevel,
      strengths: str,
      developmentPriorities: prio
    };
  }, [sport, skillRatings, activeSkillIds]);

  const handleRatingChange = (skillId: string, rating: number) => {
    setSkillRatings(prev => ({ ...prev, [skillId]: rating }));
  };

  const handleObservationChange = (skillId: string, text: string) => {
    setSkillObservations(prev => ({ ...prev, [skillId]: text }));
  };

  const handleTargetChange = (skillId: string, text: string) => {
    setSkillTargets(prev => ({ ...prev, [skillId]: text }));
  };

  // AI Recommendations
  const handleGenerateAi = async () => {
    if (!selectedPlayer) {
      showToast('Please select a player first', 'warning');
      return;
    }

    setIsGeneratingAi(true);
    try {
      const res = await generateAiCoachingRecommendations(
        selectedPlayer,
        sport,
        position,
        assessmentType,
        skillRatings,
        coachObservation
      );

      setAiSuggestions({
        summary: res.summary,
        strengthsNotes: res.strengthsNotes,
        prioritiesNotes: res.prioritiesNotes,
        trainingFocus: res.trainingFocus,
        suggestedGoals: res.suggestedGoals.map(g => g.goal)
      });

      // Populate coach notes if empty
      if (!coachObservation) {
        setCoachObservation(res.summary);
      }
      if (!coachRecommendation) {
        setCoachRecommendation(res.trainingFocus);
      }

      // Add suggested goals to nextGoals
      if (res.suggestedGoals && res.suggestedGoals.length > 0) {
        const newGoals: TrainingGoal[] = res.suggestedGoals.map((g, idx) => ({
          id: `goal-${Date.now()}-${idx}`,
          playerId: selectedPlayer.id,
          goal: g.goal,
          skill: g.skill,
          target: g.target,
          startDate: assessmentDate,
          reviewDate: nextAssessmentDate,
          status: 'In Progress'
        }));
        setNextGoals(newGoals);
      }

      showToast('AI Coach Recommendations generated successfully!', 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to generate AI suggestions', 'error');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const buildAssessmentRecord = (
    evalOverride?: StudentSkillProgressEvaluationResult | null,
    explicitId?: string,
    hasClip?: boolean
  ): StoredSkillAssessmentRecord => {
    const filteredRatings: Record<string, number> = {};
    const skillsToPersist = activeSkillIds.length > 0 ? activeSkillIds : Object.keys(skillRatings);
    skillsToPersist.forEach((id) => {
      filteredRatings[id] = skillRatings[id] || 3;
    });

    const recordId =
      explicitId ||
      initialAssessmentId ||
      `assess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const activeEval = evalOverride !== undefined ? evalOverride : scientistEval;

    return {
      id: recordId,
      playerId: selectedPlayer!.id,
      playerName: selectedPlayer!.name,
      sport,
      position,
      ageCategory: selectedPlayer!.ageCategory || detectAgeCategory(selectedPlayer!.age, selectedPlayer!.dob),
      gradeOrClass: selectedPlayer!.gradeOrClass,
      ageAtAssessment: selectedPlayer!.age,
      assessmentType,
      assessmentDate,
      coachName,
      skillRatings: filteredRatings,
      skillObservations,
      skillTargets,
      includedPositionSkills,
      assessedSkillIds: skillsToPersist,
      domainScores,
      overallScore,
      developmentLevel,
      strengths,
      developmentPriorities,
      coachObservation:
        coachObservation ||
        `Athlete evaluated across ${skillsToPersist.length} competencies. Overall development rating: ${overallScore}/100.`,
      coachRecommendation:
        coachRecommendation ||
        activeEval?.recommendedDrill ||
        'Continue regular academy practice focusing on high-tempo technical consistency.',
      aiSuggestions: aiSuggestions || undefined,
      testId: capturedTestDef?.id,
      testName: stdTestName.trim() || 'Standardized Skill Test',
      score: Number.isFinite(parseFloat(stdTestScore)) ? parseFloat(stdTestScore) : undefined,
      unit: stdTestUnit.trim() || 'points',
      lowerIsBetter: stdLowerIsBetter,
      formScore: Number.isFinite(parseFloat(mobileAiFormScore)) ? parseFloat(mobileAiFormScore) : undefined,
      scoringMode: capturedScoringMode,
      hasLocalClip: Boolean(hasClip),
      videoClipAssessmentId: hasClip ? recordId : undefined,
      standardizedSkillTest: Number.isFinite(parseFloat(stdTestScore))
        ? {
            testName: stdTestName.trim() || 'Standardized Skill Test',
            skillName: stdSkillName.trim() || stdTestName.trim() || 'Core Skill',
            score: parseFloat(stdTestScore),
            unit: stdTestUnit.trim() || 'points',
            lowerIsBetter: stdLowerIsBetter,
            scoringMode: capturedScoringMode,
            ...(Number.isFinite(parseFloat(mobileAiFormScore))
              ? {
                  mobileAiFormScore: parseFloat(mobileAiFormScore),
                  mobileAiTestName: mobileAiTestName.trim() || 'AI Video Form Score'
                }
              : {})
          }
        : undefined,
      sportsScientistEvaluation: activeEval || undefined,
      nextGoals,
      nextAssessmentDate,
      createdAt: new Date().toISOString()
    };
  };

  // Pre-fill numeric scores & local video clip when Multi-Sport Video Assessment finishes
  const handleVideoAssessmentCaptured = (result: CapturedVideoAssessmentResult) => {
    setSport(result.test.sport);
    setCapturedTestDef(result.test);
    setCapturedScoringMode(result.test.scoringMode);
    setStdTestName(result.test.testName);
    setStdSkillName(result.test.skillName);
    setStdTestScore(
      result.test.scoringMode === 'virtual_gate' ? result.score.toFixed(2) : String(Math.round(result.score))
    );
    setStdTestUnit(result.unit);
    setStdLowerIsBetter(result.lowerIsBetter);
    setMobileAiFormScore(String(Math.round(result.formScore)));
    setMobileAiTestName(`${result.test.shortName} AI Video Check`);

    // Ensure the 3-4 matching qualitative skills are active and visible
    const matchedIds = result.test.qualitativeSkillIds || [];
    setHighlightedSkillIds(matchedIds);
    if (matchedIds.length > 0) {
      setActiveSkillIds((prev) => Array.from(new Set([...prev, ...matchedIds])));
      setSkillRatings((prev) => {
        const next = { ...prev };
        matchedIds.forEach((id) => {
          if (next[id] === undefined) next[id] = 3;
        });
        return next;
      });
    }

    setPendingVideoBlob(result.recordedBlob);
    setPendingVideoMimeType(result.mimeType);
    setPendingVideoDurationSec(result.durationSec);
    if (pendingVideoPreviewUrl) {
      URL.revokeObjectURL(pendingVideoPreviewUrl);
    }
    setPendingVideoPreviewUrl(result.recordedBlob ? URL.createObjectURL(result.recordedBlob) : null);
    showToast(
      `Captured ${result.test.shortName}: ${result.score} ${result.unit} (Form ${result.formScore}/100). Rate qualitative stars & save!`,
      'success'
    );
  };

  // Task 2 + Unified Browser IndexedDB Save: Sends ONLY numeric metrics, baselines & ratings (zero video)
  const handleRunScientistEvaluation = async (persistCompleteRecord = false) => {
    if (!selectedPlayer) {
      showToast('Please select a player first', 'warning');
      return;
    }

    const numericScore = parseFloat(stdTestScore);
    if (!Number.isFinite(numericScore)) {
      showToast('Enter a valid numeric test score before running AI evaluation.', 'warning');
      return;
    }

    setIsEvaluatingProgress(true);
    try {
      const [idbPrior, lsPrior] = await Promise.all([
        localAcademyStore.getSkillAssessmentsForPlayer(selectedPlayer.id),
        Promise.resolve(academyService.getAssessmentsForPlayer(selectedPlayer.id))
      ]);
      const priorMap = new Map<string, StoredSkillAssessmentRecord>();
      [...lsPrior, ...idbPrior].forEach((rec) => {
        if (rec.id !== initialAssessmentId) priorMap.set(rec.id, rec);
      });
      const priorAssessments = Array.from(priorMap.values()).sort(
        (a, b) => new Date(a.assessmentDate).getTime() - new Date(b.assessmentDate).getTime()
      );

      const historyEntries = priorAssessments.map((a, idx) => {
        const ratingsArr = Object.values(a.skillRatings || {});
        const qualAvg =
          ratingsArr.length > 0
            ? Number((ratingsArr.reduce((acc, v) => acc + v, 0) / ratingsArr.length).toFixed(1))
            : undefined;
        return {
          cycleLabel: a.assessmentType || `Session ${idx + 1}`,
          date: a.assessmentDate,
          score: a.standardizedSkillTest?.score ?? a.score ?? a.overallScore,
          unit: a.standardizedSkillTest?.unit ?? a.unit ?? '/100 dev score',
          overallQualitativeAvg: qualAvg
        };
      });

      const formScoreNum = parseFloat(mobileAiFormScore);

      // Strictly numeric/redacted payload — zero video Blobs or URLs sent to AI
      const result = await evaluateStudentSkillProgress({
        studentProfile: {
          age: selectedPlayer.age,
          gender: selectedPlayer.gender,
          sport,
          skill: stdSkillName || stdTestName,
          position
        },
        currentStandardizedScore: {
          testName: stdTestName || 'Standardized Skill Test',
          score: numericScore,
          unit: stdTestUnit || 'points',
          lowerIsBetter: stdLowerIsBetter
        },
        historicalTestScores: historyEntries,
        mobileAiFitnessMetrics: Number.isFinite(formScoreNum)
          ? {
              testName: mobileAiTestName || 'Mobile AI Form Check',
              formStabilityScore: formScoreNum
            }
          : undefined,
        qualitativeRatings: skillRatings,
        coachObservation
      });

      setScientistEval(result);

      if (persistCompleteRecord) {
        const assessmentId =
          initialAssessmentId || `assess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const hasClip = Boolean(pendingVideoBlob);
        const completeRecord = buildAssessmentRecord(result, assessmentId, hasClip);

        if (pendingVideoBlob) {
          await localAcademyStore.saveVideoClip({
            assessmentId,
            playerId: selectedPlayer.id,
            playerName: selectedPlayer.name,
            sport,
            testId: capturedTestDef?.id || stdTestName,
            testName: stdTestName || 'Skill Video Assessment',
            mimeType: pendingVideoMimeType,
            durationSec: pendingVideoDurationSec,
            sizeBytes: pendingVideoBlob.size,
            blob: pendingVideoBlob,
            createdAt: new Date().toISOString()
          });
        }

        await localAcademyStore.saveSkillAssessment(completeRecord);
        academyService.saveAssessment(completeRecord);
        setSavedAssessmentRecord(completeRecord);
        localAcademyStore.getStorageStats().then(setStorageStats).catch(() => {});

        if (syncToAthleteProfile) {
          academyService.savePlayer({
            ...selectedPlayer,
            selectedSkillIds: completeRecord.assessedSkillIds,
            skillPlanPreset: skillScope
          });
        }
        showToast(
          `AI Assessment generated & saved to IndexedDB (${result.trajectoryStatus})!`,
          'success'
        );
      } else {
        showToast(`Progress Evaluation Ready: ${result.trajectory}`, 'success');
      }
    } catch (e) {
      console.error(e);
      showToast('Could not complete Sports Scientist evaluation.', 'error');
    } finally {
      setIsEvaluatingProgress(false);
    }
  };

  // Add a manual goal
  const handleAddGoal = () => {
    const newGoal: TrainingGoal = {
      id: `goal-${Date.now()}`,
      playerId: selectedPlayerId,
      goal: 'Improve key technical consistency',
      skill: developmentPriorities[0] || 'Core Technique',
      target: 'Achieve 80% accuracy in drills',
      startDate: assessmentDate,
      reviewDate: nextAssessmentDate,
      status: 'In Progress'
    };
    setNextGoals(prev => [...prev, newGoal]);
  };

  // Smart Voice Skill Scoring & Feedback Dictation
  const handleVoiceSkillScoring = (spokenText: string) => {
    if (!spokenText || !spokenText.trim()) return;
    const text = spokenText.toLowerCase();

    let matchedCount = 0;
    const newRatings = { ...skillRatings };
    const numWords: Record<string, number> = {
      'one': 1, '1': 1,
      'two': 2, '2': 2,
      'three': 3, '3': 3,
      'four': 4, '4': 4,
      'five': 5, '5': 5
    };

    allSportSkills.forEach(skill => {
      const sName = skill.name.toLowerCase();
      const firstWord = sName.split(' ')[0];
      if (text.includes(sName) || (firstWord.length > 4 && text.includes(firstWord))) {
        // Regex to extract score after or before the skill mention
        const targetWord = text.includes(sName) ? sName : firstWord;
        const escapedTarget = targetWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(?:${escapedTarget})[^0-9a-z]{0,12}(?:is|level|score|rating|to)?\\s*([1-5]|one|two|three|four|five)`, 'i');
        const match = text.match(regex);
        if (match && match[1]) {
          const val = numWords[match[1].toLowerCase()] || parseInt(match[1]);
          if (val >= 1 && val <= 5) {
            newRatings[skill.id] = val;
            matchedCount++;
          }
        }
      }
    });

    if (matchedCount > 0) {
      setSkillRatings(newRatings);
      showToast(`Voice updated ${matchedCount} skill scores automatically!`, 'success');
    } else {
      setCoachObservation(prev => prev ? `${prev} ${spokenText}` : spokenText);
      showToast(`Added to Coach Observation: "${spokenText.slice(0, 45)}..."`, 'info');
    }
  };

  const handleRemoveGoal = (id: string) => {
    setNextGoals(prev => prev.filter(g => g.id !== id));
  };

  const handleSave = async () => {
    if (!selectedPlayer) {
      showToast('Please select a player to evaluate', 'error');
      return;
    }

    if (activeSkillIds.length === 0) {
      showToast('Please select at least one skill to assess', 'warning');
      return;
    }

    const recordId =
      savedAssessmentRecord?.id ||
      initialAssessmentId ||
      `assess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const hasClip = Boolean(pendingVideoBlob || savedAssessmentRecord?.hasLocalClip);
    const newRecord = buildAssessmentRecord(scientistEval, recordId, hasClip);

    if (pendingVideoBlob) {
      await localAcademyStore.saveVideoClip({
        assessmentId: recordId,
        playerId: selectedPlayer.id,
        playerName: selectedPlayer.name,
        sport,
        testId: capturedTestDef?.id || stdTestName,
        testName: stdTestName || 'Skill Video Assessment',
        mimeType: pendingVideoMimeType,
        durationSec: pendingVideoDurationSec,
        sizeBytes: pendingVideoBlob.size,
        blob: pendingVideoBlob,
        createdAt: new Date().toISOString()
      });
    }

    await localAcademyStore.saveSkillAssessment(newRecord);
    academyService.saveAssessment(newRecord);

    // Optionally sync active skills to player's permanent profile
    if (syncToAthleteProfile && selectedPlayer) {
      const updatedPlayer: PlayerProfileData = {
        ...selectedPlayer,
        selectedSkillIds: activeSkillIds,
        skillPlanPreset: skillScope
      };
      academyService.savePlayer(updatedPlayer);
    }

    showToast(`Assessment saved successfully for ${selectedPlayer.name}! (${activeSkillIds.length} skills evaluated)`, 'success');
    
    if (onSaved) {
      onSaved(newRecord);
    }
  };

  // Filter skills to display in the evaluation list
  const activeSkillIdSet = useMemo(() => new Set(activeSkillIds), [activeSkillIds]);

  const skillsToDisplay = useMemo(() => {
    return allSportSkills.filter(s => {
      // Must be in active skill selection
      if (!activeSkillIdSet.has(s.id)) return false;
      
      // Pillar filter
      if (activePillarFilter !== 'all' && s.category !== activePillarFilter) return false;

      // Search query
      if (searchSkillQuery.trim()) {
        const q = searchSkillQuery.toLowerCase();
        const matches = s.name.toLowerCase().includes(q) || 
                        s.description.toLowerCase().includes(q) || 
                        s.coachingCue.toLowerCase().includes(q);
        if (!matches) return false;
      }

      return true;
    });
  }, [allSportSkills, activeSkillIdSet, activePillarFilter, searchSkillQuery]);

  const levelColor = getDevelopmentLevelColor(developmentLevel);

  return (
    <div className="space-y-6 pb-40 lg:pb-28">
      {/* Header & Quick Summary Bar */}
      <div className="bg-[#0D2B52] text-white rounded-2xl p-6 sm:p-8 border-2 border-[#D4A017] shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#D4A017] mb-1">
            1–5 Coaching Scale Entry &middot; Custom Skill Criteria
          </p>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight font-display">
            Player Development Assessment
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 font-medium mt-1">
            Evaluate basic foundation essentials or up to 40 comprehensive skills tailored to each athlete.
          </p>
        </div>

        {/* Real-time calculated score widget + Video Launcher */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!selectedPlayer}
            title={!selectedPlayer ? 'Add and select an athlete first' : undefined}
            onClick={() => setIsVideoModalOpen(true)}
            className="px-4 min-h-[44px] bg-[#D4A017] hover:bg-amber-400 text-[#0D2B52] font-black rounded-xl text-xs uppercase tracking-wider flex items-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Video className="w-4 h-4" />
            <span>AI Video Skill Test (6 Sports)</span>
          </button>

          <div className="flex items-center space-x-4 bg-white/5 px-4 py-3 rounded-xl border border-white/15 tabular-nums">
            <div className="text-right">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-300 block">
                Development Level
              </span>
              <span className="text-sm font-black text-[#D4A017]">
                {selectedPlayer && activeSkillIds.length > 0 ? developmentLevel : 'No assessments yet'}
              </span>
            </div>

            <div className="h-9 w-px bg-white/15" />

            <div className="text-center">
              <span className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                {selectedPlayer && activeSkillIds.length > 0 ? overallScore : 0}
              </span>
              <span className="text-[10px] font-bold text-slate-300 block uppercase">/ 100 Score</span>
            </div>
          </div>
        </div>
      </div>

      <StudentPrivacyNotice />

      {/* Configuration Cards: Player, Sport, Position, Cycle */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1. Player Selection */}
        <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-black uppercase tracking-wider text-[#0D2B52] flex items-center space-x-1.5 shrink-0">
              <User size={15} className="text-[#0D2B52]" />
              <span>1. Select Player</span>
            </label>
            <select
              value={ageCategoryFilter}
              onChange={e => setAgeCategoryFilter(e.target.value)}
              className="bg-slate-50 text-[#0D2B52] border border-slate-300 rounded-lg px-2 py-1 text-[11px] font-bold outline-none"
              aria-label="Filter by age category"
            >
              <option value="all">All Age Categories</option>
              <option value="U-10">U-10</option>
              <option value="U-12">U-12</option>
              <option value="U-13">U-13</option>
              <option value="U-14">U-14</option>
              <option value="U-16">U-16</option>
              <option value="U-17">U-17</option>
              <option value="U-19">U-19</option>
              <option value="Senior">Senior</option>
            </select>
          </div>

          <select
            value={selectedPlayerId}
            disabled={filteredPlayers.length === 0}
            onChange={e => setSelectedPlayerId(e.target.value)}
            className="w-full bg-slate-50 border-2 border-[#0D2B52] rounded-xl px-3 min-h-[44px] text-xs font-bold text-[#0D2B52] focus:outline-none focus:ring-2 focus:ring-[#D4A017] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {filteredPlayers.length === 0 ? (
              <option value="">
                {players.length === 0 ? 'No players yet — add an athlete first' : 'No players in this age category'}
              </option>
            ) : (
              filteredPlayers.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sport.toUpperCase()} &middot; {p.position}{p.age > 0 ? ` · ${p.age}y` : ''})
                </option>
              ))
            )}
          </select>

          {players.length === 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
              <p className="text-xs font-bold text-slate-700">
                No players yet. Add an athlete to start recording scores.
              </p>
              <p className="text-xs font-semibold text-slate-500">
                Start in 3 steps: 1. Add Athlete 2. Enter Scores 3. Preview Report
              </p>
              {onAddAthlete && (
                <button
                  type="button"
                  onClick={onAddAthlete}
                  className="px-3 min-h-[36px] bg-[#0D2B52] hover:bg-[#13294B] text-[#D4A017] font-black rounded-lg text-[11px] uppercase tracking-wider transition"
                >
                  + ADD ATHLETE
                </button>
              )}
            </div>
          )}

          {/* Quick Athlete Tap Strip */}
          {filteredPlayers.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1 pt-0.5 scrollbar-none tabular-nums">
              {filteredPlayers.slice(0, 10).map(p => {
                const isSelected = p.id === selectedPlayerId;
                const cat = p.ageCategory || detectAgeCategory(p.age, p.dob);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPlayerId(p.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-left border flex-shrink-0 transition-all ${
                      isSelected
                        ? 'border-[#0D2B52] bg-[#FFF9E6] ring-2 ring-[#D4A017]'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <p className="text-[11px] font-black truncate max-w-[100px] text-[#0D2B52]">{p.name}</p>
                    <p className="text-[9px] text-slate-500 font-bold">{cat}{p.age > 0 ? ` · ${p.age}y` : ''}</p>
                  </button>
                );
              })}
            </div>
          )}

          {selectedPlayer && (
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex items-start space-x-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#0D2B52] text-[#D4A017] font-black flex items-center justify-center text-xs shrink-0">
                {selectedPlayer.name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1 tabular-nums">
                <div className="flex items-center space-x-1.5 flex-wrap">
                  <span className="text-xs font-black text-[#0D2B52]">{selectedPlayer.name}</span>
                  <span className="text-[10px] font-black text-[#D4A017]">
                    {selectedPlayer.ageCategory || detectAgeCategory(selectedPlayer.age, selectedPlayer.dob)}
                  </span>
                  {selectedPlayer.age > 0 && (
                    <span className="text-[10px] text-slate-500 font-bold">&middot; Age {selectedPlayer.age}</span>
                  )}
                </div>
                <p className="text-[10px] text-slate-500 font-medium truncate mt-0.5">
                  Batch: <strong className="text-[#0D2B52]">{selectedPlayer.batchOrTeam || 'Individual'}</strong> | Dominant: {selectedPlayer.dominantSide}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 2. Sport & Playing Role */}
        <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-5 shadow-sm space-y-3">
          <label className="text-xs font-black uppercase tracking-wider text-[#0D2B52] flex items-center space-x-1.5">
            <Activity size={15} className="text-[#0D2B52]" />
            <span>2. Sport &amp; Playing Role</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={sport}
              onChange={e => {
                const s = e.target.value as CoachingSportId;
                setSport(s);
                const tmpl = SPORT_TEMPLATES[s];
                if (tmpl && tmpl.positions.length > 0) {
                  setPosition(tmpl.positions[0].name);
                }
              }}
              className="bg-slate-50 border-2 border-[#0D2B52] rounded-xl px-3 min-h-[44px] text-xs font-bold text-[#0D2B52] focus:outline-none"
            >
              {Object.values(SPORT_TEMPLATES).map(tmpl => (
                <option key={tmpl.id} value={tmpl.id}>
                  {tmpl.name}
                </option>
              ))}
            </select>

            <select
              value={position}
              onChange={e => setPosition(e.target.value)}
              className="bg-slate-50 border-2 border-[#0D2B52] rounded-xl px-3 min-h-[44px] text-xs font-bold text-[#0D2B52] focus:outline-none"
            >
              {currentTemplate.positions.map(pos => (
                <option key={pos.id} value={pos.name}>
                  {pos.name}
                </option>
              ))}
            </select>
          </div>
          <p className="text-[11px] text-slate-600 font-medium leading-tight">
            {currentTemplate.tagline}
          </p>
        </div>

        {/* 3. Assessment Cycle & Date */}
        <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-5 shadow-sm space-y-3">
          <label className="text-xs font-black uppercase tracking-wider text-[#0D2B52] flex items-center space-x-1.5">
            <Calendar size={15} className="text-[#0D2B52]" />
            <span>3. Assessment Cycle &amp; Date</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={assessmentType}
              onChange={e => setAssessmentType(e.target.value as AssessmentType)}
              className="bg-slate-50 border-2 border-[#0D2B52] rounded-xl px-3 min-h-[44px] text-xs font-bold text-[#0D2B52] focus:outline-none"
            >
              <option value="Baseline Assessment">Baseline Assessment</option>
              <option value="Monthly Review">Monthly Review</option>
              <option value="3-Month Review">3-Month Review</option>
              <option value="Term 1 Evaluation">Term 1 Evaluation</option>
              <option value="Term 2 Evaluation">Term 2 Evaluation</option>
              <option value="6-Month Review">6-Month Review</option>
              <option value="Annual / Final Assessment">Annual / Final Assessment</option>
              <option value="Initial Assessment">Initial Assessment</option>
              <option value="Custom Assessment">Custom Assessment</option>
            </select>

            <input
              type="date"
              value={assessmentDate}
              onChange={e => {
                const nextDate = e.target.value;
                setAssessmentDate(nextDate);
                if (!initialAssessmentId) {
                  setNextAssessmentDate(computeThreeMonthsLater(nextDate));
                }
              }}
              className="bg-slate-50 border-2 border-[#0D2B52] rounded-xl px-3 min-h-[44px] text-xs font-bold text-[#0D2B52] focus:outline-none tabular-nums"
            />
          </div>
          <input
            type="text"
            value={coachName}
            onChange={e => setCoachName(e.target.value)}
            placeholder="Coach Name"
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 min-h-[40px] text-xs font-medium text-[#0D2B52]"
          />
        </div>
      </div>

      {/* SKILL SELECTION CRITERIA BAR */}
      <div className="bg-[#0D2B52] text-white rounded-2xl p-5 sm:p-6 border-2 border-[#D4A017] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-[#D4A017] text-[#0D2B52] font-black flex items-center justify-center shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-[#D4A017]">
                Skill Selection Criteria &middot; {sport.toUpperCase()} ({allSportSkills.length} Total)
              </p>
              <h3 className="text-base sm:text-lg font-black tracking-tight mt-0.5 tabular-nums">
                Assessing {activeSkillIds.length} of {allSportSkills.length} Skills
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsSkillModalOpen(true)}
            className="px-4 min-h-[44px] bg-[#D4A017] hover:bg-amber-400 text-[#0D2B52] font-black rounded-xl text-xs uppercase tracking-wider transition flex items-center justify-center space-x-2"
          >
            <Sliders className="w-4 h-4" />
            <span>Customize Skills ({activeSkillIds.length})</span>
          </button>
        </div>

        {/* Quick Preset Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/15">
          <span className="text-[11px] font-bold text-slate-300 mr-1">Presets:</span>

          {selectedPlayer?.selectedSkillIds && selectedPlayer.selectedSkillIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setActiveSkillIds(selectedPlayer.selectedSkillIds || []);
                setSkillScope(selectedPlayer.skillPlanPreset || 'custom');
                showToast(`Loaded ${selectedPlayer.name}'s assigned skills (${selectedPlayer.selectedSkillIds?.length})`, 'info');
              }}
              className={`px-3 min-h-[38px] rounded-xl text-xs font-black transition border ${
                skillScope === 'custom' && activeSkillIds.length === selectedPlayer.selectedSkillIds.length
                  ? 'bg-[#D4A017] text-[#0D2B52] border-[#D4A017]'
                  : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
              }`}
            >
              {selectedPlayer.name}&apos;s Plan ({selectedPlayer.selectedSkillIds.length})
            </button>
          )}

          <button
            type="button"
            onClick={() => handleSelectScopePreset('core')}
            className={`px-3 min-h-[38px] rounded-xl text-xs font-black transition border ${
              skillScope === 'core'
                ? 'bg-[#D4A017] text-[#0D2B52] border-[#D4A017]'
                : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
            }`}
          >
            Core Basics (12 Skills)
          </button>

          <button
            type="button"
            onClick={() => handleSelectScopePreset('development')}
            className={`px-3 min-h-[38px] rounded-xl text-xs font-black transition border ${
              skillScope === 'development'
                ? 'bg-[#D4A017] text-[#0D2B52] border-[#D4A017]'
                : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
            }`}
          >
            Development Track (20 Skills)
          </button>

          <button
            type="button"
            onClick={() => handleSelectScopePreset('master40')}
            className={`px-3 min-h-[38px] rounded-xl text-xs font-black transition border ${
              skillScope === 'master40'
                ? 'bg-[#D4A017] text-[#0D2B52] border-[#D4A017]'
                : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
            }`}
          >
            Full Matrix ({allSportSkills.length} Skills)
          </button>

          <button
            type="button"
            onClick={() => handleSelectScopePreset('positional')}
            className={`px-3 min-h-[38px] rounded-xl text-xs font-black transition border ${
              skillScope === 'positional'
                ? 'bg-[#D4A017] text-[#0D2B52] border-[#D4A017]'
                : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
            }`}
          >
            Role Focus ({position})
          </button>
        </div>
      </div>

      {/* Main Skill Assessment Matrix (Mobile-first 1-5 touch interface) */}
      <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        {/* Category Tabs & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-4 gap-4">
          <div>
            <h2 className="text-lg font-black text-[#0D2B52] uppercase tracking-tight tabular-nums">
              Skill Evaluation Matrix ({skillsToDisplay.length} in View)
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Tap score 1 to 5 for each competency. Coaching cues display below each skill.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <VoiceTranscribeButton
              onTranscribe={handleVoiceSkillScoring}
              promptContext={`This is a sports coach rating athlete skills for ${sport}. Example voice inputs: 'Dribbling 4, shooting 5, passing 3' or observations.`}
              buttonLabel="Speak Skill Scores"
              size="sm"
              variant="pill"
            />

            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search skills..."
                value={searchSkillQuery}
                onChange={e => setSearchSkillQuery(e.target.value)}
                className="bg-slate-50 border-2 border-slate-300 rounded-xl pl-8 pr-8 min-h-[40px] text-xs font-bold text-[#0D2B52] focus:outline-none focus:border-[#0D2B52] w-36 sm:w-44"
              />
              <div className="absolute right-1 top-1/2 -translate-y-1/2">
                <VoiceTranscribeButton
                  onTranscribe={(text) => setSearchSkillQuery(text)}
                  promptContext={`Search sports skill names for ${sport}`}
                  size="sm"
                  variant="ghost"
                />
              </div>
            </div>

            <div className="flex items-center space-x-1 overflow-x-auto">
              {(['all', 'technical', 'tactical', 'physical', 'gameBehaviour'] as const).map(pill => (
                <button
                  key={pill}
                  type="button"
                  onClick={() => setActivePillarFilter(pill)}
                  className={`px-3 min-h-[40px] rounded-xl text-xs font-black uppercase tracking-wider transition ${
                    activePillarFilter === pill
                      ? 'bg-[#0D2B52] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {pill === 'gameBehaviour' ? 'Behaviour' : pill}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 1-5 Coaching Scale Reference Banner */}
        <div className="grid grid-cols-5 gap-1.5 p-3 bg-slate-50 rounded-xl border border-slate-200 text-center tabular-nums">
          {[1, 2, 3, 4, 5].map(scaleNum => {
            const sc = COACHING_SCALE_LABELS[scaleNum];
            return (
              <div key={scaleNum} className="p-1">
                <span className="text-xs font-black block" style={{ color: sc.color }}>
                  {scaleNum} &middot; {sc.title}
                </span>
                <span className="text-[9px] text-slate-500 leading-tight hidden sm:block mt-0.5">
                  {sc.description.split(',')[0]}
                </span>
              </div>
            );
          })}
        </div>

        {/* Skill Cards List */}
        {skillsToDisplay.length === 0 ? (
          <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
            <Target className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-bold text-[#0D2B52]">No skills match the current filter</p>
            <button
              type="button"
              onClick={() => {
                setActivePillarFilter('all');
                setSearchSkillQuery('');
              }}
              className="text-xs text-[#0D2B52] font-black underline"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {skillsToDisplay.map(skill => {
              const currentScore = skillRatings[skill.id] || 3;
              const currentScale = COACHING_SCALE_LABELS[currentScore];
              const obs = skillObservations[skill.id] || '';
              const tgt = skillTargets[skill.id] || '';

              return (
                <div
                  key={skill.id}
                  className="bg-white border-2 border-slate-200 hover:border-[#0D2B52] rounded-2xl p-4 sm:p-5 transition-all space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                        {skill.category === 'gameBehaviour' ? 'Behaviour' : skill.category}
                        {skill.isCore ? ' · Core Skill' : ''}
                      </p>
                      <h3 className="text-sm sm:text-base font-black text-[#0D2B52]">
                        {skill.name}
                      </h3>
                      <p className="text-xs text-slate-600 font-medium mt-0.5">
                        {skill.description}
                      </p>
                    </div>

                    {/* 1-5 Quick Tap Score Buttons (44px+ touch targets) */}
                    <div className="flex items-center space-x-1.5 bg-slate-100 p-1.5 rounded-xl shrink-0 self-start sm:self-center tabular-nums">
                      {[1, 2, 3, 4, 5].map(score => {
                        const isSelected = currentScore === score;
                        const sc = COACHING_SCALE_LABELS[score];
                        return (
                          <button
                            key={score}
                            type="button"
                            onClick={() => handleRatingChange(skill.id, score)}
                            className={`w-11 h-11 rounded-xl font-black text-sm transition-all flex items-center justify-center ${
                              isSelected
                                ? 'bg-[#0D2B52] text-white shadow-sm'
                                : 'bg-white text-[#0D2B52] hover:bg-slate-200'
                            }`}
                            style={{
                              borderColor: isSelected ? sc.color : undefined,
                              borderWidth: isSelected ? '2px' : '1px'
                            }}
                          >
                            <span>{score}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Coaching Cue & Scale Description */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2 pt-2 border-t border-slate-100">
                    <span className="text-[#0D2B52] font-semibold bg-[#FFF9E6] border border-[#D4A017]/40 px-2.5 py-1 rounded-lg">
                      Coaching Cue: {skill.coachingCue}
                    </span>
                    <span className="font-bold text-slate-700 shrink-0">
                      Level: <strong style={{ color: currentScale.color }}>{currentScale.title}</strong>
                    </span>
                  </div>

                  {/* Observations & Targets expandable input */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <input
                      type="text"
                      placeholder="Observation / feedback for this skill..."
                      value={obs}
                      onChange={e => handleObservationChange(skill.id, e.target.value)}
                      className="bg-slate-50 border border-slate-300 rounded-xl px-3 min-h-[40px] text-xs text-[#0D2B52] placeholder-slate-400 focus:outline-none focus:border-[#0D2B52]"
                    />
                    <input
                      type="text"
                      placeholder="Specific target / corrective drill..."
                      value={tgt}
                      onChange={e => handleTargetChange(skill.id, e.target.value)}
                      className="bg-slate-50 border border-slate-300 rounded-xl px-3 min-h-[40px] text-xs text-[#0D2B52] placeholder-slate-400 focus:outline-none focus:border-[#0D2B52]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* AI Coaching Recommendations & Feedback Section */}
      <div className="bg-[#0D2B52] text-white border-2 border-[#D4A017] rounded-2xl p-6 sm:p-8 shadow-lg space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/15 pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-[#D4A017]" />
              <h3 className="text-lg font-black">AI Coaching Synthesizer</h3>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Generate comprehensive developmental summary, strengths, priority drills, and actionable goals.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!selectedPlayer}
              onClick={() => setIsVideoModalOpen(true)}
              className="px-4 min-h-[44px] bg-white/10 hover:bg-white/20 border border-white/20 text-white font-black rounded-xl text-xs uppercase tracking-wider transition flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Video className="w-4 h-4 text-[#D4A017]" />
              <span>Record Skill Video</span>
            </button>

            <button
              type="button"
              onClick={() => handleRunScientistEvaluation(true)}
              disabled={isEvaluatingProgress || !selectedPlayer}
              className="px-4 min-h-[44px] bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs uppercase tracking-wider transition flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <TrendingUp className="w-4 h-4" />
              <span>{isEvaluatingProgress ? 'Evaluating & Saving...' : 'Evaluate & Save'}</span>
            </button>

            <button
              type="button"
              onClick={handleGenerateAi}
              disabled={isGeneratingAi || !selectedPlayer}
              className="px-5 min-h-[44px] bg-[#D4A017] hover:bg-amber-400 text-[#0D2B52] font-black rounded-xl text-xs uppercase tracking-wider transition flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isGeneratingAi ? 'Synthesizing...' : 'Generate Summary & Goals'}</span>
            </button>
          </div>
        </div>

        {/* Standardized Objective Test Score & Coach Star Rubric */}
        <div className="bg-white/5 border border-white/15 rounded-2xl p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-[#D4A017]">
                Standardized Objective Test Score &amp; Coach Star Rubric
              </span>
              <span className="text-[11px] text-slate-300 block mt-0.5 tabular-nums">
                Browser Clips: {storageStats.clipCount} stored locally ({storageStats.totalMB} MB) &middot; Never sent to cloud
              </span>
            </div>
            <label className="flex items-center space-x-2 text-[11px] font-bold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={stdLowerIsBetter}
                onChange={(e) => setStdLowerIsBetter(e.target.checked)}
                className="rounded border-white/30 bg-[#0D2B52] text-[#D4A017]"
              />
              <span>Lower Score/Time is Better (e.g., seconds)</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-300 block mb-1">Standardized Test</label>
              <input
                type="text"
                value={stdTestName}
                onChange={(e) => setStdTestName(e.target.value)}
                placeholder="e.g. Slalom Dribble"
                className="w-full bg-[#0D2B52] border border-white/20 rounded-xl px-3 min-h-[40px] text-xs text-white focus:border-[#D4A017] outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-300 block mb-1">Target Skill</label>
              <input
                type="text"
                value={stdSkillName}
                onChange={(e) => setStdSkillName(e.target.value)}
                placeholder="e.g. Ball Control"
                className="w-full bg-[#0D2B52] border border-white/20 rounded-xl px-3 min-h-[40px] text-xs text-white focus:border-[#D4A017] outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-300 block mb-1">Measured Score</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                value={stdTestScore}
                onChange={(e) => setStdTestScore(e.target.value)}
                placeholder="e.g. 14.2"
                className="w-full bg-[#0D2B52] border-2 border-white/25 rounded-xl px-3 min-h-[48px] text-base text-white focus:border-[#D4A017] outline-none tabular-nums"
              />
              {(() => {
                const scoreErr = validateUnitMeasurement(stdTestScore, stdTestUnit, stdTestName);
                return scoreErr ? (
                  <p className="text-xs font-bold text-amber-300 mt-1">{scoreErr}</p>
                ) : null;
              })()}
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-300 block mb-1">Unit (cm, kg, seconds, repetitions)</label>
              <input
                type="text"
                value={stdTestUnit}
                onChange={(e) => setStdTestUnit(e.target.value)}
                placeholder="cm, kg, seconds, repetitions"
                className="w-full bg-[#0D2B52] border-2 border-white/25 rounded-xl px-3 min-h-[48px] text-base text-white focus:border-[#D4A017] outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-300 block mb-1">Form / Head-Up %</label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                value={mobileAiFormScore}
                onChange={(e) => setMobileAiFormScore(e.target.value)}
                placeholder="0–100"
                className="w-full bg-[#0D2B52] border-2 border-white/25 rounded-xl px-3 min-h-[48px] text-base text-white focus:border-[#D4A017] outline-none tabular-nums"
              />
              {mobileAiFormScore !== '' && (Number(mobileAiFormScore) < 0 || Number(mobileAiFormScore) > 100) && (
                <p className="text-xs font-bold text-amber-300 mt-1">Score must be between 0 and 100. Please check.</p>
              )}
            </div>
          </div>

          {/* Inline 3-4 Qualitative 1-5 Star Ratings */}
          {(() => {
            const quickIds =
              highlightedSkillIds.length > 0
                ? highlightedSkillIds.slice(0, 4)
                : activeSkillIds.slice(0, 4);
            const quickSkills = quickIds
              .map((id) => allSportSkills.find((s) => s.id === id))
              .filter((s): s is NonNullable<typeof s> => Boolean(s));

            if (quickSkills.length === 0) return null;
            return (
              <div className="pt-2 border-t border-white/15 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
                  Quick Coach Star Ratings (Synced with Matrix)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {quickSkills.map((sk) => {
                    const currentStar = skillRatings[sk.id] || 3;
                    return (
                      <div
                        key={sk.id}
                        className="bg-[#0D2B52] border border-white/15 rounded-xl px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs font-bold text-white truncate">{sk.name}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {[1, 2, 3, 4, 5].map((starVal) => (
                            <button
                              key={starVal}
                              type="button"
                              onClick={() => handleRatingChange(sk.id, starVal)}
                              className="p-1.5 rounded hover:bg-white/10 transition"
                              aria-label={`Rate ${sk.name} ${starVal} out of 5`}
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  starVal <= currentStar
                                    ? 'text-[#D4A017] fill-[#D4A017]'
                                    : 'text-slate-600'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Local Browser Video Clip Preview */}
          {pendingVideoPreviewUrl && (
            <div className="bg-black/30 border border-[#D4A017]/40 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="font-bold text-[#D4A017] flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>Recorded Video Clip Ready (Browser IndexedDB Only)</span>
                </span>
                <span className="text-slate-300">
                  {pendingVideoDurationSec}s &middot; {pendingVideoBlob ? `${(pendingVideoBlob.size / 1024).toFixed(0)} KB` : ''}
                </span>
              </div>
              <video src={pendingVideoPreviewUrl} controls className="w-full max-h-48 rounded-lg bg-black" />
            </div>
          )}

          {scientistEval && (
            <div className="mt-3 bg-[#0D2B52] border border-[#D4A017]/50 rounded-xl p-4 space-y-3 tabular-nums">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black">
                <span className="text-[#D4A017] uppercase tracking-wider">
                  Trajectory: {scientistEval.trajectoryStatus || scientistEval.trajectory}
                </span>
                <span className="text-emerald-300">
                  Curve Delta: {scientistEval.curveDeltaPercent > 0 ? `+${scientistEval.curveDeltaPercent}%` : `${scientistEval.curveDeltaPercent}%`}
                </span>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed">
                <strong className="text-[#D4A017]">Personal Delta Summary:</strong> {scientistEval.personalDeltaSummary || scientistEval.baselineComparisonSummary}
              </p>
              <p className="text-xs text-slate-200 leading-relaxed">
                <strong className="text-[#D4A017]">Technical Diagnosis:</strong> {scientistEval.technicalDiagnosis || scientistEval.objectiveVsQualitativeCrossCheck}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div className="p-3 bg-white/5 rounded-xl border border-white/15 space-y-1">
                  <span className="text-[10px] font-black uppercase text-[#D4A017] block">Recommended Corrective Drill</span>
                  <p className="text-xs font-black text-white">{scientistEval.prescribedCorrectiveDrill.drillName}</p>
                  <p className="text-[11px] text-slate-300">{scientistEval.recommendedDrill || scientistEval.prescribedCorrectiveDrill.setupAndExecution}</p>
                  <p className="text-[10px] font-bold text-emerald-300">{scientistEval.prescribedCorrectiveDrill.frequency}</p>
                </div>
                <div className="p-3 bg-white/5 rounded-xl border border-white/15 space-y-1">
                  <span className="text-[10px] font-black uppercase text-[#D4A017] block">
                    Next Test Target ({scientistEval.nextRetestTarget.targetHorizon})
                  </span>
                  <p className="text-sm font-black text-white">{scientistEval.nextTestTarget || scientistEval.nextRetestTarget.targetScore}</p>
                  <p className="text-[11px] text-slate-300">{scientistEval.nextRetestTarget.measurableMilestone}</p>
                  <p className="text-[10px] italic text-slate-300 pt-0.5">{scientistEval.parentReportNote || scientistEval.encouragingParentNote}</p>
                </div>
              </div>

              {savedAssessmentRecord && onViewReport && selectedPlayer && (
                <div className="pt-2 border-t border-white/15 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-emerald-300">
                    Saved locally{savedAssessmentRecord.hasLocalClip ? ' + Local Video Clip' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => onViewReport(selectedPlayer, savedAssessmentRecord)}
                    className="px-3.5 min-h-[36px] bg-[#D4A017] hover:bg-amber-400 text-[#0D2B52] font-black rounded-xl text-xs"
                  >
                    Preview Parent Report
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Qualitative Notes Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase tracking-wider text-slate-300 block">
                Coach Qualitative Observation
              </label>
              <VoiceTranscribeButton
                onTranscribe={(text) => setCoachObservation(prev => prev ? `${prev} ${text}` : text)}
                promptContext={`This is a sports coach speaking qualitative training observations for a ${sport} athlete.`}
                buttonLabel="Dictate Note"
                size="sm"
                variant="pill"
              />
            </div>
            <textarea
              rows={3}
              value={coachObservation}
              onChange={e => setCoachObservation(e.target.value)}
              placeholder="Detailed technical and behavioural observations from training & match play..."
              className="w-full bg-white/5 border border-white/20 rounded-xl p-3 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#D4A017]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase tracking-wider text-slate-300 block">
                Coach Recommendations &amp; Parent Guidance
              </label>
              <VoiceTranscribeButton
                onTranscribe={(text) => setCoachRecommendation(prev => prev ? `${prev} ${text}` : text)}
                promptContext={`This is a sports coach speaking actionable recommendations and parent advice for a ${sport} student.`}
                buttonLabel="Dictate Guidance"
                size="sm"
                variant="pill"
              />
            </div>
            <textarea
              rows={3}
              value={coachRecommendation}
              onChange={e => setCoachRecommendation(e.target.value)}
              placeholder="Recommended training focus, home practice drills, and encouragement..."
              className="w-full bg-white/5 border border-white/20 rounded-xl p-3 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#D4A017]"
            />
          </div>
        </div>

        {/* 3-Month Training Goals */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-black uppercase tracking-wider text-slate-300">
              3-Month Development Goals
            </label>
            <button
              type="button"
              onClick={handleAddGoal}
              className="px-3 min-h-[36px] bg-white/10 hover:bg-white/20 text-[#D4A017] rounded-xl text-xs font-bold border border-white/20 flex items-center space-x-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Goal</span>
            </button>
          </div>

          {nextGoals.length === 0 ? (
            <p className="text-xs text-slate-300 italic bg-white/5 p-4 rounded-xl border border-white/15">
              No training goals added yet. Click &quot;+ Add Goal&quot; or generate summary above.
            </p>
          ) : (
            <div className="space-y-2">
              {nextGoals.map((g, idx) => (
                <div key={g.id || idx} className="bg-white/5 p-3 rounded-xl border border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-black text-white">{g.goal}</p>
                    <p className="text-[11px] text-slate-300">Skill: {g.skill} | Target: {g.target}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveGoal(g.id)}
                    aria-label="Remove goal"
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-300 hover:text-rose-400 self-end sm:self-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Floating Bottom Action Dock (clears mobile bottom nav cleanly) */}
      <div className="fixed bottom-16 lg:bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t-2 border-[#0D2B52] px-4 py-3 shadow-2xl flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center space-x-3">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 min-h-[44px] bg-slate-100 hover:bg-slate-200 text-[#0D2B52] rounded-xl font-black text-xs uppercase tracking-wider transition"
            >
              Cancel
            </button>
          )}

          <label className="hidden sm:flex items-center space-x-2 text-xs font-bold text-[#0D2B52] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={syncToAthleteProfile}
              onChange={e => setSyncToAthleteProfile(e.target.checked)}
              className="rounded border-slate-300 text-[#0D2B52] focus:ring-[#0D2B52] w-4 h-4"
            />
            <span>Reflect {activeSkillIds.length} skills to {selectedPlayer?.name || 'Athlete'}&apos;s profile</span>
          </label>
        </div>

        <div className="flex items-center space-x-3 tabular-nums">
          <div className="text-right mr-2 hidden sm:block">
            <span className="text-[10px] font-bold text-slate-500 block uppercase">Calculated Overall</span>
            <span className="text-sm font-black text-[#0D2B52]">
              {selectedPlayer && activeSkillIds.length > 0 ? overallScore : 0}/100 &middot;{' '}
              {selectedPlayer && activeSkillIds.length > 0 ? developmentLevel : 'No assessments yet'}
            </span>
          </div>

          <button
            type="button"
            disabled={!selectedPlayer}
            onClick={handleSave}
            className="px-6 min-h-[44px] bg-[#0D2B52] hover:bg-[#13294B] text-white font-black rounded-xl text-xs sm:text-sm uppercase tracking-wider shadow-md transition flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-4 h-4 text-[#D4A017]" />
            <span>Save Assessment ({activeSkillIds.length})</span>
          </button>
        </div>
      </div>

      {/* Skill Selection Modal */}
      {isSkillModalOpen && (
        <SkillSelectionModal
          isOpen={isSkillModalOpen}
          onClose={() => setIsSkillModalOpen(false)}
          sport={sport}
          position={position}
          athlete={selectedPlayer}
          initialSelectedSkillIds={activeSkillIds}
          initialPreset={skillScope}
          onApply={handleApplyCustomSkills}
          title={`Configure Skills for ${selectedPlayer?.name || 'Athlete'}`}
        />
      )}

      {/* Multi-Sport Video Assessment Modal (6 Sports · Strictly Local Browser Video) */}
      <MultiSportVideoAssessmentModal
        isOpen={isVideoModalOpen && Boolean(selectedPlayer)}
        onClose={() => {
          setIsVideoModalOpen(false);
          localAcademyStore.getStorageStats().then(setStorageStats).catch(() => {});
        }}
        player={selectedPlayer}
        initialSport={sport}
        onAssessmentCaptured={handleVideoAssessmentCaptured}
      />
    </div>
  );
};

