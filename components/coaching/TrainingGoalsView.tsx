import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Target } from 'lucide-react';
import {
  academyService,
  ACADEMY_DATA_UPDATED_EVENT,
  PlayerProfileData,
  PlayerAssessmentRecord,
  TrainingGoal
} from '../../services/academyService';
import { showToast } from '../../services/toast';

interface TrainingGoalsViewProps {
  onStartAssessment?: () => void;
}

export const TrainingGoalsView: React.FC<TrainingGoalsViewProps> = ({ onStartAssessment }) => {
  const [players, setPlayers] = useState<PlayerProfileData[]>(() => academyService.getPlayers());
  const [assessments, setAssessments] = useState<PlayerAssessmentRecord[]>(() => academyService.getAssessments());

  const [selectedPlayerFilter, setSelectedPlayerFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const refreshData = useCallback(() => {
    setPlayers(academyService.getPlayers());
    setAssessments(academyService.getAssessments());
  }, []);

  useEffect(() => {
    window.addEventListener(ACADEMY_DATA_UPDATED_EVENT, refreshData);
    return () => window.removeEventListener(ACADEMY_DATA_UPDATED_EVENT, refreshData);
  }, [refreshData]);

  // Index latest assessment per player cleanly from reactive state
  const latestByPlayerId = useMemo(() => {
    const map = new Map<string, PlayerAssessmentRecord>();
    const sorted = [...assessments].sort(
      (a, b) => new Date(a.assessmentDate).getTime() - new Date(b.assessmentDate).getTime()
    );
    sorted.forEach(a => map.set(a.playerId, a));
    return map;
  }, [assessments]);

  // Collect all goals from latest assessments
  const allGoalsWithPlayer = useMemo(() => {
    const list: { player: PlayerProfileData; goal: TrainingGoal; assessmentId: string }[] = [];
    players.forEach(p => {
      const latest = latestByPlayerId.get(p.id);
      if (latest && latest.nextGoals) {
        latest.nextGoals.forEach(g => {
          list.push({ player: p, goal: g, assessmentId: latest.id });
        });
      }
    });
    return list;
  }, [players, latestByPlayerId]);

  const filteredGoals = useMemo(() => {
    return allGoalsWithPlayer.filter(item => {
      const matchPlayer = selectedPlayerFilter === 'all' || item.player.id === selectedPlayerFilter;
      const matchStatus = statusFilter === 'all' || item.goal.status === statusFilter;
      return matchPlayer && matchStatus;
    });
  }, [allGoalsWithPlayer, selectedPlayerFilter, statusFilter]);

  const handleToggleStatus = (assessmentId: string, goalId: string) => {
    const all = academyService.getAssessments();
    const assess = all.find(a => a.id === assessmentId);
    if (assess && assess.nextGoals) {
      const target = assess.nextGoals.find(g => g.id === goalId);
      if (target) {
        const nextStatus: TrainingGoal['status'] =
          target.status === 'Not Started'
            ? 'In Progress'
            : target.status === 'In Progress'
            ? 'Achieved'
            : 'In Progress';
        const updatedRecord: PlayerAssessmentRecord = {
          ...assess,
          nextGoals: assess.nextGoals.map(g =>
            g.id === goalId ? { ...g, status: nextStatus } : g
          )
        };
        academyService.saveAssessment(updatedRecord);
        refreshData();
        showToast(`Goal status updated to ${nextStatus}`, 'success');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#D4A017] mb-1">
            Target Milestones &bull; 3-Month Development Focus
          </p>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0D2B52] tracking-tight font-display">
            Training Goals &amp; Action Plans
          </h1>
          <p className="text-xs text-slate-600 font-medium mt-1">
            Link identified assessment priorities to measurable milestones and track completion status.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          <select
            value={selectedPlayerFilter}
            onChange={e => setSelectedPlayerFilter(e.target.value)}
            aria-label="Filter goals by athlete"
            className="bg-slate-50 border-2 border-[#0D2B52] rounded-xl px-3 min-h-[44px] text-xs font-bold text-[#0D2B52] focus:outline-none"
          >
            <option value="all">All Athletes</option>
            {players.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            aria-label="Filter goals by status"
            className="bg-slate-50 border-2 border-[#0D2B52] rounded-xl px-3 min-h-[44px] text-xs font-bold text-[#0D2B52] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="In Progress">In Progress</option>
            <option value="Achieved">Achieved</option>
            <option value="Not Started">Not Started</option>
          </select>
        </div>
      </div>

      {/* Goals Cards List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredGoals.length === 0 ? (
          <div className="col-span-full text-center py-12 bg-white border-2 border-[#0D2B52] rounded-2xl p-6">
            <Target size={36} className="mx-auto text-slate-300 mb-2" />
            {players.length === 0 ? (
              <div className="space-y-3">
                <p className="text-sm font-black text-[#0D2B52]">
                  No training goals yet. Add an athlete and complete an assessment to set goals.
                </p>
                <p className="text-xs sm:text-sm font-semibold text-slate-600">
                  Start in 3 steps: 1. Add Athlete 2. Enter Scores 3. Track Goals Here
                </p>
                {onStartAssessment && (
                  <button
                    type="button"
                    onClick={onStartAssessment}
                    className="px-5 min-h-[44px] bg-[#0D2B52] hover:bg-[#13294B] text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-sm cursor-pointer"
                  >
                    Start Assessment
                  </button>
                )}
              </div>
            ) : (
              <>
                <p className="text-sm font-black text-[#0D2B52]">No active goals match the filter.</p>
                <p className="text-xs text-slate-500 mt-1">Goals are created during assessment evaluation or via the Sports Scientist review.</p>
              </>
            )}
          </div>
        ) : (
          filteredGoals.map(({ player, goal, assessmentId }) => {
            const isAchieved = goal.status === 'Achieved';

            return (
              <div
                key={`${assessmentId}-${goal.id}`}
                className="bg-white border-2 border-[#0D2B52] rounded-2xl p-5 shadow-sm space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                      {goal.skill}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(assessmentId, goal.id)}
                      className={`px-3 min-h-[36px] rounded-xl text-[11px] font-black uppercase tracking-wider transition border ${
                        isAchieved
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-100'
                          : 'bg-[#FFF9E6] text-[#0D2B52] border-[#D4A017] hover:bg-amber-100'
                      }`}
                    >
                      {goal.status}
                    </button>
                  </div>

                  <h3 className="text-sm font-black text-[#0D2B52] leading-snug">
                    {goal.goal}
                  </h3>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 space-y-1">
                    <p><span className="font-bold text-[#0D2B52]">Target Milestone:</span> {goal.target}</p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      Review Window: {goal.startDate} to {goal.reviewDate || 'Next Cycle'}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 rounded-lg bg-[#0D2B52] text-[#D4A017] flex items-center justify-center font-black text-xs">
                      {player.name.charAt(0)}
                    </div>
                    <span className="font-bold text-[#0D2B52]">{player.name}</span>
                  </div>
                  <span className="text-[11px] font-semibold">
                    {player.sport.toUpperCase()} &middot; {player.position}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

