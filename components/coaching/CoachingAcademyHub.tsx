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
import { PlayerDirectory } from './PlayerDirectory';
import { BatchManagement } from './BatchManagement';
import { SportTemplates } from './SportTemplates';
import { AssessmentEntry } from './AssessmentEntry';
import { TrainingGoalsView } from './TrainingGoalsView';
import { SkillProgressView } from './SkillProgressView';
import { CoachingReportsView } from './CoachingReportsView';
import { ParentReportModal } from './ParentReportModal';
import { AcademyDatabaseModal } from './AcademyDatabaseModal';
import { SchoolManagementExcelModal } from './SchoolManagementExcelModal';
import { 
  academyService, 
  PlayerProfileData, 
  PlayerAssessmentRecord,
  createPlayerFromAssessment 
} from '../../services/academyService';
import { 
  academicCoachingCloudService, 
  AcademicCoachingProgram 
} from '../../services/academicCoachingCloudService';
import { auth } from '../../services/firebase';
import { toast } from '../../services/toast';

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
      if (notify) toast.error('Cloud synchronization error.');
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    academyService.purgeDemoData(false).catch(() => {});
  }, []);

  useEffect(() => {
    handleSyncCloud(false);
  }, [isDatabaseModalOpen]);

  // Active Parent Report Modal state
  const [reportData, setReportData] = useState<{
    player: PlayerProfileData;
    assessment: PlayerAssessmentRecord;
  } | null>(null);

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
              12 Sports Frameworks &middot; Skill Progress &middot; Parent Merit Reports
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSyncCloud(true)}
            disabled={syncing}
            title="Sync players and assessments from Firebase Cloud"
            className="min-h-[44px] px-3.5 py-2 bg-slate-50 hover:bg-slate-100 text-[#0D2B52] border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
            <span>Sync Data</span>
          </button>

          <button
            type="button"
            onClick={() => setIsManagementExcelModalOpen(true)}
            title="Download Management Excel Report (.xlsx) for entire athlete cohort"
            className="min-h-[44px] px-3.5 py-2 bg-white hover:bg-slate-50 text-[#0D2B52] border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet size={15} className="text-emerald-700" />
            <span>Management Excel</span>
          </button>

          <button
            type="button"
            onClick={() => setIsDatabaseModalOpen(true)}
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
          <CoachingDashboard
            onNavigateTab={tab => setActiveTab(tab as CoachingSubTab)}
            onNewAssessment={handleStartAssessment}
            onNewPlayer={() => {
              setOpenAddPlayerModal(true);
              setActiveTab('players');
            }}
            onViewReport={handleOpenReport}
          />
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
          <AssessmentEntry
            key={`${targetPlayerIdForAssessment || 'default'}-${startVideoModeForAssessment ? 'video' : 'manual'}`}
            initialPlayerId={targetPlayerIdForAssessment}
            initialVideoMode={startVideoModeForAssessment}
            onSaved={record => {
              setStartVideoModeForAssessment(false);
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

        {activeTab === 'training-plans' && (
          <TrainingGoalsView />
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
