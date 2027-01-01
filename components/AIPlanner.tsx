
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Loader2, Download, Printer, RotateCcw, Image as ImageIcon, Clock, GraduationCap, AlertCircle, PlayCircle, Layers, ClipboardList, Target, User, CalendarDays, BookOpen, PenTool, Languages, FileText, Save, CheckCircle2, ShieldCheck, WifiOff, ZapOff, KeyRound, X, ChevronRight, Share2 } from 'lucide-react';
import { LessonPlan, Language, BoardType } from '../types.ts';
import { generateLessonPlan, generateLessonDiagram, normalizeLessonPlan } from '../services/geminiService.ts';
import { storageService } from '../services/storageService.ts';
import { offlineCacheService, PRELOADED_OFFLINE_LESSON_PLANS } from '../services/offlineCacheService.ts';
import { exportToPdf, exportToWord } from '../lib/exportUtils.ts';
import { trackEvent } from '../services/analytics.ts';
import { safeOpenExternal } from '../utils/safeBrowser.ts';
import { PageEditorialGuide } from './seo/PageEditorialGuide.tsx';
import { PAGE_EDITORIAL_GUIDES } from './seo/pageGuidesData.ts';
import { DualActionButtons } from './SiteNavigation.tsx';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth } from '../services/firebase.ts';
import {
  FREE_LESSON_PLAN_LIMIT,
  freePlansRemaining,
  getFreePlansUsed,
  markSoftPromptShown,
  recordFreePlanGenerated,
  shouldGateGeneration,
  shouldShowSoftPrompt
} from '../utils/softGate.ts';
import { SoftLoginGate, SoftSavePrompt, SoftGateReason } from './SoftLoginGate.tsx';
import {
  classifyLessonPlanError,
  FALLBACK_REASON_COPY,
  lessonPlanLanguageNote,
  lessonPlanSourceLabel,
  shouldCountFreePlan
} from '../utils/lessonPlanSource.ts';
import {
  StudentPrivacyNotice,
  ToolEmptyState,
  ToolFinalActionsBar,
  ToolUsabilityBar,
  clearToolDraft,
  loadToolDraft,
  saveToolDraft
} from './common/ToolUsabilityBar.tsx';

interface LessonPlannerDraft {
  teacherName: string;
  date: string;
  board: BoardType;
  grade: string;
  sport: string;
  topic: string;
  duration: string;
  language: Language;
  equipment: string[];
}

declare var html2pdf: any;

interface AIPlannerProps {
  onNavigate?: (tab: any) => void;
  onOpenAuth?: () => void;
  hideEditorialGuide?: boolean;
}


// Existing repo Unsplash photo, used only where the sport match is confident
// (labelled "Athletics & Track" in SchoolAdmin). Every other sport gets a
// brand gradient header — never a wrong-sport photo or an invented URL.
const SPORT_PHOTO_URLS: Record<string, string> = {
  athletics: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?q=80&w=1200&auto=format&fit=crop',
  track: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?q=80&w=1200&auto=format&fit=crop',
  running: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?q=80&w=1200&auto=format&fit=crop',
  sprint: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?q=80&w=1200&auto=format&fit=crop',
};

const DiagramFigure: React.FC<{ src?: string; label: string; alt: string }> = ({ src, label, alt }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [src]);
  if (!src || failed) return null;
  return (
    <figure className="w-full bg-slate-100 rounded-xl overflow-hidden border border-slate-200">
      <figcaption className="px-3 py-1.5 bg-[#0D2B52] text-white text-[11px] font-black uppercase tracking-widest">{label}</figcaption>
      <img
        src={src}
        alt={alt}
        className="w-full h-auto aspect-[16/9] object-contain bg-white"
        onError={() => setFailed(true)}
      />
    </figure>
  );
};

const AIPlanner: React.FC<AIPlannerProps> = ({ onNavigate, onOpenAuth, hideEditorialGuide = false }) => {
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [error, setError] = useState<{ message: string; type: 'auth' | 'network' | 'quota' | 'key' | 'blocked' | 'generic' } | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const [initialDraft] = useState(() => loadToolDraft<LessonPlannerDraft>('lesson_planner'));
  const [teacherName, setTeacherName] = useState(initialDraft?.teacherName ?? 'Mr. Coach');
  const [date, setDate] = useState(initialDraft?.date ?? new Date().toISOString().split('T')[0]);
  const [board, setBoard] = useState<BoardType>(initialDraft?.board ?? BoardType.CBSE);
  const [grade, setGrade] = useState(initialDraft?.grade ?? '6');
  const [sport, setSport] = useState(initialDraft?.sport ?? 'Football');
  const [topic, setTopic] = useState(initialDraft?.topic ?? 'Dribbling and Passing');
  const [duration, setDuration] = useState(initialDraft?.duration ?? '40 min');
  const [language, setLanguage] = useState<Language>(initialDraft?.language ?? 'English');
  const [equipment, setEquipment] = useState<string[]>(initialDraft?.equipment ?? ['Cones', 'Footballs']);
  
  const EQUIPMENT_OPTIONS = [
    "Cones", "Bibs / Pinnies", "Footballs", "Basketballs", 
    "Volleyballs", "Tennis Balls", "Whistle", "Stopwatch", 
    "Agility Ladders", "Skipping Ropes", "Hula Hoops", "Mats"
  ];
  
  const [plan, setPlan] = useState<LessonPlan | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [showOfflineModal, setShowOfflineModal] = useState(false);
  const [isExample, setIsExample] = useState(false);
  const [draftSaved, setDraftSaved] = useState(Boolean(initialDraft));
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [freePlansUsed, setFreePlansUsed] = useState(() => getFreePlansUsed());
  const [showSoftPrompt, setShowSoftPrompt] = useState(false);
  const [gateReason, setGateReason] = useState<SoftGateReason | null>(null);
  const pendingSaveRef = useRef(false);
  const isFirstRenderRef = useRef(true);
  const savedUserStateRef = useRef<(LessonPlannerDraft & { plan: LessonPlan | null; isSaved: boolean }) | null>(null);

  useEffect(() => {
    trackEvent('tool_start', {
      tool_name: 'cbse_pe_lesson_planner',
      route_path: '/cbse-pe-lesson-planner'
    });
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        setCurrentUser(user);
        setAuthChecked(true);
        if (user) {
          setShowSoftPrompt(false);
          setGateReason(null);
        }
      },
      () => setAuthChecked(true)
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    if (isExample) return;
    const saved = saveToolDraft<LessonPlannerDraft>('lesson_planner', {
      teacherName,
      date,
      board,
      grade,
      sport,
      topic,
      duration,
      language,
      equipment
    });
    if (saved) setDraftSaved(true);
  }, [teacherName, date, board, grade, sport, topic, duration, language, equipment, isExample]);

  const handleClearDraft = () => {
    clearToolDraft('lesson_planner');
    setTeacherName('Mr. Coach');
    setDate(new Date().toISOString().split('T')[0]);
    setBoard(BoardType.CBSE);
    setGrade('6');
    setSport('Football');
    setTopic('Dribbling and Passing');
    setDuration('40 min');
    setLanguage('English');
    setEquipment(['Cones', 'Footballs']);
    setPlan(null);
    setIsSaved(false);
    setIsExample(false);
    setDraftSaved(false);
    setError(null);
  };

  const handleToggleExample = () => {
    setError(null);
    if (isExample) {
      const prev = savedUserStateRef.current;
      savedUserStateRef.current = null;
      if (prev) {
        setTeacherName(prev.teacherName);
        setDate(prev.date);
        setBoard(prev.board);
        setGrade(prev.grade);
        setSport(prev.sport);
        setTopic(prev.topic);
        setDuration(prev.duration);
        setLanguage(prev.language);
        setEquipment(prev.equipment);
        setPlan(prev.plan);
        setIsSaved(prev.isSaved);
      } else {
        setPlan(null);
      }
      setIsExample(false);
      return;
    }

    savedUserStateRef.current = {
      teacherName,
      date,
      board,
      grade,
      sport,
      topic,
      duration,
      language,
      equipment,
      plan,
      isSaved
    };
    const sample = PRELOADED_OFFLINE_LESSON_PLANS[0];
    const today = new Date().toISOString().split('T')[0];
    const sampleSport = sample?.metadata?.sport || 'Football';
    const sampleTopic = sample?.metadata?.topic || 'Dribbling & Ball Control';
    const normalized = normalizeLessonPlan(sample?.content || {}, {
      topic: sampleTopic,
      subject: sampleSport,
      grade: '6',
      date: today,
      teacher: 'Sample PE Teacher',
      duration: '40 min',
      period: '1'
    });
    setIsExample(true);
    setTeacherName('Sample PE Teacher');
    setDate(today);
    setBoard(BoardType.CBSE);
    setGrade('6');
    setSport(sampleSport);
    setTopic(sampleTopic);
    setDuration('40 min');
    setLanguage('English');
    setEquipment(['Cones', 'Footballs', 'Whistle']);
    setPlan({ ...normalized, teacher: 'Sample PE Teacher', date: today, duration: '40 min', source: 'template', isFallbackPreview: true, requestedLanguage: 'English', planLanguage: 'English' });
    setIsSaved(false);
    setShowOfflineModal(false);
  };

  const missingItems = useMemo(() => {
    if (!plan) return [];
    const items: string[] = [];
    if (!teacherName.trim() || teacherName.trim() === 'Mr. Coach') items.push('Teacher name');
    if (!date.trim()) items.push('Lesson date');
    if (!sport.trim()) items.push('Sport or activity');
    if (!(plan.topic || topic).trim()) items.push('Lesson topic');
    if (isExample) items.push('Example data is currently shown (tap Exit Example to make your own)');
    return items;
  }, [plan, teacherName, date, sport, topic, isExample]);

  const handleLoadOfflineTemplate = (item: typeof PRELOADED_OFFLINE_LESSON_PLANS[0]) => {
    const normalized = normalizeLessonPlan(item.content, {
      topic: item.metadata?.topic || item.title,
      subject: item.metadata?.sport || 'Physical Education',
      grade: item.metadata?.grade || '6-8',
      date: new Date().toISOString().split('T')[0]
    });
    setIsExample(false);
    savedUserStateRef.current = null;
    setPlan({ ...normalized, source: 'template', isFallbackPreview: true, requestedLanguage: language, planLanguage: 'English' });
    setSport(item.metadata?.sport || 'PE Activity');
    setTopic(item.metadata?.topic || 'Field Skills');
    setIsSaved(false);
    setShowOfflineModal(false);
    trackEvent('tool_complete', {
      tool_name: 'cbse_pe_lesson_planner',
      route_path: '/cbse-pe-lesson-planner',
      method: 'offline_template'
    });
  };

  const savePlanToHistory = () => {
    if (!plan || isExample) return;
    storageService.saveItem({
      type: 'Lesson Plan',
      title: `${sport} - ${topic} (Grade ${grade})`,
      content: plan,
      metadata: { sport, grade, topic, date }
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const handleSaveToHistory = () => {
    if (!plan || isExample) return;
    if (authChecked && !currentUser) {
      pendingSaveRef.current = true;
      setGateReason('save');
      trackEvent('login_gate_shown', {
        tool_name: 'cbse_pe_lesson_planner',
        reason: 'save',
        free_plans_used: freePlansUsed,
        route_path: '/cbse-pe-lesson-planner'
      });
      return;
    }
    savePlanToHistory();
  };

  // Opening login replaces this page, so keep the generated plan in
  // sessionStorage and restore it when the teacher comes back.
  const stashPlanForLogin = () => {
    if (!plan || isExample) return;
    try {
      sessionStorage.setItem(
        'smartpe_pending_plan_save',
        JSON.stringify({ plan, sport, topic, grade, date })
      );
    } catch {
      // storage unavailable — login still works, teacher can regenerate
    }
  };

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('smartpe_pending_plan_save');
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved?.plan) {
        setPlan(saved.plan);
        if (saved.sport) setSport(saved.sport);
        if (saved.topic) setTopic(saved.topic);
        if (saved.grade) setGrade(saved.grade);
        if (saved.date) setDate(saved.date);
        pendingSaveRef.current = true;
      }
    } catch {
      // ignore malformed stash
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // If the teacher logs in from the save gate, finish the save for them.
  useEffect(() => {
    if (currentUser && pendingSaveRef.current && plan && !isExample) {
      pendingSaveRef.current = false;
      try {
        sessionStorage.removeItem('smartpe_pending_plan_save');
      } catch {
        // ignore
      }
      savePlanToHistory();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, plan]);

  const handleGenerate = async () => {
    if (!sport.trim() || !topic.trim()) {
      setError({ message: 'Please enter a sport and topic first.', type: 'generic' });
      return;
    }
    if (authChecked && shouldGateGeneration(Boolean(currentUser), getFreePlansUsed())) {
      setGateReason('generate');
      trackEvent('login_gate_shown', {
        tool_name: 'cbse_pe_lesson_planner',
        reason: 'generate',
        free_plans_used: getFreePlansUsed(),
        route_path: '/cbse-pe-lesson-planner'
      });
      return;
    }
    if (isExample) {
      setIsExample(false);
      savedUserStateRef.current = null;
    }
    setLoading(true);
    setLoadingStep('Your AI plan is being created. It may take 30-60 seconds...');
    setError(null);
    try {
      const generated = await generateLessonPlan(
        board, 
        grade, 
        sport, 
        topic, 
        teacherName, 
        duration, 
        date,
        language,
        equipment.join(', ') || 'None',
        { allowAnonymousTrial: true }
      );
      
      const normalizedPlan = normalizeLessonPlan({ 
        ...generated, 
        period: "1",
        termWeek: "Term 1 / Wk 2",
        teacher: teacherName,
        date: date,
        duration: duration
      });
      setPlan(normalizedPlan);

      if (!currentUser && shouldCountFreePlan(normalizedPlan)) {
        const usedAfter = recordFreePlanGenerated();
        setFreePlansUsed(usedAfter);
        trackEvent('free_plan_generated', {
          tool_name: 'cbse_pe_lesson_planner',
          free_plans_used: usedAfter,
          free_plans_remaining: freePlansRemaining(usedAfter),
          route_path: '/cbse-pe-lesson-planner'
        });
        if (shouldShowSoftPrompt(false, usedAfter)) {
          markSoftPromptShown();
          setShowSoftPrompt(true);
          trackEvent('soft_prompt_shown', {
            tool_name: 'cbse_pe_lesson_planner',
            free_plans_used: usedAfter,
            route_path: '/cbse-pe-lesson-planner'
          });
        }
      }

      setLoadingStep('Visualizing Drills...');
      
      // Parallel generation for speed
      const activityText = (value: unknown): string =>
        typeof value === 'string' ? value : value && typeof value === 'object' ? JSON.stringify(value) : '';
      const mainActivities = Array.isArray(normalizedPlan.mainActivity?.activities)
        ? normalizedPlan.mainActivity.activities : [];
      const warmupActivity = `${activityText(normalizedPlan.starter?.title)} ${activityText(normalizedPlan.starter?.description)}`;
      const drillActivity = mainActivities
        .map((act: any) => `${activityText(act?.title)} ${activityText(act?.description)}`).join(' ');
      const gameActivity = `${activityText(mainActivities[mainActivities.length - 1]?.title)} ${activityText(normalizedPlan.plenary?.title)} ${activityText(normalizedPlan.plenary?.description)}`;
      const [warmupUrl, explanationUrl, gameUrl] = await Promise.all([
        generateLessonDiagram(normalizedPlan.warmupDiagramPrompt, 'warmup drill', sport, topic, warmupActivity),
        generateLessonDiagram(normalizedPlan.explanationDiagramPrompt, 'technical skill demonstration', sport, topic, drillActivity),
        generateLessonDiagram(normalizedPlan.gameDiagramPrompt, 'small sided game', sport, topic, gameActivity)
      ]);
      
      setPlan(prev => prev ? ({ 
        ...prev, 
        warmupDiagramUrl: warmupUrl, 
        explanationDiagramUrl: explanationUrl,
        gameDiagramUrl: gameUrl 
      }) : null);

      trackEvent('lesson_plan_generated', {
        tool_name: 'cbse_pe_lesson_planner', topic: `${sport} - ${topic}`, grade: String(grade),
        method: normalizedPlan.source === 'template' ? 'template_fallback' : 'ai_generated',
        route_path: '/cbse-pe-lesson-planner'
      });
      trackEvent('resource_viewed', {
        resource_name: `${sport} - ${topic} (Grade ${grade})`,
        category: 'Lesson Plan'
      });
      trackEvent('tool_complete', {
        tool_name: 'cbse_pe_lesson_planner',
        route_path: '/cbse-pe-lesson-planner',
        method: normalizedPlan.source === 'template' ? 'template_fallback' : 'ai_generated',
        plan_source: normalizedPlan.source || 'ai',
        fallback_reason: normalizedPlan.fallbackReason
      });

    } catch (err: any) {
      console.error(err);
      const type = classifyLessonPlanError(err);
      const friendlyMessage = FALLBACK_REASON_COPY[type].detail;
      setError({ message: friendlyMessage, type });
    } finally {
      setLoading(false);
      setLoadingStep('');
    }
  };

  const handleExportPdf = () => {
    trackEvent('resource_downloaded', {
      resource_name: plan ? plan.topic : `${sport} - ${topic} (Grade ${grade})`,
      resource_type: 'Lesson Plan',
      format: 'PDF', topic: `${sport} - ${topic}`, grade: String(grade)
    });
    // Structured plain text so the text-PDF fallback (used when canvas
    // rendering fails on mobile) still contains the full plan.
    const list = (v: any) => (Array.isArray(v) ? v.join(', ') : v || '');
    const fallbackText = plan ? [
      `${sport}: ${plan.topic}`,
      `Grade ${grade} | ${board} | Teacher: ${plan.teacher} | Date: ${plan.date} | Duration: ${plan.duration} | Period: ${plan.period}`,
      lessonPlanSourceLabel(plan),
      '',
      'LEARNING OBJECTIVES',
      `Know: ${plan.objectives?.know || ''}`,
      `Understand: ${plan.objectives?.understand || ''}`,
      `Apply: ${plan.objectives?.beAbleTo || ''}`,
      '',
      'SUCCESS CRITERIA',
      `All: ${plan.successCriteria?.all || ''}`,
      `Most: ${plan.successCriteria?.most || ''}`,
      `Some: ${plan.successCriteria?.some || ''}`,
      '',
      'EQUIPMENT & SAFETY',
      `Equipment: ${list(plan.equipment)}`,
      `Teaching Aids: ${list(plan.teachingAids)}`,
      `Safety: ${list(plan.safety)}`,
      `Vocabulary: ${list(plan.keyVocabulary)}`,
      '',
      `1. STARTER ACTIVITY (${plan.starter?.time || ''})`,
      plan.starter?.title || '',
      plan.starter?.description || '',
      '',
      `2. MAIN ACTIVITIES (${plan.mainActivity?.time || ''})`,
      ...(Array.isArray(plan.mainActivity?.activities) ? plan.mainActivity.activities : []).flatMap((act: any, i: number) => [
        `${i + 1}. ${act.title || 'Activity'}`,
        act.description || '',
        `Coaching Points: ${list(act.coachingPoints)}`
      ]),
      '',
      `3. PLENARY & COOLING DOWN (${plan.plenary?.time || ''})`,
      plan.plenary?.title || '',
      plan.plenary?.description || '',
      '',
      'DIFFERENTIATION & ASSESSMENT',
      `Differentiation: ${plan.differentiation || ''}`,
      `Assessment: ${plan.criticalThinking || ''}`
    ].join('\n') : undefined;
    exportToPdf(contentRef.current, `LessonPlan_${sport}_${grade}_${language}`, {
      fallbackText,
      fallbackTitle: `${sport}: ${plan?.topic || topic} (Grade ${grade})`
    }).catch(err => {
      console.error("PDF Export error:", err);
    });
  };

  const handleExportWord = () => {
    if (!plan) return;
    
    trackEvent('resource_downloaded', {
      resource_name: plan.topic,
      resource_type: 'Lesson Plan',
      format: 'Word'
    });
    
    const html = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word'>
      <head><meta charset='utf-8'><title>PE Lesson Plan</title>
      <style>
        body { font-family: Calibri, Arial, sans-serif; padding: 20px; }
        h1 { color: #1e3a8a; text-transform: uppercase; font-size: 24px; border-bottom: 2px solid #1e3a8a; }
        h2 { color: #4f46e5; border-bottom: 2px solid #e5e7eb; padding-bottom: 5px; font-size: 18px; margin-top: 20px; }
        .section-title { font-weight: bold; color: #1e3a8a; text-transform: uppercase; font-size: 14px; margin-top: 20px; border-bottom: 1px solid #eee; padding-bottom: 5px; }
        .meta { color: #666; font-size: 12px; margin-bottom: 20px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; font-size: 12px; }
        th { background-color: #f3f4f6; font-weight: bold; }
        ul { margin-top: 5px; }
        li { margin-bottom: 5px; font-size: 12px; }
      </style>
      </head>
      <body>
        <h1>${sport}: ${plan.topic}</h1>
        <div class="meta">
            <b>Grade:</b> ${grade} | <b>Board:</b> ${board} | <b>Teacher:</b> ${plan.teacher}<br/>
            <b>Date:</b> ${plan.date} | <b>Duration:</b> ${plan.duration} | <b>Period:</b> ${plan.period}
        </div>
        
        <div class="section-title">Learning Objectives</div>
        <ul>
          <li><b>Know:</b> ${plan.objectives?.know || 'TBD'}</li>
          <li><b>Understand:</b> ${plan.objectives?.understand || 'TBD'}</li>
          <li><b>Apply:</b> ${plan.objectives?.beAbleTo || 'TBD'}</li>
        </ul>

        <div class="section-title">Success Criteria</div>
        <ul>
          <li><b>All:</b> ${plan.successCriteria?.all || 'TBD'}</li>
          <li><b>Most:</b> ${plan.successCriteria?.most || 'TBD'}</li>
          <li><b>Some:</b> ${plan.successCriteria?.some || 'TBD'}</li>
        </ul>

        <div class="section-title">Equipment & Safety</div>
        <p><b>Equipment:</b> ${Array.isArray(plan.equipment) ? plan.equipment.join(', ') : (plan.equipment || 'None')}</p>
        <p><b>Teaching Aids:</b> ${Array.isArray(plan.teachingAids) ? plan.teachingAids.join(', ') : (plan.teachingAids || 'None')}</p>
        <p><b>Safety:</b> ${Array.isArray(plan.safety) ? plan.safety.join(', ') : (plan.safety || 'Standard PE safety protocols')}</p>
        <p><b>Vocabulary:</b> ${Array.isArray(plan.keyVocabulary) ? plan.keyVocabulary.join(', ') : (plan.keyVocabulary || 'None')}</p>

        <div class="section-title">1. Starter Activity (${plan.starter?.time || '10 min'})</div>
        <p><b>${plan.starter?.title || 'Warm-up'}</b></p>
        <p>${plan.starter?.description || 'General warm-up.'}</p>

        <div class="section-title">2. Main Activities (${plan.mainActivity?.time || '30 min'})</div>
        ${(Array.isArray(plan.mainActivity?.activities) ? plan.mainActivity.activities : []).map((act, i) => `
          <p><b>${i+1}. ${act.title || 'Activity'}</b></p>
          <p>${act.description || ''}</p>
          <p><i>Coaching Points: ${Array.isArray(act.coachingPoints) ? act.coachingPoints.join(', ') : (act.coachingPoints || '')}</i></p>
        `).join('')}

        <div class="section-title">3. Plenary & Cooling Down (${plan.plenary?.time || '10 min'})</div>
        <p><b>${plan.plenary?.title || 'Cool Down'}</b></p>
        <p>${plan.plenary?.description || 'Gentle stretching and review.'}</p>

        <div class="section-title">Differentiation & Assessment</div>
        <p><b>Differentiation:</b> ${plan.differentiation || 'N/A'}</p>
        <p><b>Assessment:</b> ${plan.criticalThinking || 'N/A'}</p>
        <p style="margin-top:24px; border-top:1px solid #e5e7eb; padding-top:8px; font-size:10px; color:#6b7280; text-align:center;">
          ${lessonPlanSourceLabel(plan)} · SmartPE India (https://smartpeindia.app/cbse-pe-lesson-planner)
        </p>
      </body>
      </html>
    `;

    exportToWord(html, `LessonPlan_${sport}_${grade}`);
  };

  const handleShareWhatsApp = () => {
    if (!plan) return;
    const eqList = Array.isArray(plan.equipment) ? plan.equipment.slice(0, 4).join(', ') : (plan.equipment || 'Standard PE gear');
    const text =
`📋 *PE LESSON PLAN READY* (${lessonPlanSourceLabel(plan)})
🏅 *Sport:* ${sport} — ${plan.topic}
🎓 *Class:* Grade ${grade} (${board}) | ⏱️ ${plan.duration}
🎒 *Equipment:* ${eqList}

Create free CBSE/ICSE PE lesson plans in 60 seconds:
https://smartpeindia.app/cbse-pe-lesson-planner`;
    trackEvent('resource_shared', {
      resource_type: 'Lesson Plan',
      channel: 'WhatsApp'
    });
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    safeOpenExternal(waUrl, "Opening WhatsApp to share lesson plan link!");
  };

  const navigateSafe = onNavigate || (() => {});

  return (
    <div className="space-y-8 pb-12">
      {/* Top Navy & Gold SEO Hero Header */}
      <header className="bg-[#0D2B52] text-white rounded-2xl p-6 sm:p-8 lg:p-10 border-2 border-[#D4A017] space-y-4 print:hidden">
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">
          SMART PE INDIA · Plan Smarter. Teach Better. · Your Digital PE Department
        </p>
        {hideEditorialGuide ? (
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black font-display tracking-tight text-white">
            CBSE PE Lesson Planner - Make Plan in 60 Seconds
          </h2>
        ) : (
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black font-display tracking-tight text-white">
            CBSE PE Lesson Planner - Make Plan in 60 Seconds
          </h1>
        )}
        <p className="text-sm sm:text-base text-slate-200 max-w-3xl leading-relaxed">
          Generate structured Class 1 to 12 CBSE Physical Education lesson plans with dynamic warm-ups, progressive skill drills, equipment checklists, safety cues, and Strands 1–4 mapping in under 60 seconds.
        </p>
        <DualActionButtons
          onNavigate={navigateSafe}
          primaryLabel="Build a Lesson Plan"
          primaryHref="#lesson-planner-form"
          primaryTabId="cbse-pe-lesson-planner"
          className="pt-1"
        />
      </header>

      <ToolUsabilityBar
        steps={['Choose class & sport', 'Build or check plan', 'Print or share']}
        currentStep={plan ? 3 : loading || showOfflineModal ? 2 : 1}
        onStepClick={(step) => {
          if (step === 1 || step === 2) {
            document.getElementById('lesson-planner-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } else if (step === 3 && plan) {
            document.getElementById('print-area')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }}
        isExample={isExample}
        onToggleExample={handleToggleExample}
        draftSaved={draftSaved}
        onClearDraft={handleClearDraft}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div id="lesson-planner-form" className="lg:col-span-5 space-y-8 animate-slide-up print:hidden min-w-0 scroll-mt-24">
        <div className="bg-white p-6 xl:p-7 rounded-[2rem] shadow-xl shadow-indigo-100/50 border border-slate-100 sticky top-8">
          <div className="flex items-center space-x-4 mb-5">
            <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-lg shadow-indigo-200 rotate-2">
              <Sparkles size={24} />
            </div>
            <div>
              <h3 className="font-black text-xl text-slate-800 tracking-tighter uppercase leading-none">PE Lesson Plan</h3>
              <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mt-1">Quick Lesson Builder</p>
            </div>
          </div>

          <StudentPrivacyNotice className="mb-5" />
          
          <div className="space-y-5">
             {/* Language Selector */}
            <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100">
                <label className="flex items-center text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-2 px-1">
                    <Languages size={12} className="mr-1" /> Output Language
                </label>
                <select 
                    className="w-full min-h-[48px] bg-white border-2 border-indigo-200 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-indigo-900 text-base"
                    value={language}
                    onChange={e => setLanguage(e.target.value as Language)}
                >
                    <option value="English">English</option>
                    <option value="Hindi">Hindi (हिंदी)</option>
                    <option value="Marathi">Marathi (मराठी)</option>
                    <option value="Tamil">Tamil (தமிழ்)</option>
                    <option value="Bengali">Bengali (বাংলা)</option>
                </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
               <div className="group min-w-0">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Teacher Name</label>
                <input type="text" className="w-full min-w-0 min-h-[48px] bg-slate-50 border-2 border-slate-300 rounded-xl px-3.5 py-3 outline-none focus:border-[#0D2B52] font-bold text-slate-800 text-base" value={teacherName} onChange={e => setTeacherName(e.target.value)} />
               </div>
               <div className="group min-w-0">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Date</label>
                <input type="date" className="w-full min-w-0 min-h-[48px] bg-slate-50 border-2 border-slate-300 rounded-xl px-3.5 py-3 outline-none focus:border-[#0D2B52] font-bold text-slate-800 text-base tabular-nums" value={date} onChange={e => setDate(e.target.value)} />
               </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="group min-w-0">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Board</label>
                <select 
                  className="w-full min-w-0 min-h-[48px] bg-slate-50 border-2 border-slate-300 rounded-xl px-3.5 py-3 outline-none focus:border-[#0D2B52] font-bold text-slate-800 text-base"
                  value={board}
                  onChange={e => setBoard(e.target.value as BoardType)}
                >
                  {Object.values(BoardType).map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div className="group min-w-0">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Class</label>
                <select 
                  className="w-full min-w-0 min-h-[48px] bg-slate-50 border-2 border-slate-300 rounded-xl px-3.5 py-3 outline-none focus:border-[#0D2B52] font-bold text-slate-800 text-base"
                  value={grade}
                  onChange={e => setGrade(e.target.value)}
                >
                  {[...Array(12)].map((_, i) => <option key={i} value={String(i + 1)}>{i + 1}</option>)}
                </select>
              </div>
            </div>

            <div className="group min-w-0">
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Sport / Activity</label>
              <input type="text" className="w-full min-w-0 min-h-[48px] bg-slate-50 border-2 border-slate-300 rounded-xl px-3.5 py-3 outline-none focus:border-[#0D2B52] font-bold text-slate-800 text-base" value={sport} onChange={e => setSport(e.target.value)} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3.5">
              <div className="group min-w-0">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Topic / Skill</label>
                <input type="text" className="w-full min-w-0 min-h-[48px] bg-slate-50 border-2 border-slate-300 rounded-xl px-3.5 py-3 outline-none focus:border-[#0D2B52] font-bold text-slate-800 text-base" value={topic} onChange={e => setTopic(e.target.value)} />
              </div>
              <div className="group min-w-0">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Period Time</label>
                <select 
                  className="w-full min-w-0 min-h-[48px] bg-slate-50 border-2 border-slate-300 rounded-xl px-3.5 py-3 outline-none focus:border-[#0D2B52] font-bold text-slate-800 text-base"
                  value={duration}
                  onChange={e => setDuration(e.target.value)}
                >
                  <option value="30 min">30 Minutes</option>
                  <option value="40 min">40 Minutes</option>
                  <option value="45 min">45 Minutes</option>
                  <option value="50 min">50 Minutes</option>
                  <option value="60 min">60 Minutes</option>
                  <option value="90 min">90 Minutes</option>
                </select>
              </div>
            </div>

            <div className="group">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1 flex justify-between items-center">
                <span>Smart Equipment</span>
                <span className="text-indigo-500 normal-case font-bold">{equipment.length} selected</span>
              </label>
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex flex-wrap gap-2 max-h-48 overflow-y-auto">
                {EQUIPMENT_OPTIONS.map(item => {
                  const isSelected = equipment.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setEquipment(prev => isSelected ? prev.filter(i => i !== item) : [...prev, item])}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center ${
                        isSelected 
                          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200' 
                          : 'bg-white text-slate-500 border border-slate-200 hover:border-indigo-300 hover:text-indigo-600'
                      }`}
                    >
                      {isSelected && <CheckCircle2 size={12} className="mr-1" />}
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button 
              onClick={handleGenerate} 
              disabled={loading} 
              className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black shadow-xl hover:scale-[1.02] transition-all flex items-center justify-center space-x-2 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {loading ? <Loader2 className="animate-spin" /> : <Sparkles size={20} />}
              <span className="text-sm uppercase tracking-wider">{loading ? loadingStep || 'Processing...' : 'Generate Plan'}</span>
            </button>

            {loading && (
              <p className="text-center text-xs font-bold text-slate-500" role="status">
                Your AI plan is being created. It may take 30-60 seconds. Please do not close this page.
              </p>
            )}

            {authChecked && !currentUser && (
              <p className="text-center text-xs font-bold text-slate-500">
                {freePlansUsed >= FREE_LESSON_PLAN_LIMIT
                  ? 'Your free plans are complete — log in with Google to get a free 1-year Founding Pass.'
                  : `${FREE_LESSON_PLAN_LIMIT} free AI lesson plans, no login needed${
                      freePlansUsed > 0 ? ` · ${freePlansRemaining(freePlansUsed)} free left` : ''
                    }`}
              </p>
            )}

            <button 
              onClick={() => setShowOfflineModal(true)} 
              type="button"
              className="w-full py-3.5 bg-amber-500 text-slate-950 border-2 border-amber-600 rounded-2xl font-extrabold shadow-md hover:bg-amber-400 transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              <WifiOff size={16} />
              <span className="text-xs uppercase tracking-wider">⚡ Offline Field Templates & Plans</span>
            </button>
            
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-4 rounded-xl border-2 flex flex-col space-y-3 ${
                  error.type === 'auth' ? 'bg-[#0D2B52] border-[#D4A017] text-white' :
                  error.type === 'quota' ? 'bg-amber-50 border-amber-200 text-amber-900' :
                  error.type === 'key' ? 'bg-indigo-50 border-indigo-200 text-indigo-900' :
                  'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                <div className="flex items-start space-x-3">
                  <div className="mt-0.5">
                    {error.type === 'auth' && <KeyRound size={18} className="text-[#D4A017]" />}
                    {error.type === 'network' && <WifiOff size={18} />}
                    {error.type === 'quota' && <ZapOff size={18} />}
                    {error.type === 'key' && <KeyRound size={18} />}
                    {(error.type === 'blocked' || error.type === 'generic') && <AlertCircle size={18} />}
                  </div>
                  <div>
                    <h5 className={`font-black text-[10px] uppercase tracking-widest mb-1 ${error.type === 'auth' ? 'text-[#D4A017]' : ''}`}>
                      {error.type === 'auth' ? 'Login needed for custom plan' :
                       error.type === 'network' ? 'Connection problem' :
                       error.type === 'quota' ? 'Planner is busy' :
                       error.type === 'key' ? 'Service unavailable' :
                       error.type === 'blocked' ? 'Please change topic' : 'Something went wrong'}
                    </h5>
                    <p className="text-xs font-bold leading-relaxed">{error.message}</p>
                    
                    {error.type === 'quota' && (
                      <p className="text-[10px] mt-2 opacity-70 italic font-medium">Tip: Try simplifying the lesson topic or using a different browser session.</p>
                    )}
                  </div>
                </div>

                <div className="flex gap-2">
                  {error.type === 'auth' && onOpenAuth ? (
                    <button 
                      onClick={onOpenAuth}
                      className="w-full py-2.5 rounded-lg font-black text-xs uppercase tracking-widest transition-all bg-[#D4A017] text-[#0D2B52] hover:bg-amber-400 cursor-pointer"
                    >
                      Sign In Free to Generate
                    </button>
                  ) : (
                    <button 
                      onClick={handleGenerate}
                      className={`w-full py-2.5 rounded-lg font-black text-xs uppercase tracking-widest transition-all ${
                        error.type === 'quota' ? 'bg-amber-900 text-white hover:bg-black' :
                        error.type === 'key' ? 'bg-indigo-900 text-white hover:bg-indigo-800' :
                        'bg-red-900 text-white hover:bg-black'
                      }`}
                    >
                      Try Again
                    </button>
                  )}
                </div>
              </motion.div>
            )}

            {/* Privacy Note */}
            <div className="pt-4 border-t border-slate-100">
                <div className="flex items-center space-x-2 text-[10px] font-black text-slate-600 uppercase tracking-widest">
                  <ShieldCheck size={13} className="text-emerald-500" />
                  <span>No student names sent</span>
               </div>
               <p className="text-xs text-slate-500 mt-1 leading-relaxed font-medium">
                  Only class, board, sport, and time are used to draft your plan.
               </p>
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 min-w-0">
           {!plan ? (
             <ToolEmptyState
               icon={<PenTool size={28} />}
               title="Your lesson plan will appear here"
               description="Follow 3 simple steps to build a ready-to-teach PE period sheet."
               steps={[
                 'Choose class, board, sport, and topic on the left.',
                 'Tap Generate Plan or pick a ready offline template.',
                 'Check the plan, then Print, Download PDF, or Share on WhatsApp.'
               ]}
               actionLabel="See Example"
               onAction={handleToggleExample}
               className="h-full min-h-[540px] rounded-[2rem]"
             />
           ) : (
             <div className="bg-white rounded-[2.5rem] p-6 sm:p-10 lg:p-12 shadow-sm border border-slate-100 animate-in fade-in slide-in-from-bottom-8 duration-700">
               {(plan.source === 'template' || plan.isFallbackPreview) ? (
                 <div className="mb-6 p-4 rounded-2xl bg-amber-50 text-amber-950 border-2 border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
                   <div>
                     <p className="text-[11px] font-black uppercase tracking-wider text-amber-800">
                       {isExample ? 'Sample template plan' : FALLBACK_REASON_COPY[plan.fallbackReason || 'generic'].heading}
                     </p>
                     <p className="text-xs mt-0.5 leading-relaxed">
                       {isExample
                         ? 'This is a sample template plan, not AI-generated. Fill in the form and tap Generate to create your own plan.'
                         : FALLBACK_REASON_COPY[plan.fallbackReason || 'generic'].detail}
                     </p>
                     {lessonPlanLanguageNote(plan) && (
                       <p className="text-xs font-bold mt-1">{lessonPlanLanguageNote(plan)}</p>
                     )}
                     <p className="text-[11px] mt-1 opacity-80">This template plan is free — it did not use one of your free AI plans.</p>
                    {!isExample && plan.fallbackSupportCode && (
                      <p className="text-[10px] mt-1 font-mono opacity-70">Support code: {plan.fallbackSupportCode}</p>
                    )}
                   </div>
                   <div className="flex shrink-0 flex-col gap-2">
                     {plan.fallbackReason === 'auth' && onOpenAuth && !currentUser ? (
                       <button
                         onClick={onOpenAuth}
                         className="px-4 py-2 rounded-xl bg-[#0D2B52] text-white font-black text-xs uppercase tracking-wider hover:bg-slate-800 transition-colors cursor-pointer"
                       >
                         Google Login — AI Plan Free
                       </button>
                     ) : !isExample ? (
                       <button
                         onClick={handleGenerate}
                         disabled={loading}
                         className="px-4 py-2 rounded-xl bg-[#0D2B52] text-white font-black text-xs uppercase tracking-wider hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                       >
                         Try Generate Again
                       </button>
                     ) : null}
                   </div>
                 </div>
               ) : plan.source === 'ai' ? (
                 <div className="mb-6 print:hidden">
                   <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-black uppercase tracking-wider">
                     <Sparkles size={13} /> AI-generated plan{plan.planLanguage ? ` · ${plan.planLanguage}` : ''}
                   </span>
                 </div>
               ) : null}
               {showSoftPrompt && !currentUser && (
                 <SoftSavePrompt
                   onLogin={() => {
                     trackEvent('soft_prompt_clicked', {
                       tool_name: 'cbse_pe_lesson_planner',
                       route_path: '/cbse-pe-lesson-planner'
                     });
                     setShowSoftPrompt(false);
                     pendingSaveRef.current = true;
                     stashPlanForLogin();
                     onOpenAuth?.();
                   }}
                   onDismiss={() => setShowSoftPrompt(false)}
                 />
               )}
               <div className="space-y-4 mb-8 print:hidden">
                 <h2 className="text-2xl md:text-3xl font-black text-slate-800 uppercase tracking-tighter">Plan Preview</h2>
                 <ToolFinalActionsBar
                   title="Plan ready"
                   subtitle="Review the plan below, then print, download, or share it."
                   toolName="cbse_pe_lesson_planner"
                   routePath="/cbse-pe-lesson-planner"
                   onPrint={() => window.print()}
                   onDownloadPdf={handleExportPdf}
                   onShareWhatsApp={handleShareWhatsApp}
                   missingItems={missingItems}
                   isExample={isExample}
                   extraActions={
                     <>
                       <button
                         type="button"
                         onClick={handleExportWord}
                         className="min-h-[48px] bg-blue-50 text-blue-700 border border-blue-200 px-4 py-2.5 rounded-xl font-bold inline-flex items-center gap-2 hover:bg-blue-100 transition-all text-sm cursor-pointer"
                       >
                         <FileText size={16} /> <span>Word</span>
                       </button>
                       <button
                         type="button"
                         onClick={handleSaveToHistory}
                         disabled={isSaved || isExample}
                         title={isExample ? 'Exit Example to save your own plan' : 'Save to My school records'}
                         className={`min-h-[48px] px-4 py-2.5 rounded-xl font-bold inline-flex items-center gap-2 transition-all text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${isSaved ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'}`}
                       >
                         {isSaved ? <CheckCircle2 size={16} /> : <Save size={16} />}
                         <span>{isSaved ? 'Saved' : 'Save to My school records'}</span>
                       </button>
                       <button
                         type="button"
                         onClick={() => {
                           setPlan(null);
                           setLanguage('English');
                           setIsExample(false);
                           savedUserStateRef.current = null;
                         }}
                         className="min-h-[48px] px-3 py-2.5 text-slate-500 hover:text-indigo-600 font-bold inline-flex items-center gap-1.5 text-sm cursor-pointer"
                       >
                         <RotateCcw size={15} /> <span>Reset</span>
                       </button>
                     </>
                   }
                 />
               </div>

               {/* Printable Area */}
               <div ref={contentRef} className="space-y-8 text-slate-900" id="print-area">
                  {(() => {
                    const photoUrl = SPORT_PHOTO_URLS[sport.trim().toLowerCase()];
                    return photoUrl ? (
                      <div className="relative h-28 md:h-36 rounded-2xl overflow-hidden bg-[#0D2B52]">
                        <img src={photoUrl} alt={`${sport} lesson`} className="absolute inset-0 w-full h-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
                        <div className="absolute inset-0 bg-gradient-to-r from-[#0D2B52]/85 to-transparent flex items-end p-4">
                          <span className="text-white font-black uppercase tracking-widest text-sm">{sport} · {topic}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="h-20 md:h-24 rounded-2xl bg-gradient-to-r from-[#0D2B52] to-[#D4A017] flex items-end p-4">
                        <span className="text-white font-black uppercase tracking-widest text-sm">{sport} · {topic}</span>
                      </div>
                    );
                  })()}
                  <div className="flex justify-between items-start border-b-2 border-slate-900 pb-6 mb-8">
                    <div>
                      <h2 className="text-4xl font-black uppercase tracking-tighter mb-2">{sport}</h2>
                      <input 
                        className="text-xl text-slate-600 font-medium bg-transparent border-b border-transparent hover:border-slate-200 focus:border-indigo-500 outline-none w-full"
                        value={plan.topic}
                        onChange={(e) => setPlan({...plan, topic: e.target.value})}
                      />
                    </div>
                    <div className="text-right">
                       <div className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-1">Grade {grade}</div>
                       <div className="text-lg font-black">{board} Curriculum</div>
                    </div>
                  </div>

                  <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500 -mt-4 mb-6">
                    {lessonPlanSourceLabel(plan)}{plan.planLanguage ? ` · ${plan.planLanguage}` : ''} · SmartPE India
                  </p>
                  <div className="grid grid-cols-4 gap-4 mb-8 bg-slate-50 p-6 rounded-2xl border border-slate-100 print:bg-transparent print:border-slate-300">
                     <div>
                       <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Date</span>
                       <span className="font-bold">{plan.date}</span>
                     </div>
                     <div>
                       <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Duration</span>
                       <span className="font-bold">{plan.duration}</span>
                     </div>
                     <div>
                       <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Teacher</span>
                       <span className="font-bold">{plan.teacher}</span>
                     </div>
                     <div>
                       <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Period</span>
                       <span className="font-bold">{plan.period}</span>
                     </div>
                  </div>

                  {/* Equipment & Safety */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                     <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                        <h4 className="font-black text-slate-800 uppercase tracking-widest text-xs mb-3">Equipment & Teaching Aids</h4>
                        <div className="flex flex-wrap gap-2 mb-4">
                           {(Array.isArray(plan.equipment) ? plan.equipment : (typeof plan.equipment === 'string' && plan.equipment ? [plan.equipment] : [])).map((item, i) => (
                             <span key={i} className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600">{typeof item === 'object' ? JSON.stringify(item) : String(item)}</span>
                           ))}
                        </div>
                        <div className="flex flex-wrap gap-2">
                           {(Array.isArray(plan.teachingAids) ? plan.teachingAids : (typeof plan.teachingAids === 'string' && plan.teachingAids ? [plan.teachingAids] : [])).map((item, i) => (
                             <span key={i} className="px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-lg text-xs font-bold text-indigo-600">{typeof item === 'object' ? JSON.stringify(item) : String(item)}</span>
                           ))}
                        </div>
                     </div>
                     <div className="bg-red-50 p-6 rounded-2xl border border-red-100">
                        <h4 className="font-black text-red-800 uppercase tracking-widest text-xs mb-3">Safety & Vocabulary</h4>
                        <ul className="list-disc list-inside space-y-1 mb-4">
                           {(Array.isArray(plan.safety) ? plan.safety : (typeof plan.safety === 'string' && plan.safety ? [plan.safety] : [])).map((item, i) => (
                             <li key={i} className="text-xs font-bold text-red-700">{typeof item === 'object' ? JSON.stringify(item) : String(item)}</li>
                           ))}
                        </ul>
                        <div className="flex flex-wrap gap-2">
                           {(Array.isArray(plan.keyVocabulary) ? plan.keyVocabulary : (typeof plan.keyVocabulary === 'string' && plan.keyVocabulary ? [plan.keyVocabulary] : [])).map((item, i) => (
                             <span key={i} className="px-2 py-1 bg-white border border-slate-200 rounded text-[10px] font-black uppercase tracking-tighter text-slate-500">{typeof item === 'object' ? JSON.stringify(item) : String(item)}</span>
                           ))}
                        </div>
                     </div>
                  </div>

                  {/* Learning Objectives */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                     <div className="space-y-4">
                        <h4 className="font-black text-indigo-600 uppercase tracking-widest text-sm border-b pb-2">Learning Objectives</h4>
                        <div className="space-y-3">
                           <div className="flex items-start">
                             <span className="w-2 h-2 bg-indigo-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                             <p className="text-sm"><strong>Know:</strong> {plan.objectives?.know || 'TBD'}</p>
                           </div>
                           <div className="flex items-start">
                             <span className="w-2 h-2 bg-indigo-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                             <p className="text-sm"><strong>Understand:</strong> {plan.objectives?.understand || 'TBD'}</p>
                           </div>
                           <div className="flex items-start">
                             <span className="w-2 h-2 bg-indigo-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                             <p className="text-sm"><strong>Apply:</strong> {plan.objectives?.beAbleTo || 'TBD'}</p>
                           </div>
                        </div>
                     </div>
                     <div className="space-y-4">
                        <h4 className="font-black text-emerald-600 uppercase tracking-widest text-sm border-b pb-2">Marking guide (What to look for)</h4>
                        <div className="space-y-3">
                           <div className="flex items-start">
                             <Target size={14} className="mt-1 mr-3 text-emerald-500 flex-shrink-0" />
                             <p className="text-sm"><strong>All:</strong> {plan.successCriteria?.all || 'TBD'}</p>
                           </div>
                           <div className="flex items-start">
                             <Target size={14} className="mt-1 mr-3 text-emerald-500 flex-shrink-0" />
                             <p className="text-sm"><strong>Most:</strong> {plan.successCriteria?.most || 'TBD'}</p>
                           </div>
                           <div className="flex items-start">
                             <Target size={14} className="mt-1 mr-3 text-emerald-500 flex-shrink-0" />
                             <p className="text-sm"><strong>Some:</strong> {plan.successCriteria?.some || 'TBD'}</p>
                           </div>
                        </div>
                     </div>
                  </div>

                  {/* Lesson Phases */}
                  <div className="space-y-6">
                    {/* Starter */}
                    <div className="border-l-4 border-indigo-500 pl-6 py-2">
                       <div className="flex justify-between items-center mb-2">
                          <h4 className="font-black text-slate-800 text-lg">1. Starter Activity</h4>
                          <span className="px-3 py-1 bg-indigo-50 text-indigo-700 text-xs font-black rounded-full uppercase">{typeof plan.starter?.time === 'object' ? JSON.stringify(plan.starter?.time) : plan.starter?.time}</span>
                       </div>
                       <p className="font-bold text-slate-700 mb-1">{typeof plan.starter?.title === 'object' ? JSON.stringify(plan.starter?.title) : plan.starter?.title}</p>
                       <p className="text-slate-600 text-sm mb-4 leading-relaxed">{typeof plan.starter?.description === 'object' ? JSON.stringify(plan.starter?.description) : plan.starter?.description}</p>
                       <DiagramFigure src={plan.warmupDiagramUrl} label="Warm-up diagram" alt={`${sport} ${topic} warm-up diagram`} />
                    </div>

                    {/* Main */}
                    <div className="border-l-4 border-orange-500 pl-6 py-2">
                       <div className="flex justify-between items-center mb-4">
                          <h4 className="font-black text-slate-800 text-lg">2. Main Activities</h4>
                          <span className="px-3 py-1 bg-orange-50 text-orange-700 text-xs font-black rounded-full uppercase">{typeof plan.mainActivity?.time === 'object' ? JSON.stringify(plan.mainActivity?.time) : plan.mainActivity?.time}</span>
                       </div>
                       
                        <div className="space-y-6">
                         {(Array.isArray(plan.mainActivity?.activities) ? plan.mainActivity.activities : []).map((act, i) => (
                           <div key={i} className="bg-slate-50 p-5 rounded-2xl print:bg-transparent print:p-0 print:mb-4">
                              <h5 className="font-bold text-slate-800 mb-2 flex items-center">
                                <span className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-xs mr-2">{i+1}</span>
                                {typeof act.title === 'object' ? JSON.stringify(act.title) : String(act.title || `Activity ${i+1}`)}
                              </h5>
                              <p className="text-slate-600 text-sm mb-3 leading-relaxed">{typeof act.description === 'object' ? JSON.stringify(act.description) : String(act.description || '')}</p>
                              <div>
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Coaching Points</span>
                                <div className="flex flex-wrap gap-2 mt-2">
                                  {(Array.isArray(act.coachingPoints) ? act.coachingPoints : (typeof act.coachingPoints === 'string' && act.coachingPoints ? [act.coachingPoints] : [])).map((cp, cpi) => (
                                    <span key={cpi} className="px-2 py-1 bg-white border border-slate-200 rounded text-xs text-slate-600">
                                      {typeof cp === 'object' ? JSON.stringify(cp) : String(cp)}
                                    </span>
                                  ))}
                                </div>
                              </div>
                           </div>
                         ))}
                       </div>
                       
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                          <DiagramFigure src={plan.explanationDiagramUrl} label="Technical drill diagram" alt={`${sport} ${topic} drill diagram`} />
                          <DiagramFigure src={plan.gameDiagramUrl} label="Game diagram" alt={`${sport} ${topic} game diagram`} />
                       </div>
                    </div>

                    {/* Plenary */}
                    <div className="border-l-4 border-emerald-500 pl-6 py-2">
                       <div className="flex justify-between items-center mb-2">
                          <h4 className="font-black text-slate-800 text-lg">3. Cool Down &amp; Review</h4>
                          <span className="px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-black rounded-full uppercase">{typeof plan.plenary?.time === 'object' ? JSON.stringify(plan.plenary?.time) : plan.plenary?.time}</span>
                       </div>
                       <p className="font-bold text-slate-700 mb-1">{typeof plan.plenary?.title === 'object' ? JSON.stringify(plan.plenary?.title) : plan.plenary?.title}</p>
                       <p className="text-slate-600 text-sm leading-relaxed">{typeof plan.plenary?.description === 'object' ? JSON.stringify(plan.plenary?.description) : plan.plenary?.description}</p>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="grid grid-cols-2 gap-8 pt-8 border-t border-slate-200 mt-8">
                     <div>
                       <h5 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Support for All Students</h5>
                       <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg">{typeof plan.differentiation === 'object' ? JSON.stringify(plan.differentiation) : plan.differentiation}</p>
                     </div>
                     <div>
                       <h5 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Marking guide &amp; quick check</h5>
                       <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg">{typeof plan.criticalThinking === 'object' ? JSON.stringify(plan.criticalThinking) : plan.criticalThinking}</p>
                     </div>
                  </div>
                  <div className="pt-4 border-t border-slate-100 text-center text-[10px] font-bold text-slate-400">
                    Prepared with SmartPE India • smartpeindia.app/cbse-pe-lesson-planner
                  </div>
               </div>
             </div>
           )}
        </div>

        <SoftLoginGate
          open={gateReason !== null}
          reason={gateReason ?? 'generate'}
          onClose={() => {
            setGateReason(null);
            pendingSaveRef.current = false;
          }}
          onLogin={() => {
            setGateReason(null);
            stashPlanForLogin();
            onOpenAuth?.();
          }}
        />

        {/* Offline Field Templates Modal */}
        <AnimatePresence>
          {showOfflineModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-fadeIn">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[85vh] overflow-y-auto border-2 border-slate-900 shadow-2xl relative"
              >
                <button 
                  onClick={() => setShowOfflineModal(false)}
                  className="absolute top-5 right-5 p-2 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-700 transition-all cursor-pointer"
                >
                  <X size={20} />
                </button>

                <div className="flex items-center gap-3 mb-6">
                  <div className="p-3 bg-amber-500 text-slate-950 rounded-2xl font-black">
                    <WifiOff size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Outdoor Offline PE Field Templates</h3>
                    <p className="text-xs font-bold text-slate-500">Access cached & pre-loaded PE lesson plans with zero internet connection required</p>
                  </div>
                </div>

                <div className="space-y-4 mb-6">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">Pre-Loaded Sports & Activities</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {offlineCacheService.getOfflineLessonPlans().map((item) => (
                      <button
                        key={item.id}
                        onClick={() => handleLoadOfflineTemplate(item)}
                        className="p-4 bg-slate-50 hover:bg-amber-50 border-2 border-slate-200 hover:border-amber-500 rounded-2xl text-left transition-all group flex flex-col justify-between cursor-pointer"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] font-black uppercase tracking-wider bg-amber-200 text-amber-900 px-2 py-0.5 rounded-md">
                              {item.metadata?.sport || item.type}
                            </span>
                            <span className="text-[10px] font-bold text-slate-400">{item.metadata?.grade ? `Grade ${item.metadata.grade}` : 'Field Plan'}</span>
                          </div>
                          <h5 className="font-extrabold text-sm text-slate-900 group-hover:text-amber-900 transition-colors line-clamp-2">
                            {item.title}
                          </h5>
                        </div>
                        <div className="mt-3 flex items-center justify-between text-[11px] font-black text-amber-600">
                          <span>Load Offline Plan</span>
                          <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-indigo-50 border border-indigo-200 p-4 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-2 text-indigo-900 text-xs font-bold">
                    <ShieldCheck size={18} className="text-indigo-600 shrink-0" />
                    <span>All loaded plans can be printed or exported to PDF offline!</span>
                  </div>
                  <button
                    onClick={() => setShowOfflineModal(false)}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-indigo-700 transition-all cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>

      {!hideEditorialGuide && (
        <div className="print:hidden">
          <PageEditorialGuide
            guide={PAGE_EDITORIAL_GUIDES.planner}
            onNavigate={navigateSafe}
            showHeroHeader={false}
          />
        </div>
      )}
    </div>
    );
  };

export default AIPlanner;
