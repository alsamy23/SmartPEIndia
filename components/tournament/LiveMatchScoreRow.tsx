import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Radio, Loader2, Save, Trophy } from 'lucide-react';
import {
  LiveMatchStatus,
  LiveTournamentFormat,
  ResolvedLiveMatch,
  isPlaceholderTeamLabel,
  stripSeedPrefix
} from './liveBracketResolver.ts';

interface LiveMatchScoreEditorProps {
  match: ResolvedLiveMatch;
  format: LiveTournamentFormat;
  canEdit: boolean;
  onSaveResult: (
    match: ResolvedLiveMatch,
    payload: {
      score1: number | null;
      score2: number | null;
      winner: string | null;
      loser: string | null;
      status: LiveMatchStatus;
    }
  ) => Promise<void>;
  compact?: boolean;
}

export const LiveMatchScoreEditor: React.FC<LiveMatchScoreEditorProps> = ({
  match,
  format,
  canEdit,
  onSaveResult,
  compact = false
}) => {
  const [s1, setS1] = useState<string>(match.score1 !== null && match.score1 !== undefined ? String(match.score1) : '');
  const [s2, setS2] = useState<string>(match.score2 !== null && match.score2 !== undefined ? String(match.score2) : '');
  const [status, setStatus] = useState<LiveMatchStatus>(match.status || 'upcoming');
  const [manualWinner, setManualWinner] = useState<string>(match.winner ? stripSeedPrefix(match.winner) : '');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setS1(match.score1 !== null && match.score1 !== undefined ? String(match.score1) : '');
    setS2(match.score2 !== null && match.score2 !== undefined ? String(match.score2) : '');
    setStatus(match.status || 'upcoming');
    setManualWinner(match.winner ? stripSeedPrefix(match.winner) : '');
  }, [match.id, match.score1, match.score2, match.status, match.winner, match.updatedAt]);

  const team1Clean = stripSeedPrefix(match.resolvedTeam1);
  const team2Clean = stripSeedPrefix(match.resolvedTeam2);
  const teamsReady =
    !isPlaceholderTeamLabel(match.resolvedTeam1) && !isPlaceholderTeamLabel(match.resolvedTeam2);

  const n1 = s1.trim() === '' ? null : Math.max(0, Math.min(999, parseInt(s1, 10)));
  const n2 = s2.trim() === '' ? null : Math.max(0, Math.min(999, parseInt(s2, 10)));
  const validScores =
    n1 !== null && !Number.isNaN(n1) && n2 !== null && !Number.isNaN(n2);

  // Auto-derive winner whenever scores differ; allow manual tie-breaker selection in knockout if tied
  const derivedWinner = (() => {
    if (status !== 'completed') return null;
    if (validScores) {
      if (n1! > n2!) return team1Clean;
      if (n2! > n1!) return team2Clean;
    }
    if (format === 'knockout' && manualWinner) {
      return manualWinner;
    }
    return null;
  })();

  const derivedLoser = (() => {
    if (!derivedWinner) return null;
    if (derivedWinner === team1Clean) return team2Clean;
    if (derivedWinner === team2Clean) return team1Clean;
    return null;
  })();

  const handleSave = async (overrideStatus?: LiveMatchStatus) => {
    const nextStatus = overrideStatus || status;
    let nextWinner: string | null = derivedWinner;
    let nextLoser: string | null = derivedLoser;

    if (nextStatus === 'completed') {
      if (validScores && n1! > n2!) {
        nextWinner = team1Clean;
        nextLoser = team2Clean;
      } else if (validScores && n2! > n1!) {
        nextWinner = team2Clean;
        nextLoser = team1Clean;
      } else if (format === 'knockout' && manualWinner) {
        nextWinner = manualWinner;
        nextLoser = manualWinner === team1Clean ? team2Clean : team1Clean;
      } else {
        nextWinner = null;
        nextLoser = null;
      }
    } else {
      nextWinner = null;
      nextLoser = null;
    }

    setIsSaving(true);
    try {
      await onSaveResult(match, {
        score1: n1 !== null && !Number.isNaN(n1) ? n1 : null,
        score2: n2 !== null && !Number.isNaN(n2) ? n2 : null,
        winner: nextWinner,
        loser: nextLoser,
        status: nextStatus
      });
    } finally {
      setIsSaving(false);
    }
  };

  const statusBadge =
    match.status === 'live' ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-black uppercase tracking-wider">
        <Radio size={11} className="animate-pulse" />
        Live
      </span>
    ) : match.status === 'completed' ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-black uppercase tracking-wider">
        <CheckCircle2 size={11} />
        Final
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-black uppercase tracking-wider">
        <Clock size={11} />
        Upcoming
      </span>
    );

  const winnerIsTeam1 =
    match.status === 'completed' &&
    Boolean(match.winner && stripSeedPrefix(match.winner) === team1Clean);
  const winnerIsTeam2 =
    match.status === 'completed' &&
    Boolean(match.winner && stripSeedPrefix(match.winner) === team2Clean);

  return (
    <div
      className={`rounded-2xl border transition-all ${
        match.status === 'live'
          ? 'bg-rose-50/30 border-rose-300 shadow-sm'
          : match.status === 'completed'
          ? 'bg-emerald-50/25 border-emerald-200'
          : 'bg-white border-slate-200'
      } ${compact ? 'p-3.5 space-y-2.5' : 'p-4 space-y-3'}`}
    >
      {/* Match Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-[11px] font-black uppercase tracking-wider text-[#0D2B52] bg-slate-100 px-2 py-0.5 rounded">
            {match.matchCode}
          </span>
          <span className="text-[11px] font-bold text-slate-600 truncate">{match.stage}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-bold text-slate-600">{match.court}</span>
          {match.time && (
            <span className="text-[11px] font-bold text-slate-500 tabular-nums">{match.time}</span>
          )}
          {statusBadge}
        </div>
      </div>

      {/* Matchup & Scores */}
      <div className="space-y-2">
        <div
          className={`flex items-center justify-between gap-3 px-3 py-2 rounded-xl border ${
            winnerIsTeam1
              ? 'bg-emerald-50 border-emerald-300'
              : 'bg-slate-50/70 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {winnerIsTeam1 && <Trophy size={14} className="text-amber-500 shrink-0" />}
            <span
              className={`text-xs sm:text-sm truncate ${
                isPlaceholderTeamLabel(match.resolvedTeam1)
                  ? 'font-medium italic text-slate-400'
                  : winnerIsTeam1
                  ? 'font-black text-emerald-950'
                  : 'font-bold text-slate-900'
              }`}
            >
              {match.resolvedTeam1}
            </span>
          </div>
          {canEdit && teamsReady ? (
            <input
              type="number"
              min={0}
              max={999}
              value={s1}
              onChange={(e) => setS1(e.target.value)}
              placeholder="-"
              aria-label={`${team1Clean} score`}
              className="w-14 h-9 bg-white border border-slate-300 rounded-lg text-center font-black text-sm tabular-nums text-slate-900 outline-none focus:border-[#0D2B52]"
            />
          ) : (
            <span className="text-base font-black tabular-nums text-slate-900 min-w-[2rem] text-right">
              {match.score1 !== null && match.score1 !== undefined ? match.score1 : '—'}
            </span>
          )}
        </div>

        <div
          className={`flex items-center justify-between gap-3 px-3 py-2 rounded-xl border ${
            winnerIsTeam2
              ? 'bg-emerald-50 border-emerald-300'
              : 'bg-slate-50/70 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {winnerIsTeam2 && <Trophy size={14} className="text-amber-500 shrink-0" />}
            <span
              className={`text-xs sm:text-sm truncate ${
                isPlaceholderTeamLabel(match.resolvedTeam2)
                  ? 'font-medium italic text-slate-400'
                  : winnerIsTeam2
                  ? 'font-black text-emerald-950'
                  : 'font-bold text-slate-900'
              }`}
            >
              {match.resolvedTeam2}
            </span>
          </div>
          {canEdit && teamsReady ? (
            <input
              type="number"
              min={0}
              max={999}
              value={s2}
              onChange={(e) => setS2(e.target.value)}
              placeholder="-"
              aria-label={`${team2Clean} score`}
              className="w-14 h-9 bg-white border border-slate-300 rounded-lg text-center font-black text-sm tabular-nums text-slate-900 outline-none focus:border-[#0D2B52]"
            />
          ) : (
            <span className="text-base font-black tabular-nums text-slate-900 min-w-[2rem] text-right">
              {match.score2 !== null && match.score2 !== undefined ? match.score2 : '—'}
            </span>
          )}
        </div>
      </div>

      {/* Authorized Scorekeeper Controls */}
      {canEdit && teamsReady && (
        <div className="pt-2 border-t border-slate-100 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {(['upcoming', 'live', 'completed'] as LiveMatchStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-colors ${
                    status === st
                      ? st === 'live'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : st === 'completed'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-800 text-white border-slate-800'
                      : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {st === 'completed' ? 'Final' : st}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleSave()}
              disabled={isSaving}
              className="min-h-[38px] px-3.5 py-1.5 bg-[#0D2B52] hover:bg-[#164077] disabled:opacity-50 text-white rounded-xl text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5"
            >
              {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
              <span>Save Result</span>
            </button>
          </div>

          {/* Knockout Tie-breaker Winner Selector (when scores are equal or walkover without scores) */}
          {format === 'knockout' &&
            status === 'completed' &&
            (!validScores || n1 === n2) && (
              <div className="flex flex-wrap items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-[11px]">
                <span className="font-black text-amber-900 uppercase">Advancing Winner:</span>
                <select
                  value={manualWinner}
                  onChange={(e) => setManualWinner(e.target.value)}
                  aria-label="Select advancing winner"
                  className="bg-white border border-amber-300 rounded-lg px-2 py-1 text-xs font-bold text-slate-900 outline-none"
                >
                  <option value="">Select winner (penalties/tie-break)</option>
                  <option value={team1Clean}>{team1Clean}</option>
                  <option value={team2Clean}>{team2Clean}</option>
                </select>
              </div>
            )}
        </div>
      )}

      {canEdit && !teamsReady && (
        <div className="text-[11px] font-medium text-slate-500 pt-1">
          Waiting for earlier match winner to advance before scoring.
        </div>
      )}

      {match.updatedByName && match.status !== 'upcoming' && (
        <div className="text-[10px] text-slate-400 font-semibold">
          Updated by {match.updatedByName}
        </div>
      )}
    </div>
  );
};

export default LiveMatchScoreEditor;
