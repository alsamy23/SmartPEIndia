import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Users,
  Calendar,
  MapPin,
  Edit3,
  Trash2,
  X
} from 'lucide-react';
import {
  academyService,
  ACADEMY_DATA_UPDATED_EVENT,
  BatchTeamGroup,
  PlayerProfileData,
  CoachingSportId,
  SPORT_TEMPLATES
} from '../../services/academyService';
import { showToast, toast } from '../../services/toast';

interface BatchManagementProps {
  onNewAssessment: (playerId: string) => void;
  onNavigateTab: (subTab: string) => void;
}

export const BatchManagement: React.FC<BatchManagementProps> = ({
  onNewAssessment
}) => {
  const [batches, setBatches] = useState<BatchTeamGroup[]>(() => academyService.getBatches());
  const [players, setPlayers] = useState<PlayerProfileData[]>(() => academyService.getPlayers());

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<BatchTeamGroup | null>(null);

  const [formData, setFormData] = useState<Partial<BatchTeamGroup>>({
    name: '',
    sport: 'football',
    ageGroup: 'U-12',
    coachName: '',
    trainingSchedule: '',
    location: '',
    playerIds: []
  });

  const refreshData = useCallback(() => {
    setBatches(academyService.getBatches());
    setPlayers(academyService.getPlayers());
  }, []);

  useEffect(() => {
    window.addEventListener(ACADEMY_DATA_UPDATED_EVENT, refreshData);
    return () => window.removeEventListener(ACADEMY_DATA_UPDATED_EVENT, refreshData);
  }, [refreshData]);

  const handleOpenAdd = () => {
    setEditingBatch(null);
    setFormData({
      name: '',
      sport: 'football',
      ageGroup: 'U-12',
      coachName: '',
      trainingSchedule: '',
      location: '',
      playerIds: []
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (batch: BatchTeamGroup) => {
    setEditingBatch(batch);
    setFormData({ ...batch });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) {
      showToast('Please enter batch name', 'error');
      return;
    }

    const record: BatchTeamGroup = {
      id: editingBatch ? editingBatch.id : `batch-${Date.now()}`,
      name: formData.name || 'Unnamed Batch',
      sport: (formData.sport as CoachingSportId) || 'football',
      ageGroup: formData.ageGroup || 'U-12',
      coachName: formData.coachName || 'Coach',
      trainingSchedule: formData.trainingSchedule || '',
      location: formData.location || '',
      playerIds: formData.playerIds || [],
      createdAt: editingBatch ? editingBatch.createdAt : new Date().toISOString()
    };

    academyService.saveBatch(record);
    refreshData();
    setIsModalOpen(false);
    showToast(`Batch ${record.name} saved!`, 'success');
  };

  const handleDelete = (id: string, name: string) => {
    toast.confirm(`Delete batch "${name}"?`, () => {
      academyService.deleteBatch(id);
      refreshData();
      showToast('Batch removed', 'success');
    });
  };

  const togglePlayerInBatch = (playerId: string) => {
    const current = formData.playerIds || [];
    if (current.includes(playerId)) {
      setFormData({ ...formData, playerIds: current.filter(id => id !== playerId) });
    } else {
      setFormData({ ...formData, playerIds: [...current, playerId] });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#D4A017] mb-1 tabular-nums">
            Batches &amp; Training Squads &middot; {batches.length} Active Batches
          </p>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0D2B52] tracking-tight font-display">
            Batches &amp; Groups Management
          </h1>
          <p className="text-xs text-slate-600 font-medium mt-1">
            Group students by game, age bracket, and training schedule for fast squad assessments.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="px-5 min-h-[44px] bg-[#D4A017] hover:bg-amber-400 text-[#0D2B52] font-black rounded-xl text-xs uppercase tracking-wider transition shadow-sm flex items-center justify-center space-x-2"
        >
          <Plus size={16} />
          <span>Create New Batch</span>
        </button>
      </div>

      {/* Batches Grid */}
      {batches.length === 0 ? (
        <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-10 text-center space-y-3">
          <Users size={36} className="mx-auto text-slate-300" />
          <h3 className="text-base font-black text-[#0D2B52]">No training batches created yet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Create age-group batches to assign coaches, schedules, and run quick checks.
          </p>
          <p className="text-xs sm:text-sm font-semibold text-slate-700">
            Start in 3 steps: 1. Create a batch 2. Add players 3. Record fitness &amp; skills
          </p>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-5 min-h-[44px] bg-[#0D2B52] text-white font-black rounded-xl text-xs uppercase tracking-wider inline-flex items-center gap-2"
          >
            <Plus size={15} />
            <span>Create First Batch</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {batches.map(batch => {
            const sportTemplate = SPORT_TEMPLATES[batch.sport] || SPORT_TEMPLATES.football;
            const assignedPlayers = players.filter(p => batch.playerIds.includes(p.id) || p.batchOrTeam === batch.name);

            return (
              <div
                key={batch.id}
                className="bg-white border-2 border-[#0D2B52] rounded-2xl p-6 shadow-sm space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider">
                    <span className="text-slate-600">{sportTemplate.name}</span>
                    <span className="px-2 py-0.5 bg-[#FFF9E6] text-[#0D2B52] rounded border border-[#D4A017]">
                      {batch.ageGroup}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-black text-[#0D2B52] leading-tight">
                      {batch.name}
                    </h3>
                    <p className="text-xs text-slate-600 font-semibold mt-0.5">
                      Coach: {batch.coachName}
                    </p>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs text-slate-600">
                    {batch.trainingSchedule && (
                      <div className="flex items-center space-x-2">
                        <Calendar size={14} className="text-[#0D2B52] shrink-0" />
                        <span className="font-medium">{batch.trainingSchedule}</span>
                      </div>
                    )}
                    {batch.location && (
                      <div className="flex items-center space-x-2">
                        <MapPin size={14} className="text-[#0D2B52] shrink-0" />
                        <span className="font-medium">{batch.location}</span>
                      </div>
                    )}
                    <div className="flex items-center space-x-2 tabular-nums">
                      <Users size={14} className="text-[#0D2B52] shrink-0" />
                      <span className="font-bold text-[#0D2B52]">{assignedPlayers.length} Enrolled Students</span>
                    </div>
                  </div>

                  {/* Enrolled Students Mini List */}
                  {assignedPlayers.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">Roster</p>
                      <p className="text-xs font-medium text-slate-700 leading-relaxed">
                        {assignedPlayers.slice(0, 6).map(p => p.name).join(' · ')}
                        {assignedPlayers.length > 6 ? ` · +${assignedPlayers.length - 6} more` : ''}
                      </p>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (assignedPlayers.length > 0) {
                        onNewAssessment(assignedPlayers[0].id);
                      } else {
                        showToast('No students in this batch yet', 'warning');
                      }
                    }}
                    className="flex-1 min-h-[44px] bg-[#0D2B52] hover:bg-[#13294B] text-white rounded-xl text-xs font-black uppercase tracking-wider transition text-center"
                  >
                    Assess Batch
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenEdit(batch)}
                    aria-label={`Edit ${batch.name}`}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-500 hover:text-[#0D2B52] hover:bg-slate-100 rounded-xl transition border border-slate-200"
                  >
                    <Edit3 size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(batch.id, batch.name)}
                    aria-label={`Delete ${batch.name}`}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition border border-rose-200"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Batch Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[320] bg-[#0D2B52]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border-2 border-[#0D2B52] rounded-2xl max-w-lg w-full p-6 sm:p-8 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h2 className="text-xl font-black text-[#0D2B52] uppercase tracking-tight">
                {editingBatch ? 'Edit Batch' : 'Create New Batch'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close modal"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center hover:bg-slate-100 rounded-xl text-slate-500"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs font-bold">
              <div>
                <label className="block text-[#0D2B52] uppercase tracking-wider mb-1">Batch Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name || ''}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Morning Batch A (U-12)"
                  className="w-full bg-slate-50 border-2 border-[#0D2B52] rounded-xl px-3.5 min-h-[48px] text-base font-bold text-[#0D2B52] focus:outline-none focus:ring-2 focus:ring-[#D4A017]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#0D2B52] uppercase tracking-wider mb-1">Sport / Game</label>
                  <select
                    value={formData.sport || 'football'}
                    onChange={e => setFormData({ ...formData, sport: e.target.value as CoachingSportId })}
                    className="w-full bg-slate-50 border-2 border-[#0D2B52] rounded-xl px-3.5 min-h-[48px] text-base font-bold text-[#0D2B52]"
                  >
                    {Object.values(SPORT_TEMPLATES).map(tmpl => (
                      <option key={tmpl.id} value={tmpl.id}>
                        {tmpl.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[#0D2B52] uppercase tracking-wider mb-1">Age Group</label>
                  <input
                    type="text"
                    value={formData.ageGroup || 'U-12'}
                    onChange={e => setFormData({ ...formData, ageGroup: e.target.value })}
                    placeholder="e.g. U-10, U-12, U-14, Senior"
                    className="w-full bg-slate-50 border-2 border-[#0D2B52] rounded-xl px-3.5 min-h-[48px] text-base font-bold text-[#0D2B52]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#0D2B52] uppercase tracking-wider mb-1">Coach Name</label>
                <input
                  type="text"
                  value={formData.coachName || ''}
                  onChange={e => setFormData({ ...formData, coachName: e.target.value })}
                  placeholder="Coach Name"
                  className="w-full bg-slate-50 border-2 border-[#0D2B52] rounded-xl px-3.5 min-h-[48px] text-base font-bold text-[#0D2B52]"
                />
              </div>

              <div>
                <label className="block text-[#0D2B52] uppercase tracking-wider mb-1">Training Timing &amp; Days</label>
                <input
                  type="text"
                  value={formData.trainingSchedule || ''}
                  onChange={e => setFormData({ ...formData, trainingSchedule: e.target.value })}
                  placeholder="e.g. Mon, Wed, Fri 4:30 PM - 6:00 PM"
                  className="w-full bg-slate-50 border-2 border-[#0D2B52] rounded-xl px-3.5 min-h-[48px] text-base font-bold text-[#0D2B52]"
                />
              </div>

              <div>
                <label className="block text-[#0D2B52] uppercase tracking-wider mb-1">Training Ground / Venue</label>
                <input
                  type="text"
                  value={formData.location || ''}
                  onChange={e => setFormData({ ...formData, location: e.target.value })}
                  placeholder="e.g. Ground 1 / Court 2"
                  className="w-full bg-slate-50 border-2 border-[#0D2B52] rounded-xl px-3.5 min-h-[48px] text-base font-bold text-[#0D2B52]"
                />
              </div>

              {/* Player Multi-Select */}
              <div>
                <label className="block text-[#0D2B52] uppercase tracking-wider mb-1.5">
                  Select Students for this Batch
                </label>
                <div className="max-h-44 overflow-y-auto bg-slate-50 border border-slate-300 rounded-xl p-2 space-y-1">
                  {players.length === 0 ? (
                    <p className="px-3 py-4 text-center text-xs font-medium text-slate-500">
                      No athletes added yet. You can add players later.
                    </p>
                  ) : (
                    players.map(p => {
                      const isSelected = (formData.playerIds || []).includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => togglePlayerInBatch(p.id)}
                          className={`w-full px-3 min-h-[40px] rounded-lg text-left flex items-center justify-between text-xs transition ${
                            isSelected ? 'bg-[#D4A017] text-[#0D2B52] font-black' : 'hover:bg-slate-200 text-slate-800'
                          }`}
                        >
                          <span>{p.name} ({p.sport.toUpperCase()} &middot; {p.position})</span>
                          <span className="text-[10px] uppercase font-black">{isSelected ? 'Selected' : '+ Add'}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 min-h-[44px] bg-slate-100 text-[#0D2B52] rounded-xl text-xs uppercase tracking-wider font-black"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 min-h-[44px] bg-[#0D2B52] hover:bg-[#13294B] text-white rounded-xl text-xs uppercase tracking-wider font-black shadow-sm"
                >
                  Save Batch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

