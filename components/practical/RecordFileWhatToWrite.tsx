import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Info,
  Loader2,
  Printer,
  Share2,
  Trophy,
  UserCheck
} from 'lucide-react';
import type {
  RecordFileSectionId,
  RecordFileSelectionDraft,
  RecordFileSpread,
  StudentCoverDetails,
  YogaDiseaseId
} from './recordFileTypes.ts';
import {
  RECORD_FILE_DRAFT_KEY,
  RECORD_FILE_NOTE_LINES,
  RECORD_FILE_SECTIONS,
  YOGA_ASANAS,
  YOGA_DISEASES,
  buildRecordFileSpreads,
  calculateRecordFileProgress,
  getDefaultSelectedAsanas,
  validateObservationInput
} from './recordFileData.ts';
import { RecordFileDiagram } from './recordFileDiagrams.tsx';
import { RecordFilePrintSheets } from './RecordFilePrintSheets.tsx';
import { generateRecordFileSpreadsPdf } from './RecordFileSpreadPdf.ts';
import {
  StudentPrivacyNotice,
  ToolEmptyState,
  ToolUsabilityBar,
  clearToolDraft,
  loadToolDraft,
  saveToolDraft
} from '../common/ToolUsabilityBar.tsx';
import { safeOpenExternal } from '../../utils/safeBrowser.ts';
import { toast } from '../../services/toast.ts';
import { trackEvent } from '../../services/analytics.ts';

const EMPTY_COVER: StudentCoverDetails = {
  studentName: '',
  className: '',
  rollNo: '',
  schoolName: ''
};

const WIDTH_STEPS = [
  'w-0', 'w-[5%]', 'w-[10%]', 'w-[15%]', 'w-[20%]', 'w-[25%]',
  'w-[30%]', 'w-[35%]', 'w-[40%]', 'w-[45%]', 'w-[50%]', 'w-[55%]',
  'w-[60%]', 'w-[65%]', 'w-[70%]', 'w-[75%]', 'w-[80%]', 'w-[85%]',
  'w-[90%]', 'w-[95%]', 'w-full'
];
const progressWidthClass = (pct: number): string =>
  WIDTH_STEPS[Math.max(0, Math.min(20, Math.round(pct / 5)))];

function sanitizeAsanaSelection(
  raw: Partial<Record<YogaDiseaseId, string[]>> | undefined
): Record<YogaDiseaseId, string[]> {
  const defaults = getDefaultSelectedAsanas();
  if (!raw) return defaults;
  const out = { ...defaults };
  for (const d of YOGA_DISEASES) {
    const picked = raw[d.id];
    if (Array.isArray(picked)) {
      const valid = picked.filter((id) => d.asanaIds.includes(id));
      out[d.id] = Array.from(new Set(valid));
    }
  }
  return out;
}

export interface RecordFileWhatToWriteProps {
  showExtraPracticals: boolean;
  onToggleExtraPracticals: () => void;
  currentUserUid: string | null;
  gamesList: string[];
}

type PendingAction = 'print' | 'pdf' | 'whatsapp' | null;

export const RecordFileWhatToWrite: React.FC<RecordFileWhatToWriteProps> = ({
  showExtraPracticals,
  onToggleExtraPracticals,
  currentUserUid,
  gamesList
}) => {
  const initialDraft = useMemo(
    () => loadToolDraft<RecordFileSelectionDraft>(RECORD_FILE_DRAFT_KEY),
    []
  );

  // Saved selection state (NEVER contains student cover details or observation readings)
  const [selectedGame, setSelectedGame] = useState<string>(() =>
    initialDraft?.selectedGame && gamesList.includes(initialDraft.selectedGame)
      ? initialDraft.selectedGame
      : ''
  );
  const [selectedAsanasByDisease, setSelectedAsanasByDisease] = useState<
    Record<YogaDiseaseId, string[]>
  >(() => sanitizeAsanaSelection(initialDraft?.selectedAsanasByDisease));
  const [completedIds, setCompletedIds] = useState<string[]>(() =>
    Array.isArray(initialDraft?.completedIds) ? initialDraft.completedIds : []
  );
  const [draftSaved, setDraftSaved] = useState<boolean>(() => Boolean(initialDraft));

  // Transient UI state (NEVER saved to storage)
  const [activeSection, setActiveSection] = useState<RecordFileSectionId>('practical-1');
  const [activeSpreadId, setActiveSpreadId] = useState<string>('p1-intro');
  const [showGamePicker, setShowGamePicker] = useState<boolean>(false);
  const [showYogaSelector, setShowYogaSelector] = useState<boolean>(false);
  const [expandedDiseases, setExpandedDiseases] = useState<Record<string, boolean>>({});
  const [showCoverForm, setShowCoverForm] = useState<boolean>(false);
  const [cover, setCover] = useState<StudentCoverDetails>(EMPTY_COVER);
  const [observations, setObservations] = useState<Record<string, string>>({});
  const [obsErrors, setObsErrors] = useState<Record<string, string>>({});
  const [isExample, setIsExample] = useState<boolean>(false);
  const [exampleCompletedIds, setExampleCompletedIds] = useState<string[]>([]);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [pdfLoading, setPdfLoading] = useState<boolean>(false);
  const [manualStep, setManualStep] = useState<1 | 2 | 3 | null>(null);

  const spreadTopRef = useRef<HTMLDivElement | null>(null);
  const finalBarRef = useRef<HTMLDivElement | null>(null);
  const prevUidRef = useRef<string | null>(currentUserUid);
  const hydratedRef = useRef<boolean>(false);

  // Auto-save selection draft ONLY (never cover, observations, or example preview)
  useEffect(() => {
    if (!hydratedRef.current) {
      hydratedRef.current = true;
      return;
    }
    if (isExample) return;
    const payload: RecordFileSelectionDraft = {
      selectedGame,
      selectedAsanasByDisease,
      completedIds,
      showExtraPracticals
    };
    const ok = saveToolDraft(RECORD_FILE_DRAFT_KEY, payload);
    setDraftSaved(ok);
  }, [selectedGame, selectedAsanasByDisease, completedIds, showExtraPracticals, isExample]);

  // Clear draft and in-memory private entries immediately on logout
  useEffect(() => {
    if (prevUidRef.current !== null && currentUserUid === null) {
      clearToolDraft(RECORD_FILE_DRAFT_KEY);
      setSelectedGame('');
      setSelectedAsanasByDisease(getDefaultSelectedAsanas());
      setCompletedIds([]);
      setCover(EMPTY_COVER);
      setObservations({});
      setObsErrors({});
      setIsExample(false);
      setExampleCompletedIds([]);
      setDraftSaved(false);
      setShowGamePicker(false);
      setShowCoverForm(false);
      setPendingAction(null);
    }
    prevUidRef.current = currentUserUid;
  }, [currentUserUid]);

  const defaultAsanas = useMemo(() => getDefaultSelectedAsanas(), []);
  const effectiveGame = isExample ? selectedGame || 'Basketball' : selectedGame;
  const effectiveAsanas = isExample ? defaultAsanas : selectedAsanasByDisease;
  const effectiveCompletedSet = useMemo(
    () => new Set(isExample ? exampleCompletedIds : completedIds),
    [isExample, exampleCompletedIds, completedIds]
  );

  const built = useMemo(
    () =>
      buildRecordFileSpreads({
        selectedGame: effectiveGame,
        selectedAsanasByDisease: effectiveAsanas,
        showExtraPracticals
      }),
    [effectiveGame, effectiveAsanas, showExtraPracticals]
  );

  const progress = useMemo(
    () => calculateRecordFileProgress(built, effectiveCompletedSet),
    [built, effectiveCompletedSet]
  );

  const sectionSpreads: RecordFileSpread[] = useMemo(() => {
    switch (activeSection) {
      case 'practical-1':
        return built.practical1;
      case 'practical-2':
        return built.practical2;
      case 'practical-3':
        return built.practical3;
      case 'theory-extra':
        return built.theoryExtra;
    }
  }, [activeSection, built]);

  const activeIndex = useMemo(() => {
    const idx = sectionSpreads.findIndex((s) => s.id === activeSpreadId);
    return idx >= 0 ? idx : 0;
  }, [sectionSpreads, activeSpreadId]);

  const activeSpread: RecordFileSpread | null = sectionSpreads[activeIndex] ?? null;

  useEffect(() => {
    trackEvent('tool_start', {
      tool_name: 'cbse_record_file',
      route_path: '/cbse-pe-record-file'
    });
  }, []);

  // Keep activeSpreadId valid when changing game or yoga selection
  useEffect(() => {
    if (sectionSpreads.length > 0 && !sectionSpreads.some((s) => s.id === activeSpreadId)) {
      setActiveSpreadId(sectionSpreads[0].id);
    }
  }, [sectionSpreads, activeSpreadId]);

  const currentStep: 1 | 2 | 3 = useMemo(() => {
    if (manualStep) return manualStep;
    if (!effectiveGame) return 1;
    if (progress.compulsoryPercent >= 80) return 3;
    return 2;
  }, [manualStep, effectiveGame, progress.compulsoryPercent]);

  const handleToggleExample = () => {
    const next = !isExample;
    setPendingAction(null);
    setIsExample(next);
    if (next) {
      setExampleCompletedIds(['p1-intro', 'p1-bmi']);
      toast.info('Preview only sample active. Zero demo names or stats — nothing will be saved.');
    } else {
      setExampleCompletedIds([]);
    }
  };

  const handleClearDraft = () => {
    clearToolDraft(RECORD_FILE_DRAFT_KEY);
    setSelectedGame('');
    setSelectedAsanasByDisease(getDefaultSelectedAsanas());
    setCompletedIds([]);
    setDraftSaved(false);
    setShowGamePicker(false);
    setPendingAction(null);
    toast.success('Selection draft cleared.');
  };

  const switchSection = (sec: RecordFileSectionId, targetSpreadId?: string) => {
    setActiveSection(sec);
    setManualStep(sec === 'practical-3' && !effectiveGame ? 1 : 2);
    if (targetSpreadId) {
      setActiveSpreadId(targetSpreadId);
    } else {
      const list =
        sec === 'practical-1'
          ? built.practical1
          : sec === 'practical-2'
          ? built.practical2
          : sec === 'practical-3'
          ? built.practical3
          : built.theoryExtra;
      if (list[0]) setActiveSpreadId(list[0].id);
    }
  };

  const toggleDone = (id: string) => {
    if (isExample) {
      setExampleCompletedIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
      return;
    }
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleDiseaseAsana = (diseaseId: YogaDiseaseId, asanaId: string) => {
    if (isExample) {
      toast.info('Exit Example first to change your own yoga selection.');
      return;
    }
    setSelectedAsanasByDisease((prev) => {
      const current = prev[diseaseId] || [];
      if (current.includes(asanaId)) {
        return { ...prev, [diseaseId]: current.filter((x) => x !== asanaId) };
      }
      return { ...prev, [diseaseId]: [...current, asanaId] };
    });
  };

  const handlePickGame = (game: string) => {
    if (isExample) {
      toast.info('Exit Example first to choose your own game.');
      return;
    }
    setSelectedGame(game);
    setShowGamePicker(false);
    setManualStep(2);
    const nextList = buildRecordFileSpreads({
      selectedGame: game,
      selectedAsanasByDisease,
      showExtraPracticals
    }).practical3;
    if (nextList[0]) setActiveSpreadId(nextList[0].id);
    toast.success(`${game} selected for Practical 3 (11 spreads ready).`);
  };

  const handleObservationChange = (
    spreadId: string,
    rowIdx: number,
    colKey: string,
    validationKind: string | undefined,
    value: string
  ) => {
    if (isExample) return;
    const cellKey = `${spreadId}__${rowIdx}__${colKey}`;
    setObservations((prev) => ({ ...prev, [cellKey]: value }));
    const err = validateObservationInput(validationKind, value);
    setObsErrors((prev) => {
      const next = { ...prev };
      if (err) next[cellKey] = err;
      else delete next[cellKey];
      return next;
    });
  };

  const goPrev = () => {
    if (activeIndex > 0) {
      setActiveSpreadId(sectionSpreads[activeIndex - 1].id);
      spreadTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const goNext = () => {
    if (activeIndex < sectionSpreads.length - 1) {
      setActiveSpreadId(sectionSpreads[activeIndex + 1].id);
      spreadTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Compute missing items warning list before Print / PDF / WhatsApp
  const missingItems = useMemo(() => {
    const items: string[] = [];
    if (!effectiveGame) {
      items.push('Practical 3 game is not selected yet (pick 1 IOA recognised sport or game).');
    }
    const underPicked = YOGA_DISEASES.filter(
      (d) => (effectiveAsanas[d.id]?.length || 0) < 2
    );
    if (underPicked.length > 0) {
      items.push(
        `Practical 2: fewer than 2 yoga asanas selected for ${underPicked.map((d) => d.name).join(', ')}.`
      );
    }
    const activeErrCount = Object.keys(obsErrors).length;
    if (activeErrCount > 0) {
      items.push(`${activeErrCount} observation number(s) look out of range. Please check.`);
    }
    const remainingCompulsory = progress.compulsoryTotal - progress.compulsoryDone;
    if (remainingCompulsory > 0) {
      items.push(
        `${remainingCompulsory} compulsory/selected spread(s) are not ticked done yet (${progress.compulsoryDone}/${progress.compulsoryTotal}).`
      );
    }
    if (showExtraPracticals) {
      const remainingExtra = progress.extraTotal - progress.extraDone;
      if (remainingExtra > 0) {
        items.push(
          `School Extra Practicals switch is ON: ${remainingExtra} of ${progress.extraTotal} extra sheet(s) not ticked done yet.`
        );
      }
    }
    if (
      !isExample &&
      !cover.studentName.trim() &&
      !cover.className.trim() &&
      !cover.rollNo.trim() &&
      !cover.schoolName.trim()
    ) {
      items.push('Student cover line (Name, Class, Roll No, School) is blank — it will print as neat blank lines to write by hand.');
    }
    return items;
  }, [effectiveGame, effectiveAsanas, obsErrors, progress, showExtraPracticals, cover, isExample]);

  const executeFinalAction = async (action: Exclude<PendingAction, null>) => {
    setPendingAction(null);
    if (action === 'print') {
      trackEvent('print_click', {
        tool_name: 'cbse_record_file',
        route_path: '/cbse-pe-record-file'
      });
      window.print();
      return;
    }
    if (action === 'pdf') {
      setPdfLoading(true);
      try {
        await generateRecordFileSpreadsPdf({
          spreads: built.printableSpreads,
          cover,
          observations,
          selectedGame: effectiveGame,
          isExample
        });
        trackEvent('pdf_download', {
          tool_name: 'cbse_record_file',
          route_path: '/cbse-pe-record-file'
        });
        trackEvent('tool_complete', {
          tool_name: 'cbse_record_file',
          route_path: '/cbse-pe-record-file',
          method: 'pdf_export'
        });
        toast.success(`PDF downloaded (${built.printableSpreads.length} selected spreads).`);
      } catch {
        toast.error('Could not build the PDF. Please try Print and save as PDF.');
      } finally {
        setPdfLoading(false);
      }
      return;
    }
    trackEvent('whatsapp_click', {
      source: 'record_file_final_actions',
      tool_name: 'cbse_record_file',
      route_path: '/cbse-pe-record-file'
    });
    // Share summary only on WhatsApp — NEVER include student names, roll numbers, or scores
    const summaryLines = [
      'SMART PE INDIA | Plan Smarter. Teach Better.',
      'CBSE PE Record File — What to Write Plan',
      `• Practical 1 (SAI Khelo India): ${built.practical1.length} spreads`,
      `• Practical 2 (Yoga Asanas): ${built.practical2Printable.length} printable spreads`,
      `• Practical 3 (Game): ${effectiveGame || 'Not chosen yet'} (${built.practical3.length} spreads)`,
      `• School Extra Practicals (Unit 6): ${showExtraPracticals ? `ON (${built.theoryExtra.length} spreads)` : 'OFF (not compulsory)'}`,
      `Total selected sheets: ${built.printableSpreads.length}`,
      'Free to try at https://smartpeindia.app/cbse-pe-record-file'
    ];
    safeOpenExternal(
      `https://wa.me/?text=${encodeURIComponent(summaryLines.join('\n'))}`,
      'Opening WhatsApp with your Record File summary.'
    );
  };

  const requestFinalAction = (action: Exclude<PendingAction, null>) => {
    if (missingItems.length > 0) {
      setPendingAction(action);
      return;
    }
    void executeFinalAction(action);
  };

  const activeSpreadErrors = useMemo(() => {
    if (!activeSpread) return [];
    const prefix = `${activeSpread.id}__`;
    return Object.entries(obsErrors)
      .filter(([k]) => k.startsWith(prefix))
      .map(([, msg]) => msg);
  }, [activeSpread, obsErrors]);

  return (
    <div className="space-y-5 min-w-0">
      <div className="rf-screen-only print:hidden space-y-5 min-w-0">
        {/* Step 1, Step 2, Step 3 Progress + Free to try + See Example */}
        <ToolUsabilityBar
          steps={['Pick yoga & game', 'Read & check spreads', 'Print or share']}
          currentStep={currentStep}
          onStepClick={(step) => {
            setManualStep(step);
            if (step === 1) {
              setActiveSection('practical-3');
            } else if (step === 2) {
              spreadTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } else {
              finalBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }}
          isExample={isExample}
          onToggleExample={handleToggleExample}
          draftSaved={draftSaved}
          onClearDraft={handleClearDraft}
        />

        {/* Clear Compulsory 3 Practicals Note + Progress Bars */}
        <section className="bg-white border-2 border-[#0D2B52] rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <p className="text-[11px] font-black uppercase tracking-wider text-[#D4A017] bg-[#0D2B52] inline-block px-2.5 py-1 rounded-md">
                CBSE Class 11 &amp; 12 Writing Guide
              </p>
              <h2 className="text-base sm:text-lg font-black text-[#0D2B52] leading-snug">
                {RECORD_FILE_NOTE_LINES.heading}
              </h2>
              <ul className="space-y-1 text-xs sm:text-sm font-bold text-slate-800">
                {RECORD_FILE_NOTE_LINES.items.map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 size={16} className="text-[#D4A017] shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-slate-600 font-medium pt-1">
                One side has the copy-ready writing sheet; the other side has one labelled diagram to draw or paste.
                Uses simple teacher words: <strong>Fitness level</strong>, <strong>Marking guide</strong>,{' '}
                <strong>Fixed match order</strong>, and <strong>My school records</strong>.
              </p>
            </div>

            {/* Compact Progress Summary */}
            <div className="w-full lg:w-80 shrink-0 bg-[#F5F7FA] border border-[#0D2B52]/20 rounded-xl p-3.5 space-y-3">
              <div className="space-y-1" data-testid="rf-compulsory-progress">
                <div className="flex items-center justify-between text-xs font-black text-[#0D2B52]">
                  <span>Compulsory &amp; Selected</span>
                  <span className="tabular-nums">
                    {progress.compulsoryDone} / {progress.compulsoryTotal} ({progress.compulsoryPercent}%)
                  </span>
                </div>
                <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full bg-[#0D2B52] transition-all duration-300 ${progressWidthClass(
                      progress.compulsoryPercent
                    )}`}
                  />
                </div>
                <p className="text-[11px] font-semibold text-slate-600">
                  {effectiveGame
                    ? `Selected game: ${effectiveGame} · Printable sheets: ${built.printableSpreads.length}`
                    : 'Pick 1 game in Practical 3 to complete your 3 practicals.'}
                </p>
              </div>

              {showExtraPracticals && (
                <div className="space-y-1 pt-2 border-t border-slate-200" data-testid="rf-extra-progress">
                  <div className="flex items-center justify-between text-xs font-black text-amber-900">
                    <span>School Extra Practicals</span>
                    <span className="tabular-nums">
                      {progress.extraDone} / {progress.extraTotal} ({progress.extraPercent}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-amber-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full bg-[#D4A017] transition-all duration-300 ${progressWidthClass(
                        progress.extraPercent
                      )}`}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Optional Student Cover Details (prints on Page 1 only) */}
          <div className="border-t border-slate-200 pt-3">
            <button
              type="button"
              onClick={() => setShowCoverForm((v) => !v)}
              aria-expanded={showCoverForm}
              className="min-h-[44px] w-full sm:w-auto px-3.5 py-2 bg-[#F5F7FA] hover:bg-slate-200/70 text-[#0D2B52] border border-slate-300 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-between sm:justify-start gap-2 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <UserCheck size={16} className="text-[#D4A017]" />
                <span>Optional: Student Cover Line (prints on Page 1 only)</span>
              </span>
              {showCoverForm ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showCoverForm && (
              <div className="mt-3 space-y-3 bg-[#F5F7FA] border border-slate-200 rounded-xl p-3.5 sm:p-4">
                <StudentPrivacyNotice />
                <p className="text-xs font-semibold text-slate-600">
                  Leave blank to print neat blank lines for handwriting. Student details are never saved in browser draft storage.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label className="block space-y-1 text-xs font-extrabold text-[#0D2B52]">
                    <span>Student Name</span>
                    <input
                      type="text"
                      disabled={isExample}
                      value={isExample ? '' : cover.studentName}
                      onChange={(e) => setCover((c) => ({ ...c, studentName: e.target.value }))}
                      placeholder="Write full name"
                      className="w-full min-h-[48px] px-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D4A017] disabled:bg-slate-100"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-extrabold text-[#0D2B52]">
                    <span>Class</span>
                    <input
                      type="text"
                      disabled={isExample}
                      value={isExample ? '' : cover.className}
                      onChange={(e) => setCover((c) => ({ ...c, className: e.target.value }))}
                      placeholder="e.g. 12-A"
                      className="w-full min-h-[48px] px-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D4A017] disabled:bg-slate-100"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-extrabold text-[#0D2B52]">
                    <span>Roll No</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      disabled={isExample}
                      value={isExample ? '' : cover.rollNo}
                      onChange={(e) => setCover((c) => ({ ...c, rollNo: e.target.value }))}
                      placeholder="Numbers"
                      className="w-full min-h-[48px] px-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D4A017] disabled:bg-slate-100"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-extrabold text-[#0D2B52]">
                    <span>School</span>
                    <input
                      type="text"
                      disabled={isExample}
                      value={isExample ? '' : cover.schoolName}
                      onChange={(e) => setCover((c) => ({ ...c, schoolName: e.target.value }))}
                      placeholder="School name"
                      className="w-full min-h-[48px] px-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D4A017] disabled:bg-slate-100"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Top Section Navigation Chips */}
        <div
          role="tablist"
          aria-label="Record File sections"
          className="grid grid-cols-2 lg:grid-cols-4 gap-2.5"
        >
          {RECORD_FILE_SECTIONS.map((sec) => {
            const count = progress.sectionCounts[sec.id];
            const isActive = activeSection === sec.id;
            const isExtra = !sec.compulsory;
            return (
              <button
                key={sec.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => switchSection(sec.id)}
                className={`min-h-[54px] px-3 py-2.5 rounded-xl border-2 text-left transition-colors cursor-pointer flex flex-col justify-center ${
                  isActive
                    ? 'bg-[#0D2B52] border-[#D4A017] text-white'
                    : isExtra
                    ? 'bg-[#FFF9E6] border-[#D4A017]/70 text-[#0D2B52] hover:bg-amber-100/70'
                    : 'bg-white border-slate-300 text-[#0D2B52] hover:border-[#0D2B52]'
                }`}
              >
                <span className="text-xs sm:text-sm font-black leading-tight break-words">
                  {sec.label}
                </span>
                <span
                  className={`text-[11px] font-bold mt-0.5 tabular-nums ${
                    isActive ? 'text-[#D4A017]' : 'text-slate-600'
                  }`}
                >
                  {sec.id === 'practical-3' && !effectiveGame
                    ? 'Pick 1 game'
                    : isExtra
                    ? `${count.done}/${count.total} · ${showExtraPracticals ? 'Extra ON' : 'Optional'}`
                    : `${count.done}/${count.total} done`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Practical 2 Yoga Selector */}
        {activeSection === 'practical-2' && (
          <div className="bg-white border-2 border-[#0D2B52]/30 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-[#0D2B52]">
                  Choose Yoga Asanas for 6 Lifestyle Diseases (Default: 2 per disease)
                </h3>
                <p className="text-xs text-slate-600 font-medium">
                  Showing {built.practical2.length} browse sheets ({built.practical2Printable.length} printable sheets).
                  {built.practical2MergedCount > 0 &&
                    ` ${built.practical2MergedCount} shared asana(s) are written once in Print/PDF with separate benefits for each disease — no duplicate pages.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowYogaSelector((v) => !v)}
                className="min-h-[44px] px-4 py-2 bg-[#0D2B52] text-white rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{showYogaSelector ? 'Hide Picker' : 'Change Selected Asanas'}</span>
                {showYogaSelector ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
            </div>

            {showYogaSelector && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-slate-200">
                {YOGA_DISEASES.map((d) => {
                  const picked = effectiveAsanas[d.id] || [];
                  const expanded = Boolean(expandedDiseases[d.id]);
                  const visibleIds = expanded ? d.asanaIds : d.asanaIds.slice(0, 4);
                  return (
                    <div key={d.id} className="bg-[#F5F7FA] border border-slate-200 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-black text-[#0D2B52]">{d.name}</h4>
                        <span
                          className={`text-[11px] font-black px-2 py-0.5 rounded ${
                            picked.length >= 2
                              ? 'bg-[#0D2B52] text-[#D4A017]'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {picked.length} picked
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {visibleIds.map((aid) => {
                          const asana = YOGA_ASANAS[aid];
                          if (!asana) return null;
                          const checked = picked.includes(aid);
                          return (
                            <button
                              key={aid}
                              type="button"
                              onClick={() => toggleDiseaseAsana(d.id, aid)}
                              aria-pressed={checked}
                              className={`w-full min-h-[40px] px-2.5 py-1.5 rounded-lg border text-left text-xs font-bold flex items-center gap-2 cursor-pointer ${
                                checked
                                  ? 'bg-[#0D2B52] border-[#0D2B52] text-white'
                                  : 'bg-white border-slate-300 text-slate-800 hover:border-[#0D2B52]'
                              }`}
                            >
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                                  checked
                                    ? 'bg-[#D4A017] border-[#D4A017] text-[#0D2B52]'
                                    : 'border-slate-400 bg-white'
                                }`}
                              >
                                {checked && <Check size={12} strokeWidth={3} />}
                              </span>
                              <span className="break-words">{asana.name}</span>
                            </button>
                          );
                        })}
                      </div>
                      {d.asanaIds.length > 4 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedDiseases((prev) => ({ ...prev, [d.id]: !prev[d.id] }))
                          }
                          className="text-[11px] font-extrabold text-[#0D2B52] underline cursor-pointer pt-0.5"
                        >
                          {expanded ? 'Show fewer' : `View All (${d.asanaIds.length})`}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Practical 3 Game Selector or Empty State (ONLY 1 main action button) */}
        {activeSection === 'practical-3' && !effectiveGame && !showGamePicker && (
          <ToolEmptyState
            icon={<Trophy size={28} className="text-[#D4A017]" />}
            title="Pick 1 Game or Sport for Practical 3"
            description="No game is compulsory by default. Choose the one IOA recognised sport or game your school teaches to open all 11 copy-ready sheets and labelled diagrams."
            steps={[
              'Tap Choose Your Game below and pick 1 sport from the 12-game list.',
              'Open each of the 11 spreads: History, Court Diagram, Equipment, Rules, 4 Skills, Terms, Players, and Viva.',
              'Tick finished sheets and print or download your A4 landscape Record File.'
            ]}
            actionLabel="Choose Your Game"
            onAction={() => setShowGamePicker(true)}
          />
        )}

        {activeSection === 'practical-3' && (showGamePicker || (!effectiveGame && showGamePicker)) && (
          <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-black text-[#0D2B52]">
                  Select One IOA Recognised Sport or Game (12 Options)
                </h3>
                <p className="text-xs text-slate-600 font-medium">
                  No game is compulsory. Only your chosen game’s 11 sheets will be included when you Print or Download PDF.
                </p>
              </div>
              {effectiveGame && (
                <button
                  type="button"
                  onClick={() => setShowGamePicker(false)}
                  className="min-h-[44px] px-3 py-1.5 text-xs font-extrabold text-[#0D2B52] border border-slate-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {gamesList.map((game) => {
                const chosen = effectiveGame === game;
                return (
                  <button
                    key={game}
                    type="button"
                    onClick={() => handlePickGame(game)}
                    className={`min-h-[48px] px-3 py-2.5 rounded-xl border-2 text-xs sm:text-sm font-extrabold text-left transition-colors cursor-pointer ${
                      chosen
                        ? 'bg-[#0D2B52] border-[#D4A017] text-white'
                        : 'bg-[#F5F7FA] border-slate-200 text-[#0D2B52] hover:border-[#0D2B52] hover:bg-white'
                    }`}
                  >
                    {game}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeSection === 'practical-3' && effectiveGame && !showGamePicker && (
          <div className="bg-white border-2 border-[#0D2B52]/30 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Trophy size={18} className="text-[#D4A017] shrink-0" />
              <div>
                <p className="text-xs sm:text-sm font-black text-[#0D2B52]">
                  Selected Game: {effectiveGame} (11 spreads)
                  {isExample && ' — Preview Only'}
                </p>
                <p className="text-[11px] font-semibold text-slate-600">
                  Includes labelled court/field diagram (m &amp; cm), 4 individual skill sheets with benefits, and viva points.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowGamePicker(true)}
              className="min-h-[44px] px-4 py-2 bg-[#F5F7FA] hover:bg-slate-200/70 text-[#0D2B52] border border-[#0D2B52] rounded-xl text-xs font-extrabold cursor-pointer"
            >
              Change Game
            </button>
          </div>
        )}

        {/* Theory & Viva Extra Tab Notice */}
        {activeSection === 'theory-extra' && (
          <div className="bg-[#FFF9E6] border-2 border-[#D4A017] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <p className="text-xs sm:text-sm font-black text-[#0D2B52]">
                {RECORD_FILE_NOTE_LINES.extraHeading}
              </p>
              <p className="text-xs font-semibold text-slate-700">
                {showExtraPracticals
                  ? 'Teacher switch is ON: these 17 spreads are shown separately as School Extra Practicals and included in Print & PDF.'
                  : 'Teacher switch is OFF: read these freely for viva & Unit 6 theory. They do not reduce compulsory Record File progress or print.'}
              </p>
            </div>
          </div>
        )}

        {/* Spread List (with tick marks) + One Spread Open at a Time */}
        {sectionSpreads.length > 0 && activeSpread && (
          <div ref={spreadTopRef} className="space-y-4 scroll-mt-24 min-w-0">
            {/* Compact sheet index */}
            <div className="bg-white border border-slate-300 rounded-2xl p-3 sm:p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-black uppercase tracking-wider text-[#0D2B52] inline-flex items-center gap-1.5">
                  <BookOpen size={14} className="text-[#D4A017]" />
                  <span>
                    Sheets in {RECORD_FILE_SECTIONS.find((s) => s.id === activeSection)?.label} ({sectionSpreads.length})
                  </span>
                </p>
                <span className="text-xs font-bold text-slate-600 tabular-nums">
                  Open: {activeIndex + 1} of {sectionSpreads.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {sectionSpreads.map((sp, i) => {
                  const isOpen = sp.id === activeSpread.id;
                  const isDone = effectiveCompletedSet.has(sp.id);
                  return (
                    <div
                      key={sp.id}
                      className={`rounded-xl border-2 flex items-stretch transition-colors ${
                        isOpen
                          ? 'bg-[#0D2B52] border-[#D4A017] text-white'
                          : isDone
                          ? 'bg-emerald-50/70 border-emerald-500/60 text-[#0D2B52]'
                          : 'bg-[#F5F7FA] border-slate-200 text-[#0D2B52] hover:border-[#0D2B52]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveSpreadId(sp.id)}
                        className="flex-1 min-h-[44px] px-3 py-2 text-left text-xs font-extrabold cursor-pointer min-w-0"
                      >
                        <span className="block break-words leading-snug">{sp.shortTitle}</span>
                        {sp.groupTag && activeSection !== 'practical-3' && (
                          <span
                            className={`block text-[10px] font-bold mt-0.5 ${
                              isOpen ? 'text-[#D4A017]' : 'text-slate-600'
                            }`}
                          >
                            {sp.groupTag}
                            {sp.sharedWithDiseases?.length ? ' · Shared' : ''}
                          </span>
                        )}
                        <span className="sr-only">
                          Sheet {i + 1}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleDone(sp.id)}
                        aria-pressed={isDone}
                        aria-label={`Mark ${sp.shortTitle} as ${isDone ? 'not done' : 'done'}`}
                        className={`w-11 shrink-0 flex items-center justify-center border-l cursor-pointer rounded-r-lg ${
                          isOpen ? 'border-white/15 hover:bg-white/10' : 'border-slate-300/70 hover:bg-white'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded flex items-center justify-center border-2 ${
                            isDone
                              ? 'bg-[#D4A017] border-[#D4A017] text-[#0D2B52]'
                              : isOpen
                              ? 'border-white/60 bg-transparent'
                              : 'border-slate-400 bg-white'
                          }`}
                        >
                          {isDone && <Check size={13} strokeWidth={3} />}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Active Spread: ONE SIDE WRITING (55%), OTHER SIDE IMAGE (45% sticky). Mobile 375px: Image ON TOP */}
            <article className="flex flex-col-reverse md:flex-row gap-5 items-start min-w-0">
              {/* LEFT 55%: Copy-Ready Writing Material */}
              <div className="w-full md:w-[55%] min-w-0 bg-white border-2 border-[#0D2B52] rounded-2xl p-4 sm:p-6 space-y-5 shadow-xs">
                {/* Title block */}
                <div className="border-b-2 border-[#D4A017] pb-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0">
                    {activeSpread.groupTag && (
                      <span className="inline-block text-[10px] font-black uppercase tracking-wider bg-[#0D2B52] text-[#D4A017] px-2 py-0.5 rounded mb-1.5">
                        {activeSpread.groupTag}
                      </span>
                    )}
                    <h3 className="text-lg sm:text-xl font-black text-[#0D2B52] leading-tight break-words">
                      {activeSpread.title}
                    </h3>
                    <p className="text-xs sm:text-sm font-bold text-slate-600 mt-1">
                      {activeSpread.subtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleDone(activeSpread.id)}
                    aria-pressed={effectiveCompletedSet.has(activeSpread.id)}
                    className={`min-h-[48px] px-4 py-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors ${
                      effectiveCompletedSet.has(activeSpread.id)
                        ? 'bg-[#D4A017] border-[#D4A017] text-[#0D2B52]'
                        : 'bg-white border-[#0D2B52] text-[#0D2B52] hover:bg-[#F5F7FA]'
                    }`}
                  >
                    <Check size={16} strokeWidth={3} />
                    <span>{effectiveCompletedSet.has(activeSpread.id) ? 'Done' : 'Mark Done'}</span>
                  </button>
                </div>

                {/* Shared Yoga cross-reference */}
                {activeSpread.sharedWithDiseases && activeSpread.sharedWithDiseases.length > 0 && (
                  <div className="bg-[#FFF9E6] border border-[#D4A017] rounded-xl p-3 text-xs font-bold text-[#0D2B52] flex items-start gap-2">
                    <Info size={16} className="text-[#D4A017] shrink-0 mt-0.5" />
                    <span>
                      Shared asana: also selected under {activeSpread.sharedWithDiseases.join(', ')}. When you Print or
                      Download PDF, this asana prints ONCE with separate benefits for each disease — no duplicate page.
                    </span>
                  </div>
                )}

                {/* 1. Aim */}
                <div className="space-y-1">
                  <h4 className="text-sm font-black text-[#0D2B52]">1. Aim:</h4>
                  <p className="text-sm text-slate-800 leading-relaxed">{activeSpread.aim}</p>
                </div>

                {/* 2. Equipment Required */}
                <div className="space-y-1.5">
                  <h4 className="text-sm font-black text-[#0D2B52]">2. Equipment Required:</h4>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-slate-800 leading-relaxed">
                    {activeSpread.equipment.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                {/* 3. Procedure */}
                <div className="space-y-1.5">
                  <h4 className="text-sm font-black text-[#0D2B52]">3. Procedure:</h4>
                  <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-800 leading-relaxed">
                    {activeSpread.procedure.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>

                {/* 4. Scoring, Formula, or Norms Table */}
                {(activeSpread.formulas?.length ||
                  activeSpread.scoringNotes?.length ||
                  activeSpread.normsTables?.length) && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-black text-[#0D2B52]">
                      4. {activeSpread.scoringHeading || 'Scoring, Formula, or Norms Table'}:
                    </h4>
                    {activeSpread.formulas?.map((f, i) => (
                      <div key={i} className="bg-[#0D2B52] text-white rounded-xl p-3.5 space-y-1">
                        <p className="text-[11px] font-black uppercase tracking-wider text-[#D4A017]">
                          {f.label}
                        </p>
                        <p className="text-sm sm:text-base font-extrabold break-words">{f.expression}</p>
                        {f.note && <p className="text-xs text-slate-200">{f.note}</p>}
                      </div>
                    ))}
                    {activeSpread.scoringNotes?.length ? (
                      <ul className="list-disc pl-5 space-y-1 text-sm text-slate-800 leading-relaxed">
                        {activeSpread.scoringNotes.map((n, i) => (
                          <li key={i}>{n}</li>
                        ))}
                      </ul>
                    ) : null}
                    {activeSpread.normsTables?.map((tbl, ti) => (
                      <div key={ti} className="space-y-1.5">
                        {tbl.title && (
                          <p className="text-xs font-extrabold text-[#0D2B52]">{tbl.title}</p>
                        )}
                        <div className="overflow-x-auto rounded-xl border border-slate-300">
                          <table className="w-full text-left border-collapse text-xs sm:text-sm">
                            <thead>
                              <tr className="bg-[#0D2B52] text-white">
                                {tbl.headers.map((h, hi) => (
                                  <th key={hi} className="px-2.5 py-2 font-extrabold border-r border-white/15 last:border-r-0">
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {tbl.rows.map((r, ri) => (
                                <tr key={ri} className={ri % 2 === 0 ? 'bg-white' : 'bg-[#F5F7FA]'}>
                                  {r.map((c, ci) => (
                                    <td
                                      key={ci}
                                      className="px-2.5 py-2 border-t border-r border-slate-200 last:border-r-0 text-slate-800 font-medium align-top"
                                    >
                                      {c}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        {tbl.footnote && (
                          <p className="text-[11px] font-medium text-slate-600 italic">{tbl.footnote}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* 5. Observation Table (blank — preceded by privacy notice) */}
                {activeSpread.observationTable && (
                  <div className="space-y-2.5">
                    <h4 className="text-sm font-black text-[#0D2B52]">5. Observation Table:</h4>
                    <StudentPrivacyNotice />
                    {activeSpread.observationTable.title && (
                      <p className="text-xs font-extrabold text-slate-700">
                        {activeSpread.observationTable.title}
                      </p>
                    )}
                    <div className="overflow-x-auto rounded-xl border border-[#0D2B52]/40">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#0D2B52] text-white">
                            {activeSpread.observationTable.columns.map((col) => (
                              <th key={col.key} className="px-2.5 py-2 font-extrabold border-r border-white/15 last:border-r-0">
                                {col.label}
                                {col.unit && (
                                  <span className="block text-[10px] font-bold text-[#D4A017]">
                                    ({col.unit})
                                  </span>
                                )}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {activeSpread.observationTable.rowLabels.map((rowLbl, rIdx) => (
                            <tr key={rIdx} className="bg-white border-t border-slate-200">
                              {activeSpread.observationTable!.columns.map((col, cIdx) => {
                                if (cIdx === 0) {
                                  return (
                                    <td
                                      key={col.key}
                                      className="px-2.5 py-2 font-bold text-[#0D2B52] bg-[#F5F7FA] border-r border-slate-200 whitespace-nowrap"
                                    >
                                      {rowLbl}
                                    </td>
                                  );
                                }
                                const cellKey = `${activeSpread.id}__${rIdx}__${col.key}`;
                                const hasErr = Boolean(obsErrors[cellKey]);
                                const inputMode =
                                  col.validationKind === 'run_600m'
                                    ? 'text'
                                    : col.numeric
                                    ? col.validationKind === 'pushups' ||
                                      col.validationKind === 'curlups' ||
                                      col.validationKind === 'flamingo' ||
                                      col.validationKind === 'reps_30s' ||
                                      col.validationKind === 'age' ||
                                      col.validationKind === 'pulse'
                                      ? 'numeric'
                                      : 'decimal'
                                    : 'text';
                                return (
                                  <td key={col.key} className="p-1.5 border-r border-slate-200 last:border-r-0">
                                    <input
                                      type="text"
                                      inputMode={inputMode}
                                      disabled={isExample}
                                      aria-label={`${rowLbl} ${col.label}${col.unit ? ` in ${col.unit}` : ''}`}
                                      value={isExample ? '' : observations[cellKey] || ''}
                                      onChange={(e) =>
                                        handleObservationChange(
                                          activeSpread.id,
                                          rIdx,
                                          col.key,
                                          col.validationKind,
                                          e.target.value
                                        )
                                      }
                                      placeholder={
                                        isExample
                                          ? 'Blank in preview'
                                          : col.placeholder || (col.unit ? col.unit : 'Write here')
                                      }
                                      className={`w-full min-w-[82px] min-h-[44px] px-2.5 rounded-lg border text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 disabled:bg-slate-100 ${
                                        hasErr
                                          ? 'border-rose-600 bg-rose-50 text-rose-900 focus:ring-rose-500'
                                          : 'border-slate-300 bg-white text-slate-900 focus:ring-[#D4A017]'
                                      }`}
                                    />
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {activeSpreadErrors.length > 0 && (
                      <div
                        role="alert"
                        className="bg-rose-50 border-2 border-rose-500 text-rose-900 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold space-y-1"
                      >
                        {activeSpreadErrors.map((msg, i) => (
                          <p key={i} className="flex items-start gap-2">
                            <AlertTriangle size={16} className="shrink-0 mt-0.5 text-rose-600" />
                            <span>{msg}</span>
                          </p>
                        ))}
                      </div>
                    )}
                    {activeSpread.observationTable.note && (
                      <p className="text-[11px] font-medium text-slate-600">
                        {activeSpread.observationTable.note}
                      </p>
                    )}
                  </div>
                )}

                {/* 6. Result and Conclusion */}
                <div className="space-y-1.5">
                  <h4 className="text-sm font-black text-[#0D2B52]">6. Result and Conclusion:</h4>
                  <div className="bg-[#F5F7FA] border border-slate-200 rounded-xl p-3.5 space-y-1.5 text-sm text-slate-800 font-medium leading-relaxed">
                    {activeSpread.resultLines.map((rl, i) => (
                      <p key={i}>{rl}</p>
                    ))}
                  </div>
                </div>

                {/* 7. Benefits (Yoga and Practical 3 game skills ONLY) */}
                {activeSpread.showBenefits && (
                  <div className="space-y-1.5">
                    <h4 className="text-sm font-black text-[#0D2B52]">7. Benefits:</h4>
                    {activeSpread.mergedDiseaseBenefits && activeSpread.mergedDiseaseBenefits.length > 0 ? (
                      <div className="space-y-2.5">
                        {activeSpread.mergedDiseaseBenefits.map((blk, bi) => (
                          <div key={bi} className="bg-[#FFF9E6] border border-[#D4A017]/60 rounded-xl p-3">
                            <p className="text-xs font-black text-[#0D2B52] mb-1">For {blk.diseaseName}:</p>
                            <ul className="list-disc pl-5 space-y-0.5 text-sm text-slate-800">
                              {blk.benefits.map((b, i) => (
                                <li key={i}>{b}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    ) : activeSpread.benefits?.length ? (
                      <ul className="list-disc pl-5 space-y-1 text-sm text-slate-800 leading-relaxed">
                        {activeSpread.benefits.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                )}

                {/* 8. Safety and Contraindications */}
                {activeSpread.safetyAndContraindications?.length ? (
                  <div className="space-y-1.5">
                    <h4 className="text-sm font-black text-[#0D2B52]">8. Safety and Contraindications:</h4>
                    <ul className="list-disc pl-5 space-y-1 text-sm text-slate-800 leading-relaxed">
                      {activeSpread.safetyAndContraindications.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {/* 9. Viva Points (5 short Q&As) */}
                <div className="space-y-2">
                  <h4 className="text-sm font-black text-[#0D2B52]">
                    9. Viva Points ({activeSpread.vivaPoints.length} Questions):
                  </h4>
                  <ol className="space-y-2">
                    {activeSpread.vivaPoints.map((vp, i) => (
                      <li key={i} className="bg-[#F5F7FA] border border-slate-200 rounded-xl p-3 text-sm leading-snug">
                        <p className="font-extrabold text-[#0D2B52]">
                          Q{i + 1}. {vp.q}
                        </p>
                        <p className="text-slate-800 mt-1">
                          <strong className="text-[#0D2B52]">Ans:</strong> {vp.a}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              {/* RIGHT 45%: Sticky Relative Image / Diagram (renders ON TOP on mobile 375px) */}
              <aside className="w-full md:w-[45%] min-w-0 md:sticky md:top-24 md:self-start bg-white border-2 border-[#0D2B52] rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xs">
                <div className="border border-slate-200 rounded-xl p-1.5 bg-white">
                  <RecordFileDiagram diagram={activeSpread.diagram} className="rounded-lg" />
                </div>

                <p className="text-xs sm:text-sm font-black text-[#0D2B52] leading-snug">
                  {activeSpread.diagram.caption}
                </p>

                <div className="bg-[#F5F7FA] border border-slate-200 rounded-xl p-3 space-y-1.5">
                  <p className="text-xs font-black text-[#0D2B52]">
                    What to draw or paste in record file:
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-slate-800 leading-relaxed font-medium">
                    {activeSpread.diagram.drawInstructions.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 border-t-2 border-[#D4A017] flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-[#0D2B52]">
                  <span>Teacher Signature ________________</span>
                  <span>Date ________</span>
                </div>
              </aside>
            </article>

            {/* Big Previous & Next Navigation Buttons */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={goPrev}
                disabled={activeIndex === 0}
                className="min-h-[48px] flex-1 sm:flex-none px-5 py-2.5 bg-white hover:bg-[#F5F7FA] text-[#0D2B52] border-2 border-[#0D2B52] rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={18} />
                <span>Previous</span>
              </button>

              <span className="text-xs sm:text-sm font-black text-[#0D2B52] tabular-nums hidden sm:inline">
                {activeIndex + 1} / {sectionSpreads.length}
              </span>

              <button
                type="button"
                onClick={goNext}
                disabled={activeIndex === sectionSpreads.length - 1}
                className="min-h-[48px] flex-1 sm:flex-none px-5 py-2.5 bg-[#0D2B52] hover:bg-[#164077] text-white border-2 border-[#0D2B52] rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>Next</span>
                <ChevronRight size={18} className="text-[#D4A017]" />
              </button>
            </div>
          </div>
        )}

        {/* Separate Section Below Compulsory Practicals: Theory and Viva Extra + Teacher Switch */}
        <section className="bg-white border-2 border-[#D4A017] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-amber-200 pb-3.5">
            <div className="space-y-1 min-w-0">
              <span className="inline-block text-[10px] font-black uppercase tracking-wider bg-[#FFF9E6] text-[#0D2B52] border border-[#D4A017] px-2.5 py-0.5 rounded">
                Optional Study &amp; Viva Section
              </span>
              <h3 className="text-sm sm:text-base font-black text-[#0D2B52] leading-snug">
                {RECORD_FILE_NOTE_LINES.extraHeading}
              </h3>
              <p className="text-xs font-extrabold text-[#0D2B52]">
                {RECORD_FILE_NOTE_LINES.extraNoteLabel}
              </p>
              <p className="text-xs text-slate-700 font-medium">
                {RECORD_FILE_NOTE_LINES.nonCompulsoryNote}
              </p>
            </div>

            {/* Reused Teacher Switch (default OFF) */}
            <div className="min-h-[48px] flex items-center gap-3 bg-[#F5F7FA] border-2 border-[#0D2B52]/25 rounded-xl px-4 py-2 shrink-0">
              <label
                htmlFor="rf-teacher-extra-switch"
                className="text-xs sm:text-sm font-black text-[#0D2B52] cursor-pointer"
              >
                My school asks extra practicals
              </label>
              <button
                type="button"
                id="rf-teacher-extra-switch"
                role="switch"
                aria-checked={showExtraPracticals}
                aria-label="My school asks extra practicals"
                onClick={onToggleExtraPracticals}
                className={`w-12 h-7 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                  showExtraPracticals ? 'bg-[#0D2B52]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${
                    showExtraPracticals ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
              <span className="text-xs font-black text-[#0D2B52] w-8">
                {showExtraPracticals ? 'ON' : 'OFF'}
              </span>
            </div>
          </div>

          {!showExtraPracticals ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {[
                { label: 'Rikli and Jones Senior Citizen Fitness Test', count: '7 sheets', firstId: 't-rj-intro' },
                { label: 'Harvard Step Test', count: '1 sheet', firstId: 't-harvard' },
                { label: 'Rockport Test (1 Mile / 1.6 km)', count: '1 sheet', firstId: 't-rockport' },
                { label: 'BMR Calculation (Harris-Benedict & Mifflin-St Jeor)', count: '3 sheets', firstId: 't-bmr-harris' },
                { label: 'Johnson-Metheny Test of Motor Educability', count: '5 sheets', firstId: 't-jm-intro' }
              ].map((grp) => (
                <button
                  key={grp.firstId}
                  type="button"
                  onClick={() => {
                    switchSection('theory-extra', grp.firstId);
                    spreadTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="min-h-[56px] p-3 bg-[#F5F7FA] hover:bg-[#FFF9E6] border border-slate-200 hover:border-[#D4A017] rounded-xl text-left cursor-pointer transition-colors"
                >
                  <p className="text-xs font-black text-[#0D2B52]">{grp.label}</p>
                  <p className="text-[11px] font-bold text-slate-600 mt-0.5">
                    {grp.count} · Read for viva (not counted as missing)
                  </p>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-3" data-testid="rf-school-extra-checklist">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-black text-[#0D2B52]">
                  School Extra Practicals ({progress.extraDone} / {progress.extraTotal} done)
                </h4>
                <span className="text-xs font-bold text-amber-900 bg-[#FFF9E6] border border-[#D4A017] px-2.5 py-1 rounded-lg">
                  Included in Print &amp; PDF (separate from 3 compulsory practicals)
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {built.theoryExtra.map((sp) => {
                  const done = effectiveCompletedSet.has(sp.id);
                  return (
                    <div
                      key={sp.id}
                      className={`rounded-xl border flex items-stretch ${
                        done ? 'bg-emerald-50 border-emerald-500' : 'bg-[#FFF9E6]/60 border-[#D4A017]/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          switchSection('theory-extra', sp.id);
                          spreadTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="flex-1 min-h-[44px] px-3 py-2 text-left text-xs font-extrabold text-[#0D2B52] cursor-pointer"
                      >
                        {sp.shortTitle}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleDone(sp.id)}
                        aria-pressed={done}
                        aria-label={`Mark extra ${sp.shortTitle} as ${done ? 'not done' : 'done'}`}
                        className="w-11 shrink-0 flex items-center justify-center border-l border-[#D4A017]/40 cursor-pointer"
                      >
                        <span
                          className={`w-5 h-5 rounded flex items-center justify-center border-2 ${
                            done ? 'bg-[#0D2B52] border-[#0D2B52] text-[#D4A017]' : 'bg-white border-slate-400'
                          }`}
                        >
                          {done && <Check size={12} strokeWidth={3} />}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Final Screen Buttons: Print, Download PDF, Share on WhatsApp + Exact Missing Warning */}
        <section
          ref={finalBarRef}
          className="bg-[#F5F7FA] border-2 border-[#0D2B52] rounded-2xl p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-black text-[#0D2B52]">
                Ready to Print or Share ({built.printableSpreads.length} selected spreads)
              </h3>
              <p className="text-xs text-slate-600 font-semibold">
                Prints ONLY selected items in A4 landscape (left: writing, right: diagram). Header: SMART PE INDIA · Plan Smarter. Teach Better. · Your Digital PE Department.
              </p>
            </div>
            {missingItems.length > 0 && !pendingAction && (
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0D2B52] bg-[#FFF9E6] border border-[#D4A017] rounded-lg px-3 py-1.5">
                <AlertTriangle size={14} className="text-[#D4A017] shrink-0" />
                <span>{missingItems.length} item(s) to check</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => requestFinalAction('print')}
              className="min-h-[48px] flex-1 sm:flex-none px-5 py-2.5 bg-white hover:bg-slate-100 text-[#0D2B52] border-2 border-[#0D2B52] rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer size={17} />
              <span>Print</span>
            </button>

            <button
              type="button"
              disabled={pdfLoading}
              onClick={() => requestFinalAction('pdf')}
              className="min-h-[48px] flex-1 sm:flex-none px-5 py-2.5 bg-[#0D2B52] hover:bg-[#164077] text-white border-2 border-[#0D2B52] rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {pdfLoading ? (
                <Loader2 size={17} className="animate-spin text-[#D4A017]" />
              ) : (
                <Download size={17} className="text-[#D4A017]" />
              )}
              <span>{pdfLoading ? 'Preparing PDF…' : 'Download PDF'}</span>
            </button>

            <button
              type="button"
              onClick={() => requestFinalAction('whatsapp')}
              className="min-h-[48px] flex-1 sm:flex-none px-5 py-2.5 bg-[#D4A017] hover:bg-[#BE8E14] text-[#0D2B52] border-2 border-[#D4A017] rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Share2 size={17} />
              <span>Share on WhatsApp</span>
            </button>
          </div>

          {pendingAction && missingItems.length > 0 && (
            <div
              role="alert"
              className="bg-[#FFF9E6] border-2 border-[#D4A017] rounded-xl p-4 space-y-3 text-[#0D2B52]"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={18} className="text-[#D4A017] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-black">Some items are missing before you continue:</p>
                  <ul className="list-disc pl-5 text-xs sm:text-sm font-semibold space-y-0.5 text-slate-800">
                    {missingItems.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setPendingAction(null)}
                  className="min-h-[48px] px-4 py-2 bg-[#0D2B52] hover:bg-[#164077] text-white rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
                >
                  Go Back and Fill
                </button>
                <button
                  type="button"
                  onClick={() => void executeFinalAction(pendingAction)}
                  className="min-h-[48px] px-4 py-2 bg-white hover:bg-amber-100 text-[#0D2B52] border-2 border-[#0D2B52] rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
                >
                  {pendingAction === 'print'
                    ? 'Print Anyway'
                    : pendingAction === 'pdf'
                    ? 'Download PDF Anyway'
                    : 'Share Anyway'}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Hidden A4 Landscape Print-Only Spreads (selected items only) */}
      <RecordFilePrintSheets
        spreads={built.printableSpreads}
        cover={cover}
        observations={observations}
        isExample={isExample}
      />
    </div>
  );
};
