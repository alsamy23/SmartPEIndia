import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { 
  TrendingUp, 
  BarChart3, 
  User, 
  Activity, 
  Award, 
  CheckCircle2, 
  Calendar, 
  ShieldCheck, 
  ChevronRight,
  Flame,
  ArrowUpRight,
  Sparkles,
  Target,
  FileText,
  Video,
  HardDrive,
  Trash2
} from 'lucide-react';
import { 
  academyService, 
  PlayerProfileData, 
  PlayerAssessmentRecord, 
  SPORT_TEMPLATES, 
  COACHING_SCALE_LABELS, 
  getDevelopmentLevelColor 
} from '../../services/academyService';
import {
  evaluateStudentSkillProgress,
  StudentSkillProgressEvaluationResult
} from '../../services/coachingAiService';
import {
  localAcademyStore,
  StoredSkillAssessmentRecord,
  LocalVideoClipMetadata,
  LocalAcademyStorageStats
} from '../../services/localAcademyStore';
import { StudentReportCardModal } from './StudentReportCardModal';
import { showToast } from '../../services/toast';

export const SkillProgressView: React.FC = () => {
  const players = useMemo(() => academyService.getPlayers(), []);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(players[0]?.id || '');

  const selectedPlayer = useMemo(() => {
    return players.find(p => p.id === selectedPlayerId) || null;
  }, [players, selectedPlayerId]);

  const [idbAssessments, setIdbAssessments] = useState<StoredSkillAssessmentRecord[]>([]);
  const [localClips, setLocalClips] = useState<LocalVideoClipMetadata[]>([]);
  const [storageStats, setStorageStats] = useState<LocalAcademyStorageStats>({
    clipCount: 0,
    totalBytes: 0,
    totalMB: 0,
    guidelineCount: 0,
    assessmentCount: 0
  });
  const [isStorageDrawerOpen, setIsStorageDrawerOpen] = useState(false);
  const [replayClipUrl, setReplayClipUrl] = useState<string | null>(null);
  const [replayClipTitle, setReplayClipTitle] = useState<string>('');
  const [isReportCardOpen, setIsReportCardOpen] = useState(false);

  const refreshLocalAcademyData = useCallback(async () => {
    if (!selectedPlayerId) {
      setIdbAssessments([]);
      return;
    }
    try {
      const [stored, clips, stats] = await Promise.all([
        localAcademyStore.getSkillAssessmentsForPlayer(selectedPlayerId),
        localAcademyStore.getAllVideoClipsMetadata(),
        localAcademyStore.getStorageStats()
      ]);
      setIdbAssessments(stored);
      setLocalClips(clips);
      setStorageStats(stats);
    } catch {
      // Ignore IndexedDB unavailable errors cleanly
    }
  }, [selectedPlayerId]);

  useEffect(() => {
    refreshLocalAcademyData();
  }, [refreshLocalAcademyData]);

  useEffect(() => {
    return () => {
      if (replayClipUrl) {
        URL.revokeObjectURL(replayClipUrl);
      }
    };
  }, [replayClipUrl]);

  const playerAssessments = useMemo<StoredSkillAssessmentRecord[]>(() => {
    if (!selectedPlayerId) return [];
    const lsAssessments = academyService.getAssessmentsForPlayer(selectedPlayerId);
    const merged = new Map<string, StoredSkillAssessmentRecord>();
    lsAssessments.forEach((a) => merged.set(a.id, a));
    idbAssessments.forEach((a) => merged.set(a.id, a));
    return Array.from(merged.values()).sort(
      (a, b) =>
        new Date(a.assessmentDate || a.createdAt).getTime() -
        new Date(b.assessmentDate || b.createdAt).getTime()
    );
  }, [selectedPlayerId, idbAssessments]);

  const latestAssessment = useMemo(() => {
    return playerAssessments.length > 0 ? playerAssessments[playerAssessments.length - 1] : null;
  }, [playerAssessments]);

  const firstAssessment = useMemo(() => {
    return playerAssessments.length > 0 ? playerAssessments[0] : null;
  }, [playerAssessments]);

  const sportTemplate = useMemo(() => {
    if (!selectedPlayer) return SPORT_TEMPLATES.football;
    return SPORT_TEMPLATES[selectedPlayer.sport] || SPORT_TEMPLATES.football;
  }, [selectedPlayer]);

  // Improvement calculation
  const scoreDiff = useMemo(() => {
    if (!latestAssessment || !firstAssessment || playerAssessments.length < 2) return 0;
    return latestAssessment.overallScore - firstAssessment.overallScore;
  }, [latestAssessment, firstAssessment, playerAssessments]);

  const [isEvaluatingScientist, setIsEvaluatingScientist] = useState(false);
  const [scientistEvalByPlayer, setScientistEvalByPlayer] = useState<Record<string, StudentSkillProgressEvaluationResult>>({});

  const activeScientistEval =
    (selectedPlayerId && scientistEvalByPlayer[selectedPlayerId]) ||
    latestAssessment?.sportsScientistEvaluation ||
    null;

  const handlePlayLocalClip = async (assessmentId: string, title: string) => {
    try {
      const clip = await localAcademyStore.getVideoClip(assessmentId);
      if (!clip) {
        showToast('Video clip is not stored on this browser.', 'info');
        return;
      }
      if (replayClipUrl) URL.revokeObjectURL(replayClipUrl);
      setReplayClipUrl(URL.createObjectURL(clip.blob));
      setReplayClipTitle(title);
    } catch {
      showToast('Failed to load local video clip.', 'error');
    }
  };

  const handleClearOldClips = async () => {
    const { deletedCount } = await localAcademyStore.clearOldVideoClips(5);
    await refreshLocalAcademyData();
    showToast(
      deletedCount > 0
        ? `Cleared ${deletedCount} older local clip(s), kept latest 5.`
        : '5 or fewer local clips stored — nothing cleared.',
      'info'
    );
  };

  const handleRunLongitudinalEvaluation = async () => {
    if (!selectedPlayer || !latestAssessment) {
      showToast('Record at least one assessment before running AI evaluation.', 'warning');
      return;
    }
    setIsEvaluatingScientist(true);
    try {
      const priorHistory = playerAssessments.slice(0, -1).map((a, idx) => {
        const vals = Object.values(a.skillRatings || {});
        const qualAvg = vals.length > 0 ? Number((vals.reduce((acc, v) => acc + v, 0) / vals.length).toFixed(1)) : undefined;
        return {
          cycleLabel: a.assessmentType || `Session ${idx + 1}`,
          date: a.assessmentDate,
          score: a.standardizedSkillTest?.score ?? a.overallScore,
          unit: a.standardizedSkillTest?.unit ?? '/100 dev score',
          overallQualitativeAvg: qualAvg
        };
      });

      const result = await evaluateStudentSkillProgress({
        studentProfile: {
          age: selectedPlayer.age,
          gender: selectedPlayer.gender,
          sport: selectedPlayer.sport,
          skill: latestAssessment.standardizedSkillTest?.skillName || `${sportTemplate.name} Core Competency`,
          position: selectedPlayer.position
        },
        currentStandardizedScore: {
          testName: latestAssessment.standardizedSkillTest?.testName || latestAssessment.assessmentType,
          score: latestAssessment.standardizedSkillTest?.score ?? latestAssessment.overallScore,
          unit: latestAssessment.standardizedSkillTest?.unit ?? '/100 dev score',
          lowerIsBetter: latestAssessment.standardizedSkillTest?.lowerIsBetter
        },
        historicalTestScores: priorHistory,
        mobileAiFitnessMetrics: latestAssessment.standardizedSkillTest?.mobileAiFormScore !== undefined
          ? {
              testName: latestAssessment.standardizedSkillTest.mobileAiTestName || 'Mobile AI Form Check',
              formStabilityScore: latestAssessment.standardizedSkillTest.mobileAiFormScore
            }
          : undefined,
        qualitativeRatings: latestAssessment.skillRatings,
        coachObservation: latestAssessment.coachObservation
      });

      setScientistEvalByPlayer((prev) => ({ ...prev, [selectedPlayer.id]: result }));
      const updatedRecord: StoredSkillAssessmentRecord = {
        ...latestAssessment,
        sportsScientistEvaluation: result
      };
      await localAcademyStore.saveSkillAssessment(updatedRecord);
      academyService.saveAssessment(updatedRecord);
      await refreshLocalAcademyData();
      showToast(`Longitudinal Evaluation Complete: ${result.trajectory}`, 'success');
    } catch {
      showToast('Failed to evaluate longitudinal progress.', 'error');
    } finally {
      setIsEvaluatingScientist(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header & Player Selector */}
      <div className="bg-white border-2 border-slate-900 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 rounded-md text-[10px] font-black uppercase tracking-wider">
              Longitudinal Development Tracker
            </span>
            <span className="text-xs text-slate-400 font-bold">
              Skill Trajectories & Multi-Cycle Trends
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-display">
            Skill Progress & Analytics
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Visualize horizontal skill ratings, domain radar balances, and cycle-over-cycle progress.
          </p>
        </div>

        {/* Player Selector dropdown */}
        <div className="w-full md:w-72">
          <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
            Select Athlete
          </label>
          <select
            value={selectedPlayerId}
            onChange={e => setSelectedPlayerId(e.target.value)}
            className="w-full bg-slate-50 border-2 border-slate-900 rounded-2xl px-4 py-2.5 text-xs font-bold text-slate-900 focus:outline-none"
          >
            {players.map(p => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.sport.toUpperCase()} • {p.position})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Hero Progression Banner for Selected Player */}
      {selectedPlayer && (
        <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 border-2 border-slate-900 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-500 text-slate-950 font-black text-2xl flex items-center justify-center shadow-lg flex-shrink-0">
              {selectedPlayer.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-xl font-black">{selectedPlayer.name}</h2>
                <span className="px-2.5 py-0.5 bg-blue-500 text-white rounded-md text-[10px] font-black uppercase">
                  {sportTemplate.name}
                </span>
              </div>
              <p className="text-xs text-slate-300 font-medium mt-0.5">
                {selectedPlayer.position} • Squad: {selectedPlayer.batchOrTeam || 'Individual'} • Evaluated across {playerAssessments.length} cycles
              </p>
            </div>
          </div>

          {/* Score Metrics & Report Card Action */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setIsReportCardOpen(true)}
              className="px-4 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-2xl text-xs uppercase tracking-wider flex items-center gap-2 transition shadow-md"
            >
              <FileText className="w-4 h-4" />
              <span>View / Print Report Card</span>
            </button>

            <button
              type="button"
              onClick={() => setIsStorageDrawerOpen((prev) => !prev)}
              className="px-3.5 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold rounded-2xl text-xs flex items-center gap-2 transition"
            >
              <HardDrive className="w-4 h-4 text-emerald-400" />
              <span>Local Clips ({storageStats.clipCount})</span>
            </button>

            <div className="flex items-center space-x-4 bg-slate-800/80 p-4 rounded-2xl border border-slate-700 tabular-nums">
              <div className="text-right">
                <span className="text-[10px] font-black uppercase text-slate-400 block">Current Level</span>
                <span className="text-sm font-black text-amber-400">
                  {latestAssessment?.developmentLevel || 'Pending'}
                </span>
              </div>
              <div className="h-10 w-px bg-slate-700" />
              <div className="text-center">
                <span className="text-2xl font-black text-white">{latestAssessment?.overallScore || 0}</span>
                <span className="text-[9px] font-bold text-slate-400 block uppercase">/ 100 Score</span>
              </div>
              {playerAssessments.length >= 2 && (
                <>
                  <div className="h-10 w-px bg-slate-700" />
                  <div className="text-left">
                    <span className="text-[10px] font-black uppercase text-slate-400 block">Net Growth</span>
                    <span className={`text-sm font-black flex items-center ${scoreDiff >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      <ArrowUpRight size={14} className="mr-0.5" />
                      +{scoreDiff} pts
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Local IndexedDB Storage & Clip Replay Drawer */}
      {isStorageDrawerOpen && (
        <div className="bg-slate-900 text-white rounded-3xl p-5 border-2 border-slate-900 shadow-lg space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-emerald-400" />
                <span>Browser IndexedDB Local Video Clips ({storageStats.totalMB} MB)</span>
              </h3>
              <p className="text-xs text-slate-400">
                Clips stay strictly on this browser and never upload to Firebase Storage.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClearOldClips}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Old Clips (Keep 5)</span>
            </button>
          </div>

          {localClips.length === 0 ? (
            <p className="text-xs text-slate-400">No local video clips saved on this device yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {localClips.map((clip) => (
                <div
                  key={clip.assessmentId}
                  className="bg-slate-800/80 border border-slate-700 rounded-xl p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">{clip.testName}</p>
                    <p className="text-[11px] text-slate-400">
                      {clip.playerName || 'Athlete'} · {clip.durationSec}s · {(clip.sizeBytes / 1024).toFixed(0)} KB
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePlayLocalClip(clip.assessmentId, clip.testName)}
                    className="px-2.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-lg text-[11px] flex items-center gap-1 shrink-0"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Play</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {replayClipUrl && (
            <div className="bg-slate-950 border border-slate-700 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-emerald-400">{replayClipTitle}</span>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(replayClipUrl);
                    setReplayClipUrl(null);
                  }}
                  className="text-slate-400 hover:text-white"
                >
                  Close Player
                </button>
              </div>
              <video src={replayClipUrl} controls autoPlay className="w-full max-h-56 rounded-xl bg-black" />
            </div>
          )}
        </div>
      )}

      {/* Longitudinal Progress Chart (Initial -> 3-Month -> 6-Month) */}
      <div className="bg-white border-2 border-slate-900 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b-2 border-slate-100 pb-4 gap-2">
          <div>
            <h3 className="text-base font-black text-slate-900 uppercase tracking-tight">
              Longitudinal Development Progression
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Overall development score trend across consecutive assessment review milestones.
            </p>
          </div>
          <span className="text-xs font-bold text-slate-400">
            {playerAssessments.length} Assessment Milestones Recorded
          </span>
        </div>

        {playerAssessments.length === 0 ? (
          <p className="text-xs text-slate-400 italic py-8 text-center bg-slate-50 rounded-2xl">
            No assessment milestones recorded yet for this player.
          </p>
        ) : (
          <div className="space-y-4">
            {/* Visual Step-by-Step Milestones */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {playerAssessments.map((record, idx) => {
                const levelStyle = getDevelopmentLevelColor(record.developmentLevel);
                return (
                  <div 
                    key={record.id}
                    className="p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl space-y-3 relative overflow-hidden"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase text-slate-400">
                        Milestone {idx + 1}
                      </span>
                      <span className="text-[10px] font-bold text-slate-500">{record.assessmentDate}</span>
                    </div>

                    <div>
                      <h4 className="text-sm font-black text-slate-900">{record.assessmentType}</h4>
                      <span className={`inline-block mt-1 text-[9px] font-black px-2 py-0.5 rounded border ${levelStyle.bg} ${levelStyle.text} ${levelStyle.border}`}>
                        {record.developmentLevel}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between pt-2 border-t border-slate-200">
                      <span className="text-2xl font-black text-slate-900">{record.overallScore}</span>
                      <span className="text-xs font-bold text-slate-400">/ 100 points</span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                      <div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: `${record.overallScore}%` }} />
                    </div>

                    {(record.standardizedSkillTest || record.hasLocalClip) && (
                      <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-700 tabular-nums">
                          {record.standardizedSkillTest
                            ? `${record.standardizedSkillTest.score} ${record.standardizedSkillTest.unit}`
                            : 'Skill Video Recorded'}
                        </span>
                        {record.hasLocalClip && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsStorageDrawerOpen(true);
                              handlePlayLocalClip(record.id, record.standardizedSkillTest?.testName || record.assessmentType);
                            }}
                            className="text-blue-700 hover:underline font-bold flex items-center gap-1"
                          >
                            <Video className="w-3 h-3" />
                            <span>Play Clip</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Head Sports Scientist Longitudinal Evaluation (Task 2) */}
      {selectedPlayer && latestAssessment && (
        <div className="bg-slate-900 text-white border-2 border-slate-900 rounded-3xl p-6 sm:p-8 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base sm:text-lg font-black uppercase tracking-tight">
                  Head Sports Scientist Progress AI (Task 2)
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Compares personal baseline curve, cross-checks objective scores vs 1–5 rubrics, and prescribes next drill &amp; target (zero video stored).
              </p>
            </div>

            <button
              type="button"
              onClick={handleRunLongitudinalEvaluation}
              disabled={isEvaluatingScientist}
              className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-2xl text-xs uppercase tracking-wider flex items-center space-x-2 transition shadow-md disabled:opacity-50"
            >
              <Target className="w-4 h-4" />
              <span>{isEvaluatingScientist ? 'Analyzing Curve...' : 'Evaluate Skill Curve'}</span>
            </button>
          </div>

          {activeScientistEval ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-xl text-xs font-black">
                  Trajectory: {activeScientistEval.trajectory}
                </span>
                <span className="text-xs font-black text-amber-300">
                  Personal Curve Delta: {activeScientistEval.curveDeltaPercent > 0 ? `+${activeScientistEval.curveDeltaPercent}%` : `${activeScientistEval.curveDeltaPercent}%`}
                </span>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed">
                <strong className="text-amber-300">Baseline Comparison:</strong> {activeScientistEval.baselineComparisonSummary}
              </p>
              <p className="text-xs text-slate-200 leading-relaxed">
                <strong className="text-cyan-300">Metric vs Rubric Cross-Check:</strong> {activeScientistEval.objectiveVsQualitativeCrossCheck}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div className="p-4 bg-slate-800/80 rounded-2xl border border-slate-700 space-y-1">
                  <span className="text-[10px] font-black uppercase text-amber-400 block">1 Specific Corrective Drill</span>
                  <p className="text-sm font-black text-white">{activeScientistEval.prescribedCorrectiveDrill.drillName}</p>
                  <p className="text-xs text-slate-300">{activeScientistEval.prescribedCorrectiveDrill.setupAndExecution}</p>
                  <p className="text-[11px] font-bold text-emerald-300">{activeScientistEval.prescribedCorrectiveDrill.frequency}</p>
                </div>
                <div className="p-4 bg-slate-800/80 rounded-2xl border border-slate-700 space-y-1">
                  <span className="text-[10px] font-black uppercase text-emerald-400 block">
                    Measurable Target ({activeScientistEval.nextRetestTarget.targetHorizon})
                  </span>
                  <p className="text-base font-black text-white">{activeScientistEval.nextRetestTarget.targetScore}</p>
                  <p className="text-xs text-slate-300">{activeScientistEval.nextRetestTarget.measurableMilestone}</p>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">
              Click &quot;Evaluate Skill Curve&quot; to classify this athlete&apos;s improvement trajectory and prescribe their next corrective drill.
            </p>
          )}
        </div>
      )}

      {/* Horizontal Skill Bar Chart (1–5 Coaching Scale) */}
      {latestAssessment && (
        <div className="bg-white border-2 border-slate-900 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b-2 border-slate-100 pb-4 gap-2">
            <div>
              <h3 className="text-base font-black text-slate-900 uppercase tracking-tight">
                Skill Competency Breakdown (1–5 Coaching Scale)
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Visual rating across each individual assessed technical, tactical, and behavioral skill.
              </p>
            </div>
            <span className="text-xs font-black text-blue-700 bg-blue-50 px-3 py-1 rounded-xl border border-blue-200">
              Latest: {latestAssessment.assessmentType}
            </span>
          </div>

          <div className="space-y-3.5">
            {Object.entries(latestAssessment.skillRatings).map(([skillId, rating]) => {
              const skillObj = sportTemplate.skills.find(s => s.id === skillId);
              if (!skillObj) return null;
              const scale = COACHING_SCALE_LABELS[rating] || COACHING_SCALE_LABELS[3];
              const percentage = (rating / 5) * 100;

              // Check if initial rating existed to show delta
              const initialRating = firstAssessment?.skillRatings[skillId];
              const delta = initialRating !== undefined ? rating - initialRating : 0;

              return (
                <div key={skillId} className="space-y-1.5 p-3 rounded-2xl bg-slate-50/70 border border-slate-200">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-black text-slate-900">{skillObj.name}</span>
                      <span className="text-[9px] px-1.5 py-0.2 bg-slate-200 text-slate-700 rounded uppercase font-black">
                        {skillObj.category}
                      </span>
                    </div>

                    <div className="flex items-center space-x-3">
                      {delta !== 0 && (
                        <span className={`text-[10px] font-black ${delta > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
                          {delta > 0 ? `+${delta} pts growth` : `${delta} pts`}
                        </span>
                      )}
                      <span className="font-black" style={{ color: scale.color }}>
                        {rating} / 5 • {scale.title}
                      </span>
                    </div>
                  </div>

                  {/* Horizontal Bar */}
                  <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                    <div
                      className="h-3 rounded-full transition-all duration-500"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: scale.color
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4 Pillars Comparison Cards */}
      {latestAssessment && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border-2 border-slate-900 rounded-2xl p-4 shadow-sm">
            <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Technical Domain</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black text-slate-900">{latestAssessment.domainScores.technical}</span>
              <span className="text-xs font-bold text-slate-400">/ 100</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2 mt-2">
              <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${latestAssessment.domainScores.technical}%` }} />
            </div>
          </div>

          <div className="bg-white border-2 border-slate-900 rounded-2xl p-4 shadow-sm">
            <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Tactical Domain</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black text-slate-900">{latestAssessment.domainScores.tactical}</span>
              <span className="text-xs font-bold text-slate-400">/ 100</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2 mt-2">
              <div className="bg-cyan-600 h-2 rounded-full" style={{ width: `${latestAssessment.domainScores.tactical}%` }} />
            </div>
          </div>

          <div className="bg-white border-2 border-slate-900 rounded-2xl p-4 shadow-sm">
            <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Physical Domain</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black text-slate-900">{latestAssessment.domainScores.physical}</span>
              <span className="text-xs font-bold text-slate-400">/ 100</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2 mt-2">
              <div className="bg-amber-600 h-2 rounded-full" style={{ width: `${latestAssessment.domainScores.physical}%` }} />
            </div>
          </div>

          <div className="bg-white border-2 border-slate-900 rounded-2xl p-4 shadow-sm">
            <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Behaviour Domain</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black text-slate-900">{latestAssessment.domainScores.gameBehaviour}</span>
              <span className="text-xs font-bold text-slate-400">/ 100</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2 mt-2">
              <div className="bg-emerald-600 h-2 rounded-full" style={{ width: `${latestAssessment.domainScores.gameBehaviour}%` }} />
            </div>
          </div>
        </div>
      )}

      {/* Automated Student Report Card Modal */}
      {selectedPlayer && (
        <StudentReportCardModal
          isOpen={isReportCardOpen}
          onClose={() => setIsReportCardOpen(false)}
          player={selectedPlayer}
          skillAssessments={playerAssessments}
        />
      )}

    </div>
  );
};
