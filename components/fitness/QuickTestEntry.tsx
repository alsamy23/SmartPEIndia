import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Delete, FastForward, Loader2, X } from 'lucide-react';
import { fitnessService, KIFT_BATTERIES, Student } from '../../services/fitnessService.ts';
import type { FitnessResult } from '../../types.ts';
import { auth } from '../../services/firebase.ts';
import { toast } from '../../services/toast.ts';
import { getAcademicYearLabel } from '../../utils/academicYear.ts';
import { TEST_SESSIONS, resultAcademicYear } from '../../utils/baselineComparison.ts';
import { detectKheloTestKind, validateKheloValue } from '../../utils/kheloScoring.ts';
import {
  applyKeypadKey,
  defaultSessionForDate,
  defaultTestsForGrade,
  groupClasses,
  normalizedClassKey,
} from '../../utils/teacherFlow.ts';
import type { UseConsentGate } from '../privacy/ConsentGateBanner.tsx';

interface QuickTestEntryProps {
  students: Student[];
  results: FitnessResult[];
  userProfile?: any;
  consentGate: UseConsentGate;
  initialClassKey?: string;
  initialSession?: string;
  onClose: () => void;
  onDone?: () => void;
}

/**
 * One-tap class test entry for the ground: pick class -> pick test ->
 * student by student with a big number pad. Save & Next autosaves each
 * score; Skip / Not tested never saves a guessed value.
 */
export const QuickTestEntry: React.FC<QuickTestEntryProps> = ({
  students,
  results,
  userProfile,
  consentGate,
  initialClassKey,
  initialSession,
  onClose,
  onDone,
}) => {
  const classes = useMemo(() => groupClasses(students), [students]);
  const normalizedInitial = initialClassKey
    ? normalizedClassKey(initialClassKey.split('-')[0], initialClassKey.split('-')[1])
    : '';
  const [selectedClassKey, setSelectedClassKey] = useState(
    normalizedInitial && classes.some((c) => c.key === normalizedInitial)
      ? normalizedInitial
      : classes[0]?.key || '',
  );
  const [session, setSession] = useState(initialSession || defaultSessionForDate().value);
  const [testId, setTestId] = useState('');
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNow, setSavedNow] = useState<Record<string, string>>({});
  const [skipped, setSkipped] = useState<Set<string>>(new Set());

  const activeClass = classes.find((c) => c.key === selectedClassKey) || classes[0];
  const tests = useMemo(
    () => (activeClass ? defaultTestsForGrade(activeClass.grade, KIFT_BATTERIES) : []),
    [activeClass?.grade],
  );
  const activeTest = tests.find((t) => t.id === testId) || tests[0];
  const roster = activeClass?.students || [];
  const student = roster[Math.min(index, Math.max(roster.length - 1, 0))];
  const academicYear = getAcademicYearLabel();

  const savedValueFor = (studentId: string): string | undefined => {
    const local = savedNow[`${studentId}_${activeTest?.id}_${session}`];
    if (local) return local;
    const found = results.find(
      (r) =>
        r.studentId === studentId &&
        r.testId === activeTest?.id &&
        (r.term || 'Baseline') === session &&
        resultAcademicYear(r) === academicYear &&
        String(r.value ?? '').trim(),
    );
    return found?.value;
  };
  const doneCount = roster.filter((s) => savedValueFor(s.id)).length;

  // Prefill the pad when moving to a student who already has a score.
  useEffect(() => {
    if (student && activeTest) setValue(savedValueFor(student.id) || '');
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student?.id, activeTest?.id, session]);

  if (!activeClass || !activeTest || !student) {
    const hasRegister = students.length > 0;
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-end sm:items-center justify-center p-3">
        <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-3">
          <h3 className="text-xl font-black text-[#0D2B52]">
            {hasRegister ? 'Test list could not be loaded' : 'Add students first'}
          </h3>
          <p className="text-sm text-slate-600">
            {hasRegister
              ? `Your ${students.length} students are already in the register — you do not need to add names again. No test list was found for this class; please check the class grade and try again, or enter scores from the Fitness Tests page.`
              : 'Quick test entry needs a class register. Add your class and paste student names — it takes one minute.'}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] w-full px-5 py-3 bg-[#0D2B52] text-white rounded-2xl font-black text-sm cursor-pointer"
          >
            OK
          </button>
        </div>
      </div>
    );
  }

  const goNext = () => {
    if (index + 1 < roster.length) {
      setIndex(index + 1);
    } else {
      toast.success(`${activeClass.label} ${activeTest.name} entry finished.`);
      onDone?.();
      onClose();
    }
  };

  const saveAndNext = async () => {
    const clean = value.trim();
    if (!clean) {
      setError('Enter the score, or tap Not tested / Skip.');
      return;
    }
    const kind = detectKheloTestKind(activeTest.name) || detectKheloTestKind(activeTest.id);
    if (kind) {
      const invalid = validateKheloValue(kind, clean);
      if (invalid) {
        setError(invalid);
        return;
      }
    }
    if (!auth.currentUser) {
      setError('Please log in to save results.');
      return;
    }
    if (!consentGate.guard('record_fitness', normalizedClassKey(student.grade, student.section))) return;
    setSaving(true);
    try {
      const existing = results.find(
        (r) =>
          r.studentId === student.id &&
          r.testId === activeTest.id &&
          (r.term || 'Baseline') === session,
      );
      await fitnessService.saveResult({
        id: existing?.id || `${student.id}_${activeTest.id}_${session.replace(/\s+/g, '_')}`,
        teacherId: auth.currentUser.uid,
        schoolId: student.schoolId || userProfile?.schoolId || `personal_${auth.currentUser.uid}`,
        studentId: student.id,
        testId: activeTest.id,
        testName: activeTest.name,
        value: clean,
        unit: activeTest.unit,
        date: new Date().toISOString(),
        term: session,
        academicYear,
      });
      setSavedNow((prev) => ({ ...prev, [`${student.id}_${activeTest.id}_${session}`]: clean }));
      goNext();
    } catch (err: any) {
      setError(err?.message || 'Could not save. Check internet and try again.');
    } finally {
      setSaving(false);
    }
  };

  const skip = () => {
    setSkipped((prev) => new Set(prev).add(student.id));
    goNext();
  };

  const padKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-[#F5F7FA] w-full max-w-lg max-h-[96dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl">
        <div className="sticky top-0 bg-[#0D2B52] text-white px-4 py-3 flex items-center justify-between gap-3 z-10">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#D4A017]">
              Quick test entry
            </p>
            <h3 className="text-lg font-black leading-tight">
              {activeClass.label} · {activeTest.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick entry"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Class chips */}
          <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Choose class">
            {classes.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => { setSelectedClassKey(c.key); setIndex(0); setTestId(''); }}
                className={`min-h-[44px] px-4 py-2 rounded-full font-black text-sm whitespace-nowrap cursor-pointer border-2 ${
                  c.key === activeClass.key
                    ? 'bg-[#0D2B52] text-white border-[#0D2B52]'
                    : 'bg-white text-[#0D2B52] border-slate-300'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Session + test pickers: defaults already chosen, change only if needed */}
          <div className="grid grid-cols-3 gap-2" aria-label="Choose session">
            {TEST_SESSIONS.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setSession(s.value)}
                className={`min-h-[44px] px-2 py-2 rounded-xl font-extrabold text-xs cursor-pointer border-2 ${
                  session === s.value
                    ? 'bg-[#D4A017] text-[#0D2B52] border-[#D4A017]'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Choose test">
            {tests.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => { setTestId(t.id); setIndex(0); }}
                className={`min-h-[44px] px-3 py-2 rounded-full font-bold text-xs whitespace-nowrap cursor-pointer border-2 ${
                  t.id === activeTest.id
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>

          <p className="text-xs font-bold text-slate-600">
            {doneCount} of {roster.length} done for this test
            {skipped.size > 0 ? ` · ${skipped.size} skipped (not tested)` : ''} · {academicYear}
          </p>
          <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all"
              style={{ width: `${roster.length ? (doneCount / roster.length) * 100 : 0}%` }}
            />
          </div>

          {/* Current student */}
          <div className="bg-white border-2 border-slate-200 rounded-3xl p-4 text-center space-y-1">
            <p className="text-xs font-extrabold uppercase tracking-widest text-slate-500">
              Student {index + 1} of {roster.length} · Roll {student.rollNumber}
            </p>
            <h4 className="text-2xl font-black text-[#0D2B52] leading-tight">{student.name}</h4>
            <p className="text-sm font-bold text-slate-600">
              {activeTest.name} ({activeTest.unit})
              {activeTest.scoringGuide ? ` — ${activeTest.scoringGuide}` : ''}
            </p>
            <input
              value={value}
              onChange={(e) => setValue(e.target.value.replace(/[^0-9.:/]/g, ''))}
              inputMode="decimal"
              placeholder="Score"
              aria-label={`Score for ${student.name}`}
              className="mt-2 w-full text-center text-4xl font-black text-[#0D2B52] bg-[#F5F7FA] border-2 border-[#D4A017] rounded-2xl py-3 outline-none"
            />
            {error && <p className="text-sm font-bold text-rose-700 pt-1">{error}</p>}
          </div>

          {/* Big number pad */}
          <div className="grid grid-cols-3 gap-2">
            {padKeys.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setValue((v) => applyKeypadKey(v, key))}
                aria-label={key === 'back' ? 'Delete last digit' : key}
                className="min-h-[60px] rounded-2xl bg-white border-2 border-slate-300 text-2xl font-black text-[#0D2B52] active:bg-[#D4A017]/30 cursor-pointer flex items-center justify-center"
              >
                {key === 'back' ? <Delete size={26} /> : key}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setValue((v) => applyKeypadKey(v, ':'))}
              className="min-h-[48px] rounded-2xl bg-white border-2 border-slate-300 font-black text-[#0D2B52] cursor-pointer"
            >
              : &nbsp;(min:sec, 600m)
            </button>
            <button
              type="button"
              onClick={() => setValue((v) => applyKeypadKey(v, '/'))}
              className="min-h-[48px] rounded-2xl bg-white border-2 border-slate-300 font-black text-[#0D2B52] cursor-pointer"
            >
              / &nbsp;(BMI weight/height)
            </button>
          </div>

          <div className="grid grid-cols-[auto_1fr_auto] gap-2 pb-2">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex(Math.max(0, index - 1))}
              aria-label="Previous student"
              className="min-h-[56px] min-w-[56px] rounded-2xl bg-white border-2 border-slate-300 font-black text-[#0D2B52] disabled:opacity-40 cursor-pointer flex items-center justify-center"
            >
              <ArrowLeft size={22} />
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveAndNext()}
              className="min-h-[56px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-base cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {saving ? <Loader2 size={20} className="animate-spin" /> : <Check size={20} />}
              Save &amp; Next
            </button>
            <button
              type="button"
              onClick={skip}
              className="min-h-[56px] px-4 rounded-2xl bg-white border-2 border-slate-300 font-black text-slate-700 cursor-pointer flex items-center gap-1"
            >
              <FastForward size={18} /> Skip
            </button>
          </div>
          <button
            type="button"
            onClick={skip}
            className="w-full min-h-[44px] text-sm font-bold text-slate-600 underline cursor-pointer flex items-center justify-center gap-1"
          >
            Not tested / absent — move to next <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
