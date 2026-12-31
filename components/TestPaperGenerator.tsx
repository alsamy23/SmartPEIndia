import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileText,
  Sparkles,
  Download,
  Printer,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  ArrowLeft,
  Settings,
  Save,
  Share2,
  BookOpen,
  ClipboardCheck
} from 'lucide-react';
import { TestPaper, Language } from '../types.ts';
import { generateTestPaper } from '../services/geminiService.ts';
import { storageService } from '../services/storageService.ts';
import { exportToPdf, exportToWord } from '../lib/exportUtils.ts';
import { safeOpenExternal } from '../utils/safeBrowser.ts';
import { trackEvent } from '../services/analytics.ts';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../services/firebase.ts';
import {
  contentSourceBanner,
  contentSourceLabel,
  guestTemplateNote,
  resolveContentSourceInfo,
  withContentSourceLine,
  type ContentSourceInfo,
} from '../utils/contentSource.ts';

const CHAPTERS_12 = [
  'Management of Sporting Events',
  'Children & Women in Sports',
  'Yoga as Preventive measure for Lifestyle Disease',
  'Physical Education & Sports for CWSN',
  'Sports & Nutrition',
  'Test & Measurement in Sports',
  'Physiology & Injuries in Sports',
  'Biomechanics & Sports',
  'Psychology & Sports',
  'Training in Sports'
];

const CHAPTERS_11 = [
  'Changing Trends & Career in Physical Education',
  'Olympic Value Education',
  'Yoga & Yogic Practices',
  'Physical Education & Sports for CWSN (Divyang)',
  'Physical Fitness, Wellness & Lifestyle',
  'Test, Measurement & Evaluation',
  'Fundamentals of Anatomy & Physiology in Sports',
  'Fundamentals of Kinesiology & Biomechanics in Sports',
  'Psychology & Sports',
  'Training & Doping in Sports'
];

const stripLeadingOptionLabel = (opt: unknown): string => {
  const text = typeof opt === 'object' ? JSON.stringify(opt) : String(opt ?? '');
  return text.replace(/^\s*\(?[A-Da-d1-4][).:]\s+/, '').trim();
};

const escapeHtml = (input: unknown): string =>
  String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const TestPaperGenerator: React.FC = () => {
  const [grade, setGrade] = useState('12');
  const [selectedChapters, setSelectedChapters] = useState<string[]>(CHAPTERS_12);
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('Medium');
  const [testType, setTestType] = useState('CBSE Sample Paper (2026-27)');
  const [timeAllowed, setTimeAllowed] = useState('3 Hours');
  const [maxMarks, setMaxMarks] = useState(70);
  const [language, setLanguage] = useState<Language>('English');
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TestPaper | null>(null);
  // Honest labelling: guests get a template-bank paper (live AI is
  // login-only); AI papers disclose any template-filled questions.
  const [isGuest, setIsGuest] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [resultSource, setResultSource] = useState<ContentSourceInfo | null>(null);

  useEffect(() => onAuthStateChanged(auth, (user) => {
    setIsGuest(!user);
    setAuthChecked(true);
  }), []);
  const [showMarkingScheme, setShowMarkingScheme] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const stepTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stepTimeoutsRef.current.forEach(clearTimeout);
      stepTimeoutsRef.current = [];
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, []);

  const currentChapters = grade === '12' ? CHAPTERS_12 : CHAPTERS_11;

  const toggleChapter = (chapter: string) => {
    setSelectedChapters((prev) =>
      prev.includes(chapter) ? prev.filter((c) => c !== chapter) : [...prev, chapter]
    );
  };

  const handleGradeChange = (newGrade: string) => {
    setGrade(newGrade);
    setSelectedChapters(newGrade === '12' ? CHAPTERS_12 : CHAPTERS_11);
    if (testType !== 'Unit Test') {
      setMaxMarks(70);
      setTimeAllowed('3 Hours');
    }
  };

  const handleTestTypeChange = (newType: string) => {
    setTestType(newType);
    if (newType === 'Unit Test') {
      setMaxMarks(35);
      setTimeAllowed('1.5 Hours');
    } else {
      setMaxMarks(70);
      setTimeAllowed('3 Hours');
    }
  };

  const handleGenerate = async () => {
    if (selectedChapters.length === 0) {
      setError('Please select at least one syllabus unit.');
      return;
    }
    setLoading(true);
    setError(null);
    setShowMarkingScheme(false);
    setLoadingStep('Aligning CBSE Code 048 Blueprint (2026-27)...');
    stepTimeoutsRef.current.forEach(clearTimeout);
    stepTimeoutsRef.current = [];

    try {
      stepTimeoutsRef.current.push(
        setTimeout(() => {
          if (isMountedRef.current) setLoadingStep('Drafting Section A–C & Assertion-Reason Items...');
        }, 2000),
        setTimeout(() => {
          if (isMountedRef.current) setLoadingStep('Building Case Studies (Section D) & Long Answers (E)...');
        }, 5500),
        setTimeout(() => {
          if (isMountedRef.current) setLoadingStep('Compiling Complete 37-Question Marking Scheme...');
        }, 9000)
      );

      const topicString = `Units: ${selectedChapters.join(', ')}. Difficulty: ${difficulty}. Custom context: ${topic}`;
      const data = await generateTestPaper(grade, topicString, testType, timeAllowed, maxMarks, language);
      if (isMountedRef.current) {
        setResult(data);
        setResultSource(resolveContentSourceInfo(data, { isGuest }));
      }
    } catch (e: any) {
      console.error(e);
      if (isMountedRef.current) setError(e.message || 'Failed to generate CBSE question paper.');
    } finally {
      stepTimeoutsRef.current.forEach(clearTimeout);
      stepTimeoutsRef.current = [];
      if (isMountedRef.current) setLoading(false);
    }
  };

  const handleSave = () => {
    if (!result) return;
    storageService.saveItem({
      type: 'TestPaper',
      title: `${result.title} - ${result.grade}`,
      content: result,
      metadata: { grade, topic, testType, source: resolveContentSourceInfo(resultSource, { isGuest }).source, sourceLabel: contentSourceLabel(resultSource, 'question paper') }
    });
    setIsSaved(true);
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) setIsSaved(false);
    }, 3000);
  };

  const reset = () => {
    setResult(null);
    setResultSource(null);
    setShowMarkingScheme(false);
    setError(null);
  };

  const handleExportPdf = () => {
    trackEvent('resource_downloaded', {
      resource_name: result?.title || `PE Question Paper Class ${grade}`,
      resource_type: 'Question Paper',
      format: 'PDF'
    });
    exportToPdf(contentRef.current, `CBSE_PE_048_Class${grade}_${maxMarks}M`).catch((err) => {
      console.error('PDF Export error:', err);
    });
  };

  const handleShareWhatsApp = () => {
    if (!result) return;
    const text = withContentSourceLine(`CBSE PHYSICAL EDUCATION (048) QUESTION PAPER (${result.sessionLabel || 'Session 2026-27'})
Class: ${result.displayGrade || result.grade} | Pattern: ${testType}
Max Marks: ${result.maxMarks} | Time: ${result.timeAllowed}

Generate free CBSE 2026-27 pattern PE question papers & marking schemes:
https://smartpeindia.app/testpaper`, resultSource, 'question paper');
    trackEvent('resource_shared', {
      resource_type: 'Question Paper Generator',
      channel: 'WhatsApp'
    });
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    safeOpenExternal(waUrl, 'Opening WhatsApp to share Question Paper Generator!');
  };

  const handleExportWord = () => {
    if (!result) return;
    trackEvent('resource_downloaded', {
      resource_name: result.title || `PE Question Paper Class ${grade}`,
      resource_type: 'Question Paper',
      format: 'Word'
    });

    const sectionsHtml = (result.sections || [])
      .map(
        (section) => `
      <div class="section-header">
        <div>${escapeHtml(section.sectionId)} ${section.questionRange ? `(${escapeHtml(section.questionRange)})` : ''} ${section.heading ? `- ${escapeHtml(section.heading)}` : ''}</div>
        <small>${escapeHtml(section.instructions || '')}</small>
      </div>
      ${(section.questions || [])
        .map(
          (q, i) => `
        <div class="question-box">
          <div class="q-num">Q.${q.questionNumber || i + 1}</div>
          <div class="q-text">
            ${q.figureLabel ? `<div class="fig-ref">[Reference Visual: ${escapeHtml(q.figureLabel)}]</div>` : ''}
            <div style="white-space:pre-line">${escapeHtml(q.question)}</div>
            ${q.caseStudyText ? `<div class="case-box">${escapeHtml(q.caseStudyText)}</div>` : ''}
            ${
              Array.isArray(q.options) && q.options.length > 0
                ? `<div class="options">
                    <div class="opt-row">
                      <div class="opt-cell">(A) ${escapeHtml(stripLeadingOptionLabel(q.options[0]))}</div>
                      <div class="opt-cell">(B) ${escapeHtml(stripLeadingOptionLabel(q.options[1] || ''))}</div>
                    </div>
                    <div class="opt-row">
                      <div class="opt-cell">(C) ${escapeHtml(stripLeadingOptionLabel(q.options[2] || ''))}</div>
                      <div class="opt-cell">(D) ${escapeHtml(stripLeadingOptionLabel(q.options[3] || ''))}</div>
                    </div>
                  </div>`
                : ''
            }
            ${
              Array.isArray(q.subQuestions) && q.subQuestions.length > 0
                ? `<div class="subqs">
                    ${q.subQuestions
                      .map(
                        (sq, sqIdx) => `
                      <div class="subq-item">
                        <div><b>(${String.fromCharCode(97 + sqIdx)})</b> ${escapeHtml(sq.question)}</div>
                        ${
                          Array.isArray(sq.options) && sq.options.length > 0
                            ? `<div class="subq-opts">${sq.options
                                .map(
                                  (so, soi) =>
                                    `<span>(${String.fromCharCode(105 + soi)}) ${escapeHtml(stripLeadingOptionLabel(so))}</span>`
                                )
                                .join(' &nbsp;&nbsp; ')}</div>`
                            : ''
                        }
                      </div>`
                      )
                      .join('')}
                  </div>`
                : ''
            }
            ${
              q.internalChoice
                ? `<div class="or-choice"><b>OR</b><br/>${escapeHtml(q.internalChoice)}</div>`
                : ''
            }
            ${
              q.visuallyImpairedAlternative
                ? `<div class="vi-alt"><b>(For Visually Impaired Candidates):</b> ${escapeHtml(q.visuallyImpairedAlternative)}</div>`
                : ''
            }
          </div>
          <div class="q-marks">[${q.marks}]</div>
        </div>`
        )
        .join('')}
    `
      )
      .join('');

    const markingHtml = result.markingScheme
      ? `
      <div style="page-break-before: always;">
        <div class="school-header">
          <h1>${escapeHtml(result.markingScheme.header || 'CBSE Marking Scheme')}</h1>
          <div>Subject Code: ${escapeHtml(result.subjectCode || '048')} | Max Marks: ${result.maxMarks}</div>
        </div>
        ${result.markingScheme.sections
          .map(
            (ms) => `
          <div class="section-header">${escapeHtml(ms.sectionId)}</div>
          <table style="width:100%; border-collapse:collapse; margin-top:8px; font-size:11px;">
            <thead>
              <tr style="background:#f3f4f6;">
                <th style="border:1px solid #000; padding:6px; width:55px;">Q.No</th>
                <th style="border:1px solid #000; padding:6px; text-align:left;">Value Points / Expected Answer</th>
                <th style="border:1px solid #000; padding:6px; width:65px;">Marks</th>
              </tr>
            </thead>
            <tbody>
              ${ms.items
                .map(
                  (it) => `
                <tr>
                  <td style="border:1px solid #000; padding:6px; text-align:center; font-weight:bold;">${escapeHtml(it.qNo)}</td>
                  <td style="border:1px solid #000; padding:6px;">${escapeHtml(it.answer)}</td>
                  <td style="border:1px solid #000; padding:6px; text-align:center;">${escapeHtml(it.marks)}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>`
          )
          .join('')}
      </div>`
      : '';

    const html = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word'>
      <head><meta charset='utf-8'><title>${escapeHtml(result.title)}</title>
      <style>
        body { font-family: Calibri, Arial, sans-serif; padding: 36px; color: #111827; }
        h1 { text-align: center; text-transform: uppercase; font-size: 18px; margin-bottom: 4px; }
        .school-header { text-align: center; font-weight: bold; margin-bottom: 16px; border-bottom: 2px solid #0D2B52; padding-bottom: 10px; }
        .exam-meta { display: table; width: 100%; margin-bottom: 14px; font-weight: bold; font-size: 12px; }
        .meta-row { display: table-row; }
        .meta-cell { display: table-cell; padding: 4px; }
        .instructions { font-size: 11px; margin-bottom: 16px; border: 1px solid #0D2B52; padding: 10px; }
        .section-header { background-color: #f3f4f6; padding: 6px 10px; font-weight: bold; margin-top: 18px; border: 1px solid #0D2B52; font-size: 12px; }
        .question-box { margin-top: 12px; display: table; width: 100%; font-size: 12px; }
        .q-num { display: table-cell; width: 42px; font-weight: bold; vertical-align: top; }
        .q-text { display: table-cell; vertical-align: top; }
        .q-marks { display: table-cell; width: 48px; text-align: right; font-weight: bold; vertical-align: top; }
        .options { margin-left: 12px; margin-top: 6px; display: table; width: 100%; }
        .opt-row { display: table-row; }
        .opt-cell { display: table-cell; padding: 2px 6px; font-size: 11px; }
        .case-box { margin-top: 6px; background: #f8fafc; padding: 8px; border-left: 3px solid #0D2B52; font-style: italic; }
        .subqs { margin-top: 8px; margin-left: 8px; }
        .subq-item { margin-bottom: 6px; }
        .subq-opts { margin-left: 16px; font-size: 11px; color: #374151; }
        .or-choice { margin-top: 6px; padding: 6px; border: 1px dashed #64748b; background: #f8fafc; font-size: 11px; }
        .vi-alt { margin-top: 6px; padding: 6px; border-left: 3px solid #D4A017; background: #fffbeb; font-size: 11px; }
        .fig-ref { font-size: 11px; font-weight: bold; color: #0D2B52; margin-bottom: 4px; }
      </style>
      </head>
      <body>
        <div class="school-header">
          <h1>${escapeHtml(result.title)}</h1>
          <div>${escapeHtml(result.sessionLabel || 'Session 2026-27')} | Subject: Physical Education (Code ${escapeHtml(result.subjectCode || '048')})</div>
          <div style="font-size:11px; margin-top:6px;">${escapeHtml(contentSourceLabel(resultSource, 'question paper'))}</div>
        </div>
        <div class="exam-meta">
          <div class="meta-row">
            <div class="meta-cell">Class: ${escapeHtml(result.displayGrade || result.grade)}</div>
            <div class="meta-cell" style="text-align:right">Max. Marks: ${result.maxMarks}</div>
          </div>
          <div class="meta-row">
            <div class="meta-cell">Time Allowed: ${escapeHtml(result.timeAllowed)}</div>
            <div class="meta-cell" style="text-align:right">Exam Type: ${escapeHtml(result.testType)}</div>
          </div>
        </div>
        <div class="instructions">
          <b>General Instructions:</b>
          <ol style="margin:6px 0 0 18px; padding:0;">
            ${(result.generalInstructions || []).map((i) => `<li>${escapeHtml(i)}</li>`).join('')}
          </ol>
        </div>
        ${sectionsHtml}
        ${markingHtml}
      </body>
      </html>
    `;

    exportToWord(html, `CBSE_PE_048_Class${grade}_${maxMarks}M`);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header Section */}
      <header className="bg-[#0D2B52] rounded-2xl p-6 sm:p-8 lg:p-10 text-white border-2 border-[#D4A017]">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">
              SMART PE INDIA · Plan Smarter. Teach Better. · CBSE Code 048 (2026–27 Pattern)
            </p>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight font-display text-white">
              CBSE Question Paper Generator
            </h1>
            <p className="text-slate-200 text-sm sm:text-base font-medium leading-relaxed">
              Generate complete CBSE 2026–27 sample-pattern Physical Education papers (Sections A–E, 37 questions, 70 marks, Assertion-Reason, Case Studies &amp; full Marking Scheme).
            </p>
            {authChecked && isGuest && (
              <p className="text-amber-300 text-xs font-bold">{guestTemplateNote('question paper')}</p>
            )}
          </div>

          <div className="flex bg-white/10 p-1.5 rounded-xl border border-[#D4A017]/50 shrink-0">
            <button
              type="button"
              onClick={() => handleGradeChange('11')}
              className={`min-h-[44px] px-5 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-colors ${
                grade === '11'
                  ? 'bg-[#D4A017] text-[#0D2B52]'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              Class 11
            </button>
            <button
              type="button"
              onClick={() => handleGradeChange('12')}
              className={`min-h-[44px] px-5 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-colors ${
                grade === '12'
                  ? 'bg-[#D4A017] text-[#0D2B52]'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              Class 12
            </button>
          </div>
        </div>
      </header>

      {!result ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Configuration Panel */}
          <div className="lg:col-span-5 xl:col-span-5 space-y-6 min-w-0">
            {/* Blueprint Card */}
            <div className="bg-[#0D2B52] text-white p-5 rounded-2xl border-2 border-[#D4A017] space-y-3">
              <div className="flex items-center justify-between border-b border-white/15 pb-2.5">
                <span className="text-xs font-black uppercase tracking-wider text-[#D4A017] flex items-center gap-2">
                  <ClipboardCheck size={16} />
                  CBSE 2026–27 Blueprint
                </span>
                <span className="text-[11px] font-extrabold text-white tabular-nums">
                  {maxMarks >= 50 ? '37 Qs · 70 Marks' : '15 Qs · 35 Marks'}
                </span>
              </div>
              {maxMarks >= 50 ? (
                <ul className="space-y-1.5 text-xs text-slate-200 tabular-nums">
                  <li className="flex justify-between"><span>Sec A (Q.1–18 MCQs)</span><strong className="text-white">18 × 1 = 18M</strong></li>
                  <li className="flex justify-between"><span>Sec B (Q.19–24 Any 5/6)</span><strong className="text-white">5 × 2 = 10M</strong></li>
                  <li className="flex justify-between"><span>Sec C (Q.25–30 Any 5/6)</span><strong className="text-white">5 × 3 = 15M</strong></li>
                  <li className="flex justify-between"><span>Sec D (Q.31–33 Case Study)</span><strong className="text-white">3 × 4 = 12M</strong></li>
                  <li className="flex justify-between"><span>Sec E (Q.34–37 Any 3/4)</span><strong className="text-white">3 × 5 = 15M</strong></li>
                </ul>
              ) : (
                <ul className="space-y-1.5 text-xs text-slate-200 tabular-nums">
                  <li className="flex justify-between"><span>Sec A (Q.1–6 MCQs)</span><strong className="text-white">6 × 1 = 6M</strong></li>
                  <li className="flex justify-between"><span>Sec B (Q.7–9 VSA)</span><strong className="text-white">3 × 2 = 6M</strong></li>
                  <li className="flex justify-between"><span>Sec C (Q.10–12 SA)</span><strong className="text-white">3 × 3 = 9M</strong></li>
                  <li className="flex justify-between"><span>Sec D (Q.13 Case Study)</span><strong className="text-white">1 × 4 = 4M</strong></li>
                  <li className="flex justify-between"><span>Sec E (Q.14–15 LA)</span><strong className="text-white">2 × 5 = 10M</strong></li>
                </ul>
              )}
            </div>

            <div className="bg-white p-6 rounded-2xl border-2 border-[#0D2B52] shadow-sm space-y-5">
              <h2 className="text-base font-black text-[#0D2B52] uppercase tracking-tight flex items-center gap-2">
                <Settings className="text-[#D4A017]" size={18} />
                Paper Configuration
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="text-[11px] font-black text-slate-600 uppercase tracking-wider mb-1.5 block">
                    Exam Pattern / Test Type
                  </label>
                  <select
                    value={testType}
                    onChange={(e) => handleTestTypeChange(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-slate-50 border-2 border-slate-200 rounded-xl outline-none focus:border-[#0D2B52] font-bold text-sm text-[#0D2B52]"
                  >
                    <option value="CBSE Sample Paper (2026-27)">CBSE Sample Paper (2026-27) — 70M</option>
                    <option value="Pre-Board">Pre-Board Examination — 70M</option>
                    <option value="Final Exam">Annual Board Pattern Exam — 70M</option>
                    <option value="Half Yearly">Half Yearly Examination — 70M</option>
                    <option value="Unit Test">Unit Test (Mini-CBSE 5 Sections) — 35M</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
                  <div>
                    <label className="text-[11px] font-black text-slate-600 uppercase tracking-wider mb-1.5 block">
                      Time Allowed
                    </label>
                    <input
                      type="text"
                      value={timeAllowed}
                      onChange={(e) => setTimeAllowed(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-slate-50 border-2 border-slate-200 rounded-xl outline-none focus:border-[#0D2B52] font-bold text-sm text-[#0D2B52]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-black text-slate-600 uppercase tracking-wider mb-1.5 block">
                      Max Marks
                    </label>
                    <select
                      value={maxMarks}
                      onChange={(e) => setMaxMarks(Number(e.target.value))}
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-slate-50 border-2 border-slate-200 rounded-xl outline-none focus:border-[#0D2B52] font-bold text-sm text-[#0D2B52] tabular-nums"
                    >
                      <option value={70}>70 Marks (Board Pattern)</option>
                      <option value={35}>35 Marks (Unit Test)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-black text-slate-600 uppercase tracking-wider mb-1.5 block">
                    Medium / Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as Language)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-slate-50 border-2 border-slate-200 rounded-xl outline-none focus:border-[#0D2B52] font-bold text-sm text-[#0D2B52]"
                  >
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Main Chapter Selection & Prompt Panel */}
          <div className="lg:col-span-7 xl:col-span-7 space-y-6 min-w-0">
            <div className="bg-white p-6 sm:p-8 rounded-2xl border-2 border-[#0D2B52] shadow-sm flex flex-col justify-between space-y-6">
              <div className="space-y-6">
                <div className="flex flex-wrap justify-between items-center gap-3">
                  <div>
                    <h2 className="text-xl font-black text-[#0D2B52] tracking-tight font-display">
                      Class {grade} CBSE Units (Subject Code 048)
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {selectedChapters.length} of {currentChapters.length} units selected
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedChapters(
                        selectedChapters.length === currentChapters.length ? [] : currentChapters
                      )
                    }
                    className="min-h-[40px] px-4 py-2 rounded-xl border-2 border-[#0D2B52] text-xs font-extrabold uppercase tracking-wider text-[#0D2B52] hover:bg-slate-100 transition-colors"
                  >
                    {selectedChapters.length === currentChapters.length ? 'Clear All' : 'Select All 10 Units'}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {currentChapters.map((ch, idx) => {
                    const checked = selectedChapters.includes(ch);
                    return (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => toggleChapter(ch)}
                        className={`min-h-[48px] p-3.5 rounded-xl text-left border-2 transition-colors flex items-center gap-3 ${
                          checked
                            ? 'bg-[#0D2B52] border-[#D4A017] text-white'
                            : 'bg-white border-slate-200 text-[#0D2B52] hover:border-[#0D2B52]'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded flex-shrink-0 flex items-center justify-center border ${
                            checked
                              ? 'bg-[#D4A017] border-[#D4A017] text-[#0D2B52]'
                              : 'bg-slate-50 border-slate-300'
                          }`}
                        >
                          {checked && <CheckCircle2 size={13} />}
                        </div>
                        <span className="text-xs font-bold leading-snug">
                          Unit {idx + 1}: {ch}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-200">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-black text-[#0D2B52] uppercase tracking-wider">
                      Difficulty &amp; Focus Instructions
                    </h3>
                    <select
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value)}
                      className="min-h-[40px] px-3 py-1.5 bg-slate-50 border-2 border-slate-200 rounded-lg outline-none font-bold text-xs uppercase text-[#0D2B52]"
                    >
                      <option value="Easy">Easy</option>
                      <option value="Medium">Standard CBSE (Balanced)</option>
                      <option value="Hard">High Competency / HOTS</option>
                    </select>
                  </div>
                  <textarea
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Optional: e.g., Include 19-team knockout fixture numerical in Section D, assertion-reason focus on Biomechanics..."
                    className="w-full h-24 p-4 bg-slate-50 border-2 border-slate-200 rounded-xl outline-none focus:border-[#0D2B52] font-medium text-sm text-[#0D2B52] resize-none"
                  />
                </div>

                {error && (
                  <div className="p-4 bg-amber-50 border-2 border-amber-400 rounded-xl flex items-center justify-between gap-4 text-[#0D2B52]">
                    <div className="flex items-center gap-2.5">
                      <AlertTriangle size={18} className="text-amber-600 shrink-0" />
                      <p className="text-xs font-bold">{error}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleGenerate}
                      className="min-h-[40px] px-4 py-2 bg-[#0D2B52] text-white rounded-lg font-extrabold text-xs uppercase tracking-wider shrink-0"
                    >
                      Retry
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleGenerate}
                disabled={loading}
                className="w-full min-h-[54px] py-4 px-6 bg-[#D4A017] hover:bg-[#BE8E14] text-[#0D2B52] border-2 border-[#0D2B52] rounded-xl font-black text-sm uppercase tracking-wider transition-colors flex items-center justify-center gap-3 shadow-sm disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    <span>{loadingStep || 'Generating CBSE Pattern Paper...'}</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={20} />
                    <span>Generate CBSE {maxMarks >= 50 ? '37-Question' : 'Unit'} Paper ({maxMarks} Marks)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {resultSource && (() => {
            const banner = contentSourceBanner(resultSource, 'question paper');
            return (
              <div className={`rounded-2xl border p-4 print:hidden ${banner.isTemplate ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-emerald-50 border-emerald-200 text-emerald-900'}`}>
                <p className="text-xs font-black uppercase tracking-widest">{banner.heading}</p>
                <p className="text-xs font-medium mt-1">{banner.detail}</p>
              </div>
            );
          })()}
          {/* Action Toolbar */}
          <div className="bg-white p-4 rounded-2xl border-2 border-[#0D2B52] flex flex-wrap items-center justify-between gap-3 print:hidden">
            <button
              type="button"
              onClick={reset}
              className="min-h-[44px] px-4 py-2 rounded-xl border-2 border-slate-200 hover:border-[#0D2B52] text-[#0D2B52] font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2"
            >
              <ArrowLeft size={16} />
              <span>Generate New</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              {result.markingScheme && (
                <button
                  type="button"
                  onClick={() => setShowMarkingScheme(!showMarkingScheme)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl font-extrabold text-xs uppercase tracking-wider border-2 inline-flex items-center gap-2 transition-colors ${
                    showMarkingScheme
                      ? 'bg-[#0D2B52] text-white border-[#D4A017]'
                      : 'bg-white text-[#0D2B52] border-[#0D2B52] hover:bg-slate-100'
                  }`}
                >
                  <BookOpen size={16} />
                  <span>{showMarkingScheme ? 'View Question Paper' : 'View Marking Scheme'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="min-h-[44px] px-4 py-2 bg-[#25D366] text-white rounded-xl font-extrabold text-xs uppercase tracking-wider hover:bg-[#20bd5a] transition-colors inline-flex items-center gap-2"
              >
                <Share2 size={16} />
                <span>WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={isSaved}
                className={`min-h-[44px] px-4 py-2 rounded-xl font-extrabold text-xs uppercase tracking-wider border-2 inline-flex items-center gap-2 transition-colors ${
                  isSaved
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : 'bg-white text-[#0D2B52] border-slate-300 hover:border-[#0D2B52]'
                }`}
              >
                {isSaved ? <CheckCircle2 size={16} /> : <Save size={16} />}
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={handleExportWord}
                className="min-h-[44px] px-4 py-2 bg-[#0D2B52] text-white rounded-xl font-extrabold text-xs uppercase tracking-wider hover:bg-slate-800 transition-colors inline-flex items-center gap-2"
              >
                <Download size={16} />
                <span>Word (.doc)</span>
              </button>

              <button
                type="button"
                onClick={handleExportPdf}
                className="min-h-[44px] px-4 py-2 bg-[#D4A017] text-[#0D2B52] border-2 border-[#0D2B52] rounded-xl font-black text-xs uppercase tracking-wider hover:bg-[#BE8E14] transition-colors inline-flex items-center gap-2"
              >
                <Printer size={16} />
                <span>Print / PDF</span>
              </button>
            </div>
          </div>

          {/* Paper / Marking Scheme Document */}
          <AnimatePresence mode="wait">
            <motion.div
              key={showMarkingScheme ? 'marking-scheme' : 'question-paper'}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              ref={contentRef}
              className="bg-white rounded-2xl p-6 sm:p-10 lg:p-12 border-2 border-[#0D2B52] shadow-lg max-w-4xl mx-auto print:shadow-none print:border-none print:p-0"
            >
              {resultSource && (
                <p className="text-center text-[11px] font-black uppercase tracking-widest text-slate-500 border border-dashed border-slate-300 rounded-lg px-3 py-2 mb-6">
                  {contentSourceLabel(resultSource, showMarkingScheme ? 'marking scheme' : 'question paper')}
                </p>
              )}
              {showMarkingScheme ? (
                <div className="space-y-8">
                  <div className="text-center space-y-2 border-b-2 border-[#0D2B52] pb-6">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                      {result.sessionLabel || 'Session 2026-27'} · Subject Code: {result.subjectCode || '048'}
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-black text-[#0D2B52] uppercase tracking-tight font-display">
                      Marking Scheme &amp; Value Points
                    </h2>
                    <p className="text-sm font-bold text-slate-700">{result.title}</p>
                    <p className="text-xs font-bold text-slate-500 tabular-nums">
                      Max. Marks: {result.maxMarks} | Time Allowed: {result.timeAllowed}
                    </p>
                  </div>

                  <div className="space-y-8">
                    {result.markingScheme?.sections.map((section, sIdx) => (
                      <div key={sIdx} className="space-y-3">
                        <div className="bg-[#0D2B52] text-white px-4 py-2.5 rounded-xl border border-[#D4A017]">
                          <h3 className="font-black uppercase tracking-wider text-xs">
                            {section.sectionId}
                          </h3>
                        </div>
                        <div className="border-2 border-slate-200 rounded-xl overflow-hidden">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-200">
                                <th className="px-4 py-3 text-[11px] font-black text-[#0D2B52] uppercase tracking-wider w-20">
                                  Q.No
                                </th>
                                <th className="px-4 py-3 text-[11px] font-black text-[#0D2B52] uppercase tracking-wider">
                                  Expected Answer / Value Points
                                </th>
                                <th className="px-4 py-3 text-[11px] font-black text-[#0D2B52] uppercase tracking-wider w-24 text-right">
                                  Marks
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {section.items.map((item, iIdx) => (
                                <tr key={iIdx} className="hover:bg-slate-50">
                                  <td className="px-4 py-3 align-top font-black text-[#0D2B52] text-sm tabular-nums">
                                    {item.qNo}
                                  </td>
                                  <td className="px-4 py-3 align-top text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                                    {item.answer}
                                  </td>
                                  <td className="px-4 py-3 align-top text-right tabular-nums">
                                    <span className="inline-flex items-center justify-center bg-slate-100 text-[#0D2B52] text-xs font-extrabold px-2.5 py-1 rounded-md">
                                      {item.marks}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-8">
                  {/* Formal CBSE Question Paper Header */}
                  <div className="border-b-2 border-[#0D2B52] pb-6 space-y-3 text-center">
                    <div className="flex flex-wrap items-center justify-between text-xs font-bold text-slate-600 uppercase tracking-wider">
                      <span>Subject Code: {result.subjectCode || '048'}</span>
                      <span>{result.sessionLabel || 'Session 2026-27'}</span>
                      <span>Roll No.: ___________</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-[#0D2B52] uppercase tracking-tight font-display">
                      {result.title}
                    </h2>
                    <div className="flex flex-wrap justify-between items-center gap-3 pt-2 text-xs sm:text-sm font-black uppercase text-[#0D2B52] border-t border-slate-200 tabular-nums">
                      <span>Class: {result.displayGrade || result.grade}</span>
                      <span>Subject: Physical Education</span>
                      <span>Time Allowed: {result.timeAllowed}</span>
                      <span>Max. Marks: {result.maxMarks}</span>
                    </div>
                  </div>

                  {/* General Instructions */}
                  <div className="bg-slate-50 p-5 rounded-xl border border-slate-300 space-y-2">
                    <h3 className="font-black text-[#0D2B52] uppercase tracking-wider text-xs">
                      General Instructions:
                    </h3>
                    <ol className="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm text-slate-800 font-medium">
                      {Array.isArray(result.generalInstructions) &&
                        result.generalInstructions.map((inst, idx) => (
                          <li key={idx}>
                            {typeof inst === 'object' ? JSON.stringify(inst) : inst}
                          </li>
                        ))}
                    </ol>
                  </div>

                  {/* Sections A to E */}
                  <div className="space-y-10">
                    {Array.isArray(result.sections) &&
                      result.sections.map((section, sIdx) => (
                        <section key={sIdx} className="space-y-5">
                          <div className="bg-[#0D2B52] text-white px-4 py-3 rounded-xl border-l-4 border-[#D4A017] flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                            <h3 className="font-black uppercase tracking-wider text-sm">
                              {section.sectionId}
                              {section.questionRange ? ` (${section.questionRange})` : ''}
                              {section.heading ? ` — ${section.heading}` : ''}
                            </h3>
                            <span className="text-xs font-semibold text-[#D4A017]">
                              {section.instructions}
                            </span>
                          </div>

                          <div className="space-y-6">
                            {Array.isArray(section.questions) &&
                              section.questions.map((q, qIdx) => (
                                <div
                                  key={qIdx}
                                  className="pb-5 border-b border-slate-200 last:border-b-0 space-y-3"
                                >
                                  <div className="flex justify-between items-start gap-4">
                                    <div className="flex-1 space-y-3">
                                      {q.figureLabel && (
                                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-100 border border-slate-300 rounded-lg text-xs font-bold text-[#0D2B52]">
                                          <FileText size={13} />
                                          <span>Diagram / Visual Cue: {q.figureLabel}</span>
                                        </div>
                                      )}

                                      <p className="text-sm sm:text-base font-bold text-[#0D2B52] leading-relaxed whitespace-pre-line">
                                        <span className="font-black mr-2.5 tabular-nums">
                                          Q.{q.questionNumber || qIdx + 1}
                                        </span>
                                        {typeof q.question === 'object'
                                          ? JSON.stringify(q.question)
                                          : q.question}
                                      </p>

                                      {q.caseStudyText && (
                                        <div className="bg-slate-50 p-4 rounded-xl border-l-4 border-[#0D2B52] text-xs sm:text-sm text-slate-700 leading-relaxed">
                                          {typeof q.caseStudyText === 'object'
                                            ? JSON.stringify(q.caseStudyText)
                                            : q.caseStudyText}
                                        </div>
                                      )}

                                      {Array.isArray(q.options) && q.options.length > 0 && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pl-6">
                                          {q.options.map((opt, oIdx) => (
                                            <div
                                              key={oIdx}
                                              className="text-xs sm:text-sm text-slate-800 font-medium flex items-start gap-2"
                                            >
                                              <span className="font-black text-[#0D2B52] shrink-0">
                                                ({String.fromCharCode(65 + oIdx)})
                                              </span>
                                              <span>{stripLeadingOptionLabel(opt)}</span>
                                            </div>
                                          ))}
                                        </div>
                                      )}

                                      {Array.isArray(q.subQuestions) && q.subQuestions.length > 0 && (
                                        <div className="space-y-3 pl-4 pt-2">
                                          {q.subQuestions.map((sq, sqIdx) => (
                                            <div
                                              key={sqIdx}
                                              className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2"
                                            >
                                              <p className="text-xs sm:text-sm font-bold text-[#0D2B52]">
                                                <span className="mr-2 font-black">
                                                  ({String.fromCharCode(97 + sqIdx)})
                                                </span>
                                                {sq.question}
                                              </p>
                                              {Array.isArray(sq.options) && sq.options.length > 0 && (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-5">
                                                  {sq.options.map((sopt, soidx) => (
                                                    <div
                                                      key={soidx}
                                                      className="text-xs text-slate-700 font-medium flex items-start gap-1.5"
                                                    >
                                                      <span className="font-bold text-[#0D2B52]">
                                                        ({['i', 'ii', 'iii', 'iv'][soidx] || soidx + 1})
                                                      </span>
                                                      <span>{stripLeadingOptionLabel(sopt)}</span>
                                                    </div>
                                                  ))}
                                                </div>
                                              )}
                                            </div>
                                          ))}
                                        </div>
                                      )}

                                      {q.internalChoice && (
                                        <div className="p-3 rounded-xl border border-dashed border-[#0D2B52] bg-slate-50 text-xs sm:text-sm text-[#0D2B52]">
                                          <p className="font-black uppercase text-[10px] tracking-wider text-slate-500 mb-1">
                                            Internal Choice (OR)
                                          </p>
                                          <p className="font-semibold">{q.internalChoice}</p>
                                        </div>
                                      )}

                                      {q.visuallyImpairedAlternative && (
                                        <div className="p-3 rounded-xl border-l-4 border-[#D4A017] bg-amber-50/70 text-xs text-slate-800">
                                          <span className="font-black text-[#0D2B52] uppercase tracking-wider mr-1.5">
                                            For Visually Impaired Candidates:
                                          </span>
                                          <span>{q.visuallyImpairedAlternative}</span>
                                        </div>
                                      )}
                                    </div>

                                    <span className="bg-slate-100 border border-slate-300 px-2.5 py-1 rounded-lg text-xs font-black text-[#0D2B52] shrink-0 tabular-nums">
                                      [{q.marks}]
                                    </span>
                                  </div>
                                </div>
                              ))}
                          </div>
                        </section>
                      ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default TestPaperGenerator;
