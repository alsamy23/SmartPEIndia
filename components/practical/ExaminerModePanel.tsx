import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Check, ScanLine, ChevronLeft, ChevronRight, ClipboardPaste, Download, Eye, EyeOff, Printer, RefreshCw, Save, Share2, Trash2, Users } from 'lucide-react';
import {
  EXAMINER_COMPONENTS, EXAMINER_GAMES, EXAMINER_TOTAL_OPTIONS,
  applyNameList, createExaminerSlots, examinerBatches, examinerCsv,
  examinerProgress, examinerTotal, examinerUploadMarks, generateVivaQA,
  parseExaminerNameList, usedVivaInBatch,
  type ExaminerField, type ExaminerStudent,
} from '../../utils/examinerMode.ts';
import { downloadBlobFile } from '../../utils/safeBrowser.ts';
import { recognizeNameListPhoto } from '../../utils/examinerOcr.ts';
import { generateCbsePracticalAwardSheetPdf } from './CbseAwardSheetPdf.ts';
import type { PracticalAssessment, School } from '../../types.ts';

const STORAGE_KEY = 'smartpe_examiner_mode_v1';

interface Draft { total: number; students: ExaminerStudent[]; school: string; date: string }

const loadDraft = (): Draft | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!Array.isArray(d?.students) || !d.students.length) return null;
    return d as Draft;
  } catch { return null; }
};

/**
 * External Examiner Mode — simple one-student card, ScholarEarn pattern:
 * select specialization -> 5 viva questions appear with hidden answers ->
 * tap Answer to check, tap Correct to tick (viva marks auto) -> Next Student.
 * Setup, name list, criteria and batch sheet stay collapsed so the examiner
 * never scrolls through a long page during the practical.
 * Local only — nothing is uploaded; final marks go on Pariksha Sangam.
 */
export const ExaminerModePanel: React.FC = () => {
  const initial = useMemo(loadDraft, []);
  const [total, setTotal] = useState(initial?.total || 30);
  const [students, setStudents] = useState<ExaminerStudent[]>(
    initial?.students || createExaminerSlots(30));
  const [school, setSchool] = useState(initial?.school || '');
  const [date, setDate] = useState(initial?.date || '');
  const [batchNo, setBatchNo] = useState(1);
  const [activeSlot, setActiveSlot] = useState(1);
  const [pasteText, setPasteText] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [message, setMessage] = useState('');
  const [shownAnswers, setShownAnswers] = useState<Set<number>>(new Set());
  const [sheetOpen, setSheetOpen] = useState(false);
  const [vivaOpen, setVivaOpen] = useState(false);
  // Registration/names open first time, then collapse so student card is the screen.
  const [setupOpen, setSetupOpen] = useState(!initial?.school && !initial?.students?.some(x => x.name));
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const photoRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ total, students, school, date })); } catch { /* full/blocked */ }
  }, [total, students, school, date]);

  useEffect(() => { setShownAnswers(new Set()); }, [activeSlot]);

  const batches = examinerBatches(total);
  const batch = batches[Math.min(batchNo, batches.length) - 1] || batches[0];
  const batchStudents = students.filter(s => s.slot >= batch.from && s.slot <= batch.to);
  const active = students.find(s => s.slot === activeSlot) || batchStudents[0];
  const progress = examinerProgress(students);
  const batchProgress = examinerProgress(batchStudents);
  const tickCount = (active?.vivaCorrect || []).filter(Boolean).length;

  const resize = (nextTotal: number) => {
    setTotal(nextTotal);
    setStudents(prev => createExaminerSlots(nextTotal).map(s => prev.find(p => p.slot === s.slot) || s));
    setBatchNo(1); setActiveSlot(1);
  };

  const update = (slot: number, patch: Partial<ExaminerStudent>) =>
    setStudents(prev => prev.map(s => (s.slot === slot ? { ...s, ...patch } : s)));

  const applyPaste = () => {
    const list = parseExaminerNameList(pasteText);
    if (!list.length) { setMessage('No names found. Paste one name per line.'); return; }
    setStudents(prev => applyNameList(prev, list, batch.from));
    setMessage(`${Math.min(list.length, batch.to - batch.from + 1)} names filled in Batch ${batch.batch}. Now select each student's game below.`);
    setPasteText('');
    setSetupOpen(false);
  };

  const onPhoto = async (file?: File | null) => {
    if (!file) return;
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    setPhotoUrl(URL.createObjectURL(file));
    setOcrBusy(true); setOcrProgress(0);
    setMessage('Reading printout on this phone… first time downloads OCR library, photo is not uploaded.');
    try {
      const text = await recognizeNameListPhoto(file, setOcrProgress);
      if (!text) throw new Error('empty');
      setPasteText(text);
      setMessage('Names read from printout. Please correct spelling/roll numbers in the box, then tap Fill names.');
    } catch {
      setMessage('OCR could not read this photo. Photo is kept as reference — paste or type names in the box. Try a straight, bright, close photo.');
    } finally { setOcrBusy(false); }
  };

  /** One tap: select game -> 5 questions + answers ready, no repeat in batch. */
  const selectGame = (s: ExaminerStudent, game: string) => {
    if (!game) { update(s.slot, { specialization: '', vivaQuestions: [], vivaAnswers: [], vivaCorrect: [], viva: null }); return; }
    const used = usedVivaInBatch(students, batch.from, batch.to, s.slot);
    const qa = generateVivaQA(game, s.slot, used, `batch-${batch.batch}`);
    update(s.slot, {
      specialization: game,
      vivaQuestions: qa.map(x => x.question),
      vivaAnswers: qa.map(x => x.answer),
      vivaCorrect: [], viva: null,
    });
    setShownAnswers(new Set());
    setVivaOpen(true);
  };

  const newSet = (s: ExaminerStudent) => { if (s.specialization) selectGame(s, s.specialization); };

  const tick = (i: number) => {
    const next = [...(active.vivaCorrect || [])];
    next[i] = !next[i];
    update(active.slot, { vivaCorrect: next, viva: next.filter(Boolean).length });
  };

  const toggleAnswer = (i: number) =>
    setShownAnswers(prev => { const n = new Set(prev); if (n.has(i)) n.delete(i); else n.add(i); return n; });

  const setMark = (field: ExaminerField, raw: string, max: number) => {
    if (raw.trim() === '') { update(active.slot, { [field]: null } as Partial<ExaminerStudent>); return; }
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0 || n > max) { setMessage(`Marks must be between 0 and ${max}.`); return; }
    setMessage('');
    update(active.slot, { [field]: Math.round(n * 100) / 100 } as Partial<ExaminerStudent>);
  };

  const exportCsv = () => {
    downloadBlobFile(
      new Blob(['﻿' + examinerCsv(students, `Batch ${batch.batch} (${batch.from}-${batch.to})`)],
        { type: 'text/csv;charset=utf-8;' }),
      `CBSE_PE_Practical_Examiner_${(school || 'school').replace(/\W+/g, '_')}_${date || 'date'}.csv`);
  };

  const [savedAt, setSavedAt] = useState('');
  const saveNow = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ total, students, school, date }));
      const t = new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
      setSavedAt(t);
      setMessage(`Saved on this device at ${t}. Names and marks stay here — print, PDF or share when finished.`);
    } catch { setMessage('Could not save on this device. Export CSV now so marks are not lost.'); }
  };

  const downloadPdf = () => {
    const list: PracticalAssessment[] = students.map(st => ({
      id: `examiner_${st.slot}`, studentId: `slot_${st.slot}`,
      studentName: st.name || `Student ${st.slot}`, rollNumber: st.roll || '',
      grade: '12', section: `Batch ${Math.ceil(st.slot / 30)}`, gender: 'Male',
      academicYear: date ? `${date.slice(0,4)}` : '', examType: 'CBSE Board Practical Final',
      schoolId: '', teacherId: '', date: date || new Date().toISOString().split('T')[0],
      fitnessTestScore: st.fitness, yogicPracticesScore: st.yoga,
      gameProficiencyScore: st.game, gameSelected: st.specialization,
      recordFileScore: st.record, vivaVoceScore: st.viva,
      totalMarks: examinerTotal(st) ?? 0,
      status: st.absent ? 'absent' : examinerTotal(st) !== null ? 'completed' : 'draft',
    } as PracticalAssessment));
    generateCbsePracticalAwardSheetPdf(list, {
      school: school ? ({ name: school } as School) : null,
      academicYear: date || 'Class 12 Board Practical', grade: '12',
      section: batches.length > 1 ? `Batches 1-${batches.length}` : 'Batch 1',
      examType: 'CBSE Board Practical Final',
    });
    setMessage('Award list PDF downloaded. Check names/marks before giving to the school.');
  };

  const shareMarks = async () => {
    const csv = '\uFEFF' + examinerCsv(students, `Batch ${batch.batch} (${batch.from}-${batch.to})`);
    const file = new File([csv], `CBSE_PE_Practical_Examiner_${(school || 'school').replace(/\W+/g, '_')}.csv`, { type: 'text/csv' });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Class 12 PE Practical marks (048)' });
        return;
      }
      await navigator.share({ title: 'Class 12 PE Practical Examiner', text: `Class 12 board practical marks saved on this device (${progress.done}/${progress.total} done). Open SmartPE Examiner Mode to print/PDF.` });
    } catch { exportCsv(); setMessage('Sharing not available here — CSV downloaded instead.'); }
  };

  const clearAll = () => {
    if (!window.confirm('Clear all examiner batches on this device? Export CSV first if you need the marks.')) return;
    localStorage.removeItem(STORAGE_KEY);
    setStudents(createExaminerSlots(total)); setSchool(''); setDate('');
    setBatchNo(1); setActiveSlot(1); setMessage('Cleared. Start a fresh batch.');
  };

  const goSlot = (slot: number) => {
    const clamped = Math.max(1, Math.min(total, slot));
    setActiveSlot(clamped);
    setBatchNo(Math.ceil(clamped / 30));
    cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const otherComponents = EXAMINER_COMPONENTS.filter(c => c.field !== 'viva');

  return (
    <section className="bg-white border-2 border-[#0D2B52] rounded-2xl p-3 sm:p-5 space-y-3 print:border-0">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-base sm:text-xl font-black text-[#0D2B52] flex-1">
          Class 12 Board Practical Examiner — Batch of 30 / 100 / 200
        </h3>
        <span className="text-sm font-black text-slate-700">
          <Users size={16} className="inline mr-1" />{batchProgress.done}/{batchProgress.total} done
          {batches.length > 1 ? ` · ${progress.done}/${progress.total} overall` : ''}
        </span>
      </div>
      <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 print:hidden">
        You are the external examiner for the visited school — no school registration needed. Private on this device only. Do not disclose marks to students. Fitness 6 + Yoga 7 + Game 7 + Record 5 + Viva 5 = 30.
      </p>

      {/* Always-visible finish actions: save, print, PDF, share, CSV */}
      <div className="flex flex-wrap gap-2 print:hidden" aria-label="Save and share marks">
        <button type="button" onClick={saveNow} className="min-h-[48px] px-4 rounded-xl bg-emerald-600 text-white font-black text-sm inline-flex items-center gap-2">
          <Save size={16} /> Save{savedAt ? ` · ${savedAt}` : ''}
        </button>
        <button type="button" onClick={() => { setSheetOpen(true); setTimeout(() => window.print(), 150); }} className="min-h-[48px] px-4 rounded-xl bg-white border-2 border-[#0D2B52] text-[#0D2B52] font-black text-sm inline-flex items-center gap-2">
          <Printer size={16} /> Print award list
        </button>
        <button type="button" onClick={downloadPdf} className="min-h-[48px] px-4 rounded-xl bg-[#D4A017] text-[#0D2B52] font-black text-sm inline-flex items-center gap-2">
          <Download size={16} /> Download PDF
        </button>
        <button type="button" onClick={shareMarks} className="min-h-[48px] px-4 rounded-xl bg-[#0D2B52] text-white font-black text-sm inline-flex items-center gap-2">
          <Share2 size={16} /> Share
        </button>
        <button type="button" onClick={exportCsv} className="min-h-[48px] px-4 rounded-xl bg-white border border-slate-300 text-[#0D2B52] font-black text-sm inline-flex items-center gap-2">
          <Download size={16} /> CSV
        </button>
      </div>

      {/* Setup stays collapsed — examiner works on the student card only */}
      <details open={setupOpen} onToggle={e => setSetupOpen((e.target as HTMLDetailsElement).open)}
        className="bg-[#F5F7FA] rounded-xl px-3 print:hidden">
        <summary className="font-black text-[#0D2B52] cursor-pointer min-h-[48px] flex items-center text-sm">
          Step 1–2 · Examiner registration (visited school) &amp; names {school ? `· ${school}` : ''} {date ? `· ${date}` : ''}
        </summary>
        <div className="pb-3 space-y-3">
          <p className="text-xs font-bold text-slate-600">External examiner registration — not your own school register. Enter the visited school, date and batches (2–3 batches of 30 is common). Scan the school printout below.</p>
          <div className="grid sm:grid-cols-3 gap-3">
            <label className="text-xs font-black text-slate-600">Batches (30 students each)
              <select value={total} onChange={e => resize(Number(e.target.value))}
                className="mt-1 w-full min-h-[48px] rounded-xl border border-slate-300 px-3 text-base font-bold bg-white">
                {EXAMINER_TOTAL_OPTIONS.map(n => <option key={n} value={n}>{Math.ceil(n / 30)} batch{Math.ceil(n / 30) > 1 ? 'es' : ''} · {n} students</option>)}
              </select>
            </label>
            <label className="text-xs font-black text-slate-600">Visited school / centre
              <input value={school} onChange={e => setSchool(e.target.value)} placeholder="School name"
                className="mt-1 w-full min-h-[48px] rounded-xl border border-slate-300 px-3 text-base font-bold" />
            </label>
            <label className="text-xs font-black text-slate-600">Exam date
              <input type="date" value={date} onChange={e => setDate(e.target.value)}
                className="mt-1 w-full min-h-[48px] rounded-xl border border-slate-300 px-3 text-base font-bold" />
            </label>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <p className="text-xs font-black text-slate-600 mb-1">Step 2 · Scan printout or paste names — correct, then fill</p>
              <textarea value={pasteText} onChange={e => setPasteText(e.target.value)} rows={5}
                placeholder={'Scanned names will come here for correction. Or paste, one per line:\n1. Student Name\n2. Student Name, 12345678'}
                className="w-full rounded-xl border border-slate-300 p-3 text-sm font-medium" />
              <button type="button" onClick={applyPaste}
                className="mt-2 min-h-[48px] px-4 rounded-xl bg-[#0D2B52] text-white font-black text-sm inline-flex items-center gap-2">
                <ClipboardPaste size={16} /> Fill names in Batch {batch.batch}
              </button>
            </div>
            <div>
              <input ref={photoRef} type="file" accept="image/*" capture="environment" className="hidden"
                onChange={e => onPhoto(e.target.files?.[0])} />
              <button type="button" disabled={ocrBusy} onClick={() => photoRef.current?.click()}
                className="min-h-[56px] px-4 rounded-xl bg-[#0D2B52] text-white font-black text-sm inline-flex items-center gap-2 disabled:opacity-60">
                <ScanLine size={20} /> {ocrBusy ? `Reading printout… ${ocrProgress}%` : 'Scan printout (OCR names)'}
              </button>
              <p className="text-xs text-slate-600 font-medium mt-2">
                <Camera size={14} className="inline mr-1" />Photo is read on this phone only — never uploaded. Check/correct names before filling.
              </p>
              {photoUrl && <img src={photoUrl} alt="Printed name list reference" className="mt-2 max-h-64 rounded-xl border" />}
            </div>
          </div>

          <details className="bg-white rounded-xl px-3">
            <summary className="font-black text-[#0D2B52] cursor-pointer min-h-[48px] flex items-center text-sm">
              CBSE criteria chart (official marks + easy sub-split guide)
            </summary>
            <div className="pb-3 text-sm font-medium text-slate-800 space-y-2">
              <p><strong>Official CBSE (048):</strong> Fitness 6 · Game Proficiency 7 · Yogic Practices 7 · Record File 5 · Viva 5 = 30.
              CBSE publishes no chart converting running/flexibility results into the 6 fitness marks — follow any chart your centre gives you.</p>
              <ul className="list-disc ml-5 space-y-1">
                <li><strong>Fitness /6:</strong> BMI, 50m, 600m, Sit &amp; Reach, Partial Curl-Up 30s, Push-Ups/Modified — guide: 1 mark per item. CWSN: Brockport any 4 of 27.</li>
                <li><strong>Game /7:</strong> basic skills 3 + technique/accuracy 2 + game sense/rules 2.</li>
                <li><strong>Yoga /7:</strong> posture 3 + hold/breathing 2 + benefits/contraindications 2.</li>
                <li><strong>Record /5:</strong> fitness administration 2 + asanas for lifestyle diseases 2 + game diagram/rules/terms/skills 1.</li>
                <li><strong>Viva /5:</strong> 1 mark per question × 5 below.</li>
              </ul>
              <p className="text-xs font-bold text-slate-600">Sub-split is a SmartPE guide, not CBSE. Sources: CBSE Curriculum 2026-27 PE (048), Practical SOP (batches of 30, Pariksha Sangam), Circular Acad-38/2020.</p>
            </div>
          </details>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={exportCsv} className="min-h-[48px] px-4 rounded-xl bg-[#D4A017] text-[#0D2B52] font-black text-sm inline-flex items-center gap-2">
              <Download size={16} /> Export CSV (all {total})
            </button>
            <button type="button" onClick={() => { setSheetOpen(true); setTimeout(() => window.print(), 150); }}
              className="min-h-[48px] px-4 rounded-xl bg-white border-2 border-[#0D2B52] text-[#0D2B52] font-black text-sm inline-flex items-center gap-2">
              <Printer size={16} /> Print batch sheet
            </button>
            <button type="button" onClick={clearAll} className="min-h-[48px] px-4 rounded-xl bg-white border border-rose-300 text-rose-700 font-black text-sm inline-flex items-center gap-2">
              <Trash2 size={16} /> Clear device data
            </button>
          </div>
        </div>
      </details>

      {message && <p className="text-sm font-bold text-[#0D2B52] bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-2 print:hidden">{message}</p>}

      {batches.length > 1 && (
        <div className="flex gap-2 overflow-x-auto print:hidden" role="tablist" aria-label="Batches">
          {batches.map(b => (
            <button key={b.batch} type="button" role="tab" aria-selected={b.batch === batch.batch}
              onClick={() => { setBatchNo(b.batch); setActiveSlot(b.from); }}
              className={`shrink-0 min-h-[48px] px-4 rounded-xl text-sm font-black border-2 ${b.batch === batch.batch ? 'bg-[#0D2B52] text-white border-[#D4A017]' : 'bg-[#F5F7FA] text-[#0D2B52] border-slate-200'}`}>
              Batch {b.batch} · {b.from}–{b.to}
            </button>
          ))}
        </div>
      )}

      {/* Slot numbers: one scrolling row, not a 30-button block */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 print:hidden" aria-label="Student slots">
        {batchStudents.map(s => {
          const done = s.absent || examinerTotal(s) !== null;
          return (
            <button key={s.slot} type="button" onClick={() => goSlot(s.slot)}
              title={s.name || `Student ${s.slot}`}
              className={`shrink-0 min-w-[48px] min-h-[48px] px-2 rounded-xl text-sm font-black border-2 ${s.slot === active.slot ? 'bg-[#D4A017] text-[#0D2B52] border-[#0D2B52]' : done ? 'bg-emerald-100 text-emerald-900 border-emerald-300' : 'bg-white text-slate-700 border-slate-200'}`}>
              {s.slot}{s.absent ? ' A' : done ? ' ✓' : ''}
            </button>
          );
        })}
      </div>

      {active && (
        <div ref={cardRef} className="border-2 border-slate-200 rounded-2xl p-3 sm:p-4 space-y-3 scroll-mt-4">
          <div className="flex items-center gap-2">
            <p className="font-black text-[#0D2B52] text-lg">Student {active.slot} <span className="text-slate-500 text-sm">/ {total} · Batch {batch.batch}</span></p>
            <label className="ml-auto flex items-center gap-2 font-black text-sm text-slate-700 print:hidden">
              <input type="checkbox" checked={active.absent} className="w-5 h-5"
                onChange={e => update(active.slot, { absent: e.target.checked })} /> Absent
            </label>
          </div>

          <div className="grid grid-cols-[1fr_110px] gap-2">
            <input value={active.name} onChange={e => update(active.slot, { name: e.target.value })}
              placeholder={`Student ${active.slot} name`} aria-label="Student name"
              className="w-full min-h-[52px] rounded-xl border border-slate-300 px-3 text-base font-bold" />
            <input value={active.roll} onChange={e => update(active.slot, { roll: e.target.value })}
              placeholder="Roll no" aria-label="Roll number"
              className="w-full min-h-[52px] rounded-xl border border-slate-300 px-3 text-base font-bold" />
          </div>

          <select value={active.specialization} aria-label="Specialization game"
            onChange={e => selectGame(active, e.target.value)}
            className="w-full min-h-[56px] rounded-xl border-2 border-[#0D2B52] px-3 text-base font-black text-[#0D2B52] bg-[#F5F7FA]">
            <option value="">👉 Select specialization game — 5 viva questions will come</option>
            {EXAMINER_GAMES.map(g => <option key={g} value={g}>{g}</option>)}
          </select>

          {/* Viva popup: specialization -> 5 questions, OK -> next student */}
          {active.vivaQuestions.length > 0 && (
            <button type="button" onClick={() => setVivaOpen(true)}
              className="w-full min-h-[56px] rounded-xl bg-[#D4A017] text-[#0D2B52] font-black text-base border-2 border-[#0D2B52] print:hidden">
              Viva Questions for {active.name || `Student ${active.slot}`} ({tickCount}/5 ticked) — Tap to open
            </button>
          )}
          {vivaOpen && active.vivaQuestions.length > 0 && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 bg-slate-950/70 print:hidden" role="dialog" aria-modal="true" aria-label="Viva questions">
              <div className="bg-white w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border-2 border-[#D4A017] shadow-2xl">
                <div className="sticky top-0 bg-[#0D2B52] text-white p-4 flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-black text-base sm:text-lg leading-tight break-words">Viva — {active.name || `Student ${active.slot}`}</p>
                    <p className="text-xs font-bold text-slate-200 break-words">{active.specialization} · 2 game + 1 yoga + 1 record/chapter + 1 general · {tickCount}/5 marks</p>
                  </div>
                  <button type="button" onClick={() => setVivaOpen(false)} aria-label="Close viva"
                    className="shrink-0 min-w-[44px] min-h-[44px] rounded-xl bg-white/10 font-black">✕</button>
                </div>
                <div className="p-3 sm:p-4 space-y-2">
                  {active.vivaQuestions.map((q, i) => {
                    const correct = Boolean(active.vivaCorrect?.[i]);
                    const shown = shownAnswers.has(i);
                    const label = ['Game', 'Game', 'Yoga', 'Record / Chapter', 'General / Fitness'][i] || 'Viva';
                    return (
                      <div key={i} className={`rounded-xl border-2 p-3 ${correct ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200 bg-white'}`}>
                        <p className="text-[10px] font-black uppercase tracking-wider text-[#D4A017]">{label} · 1 mark</p>
                        <button type="button" onClick={() => toggleAnswer(i)} aria-expanded={shown}
                          className="w-full text-left font-bold text-slate-900 text-[15px] leading-snug min-h-[44px] break-words">
                          <span className="text-[#0D2B52] font-black">Q{i + 1}.</span> {q}
                        </button>
                        {shown && <p className="mt-2 text-sm font-medium text-emerald-900 bg-emerald-100/70 rounded-lg px-3 py-2 break-words"><strong>Answer:</strong> {active.vivaAnswers?.[i] || 'Tap New set for answer keys.'}</p>}
                        <div className="mt-2 flex gap-2">
                          <button type="button" onClick={() => toggleAnswer(i)}
                            className="min-h-[48px] px-3 rounded-xl border-2 border-[#0D2B52] text-[#0D2B52] font-black text-sm inline-flex items-center gap-1.5">
                            {shown ? <EyeOff size={16} /> : <Eye size={16} />} {shown ? 'Hide' : 'Answer'}
                          </button>
                          <button type="button" onClick={() => tick(i)} aria-pressed={correct}
                            className={`flex-1 min-h-[48px] px-3 rounded-xl font-black text-sm inline-flex items-center justify-center gap-1.5 border-2 ${correct ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-300'}`}>
                            <Check size={18} /> {correct ? 'Correct · 1 mark ✓' : 'Correct? Tick'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  <button type="button" onClick={() => newSet(active)}
                    className="min-h-[44px] px-3 rounded-lg border border-slate-300 font-black text-xs inline-flex items-center gap-1">
                    <RefreshCw size={14} /> New set (no repeat in batch)
                  </button>
                </div>
                <div className="sticky bottom-0 bg-white border-t border-slate-200 p-3 flex gap-2">
                  <button type="button" onClick={() => setVivaOpen(false)}
                    className="min-h-[56px] px-4 rounded-xl border-2 border-slate-300 font-black">Close</button>
                  <button type="button" disabled={active.slot >= total}
                    onClick={() => { setVivaOpen(false); goSlot(active.slot + 1); }}
                    className="flex-1 min-h-[56px] px-4 rounded-xl bg-[#0D2B52] text-white font-black text-base border-2 border-[#D4A017] disabled:opacity-40">
                    OK · Next Student {active.slot < total ? active.slot + 1 : ''}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Scoring entry after tests; viva is auto from ticks */}
          <p className="font-black text-[#0D2B52] text-sm">Step 3 · After tests, enter marks</p>
          <div className="grid grid-cols-5 gap-2">
            {otherComponents.map(c => (
              <label key={c.field} className="text-[11px] font-black text-slate-600 text-center">
                {c.label.split(' ')[0]} /{c.max}
                <input inputMode="decimal" disabled={active.absent}
                  value={active[c.field] ?? ''} placeholder="—" aria-label={`${c.label} marks out of ${c.max}`}
                  onChange={e => setMark(c.field, e.target.value, c.max)}
                  className="mt-1 w-full min-h-[56px] rounded-xl border-2 border-slate-300 px-1 text-xl font-black text-center disabled:bg-slate-100" />
              </label>
            ))}
            <div className="text-[11px] font-black text-slate-600 text-center">
              Viva /5
              <div aria-label="Viva marks auto from ticks"
                className="mt-1 w-full min-h-[56px] rounded-xl border-2 border-emerald-400 bg-emerald-50 text-xl font-black text-emerald-800 flex items-center justify-center">
                {active.absent ? 'A' : active.viva ?? '—'}
              </div>
            </div>
          </div>

          <p className="font-black text-[#0D2B52] text-center">
            {active.absent ? 'Absent'
              : examinerTotal(active) !== null
                ? `Total ${examinerTotal(active)} / 30 · Upload marks ${examinerUploadMarks(active)}`
                : 'Total comes automatically when all marks are entered.'}
          </p>

          <div className="flex gap-2 print:hidden">
            <button type="button" onClick={() => goSlot(active.slot - 1)} disabled={active.slot <= 1}
              className="min-h-[56px] px-4 rounded-xl border-2 border-slate-300 font-black inline-flex items-center gap-1 disabled:opacity-40">
              <ChevronLeft size={20} /> Prev
            </button>
            <button type="button" onClick={() => goSlot(active.slot + 1)} disabled={active.slot >= total}
              className="flex-1 min-h-[56px] px-4 rounded-xl bg-[#0D2B52] text-white font-black text-base inline-flex items-center justify-center gap-1 border-2 border-[#D4A017] disabled:opacity-40">
              {active.slot >= total ? 'Last student' : `Next Student ${active.slot + 1}`} <ChevronRight size={20} />
            </button>
          </div>
        </div>
      )}

      {/* Batch sheet collapsed on screen; opens for print */}
      <details open={sheetOpen} onToggle={e => setSheetOpen((e.target as HTMLDetailsElement).open)}
        className="bg-[#F5F7FA] rounded-xl px-3">
        <summary className="font-black text-[#0D2B52] cursor-pointer min-h-[48px] flex items-center text-sm">
          Batch sheet — all {batchStudents.length} students
        </summary>
        <div className="overflow-x-auto pb-3">
          <table className="w-full text-sm bg-white rounded-xl">
            <thead><tr className="text-left text-xs uppercase text-slate-500">
              <th className="p-2">Slot</th><th className="p-2">Name</th><th className="p-2">Game</th>
              <th className="p-2">Fit/6</th><th className="p-2">Yoga/7</th><th className="p-2">Skill/7</th>
              <th className="p-2">Record/5</th><th className="p-2">Viva/5</th><th className="p-2">Total/30</th><th className="p-2">Upload</th>
            </tr></thead>
            <tbody>
              {batchStudents.map(s => (
                <tr key={s.slot} className="border-t border-slate-100">
                  <td className="p-2 font-black">{s.slot}</td>
                  <td className="p-2 font-bold">{s.name || `Student ${s.slot}`}{s.roll ? ` (${s.roll})` : ''}</td>
                  <td className="p-2">{s.specialization || '—'}</td>
                  <td className="p-2">{s.absent ? 'A' : s.fitness ?? '—'}</td>
                  <td className="p-2">{s.absent ? 'A' : s.yoga ?? '—'}</td>
                  <td className="p-2">{s.absent ? 'A' : s.game ?? '—'}</td>
                  <td className="p-2">{s.absent ? 'A' : s.record ?? '—'}</td>
                  <td className="p-2">{s.absent ? 'A' : s.viva ?? '—'}</td>
                  <td className="p-2 font-black">{s.absent ? 'Absent' : examinerTotal(s) ?? 'Pending'}</td>
                  <td className="p-2 font-black">{examinerUploadMarks(s) ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
};
