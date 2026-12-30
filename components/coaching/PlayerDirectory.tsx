import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { 
  Users, 
  Plus, 
  Search, 
  Filter, 
  User, 
  Calendar, 
  ShieldCheck, 
  Phone, 
  Mail, 
  Award, 
  TrendingUp, 
  Activity, 
  FileText, 
  Trash2, 
  Edit3, 
  ChevronRight, 
  X, 
  CheckCircle2, 
  Target, 
  Sparkles,
  Layers,
  Heart,
  Upload,
  CheckSquare,
  Square,
  Sliders,
  Check,
  FileSpreadsheet
} from 'lucide-react';
import { 
  academyService, 
  ACADEMY_DATA_UPDATED_EVENT,
  PlayerProfileData, 
  PlayerAssessmentRecord, 
  CoachingSportId, 
  SPORT_TEMPLATES, 
  COACHING_SCALE_LABELS, 
  getDevelopmentLevelColor 
} from '../../services/academyService';
import { 
  SkillPresetType, 
  getPresetSkillIdsForSport, 
  SKILL_PRESETS_META 
} from '../../services/coachingSkillsDatabase';
import { coachingExcelReportService } from '../../services/coachingExcelReportService';
import { SchoolManagementExcelModal } from './SchoolManagementExcelModal';
import { StudentImportModal } from './StudentImportModal';
import { SkillSelectionModal } from './SkillSelectionModal';
import { showToast } from '../../services/toast';
import {
  StudentPrivacyNotice,
  clearToolDraft,
  loadToolDraft,
  saveToolDraft,
  validateFitnessMeasurement
} from '../common/ToolUsabilityBar';

interface PlayerDirectoryProps {
  onNewAssessment: (playerId: string) => void;
  onViewReport: (player: PlayerProfileData, assessment: PlayerAssessmentRecord) => void;
  autoOpenAdd?: boolean;
  onAutoOpenAddHandled?: () => void;
}

export const PlayerDirectory: React.FC<PlayerDirectoryProps> = ({
  onNewAssessment,
  onViewReport,
  autoOpenAdd,
  onAutoOpenAddHandled
}) => {
  const [players, setPlayers] = useState<PlayerProfileData[]>(() => academyService.getPlayers());
  const [searchQuery, setSearchQuery] = useState('');
  const [sportFilter, setSportFilter] = useState<string>('all');
  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<Set<string>>(new Set());

  // In-App Deletion Confirmation Modal State
  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    type: 'single' | 'bulk' | 'sport';
    playerId?: string;
    playerName?: string;
    count?: number;
    sportId?: CoachingSportId;
    sportName?: string;
  }>({ isOpen: false, type: 'single' });

  // Add / Edit Modal State
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [showOptionalFields, setShowOptionalFields] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<PlayerProfileData | null>(null);

  // Student Import Modal State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // School Management Excel Report Modal State
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);

  // Player Profile Modal State (with 6 tabs)
  const [profilePlayer, setProfilePlayer] = useState<PlayerProfileData | null>(null);
  const [activeProfileTab, setActiveProfileTab] = useState<'overview' | 'assessments' | 'skills' | 'training' | 'progress' | 'reports'>('overview');

  // Skill Selection Configuration Modal State
  const [skillConfigAthlete, setSkillConfigAthlete] = useState<PlayerProfileData | null>(null);
  const [isSkillConfigOpen, setIsSkillConfigOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'profile' | 'form'>('profile');

  // Form State for Add / Edit
  const [formData, setFormData] = useState<Partial<PlayerProfileData>>({
    name: '',
    dob: '',
    age: 0,
    gender: 'Male',
    sport: 'football',
    position: 'Midfielder',
    batchOrTeam: '',
    coachName: '',
    joiningDate: new Date().toISOString().split('T')[0],
    parentName: '',
    parentContact: '',
    dominantSide: 'Right Foot / Right Hand',
    previousExperience: '',
    playerGoals: '',
    medicalNotes: '',
    selectedSkillIds: [],
    skillPlanPreset: 'core',
    active: true
  });

  const refreshPlayers = useCallback(() => {
    setPlayers(academyService.getPlayers());
  }, []);

  useEffect(() => {
    window.addEventListener(ACADEMY_DATA_UPDATED_EVENT, refreshPlayers);
    return () => window.removeEventListener(ACADEMY_DATA_UPDATED_EVENT, refreshPlayers);
  }, [refreshPlayers]);

  // Batches list for filter
  const batches = useMemo(() => {
    const set = new Set<string>();
    players.forEach(p => {
      if (p.batchOrTeam) set.add(p.batchOrTeam);
    });
    return Array.from(set);
  }, [players]);

  // All supported sports with player counts (so Football, Basketball, Cricket, Tennis show 0 when empty)
  const activeSportsWithCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    players.forEach(p => {
      counts[p.sport] = (counts[p.sport] || 0) + 1;
    });
    return Object.values(SPORT_TEMPLATES).map(tmpl => ({
      sport: tmpl.id,
      count: counts[tmpl.id] || 0,
      name: tmpl.name
    }));
  }, [players]);

  // Filtered Players
  const filteredPlayers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return players.filter(p => {
      const matchSearch = !q || 
                          p.name.toLowerCase().includes(q) ||
                          p.parentName.toLowerCase().includes(q) ||
                          p.position.toLowerCase().includes(q);
      const matchSport = sportFilter === 'all' || p.sport === sportFilter;
      const matchBatch = batchFilter === 'all' || p.batchOrTeam === batchFilter;
      return matchSearch && matchSport && matchBatch;
    });
  }, [players, searchQuery, sportFilter, batchFilter]);

  const handleOpenAdd = useCallback(() => {
    setEditingPlayer(null);
    const defaultSport: CoachingSportId = 'football';
    const tmpl = SPORT_TEMPLATES[defaultSport];
    const defaultSkills = getPresetSkillIdsForSport(defaultSport, 'core', tmpl.skills, tmpl.positions, 'Midfielder');
    const draft = loadToolDraft<Partial<PlayerProfileData>>('academy_new_player');
    const initialSkills =
      draft?.selectedSkillIds && draft.selectedSkillIds.length > 0
        ? draft.selectedSkillIds
        : defaultSkills;

    setFormData({
      name: '',
      dob: '',
      age: 0,
      gender: 'Male',
      sport: defaultSport,
      position: 'Midfielder',
      batchOrTeam: '',
      coachName: '',
      joiningDate: new Date().toISOString().split('T')[0],
      parentName: '',
      parentContact: '',
      dominantSide: 'Right Foot / Right Hand',
      previousExperience: '',
      playerGoals: '',
      medicalNotes: '',
      skillPlanPreset: 'core',
      active: true,
      ...(draft || {}),
      selectedSkillIds: initialSkills
    });
    setIsAddEditOpen(true);
  }, []);

  useEffect(() => {
    if (!isAddEditOpen || editingPlayer) return;
    if (formData.name || formData.dob || formData.parentName || formData.batchOrTeam) {
      saveToolDraft('academy_new_player', formData);
    }
  }, [isAddEditOpen, editingPlayer, formData]);

  useEffect(() => {
    if (autoOpenAdd) {
      handleOpenAdd();
      onAutoOpenAddHandled?.();
    }
  }, [autoOpenAdd, handleOpenAdd, onAutoOpenAddHandled]);

  const handleOpenEdit = (player: PlayerProfileData) => {
    setEditingPlayer(player);
    const tmpl = SPORT_TEMPLATES[player.sport] || SPORT_TEMPLATES.football;
    const initialSkills = player.selectedSkillIds && player.selectedSkillIds.length > 0
      ? player.selectedSkillIds
      : getPresetSkillIdsForSport(player.sport, player.skillPlanPreset || 'core', tmpl.skills, tmpl.positions, player.position);

    setFormData({ 
      ...player,
      selectedSkillIds: initialSkills,
      skillPlanPreset: player.skillPlanPreset || 'core'
    });
    setIsAddEditOpen(true);
  };

  const handleSportChangeInForm = (newSport: CoachingSportId) => {
    const tmpl = SPORT_TEMPLATES[newSport] || SPORT_TEMPLATES.football;
    const defaultPos = tmpl.positions[0]?.name || 'All-Rounder';
    const preset = formData.skillPlanPreset || 'core';
    const newSkills = getPresetSkillIdsForSport(newSport, preset, tmpl.skills, tmpl.positions, defaultPos);

    setFormData(prev => ({
      ...prev,
      sport: newSport,
      position: defaultPos,
      selectedSkillIds: newSkills
    }));
  };

  const handlePresetChangeInForm = (preset: SkillPresetType) => {
    const s = (formData.sport as CoachingSportId) || 'football';
    const tmpl = SPORT_TEMPLATES[s] || SPORT_TEMPLATES.football;
    const ids = getPresetSkillIdsForSport(s, preset, tmpl.skills, tmpl.positions, formData.position);
    
    setFormData(prev => ({
      ...prev,
      skillPlanPreset: preset,
      selectedSkillIds: ids
    }));
  };

  const handleOpenCustomSkillsFromForm = () => {
    setModalMode('form');
    setIsSkillConfigOpen(true);
  };

  const handleSavePlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim()) {
      showToast('Please enter student or player name.', 'error');
      return;
    }
    const ageError = formData.age ? validateFitnessMeasurement('age', formData.age) : null;
    if (ageError) {
      showToast(ageError, 'error');
      return;
    }

    const s = (formData.sport as CoachingSportId) || 'football';
    const tmpl = SPORT_TEMPLATES[s] || SPORT_TEMPLATES.football;
    const finalSkills = formData.selectedSkillIds && formData.selectedSkillIds.length > 0
      ? formData.selectedSkillIds
      : getPresetSkillIdsForSport(s, formData.skillPlanPreset || 'core', tmpl.skills, tmpl.positions, formData.position);

    const newRecord: PlayerProfileData = {
      id: editingPlayer ? editingPlayer.id : `athlete-${Date.now()}`,
      name: formData.name || 'Unnamed Player',
      dob: '', // exact DOB is not collected
      age: Number(formData.age) || 0,
      gender: (formData.gender as any) || 'Male',
      sport: s,
      position: formData.position || 'All-Rounder',
      gradeOrClass: formData.gradeOrClass || undefined,
      batchOrTeam: formData.batchOrTeam || 'General Batch',
      coachName: formData.coachName || 'Coach',
      coachId: formData.coachId || 'coach-001',
      joiningDate: formData.joiningDate || new Date().toISOString().split('T')[0],
      parentName: formData.parentName || '',
      parentContact: formData.parentContact || '',
      dominantSide: formData.dominantSide || 'Right Foot / Right Hand',
      previousExperience: formData.previousExperience || '',
      playerGoals: formData.playerGoals || '',
      medicalNotes: formData.medicalNotes || '',
      selectedSkillIds: finalSkills,
      skillPlanPreset: formData.skillPlanPreset || 'core',
      createdAt: editingPlayer ? editingPlayer.createdAt : new Date().toISOString(),
      active: formData.active ?? true
    };

    academyService.savePlayer(newRecord);
    if (!editingPlayer) {
      clearToolDraft('academy_new_player');
    }
    refreshPlayers();
    setIsAddEditOpen(false);
    showToast(`Player profile for ${newRecord.name} saved to My school records! (${finalSkills.length} skills set)`, 'success');
  };

  const handleDeletePlayer = (id: string, name: string) => {
    setDeleteConfirm({
      isOpen: true,
      type: 'single',
      playerId: id,
      playerName: name
    });
  };

  const handleToggleSelect = (id: string) => {
    setSelectedPlayerIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAllFiltered = () => {
    if (selectedPlayerIds.size === filteredPlayers.length && filteredPlayers.length > 0) {
      setSelectedPlayerIds(new Set());
    } else {
      setSelectedPlayerIds(new Set(filteredPlayers.map(p => p.id)));
    }
  };

  const handleBulkDelete = () => {
    if (selectedPlayerIds.size === 0) return;
    setDeleteConfirm({
      isOpen: true,
      type: 'bulk',
      count: selectedPlayerIds.size
    });
  };

  const handleDeleteSportBatch = (sport: CoachingSportId, sportName: string) => {
    const sportAthletes = players.filter(p => p.sport === sport);
    if (sportAthletes.length === 0) return;
    setDeleteConfirm({
      isOpen: true,
      type: 'sport',
      sportId: sport,
      sportName: sportName,
      count: sportAthletes.length
    });
  };

  const handleExecuteDelete = () => {
    if (deleteConfirm.type === 'single' && deleteConfirm.playerId) {
      academyService.deletePlayer(deleteConfirm.playerId);
      setSelectedPlayerIds(prev => {
        const next = new Set(prev);
        next.delete(deleteConfirm.playerId!);
        return next;
      });
      refreshPlayers();
      if (profilePlayer?.id === deleteConfirm.playerId) {
        setProfilePlayer(null);
      }
      showToast(`Removed student ${deleteConfirm.playerName || ''}`, 'success');
    } else if (deleteConfirm.type === 'bulk') {
      const deletedCount = academyService.deletePlayersBulk(Array.from(selectedPlayerIds));
      setSelectedPlayerIds(new Set());
      refreshPlayers();
      showToast(`Deleted ${deletedCount} student profile(s)!`, 'success');
    } else if (deleteConfirm.type === 'sport' && deleteConfirm.sportId) {
      const count = academyService.deletePlayersBySport(deleteConfirm.sportId);
      setSelectedPlayerIds(new Set());
      refreshPlayers();
      showToast(`Deleted all ${count} student(s) from ${deleteConfirm.sportName || ''}`, 'info');
    }
    setDeleteConfirm({ isOpen: false, type: 'single' });
  };

  // Profile data for active player modal
  const profileAssessments = useMemo(() => {
    if (!profilePlayer) return [];
    return academyService.getAssessmentsForPlayer(profilePlayer.id);
  }, [profilePlayer]);

  const latestAssessment = useMemo(() => {
    if (profileAssessments.length === 0) return null;
    return profileAssessments[profileAssessments.length - 1];
  }, [profileAssessments]);

  const profileGoals = useMemo(() => {
    return latestAssessment?.nextGoals || [];
  }, [latestAssessment]);

  const currentFormTemplate = SPORT_TEMPLATES[(formData.sport as CoachingSportId) || 'football'] || SPORT_TEMPLATES.football;

  return (
    <div className="space-y-6">
      
      {/* Header & Controls */}
      <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#D4A017] mb-1 tabular-nums">
            Students &amp; Batches &middot; {players.length} Registered Students
          </p>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0D2B52] tracking-tight font-display">
            Student &amp; Player Directory
          </h1>
          <p className="text-xs text-slate-600 font-medium mt-1">
            Manage player details, configure skills to assess (12 basic, 20 standard, or all 40), and track progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsExcelModalOpen(true)}
            className="px-4 min-h-[44px] bg-white hover:bg-slate-50 text-[#0D2B52] border-2 border-[#0D2B52] font-black rounded-xl text-xs uppercase tracking-wider transition flex items-center justify-center space-x-2"
            title="Export complete school management Excel workbook for all enrolled students"
          >
            <FileSpreadsheet size={16} className="text-emerald-700" />
            <span>Export Roster Excel</span>
          </button>

          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="px-4 min-h-[44px] bg-[#0D2B52] hover:bg-[#13294B] text-white font-black rounded-xl text-xs uppercase tracking-wider transition shadow-sm flex items-center justify-center space-x-2"
          >
            <Upload size={16} className="text-[#D4A017]" />
            <span>Upload CSV / Excel</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-5 min-h-[44px] bg-[#D4A017] hover:bg-amber-400 text-[#0D2B52] font-black rounded-xl text-xs uppercase tracking-wider transition shadow-sm flex items-center justify-center"
          >
            <span>+ ADD ATHLETE</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by student, parent, position..."
            className="w-full bg-white border-2 border-[#0D2B52] rounded-xl pl-10 pr-4 min-h-[44px] text-xs font-bold text-[#0D2B52] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D4A017]"
          />
        </div>

        <div>
          <select
            value={sportFilter}
            onChange={e => setSportFilter(e.target.value)}
            aria-label="Filter players by sport"
            className="w-full bg-white border-2 border-[#0D2B52] rounded-xl px-4 min-h-[44px] text-xs font-bold text-[#0D2B52] focus:outline-none"
          >
            <option value="all">All Sports ({Object.keys(SPORT_TEMPLATES).length} Games)</option>
            {Object.values(SPORT_TEMPLATES).map(tmpl => (
              <option key={tmpl.id} value={tmpl.id}>
                {tmpl.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={batchFilter}
            onChange={e => setBatchFilter(e.target.value)}
            aria-label="Filter players by batch"
            className="w-full bg-white border-2 border-[#0D2B52] rounded-xl px-4 min-h-[44px] text-xs font-bold text-[#0D2B52] focus:outline-none"
          >
            <option value="all">All Batches &amp; Groups</option>
            {batches.map(b => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Game-wise Quick Filter Tabs */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none tabular-nums">
        <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 mr-1 shrink-0">
          Game-wise:
        </span>

        <button
          type="button"
          onClick={() => setSportFilter('all')}
          className={`px-3 min-h-[38px] rounded-xl text-xs font-black uppercase tracking-wider whitespace-nowrap transition flex items-center space-x-1.5 shrink-0 border-2 ${
            sportFilter === 'all'
              ? 'bg-[#0D2B52] text-white border-[#0D2B52]'
              : 'bg-white border-slate-200 text-[#0D2B52] hover:border-[#0D2B52]'
          }`}
        >
          <span>All Games ({players.length})</span>
        </button>

        {activeSportsWithCounts.map(({ sport, count, name }) => (
          <button
            key={sport}
            type="button"
            onClick={() => setSportFilter(sport)}
            className={`px-3 min-h-[38px] rounded-xl text-xs font-black uppercase tracking-wider whitespace-nowrap transition flex items-center space-x-1.5 shrink-0 border-2 ${
              sportFilter === sport
                ? 'bg-[#D4A017] text-[#0D2B52] border-[#0D2B52]'
                : 'bg-white border-slate-200 text-[#0D2B52] hover:border-[#0D2B52]'
            }`}
          >
            <span>{name} ({count})</span>
          </button>
        ))}
      </div>

      {/* List Controls: Bulk Operations & Selection */}
      <div className="bg-slate-50 border-2 border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={handleSelectAllFiltered}
            className="flex items-center space-x-1.5 font-black text-[#0D2B52] min-h-[36px] px-2"
          >
            {selectedPlayerIds.size > 0 && selectedPlayerIds.size === filteredPlayers.length ? (
              <CheckSquare size={16} className="text-[#D4A017]" />
            ) : (
              <Square size={16} className="text-slate-400" />
            )}
            <span>
              {selectedPlayerIds.size === filteredPlayers.length && filteredPlayers.length > 0
                ? 'Deselect All'
                : `Select All (${filteredPlayers.length})`}
            </span>
          </button>
          <span className="text-slate-300 font-bold">|</span>
          <span className="text-slate-600 font-medium">
            Showing <strong className="text-[#0D2B52]">{filteredPlayers.length}</strong> of {players.length} registered students
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">

          {sportFilter !== 'all' && (
            <button
              type="button"
              onClick={() => handleDeleteSportBatch(sportFilter as CoachingSportId, SPORT_TEMPLATES[sportFilter as CoachingSportId]?.name || sportFilter)}
              className="px-3 min-h-[36px] bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-[11px] font-black uppercase tracking-wider transition flex items-center space-x-1"
            >
              <Trash2 size={13} />
              <span>Delete {SPORT_TEMPLATES[sportFilter as CoachingSportId]?.name || sportFilter} Batch</span>
            </button>
          )}

          {selectedPlayerIds.size > 0 && (
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => {
                  const selected = players.filter(p => selectedPlayerIds.has(p.id));
                  coachingExcelReportService.exportSchoolManagementExcelReport(selected, undefined, {
                    sportFilter: sportFilter !== 'all' ? sportFilter : undefined,
                    termTitle: `Selected Cohort Report (${selected.length} Students)`
                  });
                  showToast(`Exported ${selected.length} selected students to Excel!`, 'success');
                }}
                className="px-3.5 min-h-[36px] bg-[#0D2B52] hover:bg-[#13294B] text-white rounded-xl text-[11px] font-black uppercase tracking-wider transition flex items-center space-x-1.5"
              >
                <FileSpreadsheet size={14} className="text-[#D4A017]" />
                <span>Export Selected ({selectedPlayerIds.size})</span>
              </button>

              <button
                type="button"
                onClick={handleBulkDelete}
                className="px-4 min-h-[36px] bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-[11px] font-black uppercase tracking-wider transition flex items-center space-x-1.5"
              >
                <Trash2 size={14} />
                <span>Delete Selected ({selectedPlayerIds.size})</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Players Card Grid / Empty State */}
      {players.length === 0 ? (
        <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-10 text-center space-y-3">
          <Users size={36} className="mx-auto text-slate-300" />
          <p className="text-sm sm:text-base font-black text-[#0D2B52]">
            No players yet. Tap + ADD ATHLETE to add your first player.
          </p>
          <p className="text-xs sm:text-sm font-semibold text-slate-600">
            Start in 3 steps: 1. Add Athlete 2. Assess 3. Preview Report
          </p>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-5 min-h-[44px] bg-[#0D2B52] hover:bg-[#13294B] text-white font-black rounded-xl text-xs uppercase tracking-wider inline-flex items-center justify-center transition cursor-pointer"
          >
            + ADD ATHLETE
          </button>
        </div>
      ) : filteredPlayers.length === 0 ? (
        <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-10 text-center space-y-3">
          <Users size={36} className="mx-auto text-slate-300" />
          <p className="text-sm font-black text-[#0D2B52]">No athletes found matching these filters.</p>
          <p className="text-xs text-slate-500">Adjust your search, sport, or batch filter, or add a new athlete.</p>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-5 min-h-[44px] bg-[#0D2B52] hover:bg-[#13294B] text-white font-black rounded-xl text-xs uppercase tracking-wider inline-flex items-center justify-center transition cursor-pointer"
          >
            + ADD ATHLETE
          </button>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredPlayers.map(player => {
          const sportTemplate = SPORT_TEMPLATES[player.sport] || SPORT_TEMPLATES.football;
          const playerAssessments = academyService.getAssessmentsForPlayer(player.id);
          const latest = playerAssessments.length > 0 ? playerAssessments[playerAssessments.length - 1] : null;
          const isSelected = selectedPlayerIds.has(player.id);
          const configuredSkillsCount = player.selectedSkillIds?.length || 12;

          return (
            <div
              key={player.id}
              className={`bg-white border-2 rounded-2xl p-5 shadow-sm transition flex flex-col justify-between space-y-4 relative ${
                isSelected ? 'border-[#D4A017] bg-[#FFF9E6]/30 ring-2 ring-[#D4A017]' : 'border-[#0D2B52]'
              }`}
            >
              <div>
                {/* Top Checkbox & Sport / Level Meta */}
                <div className="flex items-center justify-between mb-3 gap-2">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleToggleSelect(player.id)}
                      className="w-4 h-4 rounded text-[#D4A017] border-2 border-[#0D2B52] focus:ring-0 cursor-pointer accent-[#D4A017]"
                    />
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                      {sportTemplate.name}
                    </span>
                  </label>

                  {latest ? (
                    <span className="text-[11px] font-black text-[#0D2B52] tabular-nums">
                      {latest.developmentLevel} &middot; {latest.overallScore}/100
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold text-slate-400">
                      Pending Baseline
                    </span>
                  )}
                </div>

                {/* Player Name & Role */}
                <div className="flex items-start space-x-3">
                  <div className="w-12 h-12 rounded-xl bg-[#0D2B52] text-[#D4A017] font-black flex items-center justify-center text-base flex-shrink-0">
                    {player.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-black text-[#0D2B52] leading-tight truncate">
                      {player.name}
                    </h3>
                    <p className="text-xs text-slate-600 font-semibold mt-0.5 tabular-nums">
                      {player.position}{player.age > 0 ? ` · ${player.age} yrs` : ''} &middot; {player.gender}
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium mt-0.5 truncate">
                      Batch: <span className="text-[#0D2B52] font-bold">{player.batchOrTeam || 'Individual'}</span>
                    </p>
                  </div>
                </div>

                {/* Skill Plan Summary */}
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] tabular-nums">
                  <span className="text-slate-500 font-semibold">Skill Syllabus:</span>
                  <span className="font-black text-[#0D2B52]">
                    {configuredSkillsCount} Skills ({player.skillPlanPreset === 'master40' ? 'All 40' : player.skillPlanPreset === 'development' ? '20 Standard' : player.skillPlanPreset === 'core' ? '12 Basic' : 'Custom'})
                  </span>
                </div>
              </div>

              {/* Card Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setProfilePlayer(player);
                    setActiveProfileTab('overview');
                  }}
                  className="flex-1 min-h-[44px] bg-slate-100 hover:bg-[#0D2B52] hover:text-white text-[#0D2B52] rounded-xl text-xs font-black uppercase tracking-wider transition text-center min-w-[90px]"
                >
                  Profile
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSkillConfigAthlete(player);
                    setModalMode('profile');
                    setIsSkillConfigOpen(true);
                  }}
                  className="px-3 min-h-[44px] bg-white hover:bg-slate-50 text-[#0D2B52] border border-slate-300 rounded-xl text-xs font-black transition flex items-center space-x-1 tabular-nums"
                  title="Configure skills for this student"
                >
                  <Sliders size={13} />
                  <span>{configuredSkillsCount}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNewAssessment(player.id)}
                  className="px-3.5 min-h-[44px] bg-[#D4A017] hover:bg-amber-400 text-[#0D2B52] rounded-xl text-xs font-black uppercase tracking-wider transition"
                  title="Conduct Assessment"
                >
                  Assess
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenEdit(player)}
                  aria-label={`Edit ${player.name}`}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-500 hover:text-[#0D2B52] hover:bg-slate-100 rounded-xl transition border border-slate-200"
                  title="Edit details"
                >
                  <Edit3 size={15} />
                </button>

                <button
                  type="button"
                  onClick={() => handleDeletePlayer(player.id, player.name)}
                  aria-label={`Delete ${player.name}`}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition border border-slate-200"
                  title="Delete student profile"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {/* Add / Edit Player Modal */}
      {isAddEditOpen && (
        <div className="fixed inset-0 z-[320] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white border-2 border-slate-900 rounded-3xl max-w-3xl w-full p-5 sm:p-7 space-y-5 shadow-2xl animate-slide-up max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b-2 border-slate-100 pb-3">
              <div>
                <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                  {editingPlayer ? `Edit Student Profile (${editingPlayer.name})` : 'Register New Student / Player'}
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  Only name, batch and game are needed. Everything else is optional.
                </p>
              </div>
              <button
                onClick={() => setIsAddEditOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-xl text-slate-400"
              >
                <X size={20} />
              </button>
            </div>

            <StudentPrivacyNotice />

            <form onSubmit={handleSavePlayer} className="space-y-4 text-xs font-bold">
              <button
                type="button"
                onClick={() => setShowOptionalFields(v => !v)}
                className="min-h-[44px] px-4 bg-slate-100 hover:bg-slate-200 text-[#0D2B52] rounded-xl font-extrabold text-xs cursor-pointer"
              >
                {showOptionalFields ? 'Hide optional details' : 'Show optional details (class, age, parent, skills)'}
              </button>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 uppercase tracking-wider mb-1">Student Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name || ''}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter athlete full name"
                    className="w-full min-h-[48px] bg-slate-50 border-2 border-slate-900 rounded-xl px-3.5 py-2.5 text-base font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className={showOptionalFields || editingPlayer ? undefined : 'hidden'}>
                  <label className="block text-slate-700 uppercase tracking-wider mb-1">Class / Grade (optional)</label>
                  <input
                    type="text"
                    value={formData.gradeOrClass || ''}
                    onChange={e => setFormData({ ...formData, gradeOrClass: e.target.value })}
                    placeholder="e.g. Class 8 — age can be estimated from class"
                    className="w-full min-h-[48px] bg-slate-50 border-2 border-slate-900 rounded-xl px-3.5 py-2.5 text-base font-bold text-slate-900"
                  />
                  <p className="text-[11px] text-slate-500 font-medium mt-1">Exact date of birth is not collected.</p>
                </div>

                <div className={showOptionalFields || editingPlayer ? undefined : 'hidden'}>
                  <label className="block text-slate-700 uppercase tracking-wider mb-1">Age (years) &amp; Gender</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      value={formData.age ? formData.age : ''}
                      onChange={e => setFormData({ ...formData, age: Number(e.target.value) || 0 })}
                      placeholder="Age"
                      className="w-full min-h-[48px] bg-slate-50 border-2 border-slate-900 rounded-xl px-3.5 py-2.5 text-base font-bold text-slate-900"
                    />
                    <select
                      value={formData.gender || 'Male'}
                      onChange={e => setFormData({ ...formData, gender: e.target.value as any })}
                      className="w-full min-h-[48px] bg-slate-50 border-2 border-slate-900 rounded-xl px-3.5 py-2.5 text-base font-bold text-slate-900"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  {formData.age ? (() => {
                    const err = validateFitnessMeasurement('age', formData.age);
                    return err ? <p className="text-xs font-bold text-rose-700 mt-1">{err}</p> : null;
                  })() : null}
                </div>

                {/* Sport Selection (All 12 Sports) */}
                <div>
                  <label className="block text-slate-700 uppercase tracking-wider mb-1">Sport / Game *</label>
                  <select
                    value={formData.sport || 'football'}
                    onChange={e => handleSportChangeInForm(e.target.value as CoachingSportId)}
                    className="w-full min-h-[48px] bg-amber-50 border-2 border-slate-900 rounded-xl px-3.5 py-2.5 text-base font-black text-slate-900 focus:outline-none"
                  >
                    {Object.values(SPORT_TEMPLATES).map(tmpl => (
                      <option key={tmpl.id} value={tmpl.id}>
                        {tmpl.name} ({tmpl.skills.length} Skills Available)
                      </option>
                    ))}
                  </select>
                </div>

                <div className={showOptionalFields || editingPlayer ? undefined : 'hidden'}>
                  <label className="block text-slate-700 uppercase tracking-wider mb-1">Playing Role / Position</label>
                  <select
                    value={formData.position || ''}
                    onChange={e => setFormData({ ...formData, position: e.target.value })}
                    className="w-full min-h-[48px] bg-slate-50 border-2 border-slate-900 rounded-xl px-3.5 py-2.5 text-base font-bold text-slate-900"
                  >
                    {currentFormTemplate.positions.map(pos => (
                      <option key={pos.id} value={pos.name}>
                        {pos.name}
                      </option>
                    ))}
                    <option value="All-Rounder">All-Rounder / General</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 uppercase tracking-wider mb-1">Batch / Group *</label>
                  <input
                    type="text"
                    value={formData.batchOrTeam || ''}
                    onChange={e => setFormData({ ...formData, batchOrTeam: e.target.value })}
                    placeholder="e.g. Morning Batch A, Weekend U-12"
                    className="w-full bg-slate-50 border-2 border-slate-900 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                  />
                </div>

                <div className={showOptionalFields || editingPlayer ? undefined : 'hidden'}>
                  <label className="block text-slate-700 uppercase tracking-wider mb-1">Assigned Coach</label>
                  <input
                    type="text"
                    value={formData.coachName || ''}
                    onChange={e => setFormData({ ...formData, coachName: e.target.value })}
                    placeholder="Coach Name"
                    className="w-full bg-slate-50 border-2 border-slate-900 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                  />
                </div>

                <div className={showOptionalFields || editingPlayer ? undefined : 'hidden'}>
                  <label className="block text-slate-700 uppercase tracking-wider mb-1">Dominant Foot / Hand</label>
                  <select
                    value={formData.dominantSide || 'Right Foot / Right Hand'}
                    onChange={e => setFormData({ ...formData, dominantSide: e.target.value })}
                    className="w-full bg-slate-50 border-2 border-slate-900 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                  >
                    <option value="Right Foot / Right Hand">Right Foot / Right Hand</option>
                    <option value="Left Foot / Left Hand">Left Foot / Left Hand</option>
                    <option value="Ambidextrous / Both">Ambidextrous / Both</option>
                  </select>
                </div>

                <div className={showOptionalFields || editingPlayer ? undefined : 'hidden'}>
                  <label className="block text-slate-700 uppercase tracking-wider mb-1">Parent / Guardian Name (Optional)</label>
                  <input
                    type="text"
                    value={formData.parentName || ''}
                    onChange={e => setFormData({ ...formData, parentName: e.target.value })}
                    placeholder="Parent Name"
                    className="w-full bg-slate-50 border-2 border-slate-900 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                  />
                </div>

                <div className={showOptionalFields || editingPlayer ? undefined : 'hidden'}>
                  <label className="block text-slate-700 uppercase tracking-wider mb-1">Parent Contact / Phone (Optional — only if needed)</label>
                  <input
                    type="text"
                    value={formData.parentContact || ''}
                    onChange={e => setFormData({ ...formData, parentContact: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full bg-slate-50 border-2 border-slate-900 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                  />
                </div>
              </div>

              {/* SKILL LEVEL SELECTOR (Direct on the Form) */}
              <div className={`bg-[#0D2B52] text-white p-4 rounded-2xl border-2 border-[#D4A017] space-y-2.5 ${showOptionalFields || editingPlayer ? '' : 'hidden'}`}>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-[#D4A017]">
                    Skill Syllabus for {formData.name || 'this Student'}
                  </span>
                  <span className="text-xs font-black text-white tabular-nums">
                    {formData.selectedSkillIds?.length || 12} Skills Active
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'core', label: 'Basic Skills (12)', desc: 'Fundamental essentials' },
                    { id: 'development', label: 'Standard (20)', desc: 'Core + Development' },
                    { id: 'master40', label: 'All Skills (40)', desc: 'Full game mastery' },
                    { id: 'positional', label: 'Role Specific', desc: `Focus on ${formData.position}` }
                  ].map(p => {
                    const isSelected = formData.skillPlanPreset === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handlePresetChangeInForm(p.id as SkillPresetType)}
                        className={`p-2.5 rounded-xl text-left transition border ${
                          isSelected
                            ? 'bg-[#D4A017] text-[#0D2B52] border-[#D4A017] font-black'
                            : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
                        }`}
                      >
                        <p className="text-[11px] font-black">{p.label}</p>
                        <p className={`text-[9px] ${isSelected ? 'text-[#0D2B52] font-bold' : 'text-slate-300'}`}>{p.desc}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <p className="text-[10px] text-slate-300">
                    Want to hand-pick specific skills?
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenCustomSkillsFromForm}
                    className="px-3 min-h-[36px] bg-white/10 hover:bg-white/20 text-[#D4A017] border border-[#D4A017]/50 rounded-lg text-xs font-bold transition flex items-center space-x-1"
                  >
                    <Sliders size={12} />
                    <span>Customize Skill List</span>
                  </button>
                </div>
              </div>

              <div className={showOptionalFields || editingPlayer ? undefined : 'hidden'}>
                <label className="block text-[#0D2B52] uppercase tracking-wider mb-1">Student&apos;s Goals (Optional)</label>
                <textarea
                  rows={2}
                  value={formData.playerGoals || ''}
                  onChange={e => setFormData({ ...formData, playerGoals: e.target.value })}
                  placeholder="e.g. Master weak-foot passing and improve match stamina..."
                  className="w-full bg-slate-50 border-2 border-[#0D2B52] rounded-xl p-2.5 text-xs font-medium text-[#0D2B52]"
                />
              </div>

              <div className={showOptionalFields || editingPlayer ? undefined : 'hidden'}>
                <label className="block text-[#0D2B52] uppercase tracking-wider mb-1">Health &amp; Injury Notes (Optional)</label>
                <input
                  type="text"
                  value={formData.medicalNotes || ''}
                  onChange={e => setFormData({ ...formData, medicalNotes: e.target.value })}
                  placeholder="e.g. Cleared for all activities"
                  className="w-full bg-slate-50 border-2 border-[#0D2B52] rounded-xl px-3 min-h-[44px] text-xs font-medium text-[#0D2B52]"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    if (!editingPlayer) clearToolDraft('academy_new_player');
                    setIsAddEditOpen(false);
                  }}
                  className="px-5 min-h-[44px] bg-slate-100 hover:bg-slate-200 text-[#0D2B52] rounded-xl uppercase tracking-wider font-black text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 min-h-[44px] bg-[#0D2B52] hover:bg-[#13294B] text-white rounded-xl uppercase tracking-wider font-black text-xs shadow-sm"
                >
                  Save Student Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Profile Modal with 6 Tabs */}
      {profilePlayer && (
        <div className="fixed inset-0 z-[310] bg-[#0D2B52]/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white border-2 border-[#0D2B52] rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Profile Modal Top Header */}
            <div className="bg-[#0D2B52] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 flex-shrink-0 border-b-2 border-[#D4A017]">
              <div className="flex items-center space-x-4">
                <div className="w-14 h-14 rounded-xl bg-[#D4A017] text-[#0D2B52] font-black text-2xl flex items-center justify-center">
                  {profilePlayer.name.charAt(0)}
                </div>
                <div>
                  <p className="text-[11px] font-black uppercase tracking-wider text-[#D4A017]">
                    {profilePlayer.sport}
                  </p>
                  <h2 className="text-xl font-black text-white">{profilePlayer.name}</h2>
                  <p className="text-xs text-slate-300 font-medium mt-0.5">
                    {profilePlayer.position} • {profilePlayer.age} Years • Batch: {profilePlayer.batchOrTeam || 'Individual'}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => handleDeletePlayer(profilePlayer.id, profilePlayer.name)}
                  className="px-3.5 py-2 bg-red-600/90 hover:bg-red-600 text-white font-black rounded-xl text-xs uppercase tracking-wider flex items-center space-x-1.5 transition shadow"
                  title="Delete this student profile"
                >
                  <Trash2 size={14} />
                  <span>Delete Profile</span>
                </button>
                <button
                  onClick={() => onNewAssessment(profilePlayer.id)}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider shadow-md"
                >
                  + Conduct Assessment
                </button>
                <button
                  onClick={() => setProfilePlayer(null)}
                  className="p-2 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* 6 Tabs Navigation Bar */}
            <div className="bg-slate-100 border-b-2 border-slate-200 px-6 flex items-center space-x-2 overflow-x-auto flex-shrink-0">
              {(['overview', 'assessments', 'skills', 'training', 'progress', 'reports'] as const).map(tabKey => (
                <button
                  key={tabKey}
                  onClick={() => setActiveProfileTab(tabKey)}
                  className={`py-3 px-4 text-xs font-black uppercase tracking-wider border-b-2 transition whitespace-nowrap ${
                    activeProfileTab === tabKey
                      ? 'border-slate-900 text-slate-900 bg-white rounded-t-xl'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {tabKey}
                </button>
              ))}
            </div>

            {/* Modal Body Tab Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Tab 1: Overview */}
              {activeProfileTab === 'overview' && (
                <div className="space-y-6 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                      <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Basic Profile</span>
                      <p className="font-bold text-slate-900">{profilePlayer.gradeOrClass || 'Class not recorded'}</p>
                      <p className="text-slate-600 font-medium">Age: {profilePlayer.age} • {profilePlayer.gender}</p>
                      <p className="text-slate-600 font-medium">Joined: {profilePlayer.joiningDate}</p>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                      <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Athletic Setup</span>
                      <p className="font-bold text-slate-900">Sport: {profilePlayer.sport.toUpperCase()}</p>
                      <p className="text-slate-600 font-medium">Role: {profilePlayer.position}</p>
                      <p className="text-slate-600 font-medium">Side: {profilePlayer.dominantSide}</p>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                      <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Parent Contacts</span>
                      <p className="font-bold text-slate-900">{profilePlayer.parentName || 'Parent / Guardian'}</p>
                      <p className="text-slate-600 font-medium">{profilePlayer.parentContact || 'No contact provided'}</p>
                      <p className="text-slate-500 text-[11px]">Coach: {profilePlayer.coachName}</p>
                    </div>
                  </div>

                  {profilePlayer.playerGoals && (
                    <div className="p-4 bg-blue-50/70 border-2 border-blue-900/20 rounded-2xl">
                      <h4 className="font-black uppercase tracking-wider text-blue-950 mb-1">Student's Goals</h4>
                      <p className="text-slate-700 font-medium">{profilePlayer.playerGoals}</p>
                    </div>
                  )}

                  {profilePlayer.medicalNotes && (
                    <div className="p-4 bg-amber-50/70 border-2 border-amber-900/20 rounded-2xl">
                      <h4 className="font-black uppercase tracking-wider text-amber-950 mb-1">Health Notes</h4>
                      <p className="text-slate-700 font-medium">{profilePlayer.medicalNotes}</p>
                    </div>
                  )}

                  <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                    <button
                      onClick={() => handleDeletePlayer(profilePlayer.id, profilePlayer.name)}
                      className="px-4 py-2 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-xl text-xs font-black uppercase tracking-wider transition"
                    >
                      Delete Profile
                    </button>
                    <button
                      onClick={() => {
                        handleOpenEdit(profilePlayer);
                        setProfilePlayer(null);
                      }}
                      className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-wider transition"
                    >
                      Edit Profile
                    </button>
                  </div>
                </div>
              )}

              {/* Tab 2: Assessments History */}
              {activeProfileTab === 'assessments' && (
                <div className="space-y-4">
                  {profileAssessments.length === 0 ? (
                    <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-200">
                      <p className="text-sm font-bold text-slate-600">No assessments logged yet for {profilePlayer.name}.</p>
                      <button
                        onClick={() => onNewAssessment(profilePlayer.id)}
                        className="mt-3 px-4 py-2 bg-amber-500 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider"
                      >
                        + Conduct Assessment Now
                      </button>
                    </div>
                  ) : (
                    profileAssessments.map(record => {
                      const levelStyle = getDevelopmentLevelColor(record.developmentLevel);
                      return (
                        <div
                          key={record.id}
                          className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="w-12 h-12 rounded-xl bg-slate-900 text-amber-400 font-black flex items-center justify-center text-base">
                              {record.overallScore}
                            </div>
                            <div>
                              <div className="flex items-center space-x-2">
                                <h4 className="text-sm font-black text-slate-900">{record.assessmentType}</h4>
                                <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase border ${levelStyle.bg} ${levelStyle.text} ${levelStyle.border}`}>
                                  {record.developmentLevel}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 font-medium">
                                Date: {record.assessmentDate} • Evaluated by {record.coachName}
                              </p>
                            </div>
                          </div>

                          <button
                            onClick={() => onViewReport(profilePlayer, record)}
                            className="px-4 py-2 bg-white border-2 border-slate-900 hover:bg-slate-900 hover:text-white rounded-xl text-xs font-black uppercase tracking-wider transition"
                          >
                            View Parent Report
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* Tab 3: Skills Breakdown */}
              {activeProfileTab === 'skills' && (
                <div className="space-y-4">
                  {/* Skill Plan Configuration Header */}
                  <div className="bg-slate-900 text-white p-4 rounded-2xl border border-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="px-2 py-0.5 bg-amber-400 text-slate-950 rounded text-[10px] font-black uppercase tracking-wider">
                          {profilePlayer.skillPlanPreset === 'master40' ? '🏆 All 40 Skills' :
                           profilePlayer.skillPlanPreset === 'development' ? '🎯 20 Standard Skills' :
                           profilePlayer.skillPlanPreset === 'core' ? '⚡ 12 Basic Skills' : '✏️ Custom Skills'}
                        </span>
                        <span className="text-xs text-slate-300 font-bold">
                          {profilePlayer.selectedSkillIds?.length || 12} Skills Active
                        </span>
                      </div>
                      <h4 className="text-sm font-black mt-1">
                        Active Skills List for {profilePlayer.name}
                      </h4>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSkillConfigAthlete(profilePlayer);
                        setModalMode('profile');
                        setIsSkillConfigOpen(true);
                      }}
                      className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider transition shadow flex items-center space-x-1.5 self-start sm:self-center active:scale-95"
                    >
                      <Sliders size={14} />
                      <span>Choose Skills to Assess</span>
                    </button>
                  </div>

                  {latestAssessment ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
                          Latest Skill Ratings ({latestAssessment.assessmentType})
                        </h4>
                        <span className="text-xs font-black text-slate-900">
                          Overall Score: {latestAssessment.overallScore}/100
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {Object.entries(latestAssessment.skillRatings).map(([sId, rating]) => {
                          const scale = COACHING_SCALE_LABELS[rating] || COACHING_SCALE_LABELS[3];
                          const tmpl = SPORT_TEMPLATES[profilePlayer.sport] || SPORT_TEMPLATES.football;
                          const skillObj = tmpl.skills.find(s => s.id === sId);
                          return (
                            <div key={sId} className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                              <div>
                                <div className="flex items-center space-x-1.5">
                                  <span className="text-[9px] font-black uppercase px-1.5 py-0.2 bg-slate-200 text-slate-800 rounded">
                                    {skillObj?.category === 'gameBehaviour' ? 'conduct' : skillObj?.category || 'skill'}
                                  </span>
                                  <p className="text-xs font-bold text-slate-900">{skillObj?.name || sId}</p>
                                </div>
                                <p className="text-[10px] font-medium mt-0.5" style={{ color: scale.color }}>
                                  {scale.title}
                                </p>
                              </div>
                              <span className="w-8 h-8 rounded-lg bg-slate-900 text-white font-black text-xs flex items-center justify-center">
                                {rating}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                      <p className="text-xs text-slate-500 font-bold">No evaluation logged yet.</p>
                      <button
                        onClick={() => onNewAssessment(profilePlayer.id)}
                        className="px-4 py-2 bg-amber-500 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider"
                      >
                        + Conduct Assessment Now
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 4: Training & Goals */}
              {activeProfileTab === 'training' && (
                <div className="space-y-4">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
                    Active Development Goals
                  </h4>
                  {profileGoals.length === 0 ? (
                    <p className="text-xs text-slate-400 italic bg-slate-50 p-4 rounded-xl">No active training goals set.</p>
                  ) : (
                    <div className="space-y-2">
                      {profileGoals.map((g, idx) => (
                        <div key={g.id || idx} className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                          <div className="flex items-center justify-between mb-1">
                            <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded text-[10px] font-black uppercase">
                              {g.skill}
                            </span>
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              {g.status}
                            </span>
                          </div>
                          <p className="text-xs font-black text-slate-900">{g.goal}</p>
                          <p className="text-[11px] text-slate-600 font-medium">Target: {g.target}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 5: Progress */}
              {activeProfileTab === 'progress' && (
                <div className="space-y-4">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
                    Score Progress Over Time
                  </h4>
                  {profileAssessments.length >= 1 ? (
                    <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                        <span>Cycle</span>
                        <span>Development Score</span>
                      </div>
                      <div className="space-y-2">
                        {profileAssessments.map(a => (
                          <div key={a.id} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-black text-slate-900">{a.assessmentType} ({a.assessmentDate})</span>
                              <span className="font-black text-blue-600">{a.overallScore} / 100</span>
                            </div>
                            <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                              <div 
                                className="bg-blue-600 h-3 rounded-full transition-all"
                                style={{ width: `${a.overallScore}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">Need at least 1 assessment to show progress chart.</p>
                  )}
                </div>
              )}

              {/* Tab 6: Reports */}
              {activeProfileTab === 'reports' && (
                <div className="space-y-4">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
                    Parent Report
                  </h4>
                  {latestAssessment ? (
                    <div className="p-5 bg-[#FFF9E6] border-2 border-[#D4A017] rounded-2xl flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-black text-[#0D2B52]">Merit Assessment Report Ready</p>
                        <p className="text-xs text-slate-600 font-medium tabular-nums">
                          Latest: {latestAssessment.assessmentType} ({latestAssessment.assessmentDate})
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onViewReport(profilePlayer, latestAssessment)}
                        className="px-5 min-h-[44px] bg-[#0D2B52] hover:bg-[#13294B] text-[#D4A017] font-black rounded-xl text-xs uppercase tracking-wider transition"
                      >
                        Open Parent Report
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">No report available yet. Run an assessment first.</p>
                  )}
                </div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* Student Import Modal */}
      <StudentImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportComplete={refreshPlayers}
      />

      {/* Skill Selection Configuration Modal */}
      {isSkillConfigOpen && (
        <SkillSelectionModal
          isOpen={isSkillConfigOpen}
          onClose={() => {
            setIsSkillConfigOpen(false);
            setSkillConfigAthlete(null);
          }}
          sport={modalMode === 'form' ? ((formData.sport as CoachingSportId) || 'football') : (skillConfigAthlete?.sport || 'football')}
          position={modalMode === 'form' ? formData.position : skillConfigAthlete?.position}
          athlete={modalMode === 'form' ? null : skillConfigAthlete}
          initialSelectedSkillIds={modalMode === 'form' ? formData.selectedSkillIds : skillConfigAthlete?.selectedSkillIds}
          initialPreset={modalMode === 'form' ? formData.skillPlanPreset : (skillConfigAthlete?.skillPlanPreset || 'custom')}
          allowSaveToProfile={modalMode === 'profile'}
          onApply={(newSkillIds, preset) => {
            if (modalMode === 'form') {
              setFormData(prev => ({
                ...prev,
                selectedSkillIds: newSkillIds,
                skillPlanPreset: preset
              }));
              showToast(`Applied ${newSkillIds.length} skills to student form!`, 'success');
            } else if (skillConfigAthlete) {
              const updated: PlayerProfileData = {
                ...skillConfigAthlete,
                selectedSkillIds: newSkillIds,
                skillPlanPreset: preset
              };
              academyService.savePlayer(updated);
              refreshPlayers();
              if (profilePlayer?.id === updated.id) {
                setProfilePlayer(updated);
              }
              showToast(`Configured ${newSkillIds.length} skills for ${updated.name}!`, 'success');
            }
          }}
          title={modalMode === 'form' ? 'Choose Skills for this Student' : `Configure Skills for ${skillConfigAthlete?.name}`}
        />
      )}

      {/* In-App Deletion Confirmation Modal (Safe for Iframes & Sandboxes) */}
      {deleteConfirm.isOpen && (
        <div className="fixed inset-0 z-[400] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white border-4 border-slate-900 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-start space-x-3 text-rose-600">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 border-2 border-rose-300 flex items-center justify-center shrink-0">
                <Trash2 size={24} className="text-rose-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-black uppercase tracking-tight text-slate-900">
                  {deleteConfirm.type === 'bulk' ? `Delete ${deleteConfirm.count || selectedPlayerIds.size} Selected Students?` :
                   deleteConfirm.type === 'sport' ? `Delete ${deleteConfirm.sportName} Batch?` :
                   `Delete ${deleteConfirm.playerName || 'Student'}?`}
                </h3>
                <p className="text-xs text-slate-500 font-medium">Permanent removal from academy workspace</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              {deleteConfirm.type === 'bulk'
                ? `Are you sure you want to permanently delete ${deleteConfirm.count || selectedPlayerIds.size} selected student profiles?`
                : deleteConfirm.type === 'sport'
                ? `Are you sure you want to delete all ${deleteConfirm.count} student(s) enrolled in ${deleteConfirm.sportName}?`
                : `Are you sure you want to remove ${deleteConfirm.playerName} from the coaching roster?`}
            </p>

            <div className="flex items-center justify-end space-x-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteConfirm({ isOpen: false, type: 'single' })}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase tracking-wider transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteDelete}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-black rounded-xl text-xs uppercase tracking-wider shadow-md transition active:scale-95 flex items-center space-x-1.5"
              >
                <Trash2 size={14} />
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* School Management Excel Report Modal */}
      <SchoolManagementExcelModal
        isOpen={isExcelModalOpen}
        onClose={() => setIsExcelModalOpen(false)}
        players={players}
        initialSportFilter={sportFilter}
      />

    </div>
  );
};
