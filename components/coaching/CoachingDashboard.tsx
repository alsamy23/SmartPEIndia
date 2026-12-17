import React, { useState, useMemo, useEffect } from 'react';
import { 
  Trophy, 
  Users, 
  ClipboardCheck, 
  TrendingUp, 
  Calendar, 
  Plus, 
  ArrowRight, 
  FileText,
  Layers,
  ChevronRight,
  Search,
  CheckSquare,
  Square,
  Trash2,
  CreditCard,
  Video,
  Target,
  BookOpen
} from 'lucide-react';
import { 
  academyService, 
  ACADEMY_DATA_UPDATED_EVENT,
  PlayerProfileData, 
  PlayerAssessmentRecord, 
  SPORT_TEMPLATES, 
  CoachingSportId,
  getDevelopmentLevelColor 
} from '../../services/academyService';
import { showToast, toast } from '../../services/toast';

interface CoachingDashboardProps {
  onNavigateTab: (subTab: string, contextId?: string) => void;
  onNewAssessment: (playerId?: string, videoMode?: boolean) => void;
  onNewPlayer: () => void;
  onViewReport: (player: PlayerProfileData, assessment: PlayerAssessmentRecord) => void;
}

export const CoachingDashboard: React.FC<CoachingDashboardProps> = ({
  onNavigateTab,
  onNewAssessment,
  onNewPlayer,
  onViewReport
}) => {
  const [playersList, setPlayersList] = useState<PlayerProfileData[]>(() => academyService.getPlayers());
  const [assessmentsList, setAssessmentsList] = useState<PlayerAssessmentRecord[]>(() => academyService.getAssessments());
  const [batchesList, setBatchesList] = useState(() => academyService.getBatches());

  // Game-wise filtering state
  const [selectedSport, setSelectedSport] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cycleFilter, setCycleFilter] = useState<string>('all');
  const [feeFilter, setFeeFilter] = useState<string>('all');
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());

  const refreshAll = () => {
    setPlayersList(academyService.getPlayers());
    setAssessmentsList(academyService.getAssessments());
    setBatchesList(academyService.getBatches());
  };

  useEffect(() => {
    const handler = () => refreshAll();
    window.addEventListener(ACADEMY_DATA_UPDATED_EVENT, handler);
    return () => window.removeEventListener(ACADEMY_DATA_UPDATED_EVENT, handler);
  }, []);

  // Compute key stats
  const totalPlayers = playersList.length;
  const activePlayers = playersList.filter(p => p.active).length;
  const totalAssessments = assessmentsList.length;

  // Latest assessments indexed per player
  const latestByPlayerId = useMemo(() => {
    const map = new Map<string, PlayerAssessmentRecord>();
    const sorted = [...assessmentsList].sort(
      (a, b) => new Date(a.assessmentDate).getTime() - new Date(b.assessmentDate).getTime()
    );
    sorted.forEach(a => map.set(a.playerId, a));
    return map;
  }, [assessmentsList]);

  // Assessments due
  const upcomingReviews = useMemo(() => {
    return playersList.map(p => {
      const latest = latestByPlayerId.get(p.id) || null;
      return {
        player: p,
        latestAssessment: latest,
        nextDate: latest?.nextAssessmentDate || p.createdAt
      };
    }).sort((a, b) => new Date(a.nextDate).getTime() - new Date(b.nextDate).getTime());
  }, [playersList, latestByPlayerId]);

  // Progression metrics across multi-cycle players
  const { improvingCount, multiCycleCount } = useMemo(() => {
    let improving = 0;
    let multiCycle = 0;
    playersList.forEach(p => {
      const history = assessmentsList
        .filter(a => a.playerId === p.id)
        .sort((a, b) => new Date(a.assessmentDate).getTime() - new Date(b.assessmentDate).getTime());
      if (history.length >= 2) {
        multiCycle++;
        if (history[history.length - 1].overallScore > history[0].overallScore) {
          improving++;
        }
      }
    });
    return { improvingCount: improving, multiCycleCount: multiCycle };
  }, [playersList, assessmentsList]);

  // Latest real assessment paired with an existing enrolled player for Preview Report
  const latestPreviewable = useMemo(() => {
    const playerMap = new Map(playersList.map(p => [p.id, p]));
    const sorted = [...assessmentsList].sort(
      (a, b) => new Date(b.assessmentDate).getTime() - new Date(a.assessmentDate).getTime()
    );
    for (const assess of sorted) {
      const player = playerMap.get(assess.playerId);
      if (player) return { player, assessment: assess };
    }
    return null;
  }, [playersList, assessmentsList]);

  // Recent assessments list
  const recentAssessments = useMemo(() => {
    return [...assessmentsList]
      .sort((a, b) => new Date(b.assessmentDate).getTime() - new Date(a.assessmentDate).getTime())
      .slice(0, 5);
  }, [assessmentsList]);

  // Sport distribution counts
  const sportCounts = useMemo(() => {
    const map = new Map<string, number>();
    playersList.forEach(p => {
      map.set(p.sport, (map.get(p.sport) || 0) + 1);
    });
    return Object.values(SPORT_TEMPLATES).map(tmpl => ({
      sport: tmpl.id,
      name: tmpl.name,
      color: tmpl.color,
      count: map.get(tmpl.id) || 0
    }));
  }, [playersList]);

  // Filtered game-wise students
  const filteredStudents = useMemo(() => {
    return playersList.filter(p => {
      if (selectedSport !== 'all' && p.sport !== selectedSport) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = p.name.toLowerCase().includes(q);
        const matchPos = p.position.toLowerCase().includes(q);
        const matchSquad = p.batchOrTeam?.toLowerCase().includes(q);
        if (!matchName && !matchPos && !matchSquad) return false;
      }
      if (feeFilter !== 'all') {
        const status = p.feeStatus || 'Paid';
        if (feeFilter === 'paid' && status !== 'Paid') return false;
        if (feeFilter === 'due' && status !== 'Due') return false;
      }
      if (cycleFilter !== 'all') {
        const latest = latestByPlayerId.get(p.id);
        if (!latest || latest.assessmentType !== cycleFilter) return false;
      }
      return true;
    });
  }, [playersList, selectedSport, searchQuery, feeFilter, cycleFilter, latestByPlayerId]);

  const handleToggleSelectStudent = (id: string) => {
    setSelectedStudentIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAllFiltered = () => {
    if (selectedStudentIds.size === filteredStudents.length && filteredStudents.length > 0) {
      setSelectedStudentIds(new Set());
    } else {
      setSelectedStudentIds(new Set(filteredStudents.map(s => s.id)));
    }
  };

  const handleBulkDeleteStudents = () => {
    if (selectedStudentIds.size === 0) return;
    const count = selectedStudentIds.size;
    toast.confirm(`Are you sure you want to delete ${count} selected athlete profile(s) from the academy database?`, () => {
      academyService.deletePlayersBulk(Array.from(selectedStudentIds));
      setSelectedStudentIds(new Set());
      refreshAll();
      showToast(`Deleted ${count} athlete profile(s)`, 'success');
    });
  };

  const handleDeleteSingleStudent = (id: string, name: string) => {
    toast.confirm(`Are you sure you want to delete ${name}'s profile?`, () => {
      academyService.deletePlayer(id);
      setSelectedStudentIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      refreshAll();
      showToast(`${name} removed from roster`, 'info');
    });
  };

  const handleToggleFeeStatus = (student: PlayerProfileData) => {
    const nextStatus = student.feeStatus === 'Due' ? 'Paid' : 'Due';
    const updated: PlayerProfileData = {
      ...student,
      feeStatus: nextStatus,
      monthlyFeeAmount: student.monthlyFeeAmount || 1500
    };
    academyService.savePlayer(updated);
    refreshAll();
    showToast(`Smart Fee updated to ${nextStatus} for ${student.name}`, 'success');
  };

  const coreAcademyModules = [
    {
      id: 'players',
      title: 'Player Roster & Profiles',
      line: 'Manage athlete profiles, age groups, and bulk imports',
      buttonText: 'Open Players',
      icon: Users,
      onClick: () => onNavigateTab('players')
    },
    {
      id: 'assessments',
      title: 'Skill Assessment Entry',
      line: '1-5 coaching scale with AI video & Sports Scientist review',
      buttonText: 'New Assessment',
      icon: ClipboardCheck,
      onClick: () => onNewAssessment()
    },
    {
      id: 'teams-batches',
      title: 'Teams & Training Batches',
      line: 'Organize age-group squads, schedules, and assigned coaches',
      buttonText: 'Open Batches',
      icon: Layers,
      onClick: () => onNavigateTab('teams-batches')
    },
    {
      id: 'skill-progress',
      title: 'Player Progress Analytics',
      line: 'Compare baseline vs latest ratings across 4 development pillars',
      buttonText: 'View Progress',
      icon: TrendingUp,
      onClick: () => onNavigateTab('skill-progress')
    },
    {
      id: 'reports',
      title: 'Parent Merit Reports',
      line: 'Print, preview, and share co-branded progress report cards',
      buttonText: 'Open Reports',
      icon: FileText,
      onClick: () => onNavigateTab('reports')
    },
    {
      id: 'training-plans',
      title: 'Training Goals & Drills',
      line: 'Track skill targets, review dates, and 12 sport templates',
      buttonText: 'Open Goals',
      icon: Target,
      onClick: () => onNavigateTab('training-plans')
    }
  ];

  return (
    <div className="space-y-8 sm:space-y-10 pb-4">
      {/* Unified Navy & Gold Hero matching School PE Dashboard */}
      <section className="bg-[#0D2B52] text-white rounded-2xl p-6 sm:p-10 lg:p-12 border-2 border-[#D4A017] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-white/15 pb-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">
            FOR SPORTS ACADEMIES &amp; CLUBS IN INDIA
          </p>
          <p className="text-xs text-slate-200">
            Head Coaches &middot; Technical Directors &middot; Scouts
          </p>
        </div>

        <div className="max-w-3xl space-y-3">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display tracking-tight leading-tight text-white">
            Coaching &amp; Academy Hub
          </h1>

          <p className="text-sm sm:text-base font-extrabold tracking-widest text-[#D4A017]">
            Plan Smarter. Teach Better.
          </p>

          <p className="text-lg sm:text-xl font-bold text-white leading-snug">
            Athlete Skill Tracking &amp; Parent Report Card System
          </p>

          <p className="text-base sm:text-lg text-slate-100 leading-relaxed max-w-2xl pt-1">
            Evaluate players across 12 sports, capture on-field video skill checks, track Smart Fee status, and generate co-branded parent progress reports in one click.
          </p>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNewAssessment()}
              className="min-h-[48px] px-6 py-3.5 bg-[#D4A017] hover:bg-[#BE8E14] text-[#0D2B52] font-extrabold text-sm rounded-xl border border-[#D4A017] inline-flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
            >
              <ClipboardCheck size={17} className="shrink-0" />
              <span>Start New Assessment</span>
            </button>

            <button
              type="button"
              onClick={() => onNewAssessment(undefined, true)}
              className="min-h-[48px] px-6 py-3.5 bg-white hover:bg-slate-50 text-[#0D2B52] font-extrabold text-sm rounded-xl border border-slate-200 hover:border-slate-300 inline-flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
            >
              <Video size={17} className="shrink-0 text-[#0D2B52]" />
              <span>AI Video Skill Test</span>
            </button>

            <button
              type="button"
              onClick={onNewPlayer}
              className="min-h-[48px] px-5 py-3.5 bg-white/10 hover:bg-white/20 text-white font-bold text-sm rounded-xl border border-white/25 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>+ ADD ATHLETE</span>
            </button>

            <button
              type="button"
              disabled={!latestPreviewable}
              title={latestPreviewable ? 'Preview latest athlete progress report' : 'Complete your first assessment to preview a report'}
              onClick={() => {
                if (latestPreviewable) {
                  onViewReport(latestPreviewable.player, latestPreviewable.assessment);
                }
              }}
              className="min-h-[48px] px-5 py-3.5 bg-white/10 hover:bg-white/20 disabled:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl border border-white/25 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <FileText size={17} className="shrink-0 text-[#D4A017]" />
              <span>Preview Report</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4 Clean KPI Cards */}
      <section aria-label="Academy Overview Metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('players')}
          className="text-left bg-white border-2 border-[#0D2B52] rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Total Players</span>
            <div className="w-10 h-10 rounded-xl bg-[#0D2B52] text-[#D4A017] flex items-center justify-center shrink-0">
              <Users size={18} />
            </div>
          </div>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-3xl font-black text-[#0D2B52]">{totalPlayers}</span>
            <span className="text-xs font-bold text-emerald-700">{activePlayers} active</span>
          </div>
          <p className="text-xs text-slate-600 mt-1">Across squads and individual athletes</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('reports')}
          className="text-left bg-white border-2 border-[#0D2B52] rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Evaluations Logged</span>
            <div className="w-10 h-10 rounded-xl bg-[#0D2B52] text-[#D4A017] flex items-center justify-center shrink-0">
              <ClipboardCheck size={18} />
            </div>
          </div>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-3xl font-black text-[#0D2B52]">{totalAssessments}</span>
            <span className="text-xs font-bold text-slate-500">cycles logged</span>
          </div>
          <p className="text-xs text-slate-600 mt-1">1-5 coaching scale assessments</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('skill-progress')}
          className="text-left bg-white border-2 border-[#0D2B52] rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Progression Rate</span>
            <div className="w-10 h-10 rounded-xl bg-[#0D2B52] text-[#D4A017] flex items-center justify-center shrink-0">
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="flex items-baseline gap-2 tabular-nums">
            {totalAssessments === 0 ? (
              <span className="text-base sm:text-lg font-black text-slate-600 leading-tight">No assessments yet</span>
            ) : multiCycleCount === 0 ? (
              <>
                <span className="text-3xl font-black text-[#0D2B52]">0%</span>
                <span className="text-xs font-bold text-slate-500">baseline cycle logged</span>
              </>
            ) : (
              <>
                <span className="text-3xl font-black text-[#0D2B52]">
                  {Math.round((improvingCount / multiCycleCount) * 100)}%
                </span>
                <span className="text-xs font-bold text-emerald-700">
                  {improvingCount} of {multiCycleCount} improving
                </span>
              </>
            )}
          </div>
          <p className="text-xs text-slate-600 mt-1">Multi-cycle score growth</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('teams-batches')}
          className="text-left bg-white border-2 border-[#0D2B52] rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Batches &amp; Squads</span>
            <div className="w-10 h-10 rounded-xl bg-[#0D2B52] text-[#D4A017] flex items-center justify-center shrink-0">
              <Layers size={18} />
            </div>
          </div>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-3xl font-black text-[#0D2B52]">{batchesList.length}</span>
            <span className="text-xs font-bold text-slate-500">active squads</span>
          </div>
          <p className="text-xs text-slate-600 mt-1">Age-group &amp; team sessions</p>
        </button>
      </section>

      {/* 6 Core Academy Click Cards matching School PE Homepage */}
      <section aria-label="Core Academy Modules" className="space-y-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[#0D2B52] font-display">
            Everything Your Sports Academy Needs
          </h2>
          <p className="text-sm text-slate-600">
            Open any coaching module directly — built for fast mobile and desktop use on the ground.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {coreAcademyModules.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.id}
                className="bg-white border-2 border-[#0D2B52] rounded-2xl p-6 flex flex-col justify-between gap-5 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="space-y-2.5">
                  <div className="w-11 h-11 rounded-xl bg-[#0D2B52] text-[#D4A017] flex items-center justify-center">
                    <Icon size={22} />
                  </div>
                  <h3 className="text-lg font-black text-[#0D2B52] font-display">
                    {card.title}
                  </h3>
                  <p className="text-sm font-medium text-slate-700">
                    {card.line}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={card.onClick}
                  className="min-h-[46px] px-5 py-3 bg-[#0D2B52] hover:bg-[#164077] text-white font-extrabold text-sm rounded-xl inline-flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <span>{card.buttonText}</span>
                  <ArrowRight size={17} className="text-[#D4A017] shrink-0" />
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* Sport-Wise Player Roster */}
      <section className="bg-white border-2 border-[#0D2B52] rounded-2xl p-5 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-bold mb-1">
              <span className="text-[#0D2B52] uppercase tracking-wider font-extrabold">Live Academy Roster</span>
              <span aria-hidden="true">&middot;</span>
              <span>Sport-Wise Selection &amp; Direct Assessment</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#0D2B52] font-display">
              Sport-Wise Player Roster
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Filter by sport or assessment cycle, toggle Smart Fee status, and launch video or coaching assessments.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('players')}
            className="min-h-[44px] px-4 py-2.5 bg-white hover:bg-slate-50 text-[#0D2B52] border-2 border-[#0D2B52] rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 self-start md:self-auto cursor-pointer whitespace-nowrap"
          >
            <span>Full Player Directory</span>
            <ChevronRight size={15} />
          </button>
        </div>

        {/* Sport Selector Segmented Controls */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedSport('all')}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition flex items-center gap-2 shrink-0 cursor-pointer border ${
              selectedSport === 'all'
                ? 'bg-[#0D2B52] text-white border-[#D4A017]'
                : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
            }`}
          >
            <span>All Games</span>
            <span className={`tabular-nums text-xs ${selectedSport === 'all' ? 'text-[#D4A017]' : 'text-slate-500'}`}>
              {playersList.length}
            </span>
          </button>

          {sportCounts.map(tmpl => (
            <button
              key={tmpl.sport}
              type="button"
              onClick={() => setSelectedSport(tmpl.sport)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition flex items-center gap-2 shrink-0 cursor-pointer border ${
                selectedSport === tmpl.sport
                  ? 'bg-[#D4A017] text-[#0D2B52] border-[#0D2B52]'
                  : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
              }`}
            >
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: tmpl.color }} />
              <span>{tmpl.name}</span>
              <span className="tabular-nums text-xs opacity-80">{tmpl.count}</span>
            </button>
          ))}
        </div>

        {/* Filter Controls Bar */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative min-w-[200px] flex-1 max-w-xs">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search athlete or squad..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-[#0D2B52] focus:outline-none focus:border-[#0D2B52]"
              />
            </div>

            <select
              value={cycleFilter}
              onChange={e => setCycleFilter(e.target.value)}
              className="min-h-[40px] bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-[#0D2B52] focus:outline-none focus:border-[#0D2B52]"
            >
              <option value="all">All Assessment Cycles</option>
              <option value="Baseline Assessment">Baseline Assessment</option>
              <option value="Monthly Review">Monthly Review</option>
              <option value="3-Month Review">3-Month Review</option>
              <option value="Term 1 Evaluation">Term 1 Evaluation</option>
              <option value="Term 2 Evaluation">Term 2 Evaluation</option>
              <option value="6-Month Review">6-Month Review</option>
              <option value="Annual / Final Assessment">Annual Assessment</option>
            </select>

            <select
              value={feeFilter}
              onChange={e => setFeeFilter(e.target.value)}
              className="min-h-[40px] bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-[#0D2B52] focus:outline-none focus:border-[#0D2B52]"
            >
              <option value="all">All Fee Statuses</option>
              <option value="paid">Smart Fee: Paid</option>
              <option value="due">Smart Fee: Due</option>
            </select>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSelectAllFiltered}
              className="min-h-[40px] px-2 flex items-center gap-1.5 font-extrabold text-[#0D2B52] hover:text-slate-700 cursor-pointer"
            >
              {selectedStudentIds.size > 0 && selectedStudentIds.size === filteredStudents.length ? (
                <CheckSquare size={16} className="text-[#0D2B52]" />
              ) : (
                <Square size={16} className="text-slate-400" />
              )}
              <span>
                {selectedStudentIds.size === filteredStudents.length && filteredStudents.length > 0
                  ? 'Deselect All'
                  : `Select All (${filteredStudents.length})`}
              </span>
            </button>

            {selectedStudentIds.size > 0 && (
              <button
                type="button"
                onClick={handleBulkDeleteStudents}
                className="min-h-[40px] px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-extrabold text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <Trash2 size={14} />
                <span>Delete Selected ({selectedStudentIds.size})</span>
              </button>
            )}
          </div>
        </div>

        {/* Students Table */}
        {playersList.length === 0 ? (
          <div className="text-center py-12 px-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <p className="text-sm sm:text-base font-black text-[#0D2B52]">
              No players yet. Tap + ADD ATHLETE to add your first player.
            </p>
            <p className="text-xs sm:text-sm font-semibold text-slate-600">
              Start in 3 steps: 1. Add Athlete 2. Assess 3. Preview Report
            </p>
            <button
              type="button"
              onClick={onNewPlayer}
              className="min-h-[44px] px-5 py-2.5 bg-[#0D2B52] hover:bg-[#164077] text-white rounded-xl text-xs font-extrabold transition cursor-pointer"
            >
              + ADD ATHLETE
            </button>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="text-center py-12 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <p className="text-sm font-black text-[#0D2B52]">No athletes found matching these filters.</p>
            <p className="text-xs text-slate-600">Change the sport filter or add a new athlete to get started.</p>
            <button
              type="button"
              onClick={onNewPlayer}
              className="min-h-[44px] px-5 py-2.5 bg-[#0D2B52] hover:bg-[#164077] text-white rounded-xl text-xs font-extrabold transition cursor-pointer"
            >
              + ADD ATHLETE
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0D2B52] text-white text-[11px] font-extrabold uppercase tracking-wider">
                  <th className="py-3.5 px-3 w-8"></th>
                  <th className="py-3.5 px-3">Athlete</th>
                  <th className="py-3.5 px-3">Sport &amp; Role</th>
                  <th className="py-3.5 px-3">Latest Assessment</th>
                  <th className="py-3.5 px-3">Smart Fee</th>
                  <th className="py-3.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs bg-white">
                {filteredStudents.map(student => {
                  const sportTmpl = SPORT_TEMPLATES[student.sport] || SPORT_TEMPLATES.football;
                  const latestAssess = latestByPlayerId.get(student.id) || null;
                  const levelStyle = latestAssess ? getDevelopmentLevelColor(latestAssess.developmentLevel) : null;
                  const isSelected = selectedStudentIds.has(student.id);
                  const isFeePaid = student.feeStatus !== 'Due';

                  return (
                    <tr
                      key={student.id}
                      className={`hover:bg-slate-50 transition ${isSelected ? 'bg-amber-50/40' : ''}`}
                    >
                      <td className="py-3.5 px-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectStudent(student.id)}
                          className="w-4 h-4 rounded border-2 border-[#0D2B52] focus:ring-0 cursor-pointer accent-[#0D2B52]"
                          aria-label={`Select ${student.name}`}
                        />
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-[#0D2B52] text-[#D4A017] font-black flex items-center justify-center text-sm shrink-0">
                            {student.name.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-black text-[#0D2B52]">{student.name}</p>
                            <p className="text-[11px] text-slate-600 tabular-nums">
                              {student.age > 0 ? `${student.age} yrs · ` : ''}{student.batchOrTeam || 'Squad Batch'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <p className="font-extrabold text-[#0D2B52]">{sportTmpl.name}</p>
                        <p className="text-[11px] text-slate-600">{student.position}</p>
                      </td>

                      <td className="py-3.5 px-3">
                        {latestAssess ? (
                          <div className="space-y-0.5 tabular-nums">
                            <div className="flex items-center gap-2">
                              <span className="font-black text-[#0D2B52] text-sm">
                                {latestAssess.overallScore}/100
                              </span>
                              <span className={`text-[11px] font-bold ${levelStyle?.text || 'text-slate-700'}`}>
                                {latestAssess.developmentLevel}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              {latestAssess.assessmentType} &middot; {latestAssess.assessmentDate}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-slate-500">
                            Pending First Review
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 tabular-nums">
                        <button
                          type="button"
                          onClick={() => handleToggleFeeStatus(student)}
                          className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer border ${
                            isFeePaid
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100'
                          }`}
                          title="Click to toggle fee payment status"
                        >
                          <CreditCard size={13} />
                          <span>{isFeePaid ? 'Paid' : 'Due (₹1,500)'}</span>
                        </button>
                      </td>

                      <td className="py-3.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onNewAssessment(student.id, true)}
                            className="min-h-[38px] px-3 py-1.5 bg-white hover:bg-slate-50 text-[#0D2B52] border border-[#0D2B52] font-bold rounded-lg text-xs transition inline-flex items-center gap-1 cursor-pointer"
                            title="Launch AI Video Skill Test for student"
                          >
                            <Video size={13} />
                            <span className="hidden sm:inline">Video</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onNewAssessment(student.id)}
                            className="min-h-[38px] px-3 py-1.5 bg-[#D4A017] hover:bg-[#BE8E14] text-[#0D2B52] font-extrabold rounded-lg text-xs transition cursor-pointer"
                            title="Conduct assessment for student"
                          >
                            Assess
                          </button>

                          {latestAssess && (
                            <button
                              type="button"
                              onClick={() => onViewReport(student, latestAssess)}
                              className="min-h-[38px] px-3 py-1.5 bg-[#0D2B52] hover:bg-[#164077] text-white font-bold rounded-lg text-xs transition inline-flex items-center gap-1 cursor-pointer"
                              title="Open Parent Report"
                            >
                              <FileText size={13} className="text-[#D4A017]" />
                              <span className="hidden sm:inline">Report</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDeleteSingleStudent(student.id, student.name)}
                            className="min-h-[38px] min-w-[38px] p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition inline-flex items-center justify-center cursor-pointer"
                            title="Delete profile"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent Player Evaluations & Upcoming Reviews / Sport Frameworks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 bg-white border-2 border-[#0D2B52] rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-lg font-black text-[#0D2B52] font-display">
                Recent Player Evaluations
              </h2>
              <p className="text-xs text-slate-600">
                Latest completed development reports ready for parent review.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('reports')}
              className="text-xs font-extrabold text-[#0D2B52] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ChevronRight size={14} />
            </button>
          </div>

          {recentAssessments.length === 0 ? (
            <div className="py-8 text-center bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <p className="text-sm font-bold text-[#0D2B52]">No player evaluations recorded yet.</p>
              <button
                type="button"
                onClick={() => onNewAssessment()}
                className="min-h-[44px] px-4 py-2 bg-[#D4A017] text-[#0D2B52] rounded-xl text-xs font-extrabold cursor-pointer"
              >
                Create First Assessment
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentAssessments.map(record => {
                const player = playersList.find(p => p.id === record.playerId);
                const sportTemplate = SPORT_TEMPLATES[record.sport] || SPORT_TEMPLATES.football;

                return (
                  <div
                    key={record.id}
                    className="bg-slate-50 hover:bg-white border border-slate-200 hover:border-[#0D2B52] rounded-xl p-4 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-xl bg-[#0D2B52] text-[#D4A017] font-black flex items-center justify-center text-base shrink-0 tabular-nums">
                        {record.overallScore}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-black text-[#0D2B52]">{record.playerName}</h3>
                          <span className="text-xs font-bold text-slate-600">
                            &middot; {record.developmentLevel}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                          {sportTemplate.name} &middot; {record.position} &middot; {record.assessmentType} ({record.assessmentDate})
                        </p>
                      </div>
                    </div>

                    {player && (
                      <button
                        type="button"
                        onClick={() => onViewReport(player, record)}
                        className="min-h-[42px] px-4 py-2 bg-[#0D2B52] hover:bg-[#164077] text-white rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <FileText size={14} className="text-[#D4A017]" />
                        <span>View Report</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Calendar size={18} className="text-[#0D2B52]" />
              <h2 className="text-base font-black text-[#0D2B52] font-display">
                Scheduled Reviews
              </h2>
            </div>

            {upcomingReviews.length === 0 ? (
              <p className="text-xs text-slate-600">No upcoming athlete reviews queued.</p>
            ) : (
              <div className="space-y-2.5">
                {upcomingReviews.slice(0, 4).map(({ player }) => (
                  <div key={player.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#0D2B52] truncate">{player.name}</p>
                      <p className="text-[11px] text-slate-600 truncate">
                        {(SPORT_TEMPLATES[player.sport]?.name || player.sport)} &middot; {player.batchOrTeam || '1-on-1'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNewAssessment(player.id)}
                      className="min-h-[36px] px-3 py-1.5 bg-[#0D2B52] hover:bg-[#164077] text-white rounded-lg text-xs font-bold transition shrink-0 cursor-pointer"
                    >
                      Assess
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-[#0D2B52] text-white border-2 border-[#D4A017] rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-white font-display flex items-center gap-2">
                <Trophy size={16} className="text-[#D4A017]" />
                <span>Sport Frameworks</span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('sports')}
                className="text-xs font-bold text-[#D4A017] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <BookOpen size={13} />
                <span>Explore</span>
              </button>
            </div>

            <div className="space-y-2 tabular-nums">
              {Object.values(SPORT_TEMPLATES).map(tmpl => (
                <button
                  key={tmpl.id}
                  type="button"
                  onClick={() => onNavigateTab('sports')}
                  className="w-full p-2.5 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 transition cursor-pointer flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: tmpl.color }} />
                    <span className="text-xs font-bold text-white">{tmpl.name}</span>
                  </div>
                  <span className="text-xs text-slate-300">
                    {tmpl.skills.length} skills
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
