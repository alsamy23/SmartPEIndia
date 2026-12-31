import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, ClipboardPaste, Download, Printer, RefreshCw, Trash2, Users } from 'lucide-react';
import {
  EXAMINER_COMPONENTS, EXAMINER_GAMES, EXAMINER_TOTAL_OPTIONS,
  applyNameList, createExaminerSlots, examinerBatches, examinerCsv,
  examinerProgress, examinerTotal, examinerUploadMarks, generateVivaQuestions,
  parseExaminerNameList, usedVivaInBatch,
  type ExaminerField, type ExaminerStudent,
} from '../../utils/examinerMode.ts';
import { downloadBlobFile } from '../../utils/safeBrowser.ts';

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
 * External Examiner Mode: for a CBSE practical examiner visiting another
 * school. Batches of 30, numbered slots (names can be filled later),
 * paste name list, photo of the printed list for reference, specialization
 * viva with no repeated question inside a batch, fast component entry.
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
  const photoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ total, students, school, date })); } catch { /* full/blocked */ }
  }, [total, students, school, date]);

  const batches = examinerBatches(total);
  const batch = batches[Math.min(batchNo, batches.length) - 1] || batches[0];
  const batchStudents = students.filter(s => s.slot >= batch.from && s.slot <= batch.to);
  const active = students.find(s => s.slot === activeSlot) || batchStudents[0];
  const progress = examinerProgress(students);
  const batchProgress = examinerProgress(batchStudents);

  const resize = (nextTotal: number) => {
    setTotal(nextTotal);
    setStudents(prev => {
      const slots = createExaminerSlots(nextTotal);
      return slots.map(s => prev.find(p => p.slot === s.slot) || s);
    });
    setBatchNo(1); setActiveSlot(1);
  };

  const update = (slot: number, patch: Partial<ExaminerStudent>) =>
    setStudents(prev => prev.map(s => (s.slot === slot ? { ...s, ...patch } : s)));

  const applyPaste = () => {
    const list = parseExaminerNameList(pasteText);
    if (!list.length) { setMessage('No names found. Paste one name per line.'); return; }
    setStudents(prev => applyNameList(prev, list, batch.from));
    setMessage(`${Math.min(list.length, batch.to - batch.from + 1)} names filled in Batch ${batch.batch} (slots ${batch.from}–${batch.to}). Check spelling before final upload.`);
    setPasteText('');
  };

  const onPhoto = (file?: File | null) => {
    if (!file) return;
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    setPhotoUrl(URL.createObjectURL(file));
    setMessage('Photo attached for reference on this device only. SmartPE has no OCR reader yet, so type or paste the names beside the photo — the photo is never uploaded.');
  };

  const newViva = (s: ExaminerStudent) => {
    if (!s.specialization) { setMessage('First select the student’s specialization game, then generate viva.'); return; }
    const used = usedVivaInBatch(students, batch.from, batch.to, s.slot);
    update(s.slot, { vivaQuestions: generateVivaQuestions(s.specialization, s.slot, used, `batch-${batch.batch}`), vivaCorrect: [] });
  };

  const setMark = (field: ExaminerField, raw: string, max: number) => {
    if (raw.trim() === '') { update(active.slot, { [field]: null } as Partial<ExaminerStudent>); return; }
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0 || n > max) {
      setMessage(`Marks must be between 0 and ${max}.`); return;
    }
    update(active.slot, { [field]: Math.round(n * 100) / 100 } as Partial<ExaminerStudent>);
  };

  const exportCsv = () => {
    downloadBlobFile(
      new Blob(['﻿' + examinerCsv(students, `Batch ${batch.batch} (${batch.from}-${batch.to})`)],
        { type: 'text/csv;charset=utf-8;' }),
      `CBSE_PE_Practical_Examiner_${(school || 'school').replace(/\W+/g, '_')}_${date || 'date'}.csv`);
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
  };

  return (
    <section className="bg-white border-2 border-[#0D2B52] rounded-2xl p-4 sm:p-6 space-y-5 print:border-0">
      <div className="space-y-1">
        <h3 className="text-lg sm:text-xl font-black text-[#0D2B52]">External Examiner Mode — Batch Practical</h3>
        <p className="text-sm text-slate-600 font-medium">
          For an examiner visiting another school: batches of 30, numbered slots first, names later.
          Fitness 6 + Yoga 7 + Game Skill 7 + Record File 5 + Viva 5 = 30.
        </p>
        <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          Private on this device only — nothing is uploaded. Do not disclose marks to students.
          Final upload is on CBSE Pariksha Sangam by the external examiner; upload marks are whole numbers (fraction rounds up).
        </p>
      </div>

      <details className="bg-[#F5F7FA] rounded-xl p-3">
        <summary className="font-black text-[#0D2B52] cursor-pointer min-h-[48px] flex items-center">
          CBSE criteria chart — official marks and easy sub-split guide
        </summary>
        <div className="mt-3 space-y-3 text-sm font-medium text-slate-800">
          <p><strong>Official CBSE (048) distribution:</strong> Fitness Test 6 · Game Proficiency 7 · Yogic Practices 7 · Record File 5 · Viva 5 = 30.
          CBSE does not publish a chart converting running/flexibility results into the 6 fitness marks — that judgement is the examiners’. Use the guide below for consistency across the batch, and follow any chart your school/CBSE centre gives you.</p>
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="text-left text-xs uppercase text-slate-500"><th className="p-2">Component</th><th className="p-2">What to conduct / see</th><th className="p-2">Easy sub-split (SmartPE guide, not CBSE)</th></tr></thead>
            <tbody>
              <tr className="border-t"><td className="p-2 font-black">Fitness / 6</td>
                <td className="p-2">SAI Khelo India (Class 4–12): BMI, 50m speed, 600m run/walk, Sit &amp; Reach flexibility, Partial Curl-Up 30 sec, Push-Ups (boys) / Modified Push-Ups (girls). CWSN: Brockport, any 4 of 27 items, one per component.</td>
                <td className="p-2">1 mark per item × 6 items, judged against age/sex performance in the batch. Do not punish BMI alone — mark participation, correct technique and effort with the result.</td></tr>
              <tr className="border-t"><td className="p-2 font-black">Game Skill / 7</td>
                <td className="p-2">Skill demonstration in one IOA-recognised sport of choice. CWSN list includes Boccia, Sitting Volleyball, Wheelchair Basketball, Blind Cricket, Goalball, Unified games.</td>
                <td className="p-2">Basic skills 3 + technique/accuracy 2 + game sense/rules in play 2.</td></tr>
              <tr className="border-t"><td className="p-2 font-black">Yoga / 7</td>
                <td className="p-2">Yogic practices demonstration. CWSN may opt a different sport/game instead of yoga.</td>
                <td className="p-2">Correct posture 3 + hold/breathing 2 + benefits &amp; contraindication knowledge 2.</td></tr>
              <tr className="border-t"><td className="p-2 font-black">Record File / 5</td>
                <td className="p-2">Practical-1 fitness test administration · Practical-2 two asanas per lifestyle disease (procedure, benefits, contraindications) · Practical-3 one IOA game: labelled field/equipment diagram, rules, terminologies, skills.</td>
                <td className="p-2">Practical-1: 2 + Practical-2: 2 + Practical-3: 1, minus for incomplete/copy work.</td></tr>
              <tr className="border-t"><td className="p-2 font-black">Viva / 5</td>
                <td className="p-2">Health, Games &amp; Sports, Yoga — from the student’s specialization and record file.</td>
                <td className="p-2">1 mark per question × 5 questions generated below.</td></tr>
            </tbody></table></div>
          <p className="text-xs font-bold text-slate-600">Sources: CBSE Academic Curriculum 2026-27, Physical Education (048) Classes XI–XII, Guidelines for Internal Assessment; CBSE Practical SOP (batches of 30, Pariksha Sangam upload); CBSE Circular Acad-38/2020 (SAI Khelo India test items). Verify against the latest CBSE circular for your session.</p>
        </div>
      </details>

      <div className="grid sm:grid-cols-3 gap-3 print:hidden">
        <label className="text-xs font-black text-slate-600">Total students
          <select value={total} onChange={e => resize(Number(e.target.value))}
            className="mt-1 w-full min-h-[48px] rounded-xl border border-slate-300 px-3 text-base font-bold">
            {EXAMINER_TOTAL_OPTIONS.map(n => <option key={n} value={n}>{n} students ({Math.ceil(n / 30)} batch{Math.ceil(n / 30) > 1 ? 'es' : ''} of 30)</option>)}
          </select>
        </label>
        <label className="text-xs font-black text-slate-600">School / centre (optional)
          <input value={school} onChange={e => setSchool(e.target.value)} placeholder="School name"
            className="mt-1 w-full min-h-[48px] rounded-xl border border-slate-300 px-3 text-base font-bold" />
        </label>
        <label className="text-xs font-black text-slate-600">Exam date
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            className="mt-1 w-full min-h-[48px] rounded-xl border border-slate-300 px-3 text-base font-bold" />
        </label>
      </div>

      <div className="flex flex-wrap gap-2 print:hidden" role="tablist" aria-label="Batches">
        {batches.map(b => (
          <button key={b.batch} type="button" role="tab" aria-selected={b.batch === batch.batch}
            onClick={() => { setBatchNo(b.batch); setActiveSlot(b.from); }}
            className={`min-h-[48px] px-4 rounded-xl text-sm font-black border-2 ${b.batch === batch.batch ? 'bg-[#0D2B52] text-white border-[#D4A017]' : 'bg-[#F5F7FA] text-[#0D2B52] border-slate-200'}`}>
            Batch {b.batch} · {b.from}–{b.to}
          </button>
        ))}
        <span className="ml-auto text-sm font-black text-slate-700 self-center">
          <Users size={16} className="inline mr-1" />{batchProgress.done}/{batchProgress.total} done in batch · {progress.done}/{progress.total} overall
        </span>
      </div>

      <details className="bg-[#F5F7FA] rounded-xl p-3 print:hidden">
        <summary className="font-black text-[#0D2B52] cursor-pointer min-h-[48px] flex items-center">
          <ClipboardPaste size={18} className="mr-2" /> Paste name list / photo of printed list
        </summary>
        <div className="grid md:grid-cols-2 gap-3 mt-3">
          <div>
            <textarea value={pasteText} onChange={e => setPasteText(e.target.value)} rows={6}
              placeholder={'Paste names, one per line:\n1. Student Name\n2. Student Name, 12345678'}
              className="w-full rounded-xl border border-slate-300 p-3 text-sm font-medium" />
            <button type="button" onClick={applyPaste}
              className="mt-2 min-h-[48px] px-4 rounded-xl bg-[#0D2B52] text-white font-black text-sm">
              Fill names in Batch {batch.batch}
            </button>
          </div>
          <div>
            <input ref={photoRef} type="file" accept="image/*" capture="environment" className="hidden"
              onChange={e => onPhoto(e.target.files?.[0])} />
            <button type="button" onClick={() => photoRef.current?.click()}
              className="min-h-[48px] px-4 rounded-xl bg-white border-2 border-[#0D2B52] text-[#0D2B52] font-black text-sm inline-flex items-center gap-2">
              <Camera size={18} /> Photo / scan of name list
            </button>
            <p className="text-xs text-slate-600 font-medium mt-2">
              Photo stays on this device as reference while you type/paste names. No OCR yet — names are never sent to AI or a server.
            </p>
            {photoUrl && <img src={photoUrl} alt="Printed name list reference" className="mt-2 max-h-64 rounded-xl border" />}
          </div>
        </div>
      </details>

      {message && <p className="text-sm font-bold text-[#0D2B52] bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-2 print:hidden">{message}</p>}

      <div className="flex flex-wrap gap-1.5 print:hidden" aria-label="Student slots">
        {batchStudents.map(s => {
          const done = s.absent || examinerTotal(s) !== null;
          return (
            <button key={s.slot} type="button" onClick={() => setActiveSlot(s.slot)}
              title={s.name || `Student ${s.slot}`}
              className={`min-w-[48px] min-h-[48px] px-2 rounded-xl text-sm font-black border-2 ${s.slot === active.slot ? 'bg-[#D4A017] text-[#0D2B52] border-[#0D2B52]' : done ? 'bg-emerald-100 text-emerald-900 border-emerald-300' : 'bg-white text-slate-700 border-slate-200'}`}>
              {s.slot}{s.absent ? ' A' : done ? ' ✓' : ''}
            </button>
          );
        })}
      </div>

      {active && (
        <div className="border border-slate-200 rounded-2xl p-4 space-y-4">
          <div className="flex items-center gap-2 print:hidden">
            <button type="button" aria-label="Previous student" onClick={() => goSlot(active.slot - 1)}
              className="min-h-[48px] min-w-[48px] rounded-xl border border-slate-300 font-black"><ChevronLeft className="mx-auto" /></button>
            <p className="flex-1 text-center font-black text-[#0D2B52]">Slot {active.slot} of {total} · Batch {batch.batch}</p>
            <button type="button" aria-label="Next student" onClick={() => goSlot(active.slot + 1)}
              className="min-h-[48px] min-w-[48px] rounded-xl border border-slate-300 font-black"><ChevronRight className="mx-auto" /></button>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <label className="text-xs font-black text-slate-600">Student name (fill later if needed)
              <input value={active.name} onChange={e => update(active.slot, { name: e.target.value })}
                placeholder={`Student ${active.slot}`}
                className="mt-1 w-full min-h-[48px] rounded-xl border border-slate-300 px-3 text-base font-bold" />
            </label>
            <label className="text-xs font-black text-slate-600">Roll / admission no
              <input value={active.roll} onChange={e => update(active.slot, { roll: e.target.value })}
                className="mt-1 w-full min-h-[48px] rounded-xl border border-slate-300 px-3 text-base font-bold" />
            </label>
            <label className="text-xs font-black text-slate-600">Specialization (IOA game)
              <select value={active.specialization}
                onChange={e => update(active.slot, { specialization: e.target.value, vivaQuestions: [], vivaCorrect: [] })}
                className="mt-1 w-full min-h-[48px] rounded-xl border border-slate-300 px-3 text-base font-bold">
                <option value="">Select game…</option>
                {EXAMINER_GAMES.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </label>
          </div>

          <label className="flex items-center gap-2 font-black text-sm text-slate-700 print:hidden">
            <input type="checkbox" checked={active.absent} className="w-5 h-5"
              onChange={e => update(active.slot, { absent: e.target.checked })} /> Absent
          </label>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {EXAMINER_COMPONENTS.map(c => (
              <label key={c.field} className="text-xs font-black text-slate-600">{c.label} / {c.max}
                <input inputMode="decimal" disabled={active.absent}
                  value={active[c.field] ?? ''} placeholder="—"
                  onChange={e => setMark(c.field, e.target.value, c.max)}
                  className="mt-1 w-full min-h-[56px] rounded-xl border-2 border-slate-300 px-3 text-xl font-black text-center disabled:bg-slate-100" />
              </label>
            ))}
          </div>

          <p className="font-black text-[#0D2B52]">
            {active.absent ? 'Absent' : examinerTotal(active) !== null
              ? `Total ${examinerTotal(active)} / 30 · Upload marks ${examinerUploadMarks(active)}`
              : 'Total appears when all 5 components are entered (blank is not zero).'}
          </p>

          <div className="bg-[#F5F7FA] rounded-xl p-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-black text-[#0D2B52] flex-1">Viva — 5 questions, no repeat in this batch</p>
              <button type="button" onClick={() => newViva(active)} className="print:hidden min-h-[48px] px-4 rounded-xl bg-[#0D2B52] text-white font-black text-sm inline-flex items-center gap-2">
                <RefreshCw size={16} /> {active.vivaQuestions.length ? 'New set' : 'Generate 5 questions'}
              </button>
            </div>
            {active.vivaQuestions.length ? (
              <>
              <ol className="list-decimal ml-5 space-y-2 text-sm font-medium text-slate-800">
                {active.vivaQuestions.map((q, i) => (
                  <li key={i}>
                    {q}
                    <label className="ml-3 inline-flex items-center gap-1 font-black text-[#0D2B52] print:hidden">
                      <input type="checkbox" className="w-5 h-5" checked={Boolean(active.vivaCorrect?.[i])}
                        onChange={e => {
                          const next = [...(active.vivaCorrect || [])];
                          next[i] = e.target.checked;
                          update(active.slot, { vivaCorrect: next, viva: next.filter(Boolean).length });
                        }} /> Correct (1 mark)
                    </label>
                  </li>
                ))}
              </ol>
              <p className="text-xs font-bold text-slate-600">Ticking correct answers fills Viva marks out of 5. You can still edit the Viva box manually for part marks.</p>
              </>
            ) : (
              <p className="text-sm text-slate-600 font-medium">Select specialization, then generate. Q1–3 game, Q4 record file, Q5 yoga / fitness / general.</p>
            )}
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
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

      <div className="flex flex-wrap gap-2 print:hidden">
        <button type="button" onClick={exportCsv} className="min-h-[48px] px-4 rounded-xl bg-[#D4A017] text-[#0D2B52] font-black text-sm inline-flex items-center gap-2">
          <Download size={16} /> Export CSV (all {total})
        </button>
        <button type="button" onClick={() => window.print()} className="min-h-[48px] px-4 rounded-xl bg-white border-2 border-[#0D2B52] text-[#0D2B52] font-black text-sm inline-flex items-center gap-2">
          <Printer size={16} /> Print batch sheet
        </button>
        <button type="button" onClick={clearAll} className="min-h-[48px] px-4 rounded-xl bg-white border border-rose-300 text-rose-700 font-black text-sm inline-flex items-center gap-2">
          <Trash2 size={16} /> Clear device data
        </button>
      </div>
    </section>
  );
};
