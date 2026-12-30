import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck, CheckCircle2, Circle, ClipboardPaste, FileText, Globe, Star, Users,
} from 'lucide-react';
import {
  academyService, ACADEMY_DATA_UPDATED_EVENT, CoachingSportId, SPORT_TEMPLATES,
} from '../../services/academyService';
import { academyAttendanceService } from '../../services/academyAttendanceService';
import { academyRatingService } from '../../services/academyRatingService';
import { monthKey, monthlyRatingDue } from '../../utils/academyStage';
import { AcademyStagePanel } from './AcademyStagePanel';
import { AcademyProfilePanel } from './AcademyProfilePanel';
import { auth } from '../../services/firebase';
import { toast } from '../../services/toast';
import {
  academyChecklist, academyNextStep, batchAttendancePercent,
  buildAttendanceSession, NEXT_STEP_COPY, planPastePlayers,
  playerAttendanceStats, sessionPercent,
} from '../../utils/academyRoutine';
import { ConsentGateBanner, useConsentGate } from '../privacy/ConsentGateBanner';
import { LOCAL_DEVICE_SCHOOL_ID } from '../../services/consentGateService';

interface AcademyHomeProps {
  hasProfile: boolean;
  onOpenPlayers: () => void;
  onOpenReport: () => void;
  onOpenSettings: () => void;
}

const todayStr = () => new Date().toISOString().split('T')[0];

export const AcademyHome: React.FC<AcademyHomeProps> = ({
  hasProfile, onOpenPlayers, onOpenReport, onOpenSettings,
}) => {
  const [players, setPlayers] = useState(() => academyService.getPlayers());
  const [batches, setBatches] = useState(() => academyService.getBatches());
  const [sessions, setSessions] = useState(() => academyAttendanceService.getSessions());
  const [ratings, setRatings] = useState(() => academyRatingService.getRatings());
  const [view, setView] = useState<'home' | 'attendance' | 'paste' | 'rating' | 'stage-report' | 'public-profile'>('home');

  // Paste-names state
  const [pasteText, setPasteText] = useState('');
  const [pasteBatch, setPasteBatch] = useState('');
  const [pasteSport, setPasteSport] = useState<CoachingSportId>('football');

  // Attendance state
  const [attBatch, setAttBatch] = useState('');
  const [attDate, setAttDate] = useState(todayStr());
  const [absentIds, setAbsentIds] = useState<Set<string>>(new Set());

  const consentSchoolId = auth.currentUser
    ? `personal_${auth.currentUser.uid}` : LOCAL_DEVICE_SCHOOL_ID;
  const consentGate = useConsentGate(consentSchoolId, auth.currentUser ? {
    uid: auth.currentUser.uid,
    name: auth.currentUser.displayName || undefined,
    email: auth.currentUser.email || undefined,
  } : null);

  const reload = () => {
    setPlayers(academyService.getPlayers());
    setBatches(academyService.getBatches());
    setSessions(academyAttendanceService.getSessions());
    setRatings(academyRatingService.getRatings());
  };
  useEffect(() => {
    window.addEventListener(ACADEMY_DATA_UPDATED_EVENT, reload);
    return () => window.removeEventListener(ACADEMY_DATA_UPDATED_EVENT, reload);
  }, []);

  const batchNames = useMemo(() => {
    const names = new Set<string>();
    batches.forEach((b) => names.add(b.name));
    players.forEach((p) => { if (p.batchOrTeam) names.add(p.batchOrTeam); });
    return [...names];
  }, [batches, players]);

  const activePlayerIds = players.filter((p) => p.active !== false).map((p) => p.id);
  const ratingDue = monthlyRatingDue({
    ratings, playerIds: activePlayerIds, month: monthKey(),
  });
  const checklist = academyChecklist({
    hasProfile, batchCount: batches.length, playerCount: players.length,
    sessions, today: todayStr(),
    ratingThisMonth: activePlayerIds.length ? !ratingDue.due : undefined,
  });
  const nextStep = academyNextStep(checklist);
  const stats = useMemo(() => playerAttendanceStats(sessions), [sessions]);

  const attPlayers = useMemo(
    () => players.filter((p) => p.active !== false && p.batchOrTeam === attBatch)
      .sort((a, b) => (a.rollNo || 999) - (b.rollNo || 999) || a.name.localeCompare(b.name)),
    [players, attBatch],
  );

  const openAttendance = (batch?: string) => {
    const target = batch || batchNames[0] || '';
    setAttBatch(target);
    setAttDate(todayStr());
    const existing = academyAttendanceService.getSession(target, todayStr());
    setAbsentIds(new Set(existing?.absentIds || []));
    setView('attendance');
  };

  const changeAttBatchDate = (batch: string, date: string) => {
    setAttBatch(batch);
    setAttDate(date);
    const existing = academyAttendanceService.getSession(batch, date);
    setAbsentIds(new Set(existing?.absentIds || []));
  };

  const saveAttendance = () => {
    if (!attBatch || attPlayers.length === 0) return;
    const existing = academyAttendanceService.getSession(attBatch, attDate);
    academyAttendanceService.saveSession(buildAttendanceSession({
      batchName: attBatch, date: attDate,
      playerIds: attPlayers.map((p) => p.id),
      absentIds: [...absentIds], existing,
    }));
    toast.success(`Attendance saved: ${attPlayers.length - absentIds.size}/${attPlayers.length} present.`);
    setView('home');
  };

  const handlePasteAdd = () => {
    const batchName = pasteBatch.trim() || batchNames[0] || 'Morning Batch';
    if (!consentGate.guard('import_students')) return;
    const inBatch = players.filter((p) => p.batchOrTeam === batchName);
    const plan = planPastePlayers({
      text: pasteText,
      existingNames: inBatch.map((p) => p.name),
      existingRolls: inBatch.map((p) => p.rollNo),
    });
    if (plan.toAdd.length === 0) {
      toast.error(plan.skippedDuplicates.length
        ? 'These names are already in the batch — duplicates skipped.'
        : 'Paste the names first, one name on each line.');
      return;
    }
    if (!batches.some((b) => b.name === batchName)) {
      academyService.saveBatch({
        id: `batch-${Date.now()}`, name: batchName, sport: pasteSport,
        ageGroup: '', coachName: '', playerIds: [],
        createdAt: new Date().toISOString(),
      });
    }
    const added = academyService.importBulkStudents(
      plan.toAdd.map((p) => ({
        name: p.name, sport: pasteSport, batchOrTeam: batchName, rollNo: p.rollNo,
      })),
      pasteSport, batchName,
    );
    toast.success(
      `${added} players added to ${batchName}` +
      (plan.skippedDuplicates.length ? ` · ${plan.skippedDuplicates.length} duplicates skipped` : ''),
    );
    setPasteText('');
    reload();
    openAttendance(batchName);
  };

  const steps: Array<{ key: string; label: string; done: boolean; action: () => void }> = [
    { key: 'profile', label: 'Academy profile', done: checklist.profile, action: onOpenSettings },
    { key: 'batch', label: 'Create a batch', done: checklist.batch, action: () => setView('paste') },
    { key: 'players', label: 'Paste player names', done: checklist.players, action: () => setView('paste') },
    { key: 'attendance', label: "Today's attendance", done: checklist.attendanceToday, action: () => openAttendance() },
    { key: 'rating', label: 'Monthly 6-skill rating', done: Boolean(checklist.ratingThisMonth), action: () => setView('rating') },
  ];

  return (
    <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D2B52]">
            Academy Routine
          </p>
          <h2 className="text-lg font-black text-slate-900">
            Today's next step: {NEXT_STEP_COPY[nextStep].title}
          </h2>
          <p className="text-sm text-slate-600">{NEXT_STEP_COPY[nextStep].hint}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => openAttendance()}
            className="min-h-[48px] px-4 bg-[#0D2B52] text-white rounded-xl font-extrabold text-sm flex items-center gap-1.5 cursor-pointer">
            <CalendarCheck size={17} className="text-[#D4A017]" /> Attendance
          </button>
          <button type="button" onClick={onOpenPlayers}
            className="min-h-[48px] px-4 bg-white border-2 border-[#0D2B52] text-[#0D2B52] rounded-xl font-extrabold text-sm flex items-center gap-1.5 cursor-pointer">
            <Users size={17} /> Players
          </button>
          <button type="button" onClick={() => setView('rating')}
            className="min-h-[48px] px-4 bg-white border-2 border-[#D4A017] text-[#0D2B52] rounded-xl font-extrabold text-sm flex items-center gap-1.5 cursor-pointer">
            <Star size={17} className="text-[#D4A017]" /> Rating
            {ratingDue.due ? ` (${ratingDue.ratedCount}/${ratingDue.totalPlayers})` : ''}
          </button>
          <button type="button" onClick={() => setView('public-profile')}
            className="min-h-[48px] px-4 bg-white border-2 border-[#0D2B52] text-[#0D2B52] rounded-xl font-extrabold text-sm flex items-center gap-1.5 cursor-pointer">
            <Globe size={17} className="text-[#D4A017]" /> Public Profile + QR
          </button>
          <button type="button" onClick={() => setView('stage-report')}
            className="min-h-[48px] px-4 bg-[#D4A017] text-[#0D2B52] rounded-xl font-extrabold text-sm flex items-center gap-1.5 cursor-pointer">
            <FileText size={17} /> Report
          </button>
        </div>
      </div>

      <ol className="grid grid-cols-2 lg:grid-cols-5 gap-2">
        {steps.map((s, i) => (
          <li key={s.key}>
            <button type="button" onClick={s.action}
              className={`w-full min-h-[52px] px-3 rounded-xl border-2 text-left flex items-center gap-2 font-bold text-sm cursor-pointer ${
                s.done ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                  : 'border-slate-300 bg-slate-50 text-slate-800'}`}>
              {s.done ? <CheckCircle2 size={18} className="text-emerald-700 shrink-0" />
                : <Circle size={18} className="text-slate-400 shrink-0" />}
              <span>{i + 1}. {s.label}</span>
            </button>
          </li>
        ))}
      </ol>

      {batchNames.length > 0 && view === 'home' && (
        <div className="flex flex-wrap gap-2">
          {batchNames.map((name) => {
            const pct = batchAttendancePercent(sessions, name);
            const count = players.filter((p) => p.batchOrTeam === name).length;
            return (
              <button key={name} type="button" onClick={() => openAttendance(name)}
                className="min-h-[44px] px-3.5 rounded-full border-2 border-[#0D2B52] text-[#0D2B52] font-bold text-sm cursor-pointer">
                {name} · {count} players{pct !== null ? ` · ${pct}% attendance` : ''}
              </button>
            );
          })}
        </div>
      )}

      {view === 'public-profile' && (
        <AcademyProfilePanel onClose={() => setView('home')} />
      )}

      {(view === 'rating' || view === 'stage-report') && (
        <AcademyStagePanel key={view}
          players={players}
          batches={batches}
          sessions={sessions}
          ratings={ratings}
          consentGate={consentGate}
          initialMode={view === 'rating' ? 'rating' : 'report'}
          onClose={() => setView('home')}
          onOpenExistingReports={onOpenReport}
        />
      )}

      {view === 'paste' && (
        <div className="border-2 border-emerald-600 rounded-2xl p-4 space-y-3">
          <h3 className="font-black text-slate-900 flex items-center gap-2">
            <ClipboardPaste size={18} /> Paste player names
          </h3>
          <p className="text-sm text-slate-600">
            One name on each line. Roll numbers are automatic, duplicates are skipped.
            No date of birth or medical details needed.
          </p>
          <ConsentGateBanner gate={consentGate}
            requiredScopes={['student_records']} existingStudentCount={players.length} />
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="text-sm font-bold text-slate-700">
              Batch name
              <input value={pasteBatch} onChange={(e) => setPasteBatch(e.target.value)}
                list="academy-batch-names" placeholder={batchNames[0] || 'Morning Batch'}
                className="mt-1 w-full min-h-[48px] border-2 border-slate-300 rounded-xl px-3 font-bold" />
              <datalist id="academy-batch-names">
                {batchNames.map((n) => <option key={n} value={n} />)}
              </datalist>
            </label>
            <label className="text-sm font-bold text-slate-700">
              Sport
              <select value={pasteSport}
                onChange={(e) => setPasteSport(e.target.value as CoachingSportId)}
                className="mt-1 w-full min-h-[48px] border-2 border-slate-300 rounded-xl px-3 font-bold">
                {Object.values(SPORT_TEMPLATES).map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </label>
          </div>
          <textarea value={pasteText} onChange={(e) => setPasteText(e.target.value)} rows={8}
            placeholder={'Aarav Sharma\nMeera Patel\nKabir Singh'}
            className="w-full border-2 border-slate-300 rounded-xl p-3 text-base font-medium" />
          <div className="flex gap-2">
            <button type="button" onClick={handlePasteAdd}
              className="min-h-[52px] px-5 bg-emerald-700 text-white rounded-xl font-extrabold cursor-pointer">
              Add players
            </button>
            <button type="button" onClick={() => setView('home')}
              className="min-h-[52px] px-5 bg-slate-100 text-slate-800 rounded-xl font-bold cursor-pointer">
              Close
            </button>
          </div>
        </div>
      )}

      {view === 'attendance' && (
        <div className="border-2 border-[#0D2B52] rounded-2xl p-4 space-y-3">
          <h3 className="font-black text-slate-900">30-second attendance</h3>
          <p className="text-sm text-slate-600">
            Everyone is present. Tap only the absent players, then Save.
          </p>
          <div className="flex flex-wrap gap-2">
            {batchNames.map((name) => (
              <button key={name} type="button"
                onClick={() => changeAttBatchDate(name, attDate)}
                className={`min-h-[48px] px-4 rounded-full font-extrabold text-sm cursor-pointer ${
                  attBatch === name ? 'bg-[#0D2B52] text-white'
                    : 'bg-white border-2 border-[#0D2B52] text-[#0D2B52]'}`}>
                {name}
              </button>
            ))}
            <input type="date" value={attDate} max={todayStr()}
              onChange={(e) => changeAttBatchDate(attBatch, e.target.value)}
              className="min-h-[48px] border-2 border-slate-300 rounded-xl px-3 font-bold" />
          </div>

          {attPlayers.length === 0 ? (
            <div className="text-sm text-slate-600 space-y-2">
              <p>There are no players in this batch. Paste names first.</p>
              <button type="button" onClick={() => setView('paste')}
                className="min-h-[48px] px-4 bg-emerald-700 text-white rounded-xl font-extrabold cursor-pointer">
                Paste names
              </button>
            </div>
          ) : (
            <>
              <p className="font-extrabold text-[#0D2B52]">
                Present: {attPlayers.length - absentIds.size}/{attPlayers.length}
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {attPlayers.map((p) => {
                  const absent = absentIds.has(p.id);
                  const pct = stats.get(p.id)?.percent;
                  return (
                    <button key={p.id} type="button"
                      onClick={() => setAbsentIds((prev) => {
                        const next = new Set(prev);
                        if (next.has(p.id)) next.delete(p.id); else next.add(p.id);
                        return next;
                      })}
                      className={`min-h-[56px] px-3 rounded-xl border-2 text-left font-bold cursor-pointer ${
                        absent ? 'border-rose-600 bg-rose-50 text-rose-900'
                          : 'border-emerald-600 bg-emerald-50 text-emerald-900'}`}>
                      <span className="block truncate">
                        {p.rollNo ? `${p.rollNo}. ` : ''}{p.name}
                      </span>
                      <span className="block text-xs font-extrabold uppercase">
                        {absent ? 'Absent' : 'Present'}
                        {pct !== undefined && pct !== null ? ` · ${pct}% overall` : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={saveAttendance}
                  className="min-h-[52px] px-6 bg-[#0D2B52] text-white rounded-xl font-extrabold cursor-pointer">
                  Save attendance
                </button>
                <button type="button" onClick={() => setAbsentIds(new Set())}
                  className="min-h-[52px] px-5 bg-slate-100 text-slate-800 rounded-xl font-bold cursor-pointer">
                  All present
                </button>
              </div>
            </>
          )}

          {sessions.length > 0 && (
            <div className="pt-2 border-t border-slate-200">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                Attendance history
              </p>
              <ul className="text-sm text-slate-700 space-y-1">
                {sessions.slice(0, 7).map((s) => (
                  <li key={s.id} className="flex justify-between gap-3">
                    <span>{s.date} · {s.batchName}</span>
                    <span className="font-bold">
                      {s.presentIds.length}/{s.total} present
                      {sessionPercent(s) !== null ? ` (${sessionPercent(s)}%)` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
