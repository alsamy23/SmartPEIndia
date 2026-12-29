import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, CalendarDays, FileText, MessageCircle,
  Printer, SkipForward, Star, TrendingUp,
} from 'lucide-react';
import {
  BatchTeamGroup, PlayerProfileData, SPORT_TEMPLATES,
} from '../../services/academyService';
import { academyRatingService } from '../../services/academyRatingService';
import { toast } from '../../services/toast';
import { exportToPdf } from '../../lib/exportUtils';
import {
  AcademyAttendanceSession, playerAttendanceStats,
} from '../../utils/academyRoutine';
import {
  AcademyMonthlyRating, buildMonthlyRating, buildStageReport,
  monthKey, monthLabel, monthlyRatingDue, playerRatingHistory,
  RATING_LEVEL_WORDS, selectCoreSixSkills, stageReportShareText,
} from '../../utils/academyStage';
import { ConsentGateBanner, UseConsentGate } from '../privacy/ConsentGateBanner';

interface AcademyStagePanelProps {
  players: PlayerProfileData[];
  batches: BatchTeamGroup[];
  sessions: AcademyAttendanceSession[];
  ratings: AcademyMonthlyRating[];
  consentGate: UseConsentGate;
  initialMode: 'rating' | 'report';
  onClose: () => void;
  onOpenExistingReports: () => void;
}

const escapeHtml = (value: string) => value
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

export const AcademyStagePanel: React.FC<AcademyStagePanelProps> = ({
  players, batches, sessions, ratings, consentGate,
  initialMode, onClose, onOpenExistingReports,
}) => {
  const batchNames = useMemo(() => {
    const names = new Set<string>();
    batches.forEach((b) => names.add(b.name));
    players.forEach((p) => { if (p.batchOrTeam) names.add(p.batchOrTeam); });
    return [...names];
  }, [batches, players]);

  const [mode, setMode] = useState<'rating' | 'report'>(initialMode);
  const [batchName, setBatchName] = useState(batchNames[0] || '');
  const [month, setMonth] = useState(monthKey());
  const [playerIndex, setPlayerIndex] = useState(0);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [reportPlayerId, setReportPlayerId] = useState('');
  const reportRef = useRef<HTMLDivElement>(null);

  const batchPlayers = useMemo(
    () => players
      .filter((p) => p.active !== false && p.batchOrTeam === batchName)
      .sort((a, b) => (a.rollNo || 999) - (b.rollNo || 999) || a.name.localeCompare(b.name)),
    [players, batchName],
  );
  const attendanceStats = useMemo(() => playerAttendanceStats(sessions), [sessions]);
  const due = monthlyRatingDue({
    ratings, playerIds: batchPlayers.map((p) => p.id), month,
  });

  const currentPlayer = batchPlayers[Math.min(playerIndex, Math.max(batchPlayers.length - 1, 0))];
  const currentTemplate = currentPlayer
    ? SPORT_TEMPLATES[currentPlayer.sport] || SPORT_TEMPLATES.football
    : SPORT_TEMPLATES.football;
  const coreSkills = useMemo(
    () => selectCoreSixSkills(currentTemplate.skills),
    [currentTemplate],
  );
  const existingThisMonth = currentPlayer
    ? ratings.find((r) => r.playerId === currentPlayer.id && r.month === month) || null
    : null;
  const history = currentPlayer
    ? playerRatingHistory(ratings, currentPlayer.id)
    : null;
  const isBaselineRating = Boolean(
    currentPlayer && (!history?.baseline || history.baseline.month === month),
  );
  const lastRating = history?.all.filter((r) => r.month !== month).slice(-1)[0] || null;
  const allRated = coreSkills.length > 0 && coreSkills.every((s) => scores[s.id] >= 1);

  // Prefill when moving to a player/month: this month's saved rating if
  // correcting it, otherwise blank taps (never guessed scores).
  useEffect(() => {
    if (!currentPlayer) { setScores({}); return; }
    const saved = ratings.find(
      (r) => r.playerId === currentPlayer.id && r.month === month,
    );
    setScores(saved
      ? Object.fromEntries(saved.skills.map((s) => [s.skillId, s.score]))
      : {});
    // ratings intentionally excluded: saving dispatches a reload, and
    // re-running would wipe the next player's fresh taps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPlayer?.id, month]);

  const changeBatch = (name: string) => {
    setBatchName(name);
    setPlayerIndex(0);
    setReportPlayerId('');
  };

  const saveAndNext = () => {
    if (!currentPlayer || !allRated) return;
    if (!consentGate.guard('record_fitness')) return;
    academyRatingService.saveRating(buildMonthlyRating({
      playerId: currentPlayer.id,
      playerName: currentPlayer.name,
      batchName,
      sport: currentPlayer.sport,
      month,
      skills: coreSkills.map((s) => ({
        skillId: s.id, skillName: s.name, category: s.category,
        score: scores[s.id],
      })),
      existing: existingThisMonth,
    }));
    toast.success(
      `${currentPlayer.name} rating saved${isBaselineRating ? ' (Baseline)' : ''}.`,
    );
    if (playerIndex + 1 < batchPlayers.length) {
      setPlayerIndex(playerIndex + 1);
    } else {
      setReportPlayerId(currentPlayer.id);
      setMode('report');
      toast.success('Batch rating complete — stage reports ready hain. 🎉');
    }
  };

  const reportPlayer = batchPlayers.find((p) => p.id === reportPlayerId)
    || batchPlayers.find((p) => ratings.some((r) => r.playerId === p.id))
    || batchPlayers[0];
  const report = reportPlayer
    ? buildStageReport({
      playerId: reportPlayer.id,
      playerName: reportPlayer.name,
      batchName,
      sport: reportPlayer.sport,
      ratings,
      attendancePercent: attendanceStats.get(reportPlayer.id)?.percent ?? null,
    })
    : null;
  const shareText = report ? stageReportShareText(report) : '';

  const printReport = () => {
    if (!report) return;
    const win = window.open('', '_blank', 'width=800,height=900');
    if (!win) { toast.error('Print window blocked — PDF download use karo.'); return; }
    const rows = report.rows.map((r) => `<tr>
      <td>${escapeHtml(r.skillName)}</td>
      <td>${r.baselineScore ?? '—'}/5</td>
      <td>${r.latestScore ?? '—'}/5</td>
      <td>${r.delta === null ? '—' : (r.delta > 0 ? `+${r.delta}` : `${r.delta}`)}</td>
    </tr>`).join('');
    win.document.write(`<!doctype html><html><head><title>${escapeHtml(report.playerName)} Progress Report</title>
      <style>body{font-family:Arial,sans-serif;color:#0D2B52;margin:32px}h1{font-size:22px}
      table{width:100%;border-collapse:collapse;margin:16px 0}td,th{border:1px solid #ccc;padding:8px;text-align:left}
      .gold{color:#D4A017}.small{font-size:12px;color:#555}</style></head><body>
      <h1>${escapeHtml(report.playerName)} — Progress Report</h1>
      <p>Batch: ${escapeHtml(report.batchName)} · SmartPE India</p>
      ${report.stage ? `<p><strong>Stage: ${escapeHtml(report.stage.stage.name)} · Level: ${escapeHtml(report.stage.level.name)}</strong><br>${escapeHtml(report.stage.stage.parentMeaning)}</p>` : '<p>Abhi skill rating nahi hui hai.</p>'}
      <table><tr><th>Skill</th><th>Baseline</th><th>Ab</th><th>Change</th></tr>${rows}</table>
      <p>Attendance: ${report.attendancePercent !== null ? `${report.attendancePercent}%` : 'abhi record nahi hai'}</p>
      ${report.nextFocus ? `<p><strong>Agla focus:</strong> ${escapeHtml(report.nextFocus.skillName)}. ${escapeHtml(report.nextFocus.tip)}</p>` : ''}
      <p class="small">${escapeHtml(report.disclaimer)}</p>
      <p class="small">Powered by SmartPE India · Plan Smarter. Teach Better. · smartpeindia.app</p>
      </body></html>`);
    win.document.close();
    win.focus();
    win.print();
  };

  if (!batchNames.length || !batchPlayers.length) {
    return (
      <div className="border-2 border-[#0D2B52] rounded-2xl p-4 space-y-3">
        <h3 className="font-black text-slate-900">6-skill rating + stage report</h3>
        <p className="text-sm text-slate-600">
          Pehle batch mein player names paste karo, phir monthly rating shuru hogi.
        </p>
        <button type="button" onClick={onClose}
          className="min-h-[48px] px-4 bg-slate-100 rounded-xl font-bold cursor-pointer">
          Wapas
        </button>
      </div>
    );
  }

  return (
    <div className="border-2 border-[#0D2B52] rounded-2xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-black text-slate-900 flex items-center gap-2">
          <TrendingUp size={18} className="text-[#D4A017]" />
          {mode === 'rating' ? 'Monthly 6-skill rating' : 'Stage report'}
        </h3>
        <div className="flex gap-2">
          <button type="button"
            onClick={() => setMode(mode === 'rating' ? 'report' : 'rating')}
            className="min-h-[44px] px-3.5 bg-white border-2 border-[#0D2B52] text-[#0D2B52] rounded-xl font-extrabold text-sm cursor-pointer">
            {mode === 'rating' ? 'Stage report dekho' : 'Rating karo'}
          </button>
          <button type="button" onClick={onClose}
            className="min-h-[44px] px-3.5 bg-slate-100 rounded-xl font-bold text-sm cursor-pointer">
            Band karo
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {batchNames.map((name) => (
          <button key={name} type="button" onClick={() => changeBatch(name)}
            className={`min-h-[48px] px-4 rounded-full font-extrabold text-sm cursor-pointer ${
              batchName === name ? 'bg-[#0D2B52] text-white'
                : 'bg-white border-2 border-[#0D2B52] text-[#0D2B52]'}`}>
            {name}
          </button>
        ))}
      </div>

      {mode === 'rating' && currentPlayer && (
        <div className="space-y-4">
          <ConsentGateBanner gate={consentGate}
            requiredScopes={['student_records', 'fitness_recording']}
            existingStudentCount={players.length} />
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
              <CalendarDays size={16} /> Month
              <input type="month" value={month} max={monthKey()}
                onChange={(e) => { setMonth(e.target.value || monthKey()); setPlayerIndex(0); }}
                className="min-h-[48px] border-2 border-slate-300 rounded-xl px-3 font-bold" />
            </label>
            <p className="text-sm font-extrabold text-[#0D2B52]">
              {monthLabel(month)}: {due.ratedCount}/{due.totalPlayers} rated
              {due.baselinePending ? ' · Baseline rating pending hai' : ''}
            </p>
          </div>

          <div>
            <div className="flex justify-between text-xs font-extrabold text-slate-500 mb-1">
              <span>Player {Math.min(playerIndex + 1, batchPlayers.length)}/{batchPlayers.length}</span>
              <span>Poora batch ~5 minute</span>
            </div>
            <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-[#D4A017] transition-all"
                style={{ width: `${(Math.min(playerIndex + 1, batchPlayers.length) / batchPlayers.length) * 100}%` }} />
            </div>
          </div>

          <div className="bg-[#0D2B52] text-white rounded-2xl p-4">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">
              {isBaselineRating ? 'Baseline rating — pehli rating' : `${monthLabel(month)} rating`}
              {existingThisMonth ? ' · saved rating edit ho rahi hai' : ''}
            </p>
            <h4 className="text-xl font-black">
              {currentPlayer.rollNo ? `${currentPlayer.rollNo}. ` : ''}{currentPlayer.name}
            </h4>
            <p className="text-sm text-slate-200">
              {currentTemplate.name} · 6 skills par 1–5 tap karo
              {lastRating ? ` · Last rating ${monthLabel(lastRating.month)}: ${lastRating.average}/5` : ''}
            </p>
          </div>

          <div className="space-y-3">
            {coreSkills.map((skill) => (
              <div key={skill.id}
                className="border-2 border-slate-200 rounded-2xl p-3 space-y-2">
                <div className="flex flex-wrap justify-between gap-2">
                  <p className="font-extrabold text-slate-900">{skill.name}</p>
                  <p className="text-sm font-bold text-[#0D2B52]">
                    {scores[skill.id]
                      ? `${scores[skill.id]} · ${RATING_LEVEL_WORDS[scores[skill.id]]}`
                      : 'Tap karo'}
                  </p>
                </div>
                <div className="grid grid-cols-5 gap-2" role="radiogroup"
                  aria-label={`${skill.name} rating`}>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button key={value} type="button" role="radio"
                      aria-checked={scores[skill.id] === value}
                      aria-label={`${value} - ${RATING_LEVEL_WORDS[value]}`}
                      onClick={() => setScores((prev) => ({ ...prev, [skill.id]: value }))}
                      className={`min-h-[56px] rounded-xl border-2 font-black text-base flex flex-col items-center justify-center cursor-pointer ${
                        scores[skill.id] === value
                          ? 'bg-[#D4A017] border-[#0D2B52] text-[#0D2B52]'
                          : 'bg-white border-slate-300 text-slate-600'}`}>
                      <Star size={18}
                        fill={scores[skill.id] >= value ? '#0D2B52' : 'none'} />
                      {value}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={playerIndex === 0}
              onClick={() => setPlayerIndex(Math.max(0, playerIndex - 1))}
              className="min-h-[52px] px-4 bg-slate-100 rounded-xl font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer">
              <ArrowLeft size={17} /> Peeche
            </button>
            <button type="button" onClick={saveAndNext} disabled={!allRated}
              className="min-h-[52px] px-6 bg-[#0D2B52] text-white rounded-xl font-extrabold flex items-center gap-1.5 disabled:opacity-40 cursor-pointer">
              Save &amp; Next <ArrowRight size={17} className="text-[#D4A017]" />
            </button>
            {playerIndex + 1 < batchPlayers.length && (
              <button type="button" onClick={() => setPlayerIndex(playerIndex + 1)}
                className="min-h-[52px] px-4 bg-white border-2 border-slate-300 rounded-xl font-bold flex items-center gap-1 cursor-pointer">
                <SkipForward size={17} /> Skip
              </button>
            )}
          </div>
          {!allRated && (
            <p className="text-sm text-slate-500 font-medium">
              Save ke liye sab 6 skills par tap karo. Skip karne par koi rating save nahi hogi.
            </p>
          )}
        </div>
      )}

      {mode === 'report' && report && reportPlayer && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {batchPlayers.map((p) => {
              const hasRating = ratings.some((r) => r.playerId === p.id);
              return (
                <button key={p.id} type="button"
                  onClick={() => setReportPlayerId(p.id)}
                  className={`min-h-[48px] px-3.5 rounded-full font-bold text-sm cursor-pointer ${
                    reportPlayer.id === p.id
                      ? 'bg-[#D4A017] text-[#0D2B52] border-2 border-[#0D2B52]'
                      : 'bg-white border-2 border-slate-300 text-slate-700'}`}>
                  {p.rollNo ? `${p.rollNo}. ` : ''}{p.name}
                  {hasRating ? '' : ' · rating baki'}
                </button>
              );
            })}
          </div>

          <div ref={reportRef}
            className="bg-white border-2 border-[#0D2B52] rounded-2xl p-4 sm:p-5 space-y-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">
                SmartPE India · Progress Report
              </p>
              <h4 className="text-xl font-black text-[#0D2B52]">{report.playerName}</h4>
              <p className="text-sm text-slate-600">
                {report.batchName} · {(SPORT_TEMPLATES[reportPlayer.sport]?.name) || report.sport}
              </p>
            </div>

            {!report.stage ? (
              <div className="space-y-3">
                <p className="text-sm text-slate-700 font-medium">
                  Abhi skill rating nahi hui hai. Pehli rating baseline hogi —
                  uske baad har month baseline se progress dikhega.
                </p>
                <button type="button" onClick={() => setMode('rating')}
                  className="min-h-[52px] px-5 bg-[#0D2B52] text-white rounded-xl font-extrabold cursor-pointer">
                  Baseline rating shuru karo
                </button>
              </div>
            ) : (
              <>
                <div className="bg-[#0D2B52] text-white rounded-2xl p-4 space-y-1">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">
                    Current stage
                  </p>
                  <p className="text-lg font-black">
                    {report.stage.stage.name} · {report.stage.level.name}
                    <span className="text-sm font-bold text-slate-200">
                      {' '}({report.stage.level.english})
                    </span>
                  </p>
                  <p className="text-sm text-slate-100">{report.stage.stage.parentMeaning}</p>
                  <p className="text-sm text-slate-200">
                    Focus: {report.stage.stage.focus}
                  </p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-center">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <p className="text-[11px] font-extrabold uppercase text-slate-500">Baseline</p>
                    <p className="font-black text-[#0D2B52]">
                      {report.baselineAverage}/5
                    </p>
                    <p className="text-xs text-slate-500">{monthLabel(report.baselineMonth || '')}</p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <p className="text-[11px] font-extrabold uppercase text-slate-500">Ab</p>
                    <p className="font-black text-[#0D2B52]">{report.latestAverage}/5</p>
                    <p className="text-xs text-slate-500">{monthLabel(report.latestMonth || '')}</p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <p className="text-[11px] font-extrabold uppercase text-slate-500">Progress</p>
                    <p className="font-black text-[#0D2B52]">
                      {report.isBaselineOnly
                        ? 'Baseline set'
                        : report.averageDelta !== null
                          ? `${report.averageDelta > 0 ? '+' : ''}${report.averageDelta}`
                          : '—'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {report.isBaselineOnly
                        ? 'agli rating mein progress'
                        : `${report.improvedSkills} skill improved`}
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <p className="text-[11px] font-extrabold uppercase text-slate-500">Attendance</p>
                    <p className="font-black text-[#0D2B52]">
                      {report.attendancePercent !== null
                        ? `${report.attendancePercent}%` : 'Record nahi'}
                    </p>
                    <p className="text-xs text-slate-500">regular aana = progress</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Skill-wise baseline → ab
                  </p>
                  {report.rows.map((row) => (
                    <div key={row.skillId} className="space-y-1">
                      <div className="flex flex-wrap justify-between gap-2 text-sm">
                        <span className="font-bold text-slate-800">{row.skillName}</span>
                        <span className="font-extrabold text-[#0D2B52]">
                          {row.baselineScore ?? '—'} → {row.latestScore ?? '—'}/5
                          {row.delta !== null && row.delta !== 0
                            ? ` (${row.delta > 0 ? '+' : ''}${row.delta})` : ''}
                        </span>
                      </div>
                      <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-slate-400 rounded-full"
                          style={{ width: `${((row.baselineScore || 0) / 5) * 100}%` }} />
                      </div>
                      <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-[#D4A017] rounded-full"
                          style={{ width: `${((row.latestScore || 0) / 5) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                  <p className="text-xs text-slate-500">
                    Grey bar = baseline · Gold bar = latest rating
                  </p>
                </div>

                {report.nextFocus && (
                  <div className="bg-amber-50 border-2 border-[#D4A017] rounded-2xl p-4">
                    <p className="font-black text-[#0D2B52]">
                      Agla focus: {report.nextFocus.skillName} ({report.nextFocus.score}/5)
                    </p>
                    <p className="text-sm text-slate-700">{report.nextFocus.tip}</p>
                  </div>
                )}
                <p className="text-xs text-slate-500">{report.disclaimer}</p>
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
              target="_blank" rel="noopener noreferrer"
              className="min-h-[52px] px-5 bg-emerald-700 text-white rounded-xl font-extrabold flex items-center gap-1.5">
              <MessageCircle size={17} /> WhatsApp share
            </a>
            <button type="button"
              onClick={() => exportToPdf(
                reportRef.current,
                `${report.playerName}-stage-report.pdf`,
                { fallbackText: shareText, fallbackTitle: `${report.playerName} Progress Report` },
              )}
              className="min-h-[52px] px-5 bg-[#0D2B52] text-white rounded-xl font-extrabold flex items-center gap-1.5 cursor-pointer">
              <FileText size={17} className="text-[#D4A017]" /> PDF
            </button>
            <button type="button" onClick={printReport}
              className="min-h-[52px] px-5 bg-white border-2 border-[#0D2B52] text-[#0D2B52] rounded-xl font-extrabold flex items-center gap-1.5 cursor-pointer">
              <Printer size={17} /> Print
            </button>
            <button type="button" onClick={onOpenExistingReports}
              className="min-h-[52px] px-5 bg-slate-100 rounded-xl font-bold cursor-pointer">
              Detailed reports
            </button>
          </div>
          <p className="text-xs text-slate-500">
            WhatsApp par parent number store nahi hota — coach khud chat choose karta hai.
          </p>
        </div>
      )}
    </div>
  );
};
