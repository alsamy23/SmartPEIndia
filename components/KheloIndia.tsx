import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Activity,
  Calculator,
  RotateCcw,
  Loader2,
  Award,
  ClipboardList,
  AlertCircle,
  Info,
  Share2
} from 'lucide-react';
import { evaluateKheloIndiaScores } from '../services/geminiService.ts';
import { FitnessAssessment } from '../types.ts';
import { calculateExactBMI } from '../utils/bmiUtils.ts';
import { safeOpenExternal } from '../utils/safeBrowser.ts';
import { exportToPdf } from '../lib/exportUtils.ts';
import { trackEvent } from '../services/analytics.ts';
import { PageEditorialGuide } from './seo/PageEditorialGuide.tsx';
import { PAGE_EDITORIAL_GUIDES } from './seo/pageGuidesData.ts';
import { DualActionButtons } from './SiteNavigation.tsx';
import {
  FitnessMeasurementKind,
  StudentPrivacyNotice,
  ToolEmptyState,
  ToolFinalActionsBar,
  ToolUsabilityBar,
  clearToolDraft,
  loadToolDraft,
  saveToolDraft,
  validateFitnessMeasurement
} from './common/ToolUsabilityBar.tsx';

interface KheloIndiaProps {
  onNavigate?: (tab: any) => void;
  hideEditorialGuide?: boolean;
}

interface KheloTestEntry {
  name: string;
  value: string;
}

interface KheloDraftState {
  age: string;
  gender: string;
  sprintTrackType: '50m' | '30m' | '25m';
  heightCm: string;
  weightKg: string;
  tests: KheloTestEntry[];
}

const DRAFT_KEY = 'khelo_calculator';

const getDefaultTests = (gender: string, sprintTrackType: '50m' | '30m' | '25m'): KheloTestEntry[] => [
  {
    name: sprintTrackType === '25m' ? '25m Race / Sprint' : sprintTrackType === '30m' ? '30m Race / Sprint' : '50m Dash',
    value: ''
  },
  { name: '600m Run/Walk', value: '' },
  { name: 'Sit & Reach', value: '' },
  { name: 'Sit-Ups / Partial Curl Up', value: '' },
  {
    name: gender === 'Female' ? 'Modified Push-Ups (Girls - Knees on Mat)' : 'Push-Ups (Boys)',
    value: ''
  }
];

const EXAMPLE_STATE: KheloDraftState = {
  age: '12',
  gender: 'Male',
  sprintTrackType: '50m',
  heightCm: '148',
  weightKg: '39',
  tests: [
    { name: '50m Dash', value: '8.4' },
    { name: '600m Run/Walk', value: '2:45' },
    { name: 'Sit & Reach', value: '18' },
    { name: 'Sit-Ups / Partial Curl Up', value: '16' },
    { name: 'Push-Ups (Boys)', value: '22' }
  ]
};

const EXAMPLE_RESULT: FitnessAssessment = {
  studentName: 'Sample Student (Example)',
  age: 12,
  gender: 'Male',
  tests: [
    {
      testName: 'BMI (Height & Weight)',
      score: '17.8 kg/m²',
      percentile: '70',
      rating: 'Good',
      recommendation: 'Healthy weight for height. Keep up daily active play and balanced meals.'
    },
    {
      testName: '50m Dash',
      score: '8.4 seconds',
      percentile: '78',
      rating: 'Good',
      recommendation: 'Good running speed. Short 20m start drills twice a week will help improve further.'
    },
    {
      testName: '600m Run/Walk',
      score: '2:45 (165 seconds)',
      percentile: '72',
      rating: 'Good',
      recommendation: 'Steady pace and stamina. Keep running at a comfortable speed in the first half.'
    },
    {
      testName: 'Sit & Reach',
      score: '18 cm',
      percentile: '68',
      rating: 'Good',
      recommendation: 'Good flexibility. Add 5 minutes of gentle hamstring and back stretches after class.'
    },
    {
      testName: 'Sit-Ups / Partial Curl Up',
      score: '16 reps in 30 seconds',
      percentile: '72',
      rating: 'Good',
      recommendation: 'Strong core muscles. Keep steady, controlled movement on each repetition.'
    },
    {
      testName: 'Push-Ups (Boys)',
      score: '22 repetitions',
      percentile: '75',
      rating: 'Good',
      recommendation: 'Good upper body strength. Keep the body straight during every repetition.'
    }
  ],
  overallSummary:
    'This is an example report for preview only. Overall fitness level is Good for a 12-year-old boy, with strong core strength and steady running speed. It is not saved as a real student.'
};

const getTestFieldMeta = (
  testName: string,
  sprintTrackType: '50m' | '30m' | '25m'
): {
  kind: FitnessMeasurementKind;
  unitLabel: string;
  placeholder: string;
  hint: string;
  inputMode: 'decimal' | 'numeric' | 'text';
} => {
  const lower = testName.toLowerCase();
  if (lower.includes('25m') || lower.includes('30m') || lower.includes('50m') || lower.includes('dash') || lower.includes('sprint')) {
    const kind: FitnessMeasurementKind =
      sprintTrackType === '25m' ? 'sprint_25m' : sprintTrackType === '30m' ? 'sprint_30m' : 'sprint_50m';
    return {
      kind,
      unitLabel: 'seconds',
      placeholder: sprintTrackType === '25m' ? 'e.g. 5.1' : sprintTrackType === '30m' ? 'e.g. 5.8' : 'e.g. 8.4',
      hint: 'Enter sprint time in seconds.',
      inputMode: 'decimal'
    };
  }
  if (lower.includes('600m') || lower.includes('run')) {
    return {
      kind: 'run_600m',
      unitLabel: 'min:sec',
      placeholder: 'e.g. 2:45',
      hint: '600m run time as minutes:seconds (e.g. 2:45) or total seconds (e.g. 165).',
      inputMode: 'text'
    };
  }
  if (lower.includes('reach')) {
    return {
      kind: 'sit_reach',
      unitLabel: 'cm',
      placeholder: 'e.g. 18',
      hint: 'Enter distance reached in cm.',
      inputMode: 'decimal'
    };
  }
  if (lower.includes('push')) {
    return {
      kind: 'pushups',
      unitLabel: 'reps in 60 seconds',
      placeholder: 'e.g. 20',
      hint: 'Push-ups completed in 60 seconds.',
      inputMode: 'numeric'
    };
  }
  return {
    kind: 'curlups',
    unitLabel: 'reps in 30 seconds',
    placeholder: 'e.g. 15',
    hint: 'Partial curl-ups completed in 30 seconds.',
    inputMode: 'numeric'
  };
};

const hasDraftContent = (state: KheloDraftState): boolean =>
  Boolean(state.heightCm.trim() || state.weightKg.trim() || state.tests.some(t => t.value.trim() !== ''));

const KheloIndia: React.FC<KheloIndiaProps> = ({ onNavigate, hideEditorialGuide = false }) => {
  const initialDraft = useMemo(() => loadToolDraft<KheloDraftState>(DRAFT_KEY), []);

  const [age, setAge] = useState(initialDraft?.age || '12');
  const [gender, setGender] = useState(initialDraft?.gender || 'Male');
  const [sprintTrackType, setSprintTrackType] = useState<'50m' | '30m' | '25m'>(
    initialDraft?.sprintTrackType || '50m'
  );
  const [heightCm, setHeightCm] = useState(initialDraft?.heightCm || '');
  const [weightKg, setWeightKg] = useState(initialDraft?.weightKg || '');
  const [tests, setTests] = useState<KheloTestEntry[]>(
    initialDraft?.tests?.length ? initialDraft.tests : getDefaultTests('Male', '50m')
  );

  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FitnessAssessment | null>(null);
  const [isExample, setIsExample] = useState(false);
  const [draftSaved, setDraftSaved] = useState<boolean>(() => Boolean(initialDraft && hasDraftContent(initialDraft)));

  const savedUserStateRef = useRef<{ draft: KheloDraftState; result: FitnessAssessment | null } | null>(null);
  const reportRef = useRef<HTMLDivElement>(null);

  // Fire GA4 tool_start once on mount
  useEffect(() => {
    trackEvent('tool_start', {
      tool_name: 'khelo_india_calculator',
      route_path: '/khelo-india-fitness-test-calculator'
    });
  }, []);

  // Auto-save draft inside current browser session (never when previewing example)
  useEffect(() => {
    if (isExample) return;
    const snapshot: KheloDraftState = { age, gender, sprintTrackType, heightCm, weightKg, tests };
    if (hasDraftContent(snapshot)) {
      const ok = saveToolDraft(DRAFT_KEY, snapshot);
      setDraftSaved(ok);
    } else {
      clearToolDraft(DRAFT_KEY);
      setDraftSaved(false);
    }
  }, [age, gender, sprintTrackType, heightCm, weightKg, tests, isExample]);

  const heightError = useMemo(() => validateFitnessMeasurement('height', heightCm), [heightCm]);
  const weightError = useMemo(() => validateFitnessMeasurement('weight', weightKg), [weightKg]);
  const testErrors = useMemo(
    () =>
      tests.map(t => {
        const meta = getTestFieldMeta(t.name, sprintTrackType);
        return validateFitnessMeasurement(meta.kind, t.value);
      }),
    [tests, sprintTrackType]
  );

  const hasValidationErrors = Boolean(heightError || weightError || testErrors.some(Boolean));

  const liveBmi = useMemo(() => {
    if (!heightCm.trim() || !weightKg.trim() || heightError || weightError) return null;
    const res = calculateExactBMI(`${weightKg}/${heightCm}`, Number(age) || undefined, gender);
    return res.bmi > 0 ? res : null;
  }, [heightCm, weightKg, heightError, weightError]);

  const hasAnyScore = useMemo(
    () => Boolean(heightCm.trim() || weightKg.trim() || tests.some(t => t.value.trim() !== '')),
    [heightCm, weightKg, tests]
  );

  const currentStep: 1 | 2 | 3 = result ? 3 : hasAnyScore ? 2 : 1;

  const missingItems = useMemo(() => {
    const items: string[] = [];
    if (!heightCm.trim()) items.push('Height (cm) is blank');
    if (!weightKg.trim()) items.push('Weight (kg) is blank');
    tests.forEach(t => {
      if (!t.value.trim()) items.push(`${t.name} is blank`);
    });
    return items;
  }, [heightCm, weightKg, tests]);

  const handleToggleExample = () => {
    setError(null);
    if (!isExample) {
      savedUserStateRef.current = {
        draft: { age, gender, sprintTrackType, heightCm, weightKg, tests },
        result
      };
      setAge(EXAMPLE_STATE.age);
      setGender(EXAMPLE_STATE.gender);
      setSprintTrackType(EXAMPLE_STATE.sprintTrackType);
      setHeightCm(EXAMPLE_STATE.heightCm);
      setWeightKg(EXAMPLE_STATE.weightKg);
      setTests(EXAMPLE_STATE.tests.map(t => ({ ...t })));
      setResult(EXAMPLE_RESULT);
      setIsExample(true);
    } else {
      const prev = savedUserStateRef.current;
      setAge(prev?.draft.age || '12');
      setGender(prev?.draft.gender || 'Male');
      setSprintTrackType(prev?.draft.sprintTrackType || '50m');
      setHeightCm(prev?.draft.heightCm || '');
      setWeightKg(prev?.draft.weightKg || '');
      setTests(prev?.draft.tests?.length ? prev.draft.tests : getDefaultTests('Male', '50m'));
      setResult(prev?.result || null);
      setIsExample(false);
    }
  };

  const handleClearDraft = () => {
    clearToolDraft(DRAFT_KEY);
    setDraftSaved(false);
    setHeightCm('');
    setWeightKg('');
    setTests(getDefaultTests(gender, sprintTrackType));
    setResult(null);
    setError(null);
  };

  const handleGenderChange = (newGender: string) => {
    setGender(newGender);
    const pushupName =
      newGender === 'Female' ? 'Modified Push-Ups (Girls - Knees on Mat)' : 'Push-Ups (Boys)';
    setTests(prev =>
      prev.map(t => (t.name.toLowerCase().includes('push') ? { ...t, name: pushupName } : t))
    );
  };

  const handleSprintTypeChange = (type: '50m' | '30m' | '25m') => {
    setSprintTrackType(type);
    const sprintName = type === '25m' ? '25m Race / Sprint' : type === '30m' ? '30m Race / Sprint' : '50m Dash';
    setTests(prev => {
      const next = [...prev];
      const sprintIdx = next.findIndex(
        t =>
          t.name.includes('50m') ||
          t.name.includes('30m') ||
          t.name.includes('25m') ||
          t.name.includes('Dash') ||
          t.name.includes('Sprint') ||
          t.name.includes('Race')
      );
      if (sprintIdx !== -1) {
        next[sprintIdx] = { ...next[sprintIdx], name: sprintName };
      } else {
        next.unshift({ name: sprintName, value: '' });
      }
      return next;
    });
  };

  const handleTestChange = (index: number, val: string) => {
    setTests(prev => {
      const next = [...prev];
      next[index] = { ...next[index], value: val };
      return next;
    });
    setError(null);
  };

  const calculate = async () => {
    if (!hasAnyScore) {
      setError('Please enter at least one score before checking the fitness level.');
      return;
    }
    if (hasValidationErrors) {
      setError('One or more numbers look unusual. Please check the red notes above.');
      return;
    }
    if (isExample) {
      setResult(EXAMPLE_RESULT);
      trackEvent('tool_complete', {
        tool_name: 'khelo_india_calculator',
        route_path: '/khelo-india-fitness-test-calculator',
        method: 'example'
      });
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const payloadTests = [...tests];
      if (heightCm.trim() && weightKg.trim()) {
        payloadTests.unshift({
          name: 'BMI (Weight kg / Height cm)',
          value: `${weightKg.trim()} kg / ${heightCm.trim()} cm`
        });
      }
      const data = await evaluateKheloIndiaScores(age, gender, payloadTests);
      if (!data || !data.tests || data.tests.length === 0) {
        throw new Error('EMPTY_RESULT');
      }
      setResult(data);
      trackEvent('tool_complete', {
        tool_name: 'khelo_india_calculator',
        route_path: '/khelo-india-fitness-test-calculator',
        method: 'live'
      });
    } catch (e: any) {
      console.error(e);
      if (e?.code === 'AUTH_REQUIRED' || e?.status === 401 || /sign in|auth/i.test(String(e?.message || ''))) {
        setError('Please login to calculate live fitness levels, or tap See Example to view a sample report.');
      } else {
        setError('Could not check scores right now. Please check your numbers and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!reportRef.current) {
      window.print();
      return;
    }
    setPdfLoading(true);
    try {
      await exportToPdf(reportRef.current, `Khelo_India_Fitness_Level_Age${age}`);
    } finally {
      setPdfLoading(false);
    }
  };

  const handleShareWhatsApp = () => {
    const categoryLabel = `Age ${age} (${gender === 'Male' ? 'Boy' : 'Girl'})`;
    const examplePrefix = isExample ? ' (Example)' : '';
    const text = result
      ? `Khelo India Fitness Level${examplePrefix}\nCategory: ${categoryLabel}\nTests checked: ${result.tests?.filter(t => t.rating !== 'Not Tested').length || 0} (blank tests shown as Not tested, never estimated)\n${result.tests
          .map(t => `- ${t.testName}: ${t.score} (${t.rating})`)
          .join('\n')}\n\nCheck fitness levels free on SmartPE India:\nhttps://smartpeindia.app/khelo-india-fitness-test-calculator`
      : `Free Khelo India Fitness Calculator\nCheck fitness levels for BMI, 50m/30m/25m sprint, 600m run, sit & reach, sit-ups and push-ups.\n\nTry it on SmartPE India:\nhttps://smartpeindia.app/khelo-india-fitness-test-calculator`;
    trackEvent('resource_shared', {
      resource_type: 'Khelo India Calculator',
      channel: 'WhatsApp'
    });
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    safeOpenExternal(waUrl, 'Opening WhatsApp to share fitness summary!');
  };

  const navigateSafe = onNavigate || (() => {});

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in pb-12">
      <header className="bg-[#0D2B52] rounded-2xl p-6 sm:p-8 lg:p-10 text-white border-2 border-[#D4A017] relative overflow-hidden print:hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">
              SMART PE INDIA · Plan Smarter. Teach Better. · Your Digital PE Department
            </p>
            {hideEditorialGuide ? (
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black font-display tracking-tight text-white">
                Khelo India Fitness Test Calculator for Classes 1 to 12
              </h2>
            ) : (
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black font-display tracking-tight text-white">
                Khelo India Fitness Test Calculator for Classes 1 to 12
              </h1>
            )}
            <p className="text-slate-200 text-sm sm:text-base font-medium leading-relaxed">
              Quick fitness level checks for BMI (cm and kg), 50m/30m/25m sprint, 600m run/walk, Sit &amp; Reach, Sit-Ups, and Push-Ups.
            </p>
            <DualActionButtons
              onNavigate={navigateSafe}
              primaryLabel="Check Fitness Level"
              primaryHref="#khelo-calculator-form"
              primaryTabId="khelo-india-fitness-test-calculator"
              className="pt-1"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              trackEvent('whatsapp_click', {
                source: 'khelo_india_header',
                tool_name: 'khelo_india_calculator',
                route_path: '/khelo-india-fitness-test-calculator'
              });
              handleShareWhatsApp();
            }}
            className="self-start lg:self-center min-h-[48px] px-4 py-2.5 bg-[#D4A017] hover:bg-[#BE8E14] text-[#0D2B52] rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 transition-all shrink-0 cursor-pointer"
          >
            <Share2 size={16} />
            <span>Share on WhatsApp</span>
          </button>
        </div>
      </header>

      {/* Step 1, Step 2, Step 3 progress bar + See Example */}
      <ToolUsabilityBar
        steps={['Student details', 'Enter test scores', 'Print or share']}
        currentStep={currentStep}
        isExample={isExample}
        onToggleExample={handleToggleExample}
        draftSaved={draftSaved}
        onClearDraft={handleClearDraft}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
        <div id="khelo-calculator-form" className="lg:col-span-5 space-y-5 scroll-mt-24 print:hidden">
          <div className="bg-white p-5 sm:p-7 rounded-2xl shadow-sm border-2 border-[#0D2B52]/15 space-y-5">
            <h3 className="font-black text-xl text-[#0D2B52] flex items-center gap-2">
              <ClipboardList className="text-[#0D2B52]" size={22} />
              <span>Student Test Scores</span>
            </h3>

            <StudentPrivacyNotice />

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="khelo-age" className="block text-xs font-extrabold text-[#0D2B52] uppercase tracking-wider mb-1.5">
                  Age
                </label>
                <select
                  id="khelo-age"
                  className="w-full min-h-[48px] px-3.5 py-2.5 bg-[#F5F7FA] border-2 border-slate-300 rounded-xl font-bold text-base text-[#0D2B52] focus:outline-none focus:border-[#0D2B52]"
                  value={age}
                  onChange={e => setAge(e.target.value)}
                >
                  {[...Array(14)].map((_, i) => (
                    <option key={i} value={i + 5}>
                      {i + 5} Years
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="khelo-gender" className="block text-xs font-extrabold text-[#0D2B52] uppercase tracking-wider mb-1.5">
                  Boy / Girl
                </label>
                <select
                  id="khelo-gender"
                  className="w-full min-h-[48px] px-3.5 py-2.5 bg-[#F5F7FA] border-2 border-slate-300 rounded-xl font-bold text-base text-[#0D2B52] focus:outline-none focus:border-[#0D2B52]"
                  value={gender}
                  onChange={e => handleGenderChange(e.target.value)}
                >
                  <option value="Male">Boy</option>
                  <option value="Female">Girl</option>
                </select>
              </div>
            </div>

            {/* Height (cm) & Weight (kg) for BMI */}
            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <label htmlFor="khelo-height" className="text-xs font-extrabold text-[#0D2B52]">
                    Height
                  </label>
                  <span className="text-xs font-black text-[#0D2B52] bg-[#FFF9E6] px-2 py-0.5 rounded border border-[#D4A017]">
                    cm
                  </span>
                </div>
                <input
                  id="khelo-height"
                  type="text"
                  inputMode="decimal"
                  placeholder="e.g. 148"
                  value={heightCm}
                  onChange={e => {
                    setHeightCm(e.target.value);
                    setError(null);
                  }}
                  className={`w-full min-h-[48px] px-3.5 py-2.5 bg-[#F5F7FA] border-2 rounded-xl font-bold text-base text-[#0D2B52] outline-none ${
                    heightError ? 'border-rose-500 bg-rose-50/40' : 'border-slate-300 focus:border-[#0D2B52]'
                  }`}
                />
                {heightError && (
                  <p role="alert" className="text-xs font-bold text-rose-700 mt-1">
                    {heightError}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <label htmlFor="khelo-weight" className="text-xs font-extrabold text-[#0D2B52]">
                    Weight
                  </label>
                  <span className="text-xs font-black text-[#0D2B52] bg-[#FFF9E6] px-2 py-0.5 rounded border border-[#D4A017]">
                    kg
                  </span>
                </div>
                <input
                  id="khelo-weight"
                  type="text"
                  inputMode="decimal"
                  placeholder="e.g. 39"
                  value={weightKg}
                  onChange={e => {
                    setWeightKg(e.target.value);
                    setError(null);
                  }}
                  className={`w-full min-h-[48px] px-3.5 py-2.5 bg-[#F5F7FA] border-2 rounded-xl font-bold text-base text-[#0D2B52] outline-none ${
                    weightError ? 'border-rose-500 bg-rose-50/40' : 'border-slate-300 focus:border-[#0D2B52]'
                  }`}
                />
                {weightError && (
                  <p role="alert" className="text-xs font-bold text-rose-700 mt-1">
                    {weightError}
                  </p>
                )}
              </div>
            </div>

            {liveBmi && (
              <div className="bg-[#F5F7FA] border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#0D2B52] flex items-center justify-between">
                <span>BMI: {liveBmi.bmi} kg/m²</span>
                <span className="text-slate-700">{liveBmi.category}</span>
              </div>
            )}

            {/* Sprint Distance Track Selector */}
            <div className="p-3.5 bg-[#F5F7FA] rounded-2xl border border-slate-200">
              <label className="text-xs font-extrabold text-[#0D2B52] mb-2 flex items-center justify-between">
                <span>Sprint Distance</span>
                <span className="text-[11px] font-bold text-slate-600">Pick your ground size</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['50m', '30m', '25m'] as const).map(track => (
                  <button
                    key={track}
                    type="button"
                    onClick={() => handleSprintTypeChange(track)}
                    className={`min-h-[44px] py-2 px-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer border-2 ${
                      sprintTrackType === track
                        ? 'bg-[#0D2B52] text-white border-[#D4A017]'
                        : 'bg-white border-slate-200 text-[#0D2B52] hover:bg-slate-100'
                    }`}
                  >
                    {track}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {tests.map((t, i) => {
                const meta = getTestFieldMeta(t.name, sprintTrackType);
                const fieldErr = testErrors[i];
                const inputId = `khelo-test-${i}`;
                return (
                  <div key={i}>
                    <div className="flex justify-between items-center gap-2 mb-1.5">
                      <label htmlFor={inputId} className="text-xs sm:text-sm font-extrabold text-[#0D2B52] block">
                        {t.name}
                      </label>
                      <span className="text-xs font-black text-[#0D2B52] bg-[#FFF9E6] px-2 py-0.5 rounded border border-[#D4A017] shrink-0">
                        {meta.unitLabel}
                      </span>
                    </div>
                    <input
                      id={inputId}
                      type="text"
                      inputMode={meta.inputMode}
                      placeholder={meta.placeholder}
                      className={`w-full min-h-[48px] px-3.5 py-2.5 bg-[#F5F7FA] border-2 rounded-xl outline-none transition-all text-base font-bold text-[#0D2B52] ${
                        fieldErr ? 'border-rose-500 bg-rose-50/40' : 'border-slate-300 focus:border-[#0D2B52]'
                      }`}
                      value={t.value}
                      onChange={e => handleTestChange(i, e.target.value)}
                    />
                    {fieldErr ? (
                      <p role="alert" className="text-xs font-bold text-rose-700 mt-1 flex items-center gap-1">
                        <AlertCircle size={13} className="shrink-0" />
                        <span>{fieldErr}</span>
                      </p>
                    ) : (
                      <p className="text-xs text-slate-500 font-medium mt-1 flex items-center gap-1">
                        <Info size={12} className="text-slate-400 shrink-0" />
                        <span>{meta.hint}</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {error && (
              <div role="alert" className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs sm:text-sm font-bold flex items-start gap-2">
                <AlertCircle size={18} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              onClick={calculate}
              disabled={loading}
              className="w-full min-h-[52px] py-3.5 bg-[#0D2B52] hover:bg-[#164077] text-white rounded-xl font-black text-base shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="animate-spin text-[#D4A017]" size={20} /> : <Calculator className="text-[#D4A017]" size={20} />}
              <span>{loading ? 'Checking fitness level...' : 'Check Fitness Level'}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-7">
          {!result ? (
            <ToolEmptyState
              icon={<Activity size={30} />}
              title="Fitness level report will appear here"
              description="Enter a student's scores on the left to check their fitness level, or preview an example first."
              steps={[
                'Select age, boy or girl, and sprint distance.',
                'Type the scores using cm, kg, seconds, or repetitions.',
                'Tap Check Fitness Level, then print, save PDF, or share.'
              ]}
              actionLabel="See Example"
              onAction={handleToggleExample}
              className="min-h-[440px] h-full"
            />
          ) : (
            <div className="space-y-5">
              <div ref={reportRef} className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border-2 border-[#0D2B52]/15 space-y-6">
                <div className="flex flex-wrap justify-between items-start gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">
                      SmartPE India · Fitness Level Report {isExample ? '(Example)' : ''}
                    </p>
                    <h3 className="text-2xl font-black text-[#0D2B52] mt-0.5">
                      Age {age} · {gender === 'Male' ? 'Boy' : 'Girl'}
                    </h3>
                    {result.studentName && (
                      <p className="text-xs font-bold text-slate-500 mt-0.5">{result.studentName}</p>
                    )}
                  </div>
                  {liveBmi && (
                    <div className="bg-[#F5F7FA] border border-slate-200 rounded-xl px-3.5 py-2 text-right">
                      <span className="block text-[11px] font-bold text-slate-500">BMI</span>
                      <span className="text-base font-black text-[#0D2B52]">{liveBmi.bmi} kg/m²</span>
                      <span className="block text-[11px] font-bold text-slate-600">{liveBmi.category}</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {result.tests?.map((res, idx) => (
                    <div
                      key={idx}
                      className={`p-5 rounded-2xl border-2 ${
                        res.rating === 'Elite' || res.rating === 'Excellent'
                          ? 'bg-[#FFF9E6] border-[#D4A017]'
                          : 'bg-[#F5F7FA] border-slate-200'
                      }`}
                    >
                      <h4 className="font-extrabold text-[#0D2B52] mb-1.5 text-sm">{res.testName}</h4>
                      <div className="flex items-baseline justify-between gap-2 mb-2">
                        <span className="text-xl font-black text-[#0D2B52]">{res.score}</span>
                        <span className="text-xs font-bold text-slate-600">Fitness level: {res.rating}</span>
                      </div>
                      <span
                        className={`inline-block px-2.5 py-1 rounded-lg text-xs font-black ${
                          res.rating === 'Elite' || res.rating === 'Excellent'
                            ? 'bg-[#D4A017] text-[#0D2B52]'
                            : res.rating === 'Good'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-800'
                        }`}
                      >
                        {res.rating}
                      </span>
                      <p className="mt-3 text-xs sm:text-sm text-slate-700 leading-relaxed">{res.recommendation}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-[#0D2B52]/5 rounded-2xl p-5 border border-[#0D2B52]/15 flex items-start gap-3.5">
                  <div className="p-2.5 bg-white rounded-xl border border-slate-200 shrink-0">
                    <Award className="text-[#0D2B52]" size={22} />
                  </div>
                  <div>
                    <h4 className="font-black text-[#0D2B52] text-sm sm:text-base mb-1">Simple Summary</h4>
                    <p className="text-slate-700 text-sm leading-relaxed">{result.overallSummary}</p>
                  </div>
                </div>
              </div>

              <ToolFinalActionsBar
                title="Step 3: Print, Download PDF, or Share"
                subtitle="Save or share this fitness level sheet. No student name is shared unless you add one."
                toolName="khelo_india_calculator"
                routePath="/khelo-india-fitness-test-calculator"
                onPrint={() => window.print()}
                onDownloadPdf={handleDownloadPdf}
                onShareWhatsApp={handleShareWhatsApp}
                pdfLoading={pdfLoading}
                missingItems={missingItems}
                isExample={isExample}
                extraActions={
                  <button
                    type="button"
                    onClick={() => {
                      if (isExample) handleToggleExample();
                      else setResult(null);
                    }}
                    className="min-h-[48px] px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-700 border-2 border-slate-300 rounded-xl text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw size={16} />
                    <span>{isExample ? 'Exit Example' : 'Check Another'}</span>
                  </button>
                }
              />
            </div>
          )}
        </div>
      </div>

      {!hideEditorialGuide && (
        <div className="print:hidden">
          <PageEditorialGuide
            guide={PAGE_EDITORIAL_GUIDES.khelo}
            onNavigate={navigateSafe}
            showHeroHeader={false}
          />
        </div>
      )}
    </div>
  );
};

export default KheloIndia;
