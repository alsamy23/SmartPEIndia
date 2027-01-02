import React, { useState, useEffect } from 'react';
import { 
  Trophy, 
  Users, 
  Layers, 
  BookOpen, 
  ClipboardCheck, 
  Target, 
  TrendingUp, 
  FileText, 
  Printer, 
  Sparkles, 
  ArrowLeft, 
  Activity, 
  Calendar, 
  Zap, 
  School, 
  Database,
  RefreshCw,
  UserCheck,
  Mail,
  FileSpreadsheet
} from 'lucide-react';
import { CoachingDashboard } from './CoachingDashboard';
import { AcademyHome } from './AcademyHome';
import { PlayerDirectory } from './PlayerDirectory';
import { BatchManagement } from './BatchManagement';
import { SportTemplates } from './SportTemplates';
import { AssessmentEntry } from './AssessmentEntry';
import { TrainingGoalsView } from './TrainingGoalsView';
import { SkillProgressView } from './SkillProgressView';
import { AcademyCameraSkillLab } from './AcademyCameraSkillLab';
import { trackEvent } from '../../services/analytics.ts';
import { CoachingReportsView } from './CoachingReportsView';
import { ParentReportModal } from './ParentReportModal';
import { AcademyDatabaseModal } from './AcademyDatabaseModal';
import { SchoolManagementExcelModal } from './SchoolManagementExcelModal';
import { 
  academyService, 
  PlayerProfileData, 
  PlayerAssessmentRecord,
  SPORT_TEMPLATES,
  createPlayerFromAssessment 
} from '../../services/academyService';
import { 
  academicCoachingCloudService, 
  AcademicCoachingProgram 
} from '../../services/academicCoachingCloudService';
import { auth } from '../../services/firebase';
import { toast } from '../../services/toast';
import { ToolUsabilityBar } from '../common/ToolUsabilityBar';

function buildExampleAcademyReport(): {
  player: PlayerProfileData;
  assessment: PlayerAssessmentRecord;
} {
  const today = new Date().toISOString().split('T')[0];
  const footballTemplate = SPORT_TEMPLATES.football;
  const positionName = footballTemplate.positions[0]?.name || 'Midfielder';
  const sampleSkills = footballTemplate.skills.slice(0, 6);
  const sampleScores = [4, 4, 3, 4, 3, 4];
  const skillRatings: Record<string, number> = {};
  const skillObservations: Record<string, string> = {};
  const skillTargets: Record<string, string> = {};

  sampleSkills.forEach((skill, idx) => {
    skillRatings[skill.id] = sampleScores[idx % sampleScores.length];
    skillObservations[skill.id] =
      idx < 2 ? 'Consistent control during drills.' : 'Keep head up and follow through.';
    skillTargets[skill.id] = idx < 2 ? 'Keep steady in small games.' : 'Practice 10 minutes each session.';
  });

  const player: PlayerProfileData = {
    id: 'example_player_only',
    name: 'Sample Player 1 (Example)',
    dob: '',
    age: 12,
    gender: 'Male',
    sport: 'football',
    position: positionName,
    gradeOrClass: 'Class 7',
    ageCategory: 'U-12',
    batchOrTeam: 'Sample Batch (U-12)',
    coachName: 'Sample Coach',
    joiningDate: today,
    parentName: 'Sample Parent',
    parentContact: '',
    dominantSide: 'Right Foot',
    previousExperience: 'School team practice',
    playerGoals: 'Improve passing accuracy and stamina',
    selectedSkillIds: sampleSkills.map((s) => s.id),
    skillPlanPreset: 'core',
    createdAt: new Date().toISOString(),
    active: true
  };

  const assessment: PlayerAssessmentRecord = {
    id: 'example_assessment_only',
    playerId: player.id,
    playerName: player.name,
    sport: 'football',
    position: positionName,
    ageCategory: 'U-12',
    gradeOrClass: 'Class 7',
    ageAtAssessment: 12,
    assessmentType: 'Baseline Assessment',
    assessmentDate: today,
    coachName: 'Sample Coach',
    skillRatings,
    skillObservations,
    skillTargets,
    includedPositionSkills: [],
    assessedSkillIds: sampleSkills.map((s) => s.id),
    domainScores: {
      technical: 76,
      tactical: 72,
      physical: 78,
      gameBehaviour: 84
    },
    overallScore: 78,
    developmentLevel: 'Proficient',
    strengths: sampleSkills.slice(0, 2).map((s) => s.name),
    developmentPriorities: sampleSkills.slice(2, 4).map((s) => s.name),
    coachObservation: 'Good effort in practice drills and clear communication with teammates.',
    coachRecommendation: 'Practice 10 minutes of weak-foot passing and light stretching three times a week.',
    nextGoals: [
      {
        id: 'example_goal_1',
        playerId: player.id,
        goal: 'Complete 8 out of 10 short passes cleanly with both feet.',
        skill: sampleSkills[0]?.name || 'Passing',
        target: '8 / 10 accurate passes',
        startDate: today,
        reviewDate: today,
        status: 'In Progress'
      }
    ],
    nextAssessmentDate: today,
    createdAt: new Date().toISOString()
  };

  return { player, assessment };
}

interface CoachingAcademyHubProps {
  onSwitchToSchoolPe?: () => void;
  initialReportId?: string;
  activeSubTab?: CoachingSubTab;
  onSubTabChange?: (subTab: CoachingSubTab) => void;
}

export type CoachingSubTab = 
  | 'dashboard' 
  | 'players' 
  | 'teams-batches' 
  | 'sports' 
  | 'assessments' 
  | 'training-plans' 
  | 'skill-progress' 
  | 'reports';

export const CoachingAcademyHub: React.FC<CoachingAcademyHubProps> = ({
  onSwitchToSchoolPe,
  initialReportId,
  activeSubTab,
  onSubTabChange
}) => {
  const [internalTab, setInternalTab] = useState<CoachingSubTab>('dashboard');
  const activeTab = activeSubTab ?? internalTab;
  const setActiveTab = (nextTab: CoachingSubTab) => {
    setInternalTab(nextTab);
    onSubTabChange?.(nextTab);
  };
  const [targetPlayerIdForAssessment, setTargetPlayerIdForAssessment] = useState<string | undefined>(undefined);
  const [startVideoModeForAssessment, setStartVideoModeForAssessment] = useState<boolean>(false);
  const [isDatabaseModalOpen, setIsDatabaseModalOpen] = useState(false);
  const [isManagementExcelModalOpen, setIsManagementExcelModalOpen] = useState(false);
  const [openAddPlayerModal, setOpenAddPlayerModal] = useState(false);
  const [assessMode, setAssessMode] = useState<'manual' | 'camera'>('manual');
  const [activeProgram, setActiveProgram] = useState<AcademicCoachingProgram | null>(() => 
    academicCoachingCloudService.getLocalProgram()
  );
  const [syncing, setSyncing] = useState(false);

  const handleSyncCloud = async (notify = false) => {
    setSyncing(true);
    try {
      const prog = await academicCoachingCloudService.getOrFetchProgramForCurrentUser();
      setActiveProgram(prog);
      if (prog?.id) {
        const { players, assessments } = await academyService.syncFromCloud(prog.id);
        if (notify) {
          toast.success(`Synced ${players.length} players & ${assessments.length} assessments from ${prog.programName}!`);
        }
      }
    } catch (err) {
      console.warn('Sync cloud error:', err);
      if (notify) toast.error('Could not sync My school records right now. Please check your internet.');
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    trackEvent('tool_start', {
      tool_name: 'coaching_academy',
      route_path: '/coaching-academy'
    });
    academyService.purgeDemoData(false).catch(() => {});
  }, []);

  useEffect(() => {
    handleSyncCloud(false);
  }, [isDatabaseModalOpen]);

  // Active Parent Report Modal state (isExample is strictly in-memory and never saved)
  const [reportData, setReportData] = useState<{
    player: PlayerProfileData;
    assessment: PlayerAssessmentRecord;
    isExample?: boolean;
  } | null>(null);

  const handleToggleExample = () => {
    if (reportData?.isExample) {
      setReportData(null);
      return;
    }
    const sample = buildExampleAcademyReport();
    setReportData({ ...sample, isExample: true });
  };

  // Link-Sharing & URL Hash Resolver: automatically opens shared merit reports
  useEffect(() => {
    const resolveReport = async (reportId: string) => {
      let assess = academyService.getAssessmentById(reportId);
      
      if (!assess) {
        const cloudData = await academicCoachingCloudService.fetchSingleCloudAssessment(reportId);
        if (cloudData) {
          assess = cloudData as PlayerAssessmentRecord;
        }
      }

      if (assess) {
        let p = academyService.getPlayerById(assess.playerId);
        if (!p) {
          p = createPlayerFromAssessment(assess);
        }
        setReportData({ player: p, assessment: assess });
      }
    };

    if (initialReportId) {
      resolveReport(initialReportId);
      return;
    }

    const checkHash = () => {
      const hash = window.location.hash;
      const search = new URLSearchParams(window.location.search);
      const repId = search.get('reportId') ||
                    search.get('meritReportId') ||
                    (hash.startsWith('#merit-report-') ? hash.replace('#merit-report-', '') : null) ||
                    (hash.startsWith('#report-') ? hash.replace('#report-', '') : null);
      if (repId) {
        resolveReport(repId);
      }
    };

    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, [initialReportId]);

  const handleStartAssessment = (playerId?: string, videoMode = false) => {
    setTargetPlayerIdForAssessment(playerId);
    setStartVideoModeForAssessment(videoMode);
    setActiveTab('assessments');
  };

  const handleOpenReport = (player: PlayerProfileData, assessment: PlayerAssessmentRecord) => {
    setReportData({ player, assessment });
  };

  const coachDisplayName =
    auth.currentUser?.displayName ||
    activeProgram?.headCoachName ||
    auth.currentUser?.email?.split('@')[0] ||
    'Academy Coach';

  return (
    <div className="space-y-6 pb-10">
      <ToolUsabilityBar
        steps={['Add player', 'Check fitness & skills', 'Print or share report']}
        currentStep={
          reportData
            ? 3
            : activeTab === 'assessments' || activeTab === 'skill-progress' || activeTab === 'training-plans'
            ? 2
            : activeTab === 'reports'
            ? 3
            : 1
        }
        onStepClick={(step) => {
          if (step === 1) setActiveTab('players');
          else if (step === 2) setActiveTab('assessments');
          else setActiveTab('reports');
        }}
        isExample={Boolean(reportData?.isExample)}
        onToggleExample={handleToggleExample}
      />

      {/* Clean Workspace Action Toolbar aligned with School PE styling */}
      <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#0D2B52] text-[#D4A017] flex items-center justify-center shrink-0">
            <Trophy size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
              <span className="font-extrabold uppercase tracking-wider text-[#0D2B52]">
                {activeProgram?.programName || 'Coaching & Academy Workspace'}
              </span>
              <span aria-hidden="true">&middot;</span>
              <span className="break-words">{coachDisplayName}</span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              12 Sports &middot; Fitness level &amp; Skill Progress &middot; Parent Reports
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSyncCloud(true)}
            disabled={syncing}
            title="Sync My school records"
            className="min-h-[44px] px-3.5 py-2 bg-slate-50 hover:bg-slate-100 text-[#0D2B52] border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
            <span>Sync Data</span>
          </button>

          <button
            type="button"
            onClick={() => setIsManagementExcelModalOpen(true)}
            title="Download Management Excel Report (.xlsx) for your players"
            className="min-h-[44px] px-3.5 py-2 bg-white hover:bg-slate-50 text-[#0D2B52] border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet size={15} className="text-emerald-700" />
            <span>Management Excel</span>
          </button>

          <button
            type="button"
            onClick={() => setIsDatabaseModalOpen(true)}
            title="Open My school records and academy settings"
            className="min-h-[44px] px-4 py-2 bg-[#D4A017] hover:bg-[#BE8E14] text-[#0D2B52] border border-[#D4A017] font-extrabold rounded-xl text-xs transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Database size={15} />
            <span>Academy Settings</span>
          </button>

          {onSwitchToSchoolPe && (
            <button
              type="button"
              onClick={onSwitchToSchoolPe}
              className="min-h-[44px] px-4 py-2 bg-[#0D2B52] hover:bg-[#164077] text-white rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <School size={15} className="text-[#D4A017]" />
              <span>School PE</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Tab Content View Container */}
      <div>
        {activeTab === 'dashboard' && (
          <>
          <AcademyHome
            hasProfile={Boolean(activeProgram?.programName)}
            onOpenPlayers={() => setActiveTab('players')}
            onOpenReport={() => setActiveTab('reports')}
            onOpenSettings={() => setIsDatabaseModalOpen(true)}
          />
          <CoachingDashboard
            onNavigateTab={tab => setActiveTab(tab as CoachingSubTab)}
            onNewAssessment={handleStartAssessment}
            onNewPlayer={() => {
              setOpenAddPlayerModal(true);
              setActiveTab('players');
            }}
            onViewReport={handleOpenReport}
          />
          </>
        )}

        {activeTab === 'players' && (
          <PlayerDirectory
            autoOpenAdd={openAddPlayerModal}
            onAutoOpenAddHandled={() => setOpenAddPlayerModal(false)}
            onNewAssessment={handleStartAssessment}
            onViewReport={handleOpenReport}
          />
        )}

        {activeTab === 'teams-batches' && (
          <BatchManagement
            onNewAssessment={handleStartAssessment}
            onNavigateTab={tab => setActiveTab(tab as CoachingSubTab)}
          />
        )}

        {activeTab === 'sports' && (
          <SportTemplates />
        )}

        {activeTab === 'assessments' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Assessment mode">
              <button type="button" onClick={() => setAssessMode('manual')} className={`min-h-[48px] rounded-2xl font-black border-2 ${assessMode === 'manual' ? 'bg-[#0D2B52] text-white border-[#0D2B52]' : 'bg-white text-[#0D2B52] border-slate-300'}`}>Skill Assessment</button>
              <button type="button" onClick={() => setAssessMode('camera')} className={`min-h-[48px] rounded-2xl font-black border-2 ${assessMode === 'camera' ? 'bg-[#D4A017] text-[#0D2B52] border-[#D4A017]' : 'bg-white text-[#0D2B52] border-slate-300'}`}>📷 AI Camera Skill Lab</button>
            </div>
            {assessMode === 'camera' ? <AcademyCameraSkillLab /> : (
          <AssessmentEntry
            key={`${targetPlayerIdForAssessment || 'default'}-${startVideoModeForAssessment ? 'video' : 'manual'}`}
            initialPlayerId={targetPlayerIdForAssessment}
            initialVideoMode={startVideoModeForAssessment}
            onSaved={record => {
              setStartVideoModeForAssessment(false);
              trackEvent('tool_complete', {
                tool_name: 'coaching_academy',
                route_path: '/coaching-academy',
                method: 'assessment_saved'
              });
              const p = academyService.getPlayers().find(player => player.id === record.playerId);
              if (p) {
                handleOpenReport(p, record);
              }
              setActiveTab('reports');
            }}
            onCancel={() => {
              setStartVideoModeForAssessment(false);
              setActiveTab('dashboard');
            }}
            onViewReport={handleOpenReport}
            onAddAthlete={() => {
              setOpenAddPlayerModal(true);
              setActiveTab('players');
            }}
          />
            )}
          </div>
        )}

        {activeTab === 'training-plans' && (
          <TrainingGoalsView onStartAssessment={() => setActiveTab('assessments')} />
        )}

        {activeTab === 'skill-progress' && (
          <SkillProgressView />
        )}

        {activeTab === 'reports' && (
          <CoachingReportsView
            onViewReport={handleOpenReport}
            onNewAssessment={handleStartAssessment}
          />
        )}
      </div>

      {/* Parent Report Modal (Universal Print / Share) */}
      {reportData && (
        <ParentReportModal
          player={reportData.player}
          assessment={reportData.assessment}
          isExample={reportData.isExample}
          onClose={() => setReportData(null)}
        />
      )}

      {/* Academy Database & Colleague Management Modal */}
      <AcademyDatabaseModal
        isOpen={isDatabaseModalOpen}
        onClose={() => setIsDatabaseModalOpen(false)}
        onDatabaseUpdated={() => {
          setActiveProgram(academicCoachingCloudService.getLocalProgram());
        }}
      />

      {/* School Management Excel Report Modal */}
      <SchoolManagementExcelModal
        isOpen={isManagementExcelModalOpen}
        onClose={() => setIsManagementExcelModalOpen(false)}
      />
    </div>
  );
};
