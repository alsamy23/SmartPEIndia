import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  FileText,
  HelpCircle
} from 'lucide-react';
import { PageEditorialGuideData } from './pageGuidesData.ts';
import { DualActionButtons } from '../SiteNavigation.tsx';
import { downloadBlobFile } from '../../utils/safeBrowser.ts';
import { toast } from '../../services/toast.ts';
import { trackEvent } from '../../services/analytics.ts';
import { FreeDownloads } from '../FreeDownloads.tsx';
import type { FreeDownload } from '../../utils/freeDownloads.ts';
import { RelatedResources } from './ResourcesPage.tsx';
import { RELATED_RESOURCES_BY_PAGE } from './resourcesData.ts';

const GUIDE_DOWNLOADS: Record<string, FreeDownload['id'][]> = {
  compliance: ['hpe-checklist'],
  'cbse-practical': ['record-file-sample'],
  khelo: ['khelo-score-sheet']
};

interface PageEditorialGuideProps {
  guide: PageEditorialGuideData;
  onNavigate: (tabId: any) => void;
  showHeroHeader?: boolean;
}

export const PageEditorialGuide: React.FC<PageEditorialGuideProps> = ({
  guide,
  onNavigate,
  showHeroHeader = true
}) => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const samplePrintRef = useRef<HTMLDivElement>(null);

  const handleDownloadSample = () => {
    const fullDocHtml = `<!DOCTYPE html>
<html lang="en-IN">
<head>
  <meta charset="utf-8" />
  <title>${guide.sampleDownloadTitle}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0D2B52; padding: 32px; max-width: 820px; margin: 0 auto; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; font-size: 13px; }
    th { background: #0D2B52; color: #FFFFFF; }
  </style>
</head>
<body>
  <p style="display:inline-block;background:#FEF3C7;color:#0D2B52;border:1px solid #F59E0B;padding:3px 10px;border-radius:4px;font-size:11px;font-weight:900;text-transform:uppercase;">SAMPLE DATA — Illustrative Preview Only</p>
  ${guide.sampleDownloadHtml}
  <script>window.onload = function() { try { window.print(); } catch(e) {} };</script>
</body>
</html>`;

    const blob = new Blob([fullDocHtml], { type: 'text/html;charset=utf-8' });
    downloadBlobFile(blob, guide.sampleDownloadFilename);
    trackEvent('resource_downloaded', {
      resource_name: guide.sampleTitle,
      resource_type: 'Free Sample Guide',
      page_location: guide.path
    });
    toast.success(`Downloaded Free Sample: ${guide.sampleTitle}`);
  };

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, tabId: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(tabId);
  };

  return (
    <div className="space-y-10 mt-8">
      {showHeroHeader && (
        <header className="bg-[#0D2B52] text-white rounded-2xl p-6 sm:p-8 lg:p-10 border border-[#D4A017]/50 space-y-4">
          <div className="space-y-1">
            <p className="text-base font-black tracking-tight text-white">
              SmartPE India
            </p>
            <p className="text-xs sm:text-sm font-extrabold uppercase tracking-widest text-[#D4A017]">
              PLAN SMARTER. TEACH BETTER.
            </p>
            <p className="text-sm font-bold text-slate-100">
              Your Digital PE Department
            </p>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black font-display tracking-tight text-white pt-2">
              {guide.h1}
            </h1>
          </div>
          <p className="text-sm sm:text-base text-slate-200 max-w-3xl leading-relaxed">
            {guide.subtitle}
          </p>
          <DualActionButtons onNavigate={onNavigate} className="pt-2" />
        </header>
      )}

      {/* Problem & Solution */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0D2B52]/70">
            The Staffroom Problem
          </p>
          <h2 className="text-xl sm:text-2xl font-black text-[#0D2B52] font-display">
            {guide.problemTitle}
          </h2>
          <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
            {guide.problemParagraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        </article>

        <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#D4A017]">
            The SmartPE India Solution
          </p>
          <h2 className="text-xl sm:text-2xl font-black text-[#0D2B52] font-display">
            {guide.solutionTitle}
          </h2>
          <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
            {guide.solutionParagraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        </article>
      </section>

      {/* How It Works in 3 Steps */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0D2B52]/70">
            Simple 3-Step Workflow
          </p>
          <h2 className="text-xl sm:text-2xl font-black text-[#0D2B52] font-display">
            {guide.stepsTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {guide.steps.map((step) => (
            <div
              key={step.stepNumber}
              className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2"
            >
              <p className="text-xs font-black uppercase tracking-wider text-[#D4A017] bg-[#0D2B52] inline-block px-2.5 py-1 rounded">
                Step {step.stepNumber}
              </p>
              <h3 className="text-base font-black text-[#0D2B52] font-display">
                {step.title}
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* What You Get & Free Sample Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="text-xl sm:text-2xl font-black text-[#0D2B52] font-display">
            {guide.whatYouGetTitle}
          </h2>
          <ul className="space-y-3">
            {guide.whatYouGet.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                <CheckCircle2 size={18} className="text-[#0D2B52] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <DualActionButtons onNavigate={onNavigate} className="pt-2" />
        </div>

        <div
          ref={samplePrintRef}
          className="lg:col-span-7 bg-white border-2 border-[#0D2B52] rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {guide.key !== 'subscription-plans' && guide.key !== 'contact' && guide.key !== 'principal-dashboard' && (
                  <span className="inline-block px-2 py-0.5 bg-amber-100 text-[#0D2B52] border border-amber-400 rounded text-[10px] font-black uppercase tracking-wider">
                    SAMPLE DATA
                  </span>
                )}
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D2B52]">
                  {guide.sampleBadge}
                </p>
              </div>
              <h2 className="text-xl font-black text-[#0D2B52] font-display mt-1">
                {guide.sampleTitle}
              </h2>
            </div>

            <button
              type="button"
              onClick={handleDownloadSample}
              className="min-h-[44px] px-4 py-2.5 bg-[#0D2B52] hover:bg-[#164077] text-white font-bold text-xs sm:text-sm rounded-xl inline-flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer"
            >
              <Download size={16} className="text-[#D4A017]" />
              <span>Download Free Sample</span>
            </button>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">
            {guide.sampleDescription}
          </p>

          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            {guide.sampleRows.map((row, idx) => (
              <div
                key={idx}
                className="p-3.5 bg-slate-50/60 flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4"
              >
                <span className="text-xs font-black text-[#0D2B52] sm:w-52 shrink-0">
                  {row.label}
                </span>
                <span className="text-xs sm:text-sm text-slate-700 flex-1">
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {GUIDE_DOWNLOADS[guide.key] && <FreeDownloads ids={GUIDE_DOWNLOADS[guide.key]} />}

      <RelatedResources slugs={RELATED_RESOURCES_BY_PAGE[guide.key] || []} onNavigate={onNavigate} />

      {/* FAQ with 5 Questions */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2">
          <HelpCircle size={20} className="text-[#0D2B52]" />
          <h2 className="text-xl sm:text-2xl font-black text-[#0D2B52] font-display">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
          {guide.faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={idx} className="bg-white">
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full min-h-[48px] px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <h3 className="text-sm sm:text-base font-bold text-[#0D2B52]">
                    {faq.question}
                  </h3>
                  {isOpen ? (
                    <ChevronUp size={18} className="text-[#0D2B52] shrink-0" />
                  ) : (
                    <ChevronDown size={18} className="text-[#0D2B52] shrink-0" />
                  )}
                </button>
                <div className={`px-5 pb-4 text-sm text-slate-700 leading-relaxed ${isOpen ? 'block' : 'hidden'}`}>
                  {faq.answer}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3 Internal Links to Related SmartPE India Tools */}
      <section className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
        <h2 className="text-base sm:text-lg font-black text-[#0D2B52] font-display">
          Explore Related SmartPE India Tools for Your School
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {guide.internalLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleLinkClick(e, link.tabId)}
              className="p-5 bg-white border border-slate-200 hover:border-[#0D2B52] rounded-xl transition-colors flex flex-col justify-between gap-2 group"
            >
              <div>
                <h3 className="text-sm font-black text-[#0D2B52] group-hover:underline flex items-center justify-between">
                  <span>{link.label}</span>
                  <ArrowRight size={15} className="text-[#D4A017]" />
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{link.summary}</p>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Required Next Step Box at Bottom of Every Page */}
      <section className="bg-[#0D2B52] text-white border-2 border-[#D4A017] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">
              Next Step with SmartPE India
            </p>
            <h2 className="text-xl sm:text-2xl font-black text-white font-display">
              Ready to Save Hours Every Week in Your PE Department?
            </h2>
          </div>
          <DualActionButtons onNavigate={onNavigate} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/15">
          <a
            href="/cbse-pe-lesson-planner"
            onClick={(e) => handleLinkClick(e, 'cbse-pe-lesson-planner')}
            className="min-h-[44px] px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold text-sm flex items-center justify-between transition-colors"
          >
            <span>Try Lesson Planner</span>
            <ArrowRight size={16} className="text-[#D4A017]" />
          </a>
          <a
            href="/khelo-india-fitness-test-calculator"
            onClick={(e) => handleLinkClick(e, 'khelo-india-fitness-test-calculator')}
            className="min-h-[44px] px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold text-sm flex items-center justify-between transition-colors"
          >
            <span>Try Khelo India Calculator</span>
            <ArrowRight size={16} className="text-[#D4A017]" />
          </a>
          <a
            href="/pricing"
            onClick={(e) => handleLinkClick(e, 'subscription-plans')}
            className="min-h-[44px] px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold text-sm flex items-center justify-between transition-colors"
          >
            <span>See Pricing</span>
            <ArrowRight size={16} className="text-[#D4A017]" />
          </a>
        </div>
      </section>
    </div>
  );
};

export default PageEditorialGuide;
