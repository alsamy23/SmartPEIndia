import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Sparkles,
  Timer,
  Users,
} from 'lucide-react';
import { fitnessService, Student } from '../services/fitnessService.ts';
import type { FitnessResult } from '../types.ts';
import { auth } from '../services/firebase.ts';
import { toast } from '../services/toast.ts';
import { ConsentGateBanner, useConsentGate, LOCAL_DEVICE_SCHOOL_ID } from './privacy/ConsentGateBanner.tsx';
import { classKey } from '../utils/consentGate.ts';
import {
  buildStudentsFromNames,
  classProgress,
  defaultSessionForDate,
  groupClasses,
  parsePastedNames,
  setupChecklist,
  teacherNextStep,
} from '../utils/teacherFlow.ts';
import { QuickTestEntry } from './fitness/QuickTestEntry.tsx';

interface TeacherHomeProps {
  user: any;
  onNavigate?: (tab: any) => void;
}

const GRADES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
const SECTIONS = ['A', 'B', 'C', 'D', 'E'];

/**
 * Logged-in teacher home: one next step, guided setup wizard, classes,
 * pending baseline/term, and three quick buttons. Everything else stays
 * below on the dashboard under More tools — nothing is removed.
 */
const TeacherHome: React.FC<TeacherHomeProps> = ({ user, onNavigate }) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [results, setResults] = useState<FitnessResult[]>([]);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showWizard, setShowWizard] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [grade, setGrade] = useState('6');
  const [section, setSection] = useState('A');
  const [namesText, setNamesText] = useState('');
  const [adding, setAdding] = useState(false);
  const [quickEntry, setQuickEntry] = useState<{ classKey?: string; session?: string } | null>(null);

  const consentSchoolId =
    userProfile?.schoolId || (auth.currentUser ? `personal_${auth.currentUser.uid}` : LOCAL_DEVICE_SCHOOL_ID);
  const consentGate = useConsentGate(
    consentSchoolId,
    auth.currentUser
      ? {
          uid: auth.currentUser.uid,
          name: userProfile?.displayName || auth.currentUser.displayName || undefined,
          email: userProfile?.email || auth.currentUser.email || undefined,
        }
      : null,
  );

  useEffect(() => {
    if (!auth.currentUser) {
      setLoading(false);
      return;
    }
    let unsubStudents: (() => void) | undefined;
    let unsubResults: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      try {
        const profile = await fitnessService.getSchoolMember(auth.currentUser!.uid);
        if (cancelled) return;
        setUserProfile(profile);
        const isAdmin = profile?.role === 'admin';
        unsubStudents = fitnessService.subscribeToStudents(
          auth.currentUser!.uid,
          profile?.schoolId,
          isAdmin,
          (data) => {
            setStudents(data);
            setLoading(false);
          },
        );
        unsubResults = fitnessService.subscribeToResults(
          auth.currentUser!.uid,
          profile?.schoolId,
          isAdmin,
          setResults,
        );
      } catch {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      unsubStudents?.();
      unsubResults?.();
    };
  }, [user?.uid]);

  const classes = useMemo(() => groupClasses(students), [students]);
  const progress = useMemo(() => classProgress(students, results), [students, results]);
  const nextStep = useMemo(() => teacherNextStep(students, results), [students, results]);
  const checklist = useMemo(() => setupChecklist(students, results), [students, results]);
  const parsedNames = useMemo(() => parsePastedNames(namesText), [namesText]);
  const session = defaultSessionForDate();

  const openNextStep = () => {
    if (nextStep.id === 'add_class' || nextStep.id === 'add_students') {
      setWizardStep(1);
      setShowWizard(true);
    } else if (nextStep.id === 'baseline' || nextStep.id === 'term_test') {
      setQuickEntry({ classKey: nextStep.classKey, session: nextStep.session?.value });
    } else {
      onNavigate?.('fitness-reports');
    }
  };

  const addStudents = async () => {
    if (!auth.currentUser) return;
    if (parsedNames.length === 0) {
      toast.error('Paste student names, one name per line.');
      return;
    }
    if (!consentGate.guard('add_student', classKey(grade, section))) return;
    setAdding(true);
    try {
      const schoolId = userProfile?.schoolId || `personal_${auth.currentUser.uid}`;
      const existingInClass = students.filter(
        (s) => classKey(s.grade, s.section) === classKey(grade, section),
      );
      const { students: created, skippedDuplicates } = buildStudentsFromNames({
        names: parsedNames,
        grade,
        section,
        teacherId: auth.currentUser.uid,
        schoolId,
        existingInClass,
      });
      if (created.length > 0) await fitnessService.bulkSaveStudents(created);
      toast.success(
        `${created.length} students added to Class ${grade}-${section}` +
          (skippedDuplicates.length ? ` (${skippedDuplicates.length} already present, skipped)` : '') +
          '.',
      );
      setNamesText('');
      setWizardStep(3);
    } catch (err: any) {
      toast.error(err?.message || 'Could not add students. Check internet and try again.');
    } finally {
      setAdding(false);
    }
  };

  const firstName = String(user?.displayName || '').trim().split(' ')[0];

  return (
    <section aria-label="Teacher home" className="space-y-4">
      <div className="bg-white border-2 border-[#0D2B52] rounded-3xl p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#D4A017]">
              Today&apos;s next step{firstName ? `, ${firstName}` : ''}
            </p>
            <h2 className="text-xl sm:text-2xl font-black text-[#0D2B52] font-display leading-tight">
              {loading ? 'Loading your classes…' : nextStep.title}
            </h2>
            {!loading && <p className="text-sm text-slate-600 mt-1 max-w-2xl">{nextStep.detail}</p>}
          </div>
          {loading && <Loader2 className="animate-spin text-[#0D2B52]" size={24} />}
        </div>

        {/* Setup checklist: 1 class, 2 students, 3 baseline, 4 done */}
        <ol className="grid grid-cols-4 gap-2" aria-label="Setup checklist">
          {checklist.map((step, i) => (
            <li
              key={step.id}
              className={`rounded-2xl border-2 px-2 py-2.5 text-center ${
                step.done
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                  : 'bg-[#F5F7FA] border-slate-300 text-slate-600'
              }`}
            >
              <span className="flex items-center justify-center gap-1 text-[11px] sm:text-xs font-black">
                {step.done ? <CheckCircle2 size={15} /> : <span>{i + 1}</span>}
                <span className="hidden sm:inline">{step.label}</span>
                <span className="sm:hidden">{step.label.split(' ')[0]}</span>
              </span>
            </li>
          ))}
        </ol>

        {!loading && (
          <button
            type="button"
            onClick={openNextStep}
            className="min-h-[52px] w-full sm:w-auto px-6 py-3 bg-[#D4A017] hover:bg-[#BE8E14] text-[#0D2B52] rounded-2xl font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {nextStep.actionLabel} <ArrowRight size={18} />
          </button>
        )}

        {/* Three quick buttons only — everything else is More tools below */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => onNavigate?.('cbse-pe-lesson-planner')}
            className="min-h-[56px] px-2 py-3 bg-[#0D2B52] text-white rounded-2xl font-black text-xs sm:text-sm inline-flex flex-col sm:flex-row items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sparkles size={18} className="text-[#D4A017]" /> Lesson Plan
          </button>
          <button
            type="button"
            onClick={() =>
              students.length > 0
                ? setQuickEntry({ session: session.value })
                : (setWizardStep(1), setShowWizard(true))
            }
            className="min-h-[56px] px-2 py-3 bg-emerald-600 text-white rounded-2xl font-black text-xs sm:text-sm inline-flex flex-col sm:flex-row items-center justify-center gap-1.5 cursor-pointer"
          >
            <Timer size={18} /> Enter Test
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.('fitness-reports')}
            className="min-h-[56px] px-2 py-3 bg-white border-2 border-[#0D2B52] text-[#0D2B52] rounded-2xl font-black text-xs sm:text-sm inline-flex flex-col sm:flex-row items-center justify-center gap-1.5 cursor-pointer"
          >
            <BarChart3 size={18} /> Report
          </button>
        </div>

        {/* Classes + pending */}
        {classes.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-black text-[#0D2B52] flex items-center gap-2">
              <Users size={16} /> My classes
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {progress.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() =>
                    setQuickEntry({
                      classKey: p.key,
                      session: p.pendingBaseline > 0 ? 'Baseline' : session.value,
                    })
                  }
                  className="text-left bg-[#F5F7FA] hover:bg-slate-100 border-2 border-slate-200 rounded-2xl px-4 py-3 cursor-pointer"
                >
                  <span className="font-black text-[#0D2B52]">{p.label}</span>
                  <span className="block text-xs font-bold text-slate-600 mt-0.5">
                    {p.totalStudents} students · Baseline {p.baselineDone}/{p.totalStudents}
                    {p.pendingBaseline > 0
                      ? ` · ${p.pendingBaseline} pending`
                      : ` · Term test ${p.latestDone}/${p.totalStudents}`}
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => { setWizardStep(1); setShowWizard(true); }}
                className="text-left bg-white hover:bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl px-4 py-3 font-black text-[#0D2B52] cursor-pointer"
              >
                + Add another class
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Guided setup wizard */}
      {showWizard && (
        <div className="bg-white border-2 border-[#D4A017] rounded-3xl p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#D4A017]">
                Easy setup · Step {wizardStep} of 3
              </p>
              <h3 className="text-lg sm:text-xl font-black text-[#0D2B52]">
                {wizardStep === 1 && '1. Choose your class'}
                {wizardStep === 2 && '2. Paste student names'}
                {wizardStep === 3 && '3. Baseline test'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowWizard(false)}
              className="min-h-[44px] px-3 py-2 rounded-xl border-2 border-slate-300 font-bold text-sm cursor-pointer"
            >
              Close
            </button>
          </div>

          {wizardStep === 1 && (
            <div className="space-y-3">
              <p className="text-sm font-bold text-slate-600">Class</p>
              <div className="grid grid-cols-6 gap-2">
                {GRADES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGrade(g)}
                    className={`min-h-[48px] rounded-xl font-black cursor-pointer border-2 ${
                      grade === g
                        ? 'bg-[#0D2B52] text-white border-[#0D2B52]'
                        : 'bg-white text-[#0D2B52] border-slate-300'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <p className="text-sm font-bold text-slate-600">Section</p>
              <div className="grid grid-cols-5 gap-2">
                {SECTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSection(s)}
                    className={`min-h-[48px] rounded-xl font-black cursor-pointer border-2 ${
                      section === s
                        ? 'bg-[#D4A017] text-[#0D2B52] border-[#D4A017]'
                        : 'bg-white text-[#0D2B52] border-slate-300'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setWizardStep(2)}
                className="min-h-[52px] w-full px-6 py-3 bg-[#0D2B52] text-white rounded-2xl font-black cursor-pointer inline-flex items-center justify-center gap-2"
              >
                Class {grade}-{section} — Next <ArrowRight size={18} />
              </button>
            </div>
          )}

          {wizardStep === 2 && (
            <div className="space-y-3">
              <ConsentGateBanner
                gate={consentGate}
                requiredScopes={['student_records', 'fitness_recording']}
                existingStudentCount={students.length}
              />
              <label className="block text-sm font-bold text-slate-700" htmlFor="paste-names">
                Paste names for Class {grade}-{section} — one name per line. Roll numbers automatic.
                No date of birth, no medical details.
              </label>
              <textarea
                id="paste-names"
                value={namesText}
                onChange={(e) => setNamesText(e.target.value)}
                rows={8}
                placeholder={'Aarav Sharma\nMeera Nair\nKabir Singh\nDiya Patel'}
                className="w-full border-2 border-slate-300 focus:border-[#D4A017] rounded-2xl p-4 text-base font-medium outline-none"
              />
              <p className="text-xs font-bold text-slate-600">
                {parsedNames.length} name{parsedNames.length === 1 ? '' : 's'} ready
                {parsedNames.length > 0 ? `: ${parsedNames.slice(0, 3).join(', ')}${parsedNames.length > 3 ? '…' : ''}` : ''}
                {' '}· Or use CSV import in Student Directory.
              </p>
              <div className="grid grid-cols-[auto_1fr] gap-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(1)}
                  className="min-h-[52px] px-4 py-3 rounded-2xl border-2 border-slate-300 font-black cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={adding || parsedNames.length === 0}
                  onClick={() => void addStudents()}
                  className="min-h-[52px] px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  {adding ? <Loader2 size={18} className="animate-spin" /> : <ClipboardList size={18} />}
                  Add {parsedNames.length || ''} students
                </button>
              </div>
            </div>
          )}

          {wizardStep === 3 && (
            <div className="space-y-3">
              <p className="text-sm text-slate-700 font-medium">
                Students saved. Now take one baseline test on the ground: pick a test, call each
                student, tap the score on the big number pad, Save &amp; Next. Absent students:
                tap Skip — never guess a score.
              </p>
              <button
                type="button"
                onClick={() => {
                  setShowWizard(false);
                  setQuickEntry({ classKey: classKey(grade, section), session: 'Baseline' });
                }}
                className="min-h-[52px] w-full px-6 py-3 bg-[#D4A017] text-[#0D2B52] rounded-2xl font-black cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Timer size={18} /> Start baseline test — Class {grade}-{section}
              </button>
              <button
                type="button"
                onClick={() => setShowWizard(false)}
                className="min-h-[44px] w-full text-sm font-bold text-slate-600 underline cursor-pointer"
              >
                Do it later — dashboard will remind me
              </button>
            </div>
          )}
        </div>
      )}

      <p className="text-xs font-extrabold uppercase tracking-widest text-slate-500 px-1">
        More tools below
      </p>

      {quickEntry && (
        <QuickTestEntry
          students={students}
          results={results}
          userProfile={userProfile}
          consentGate={consentGate}
          initialClassKey={quickEntry.classKey}
          initialSession={quickEntry.session}
          onClose={() => setQuickEntry(null)}
        />
      )}
    </section>
  );
};

export default TeacherHome;
