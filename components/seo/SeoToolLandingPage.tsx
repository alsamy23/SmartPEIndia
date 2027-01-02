import React from 'react';
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Home,
  Info,
  MessageCircle
} from 'lucide-react';
import {
  SEO_TOOL_PAGES_BY_SLUG,
  SeoToolPageSlug,
  getRelatedSeoToolLinks
} from './seoToolPagesData.ts';
import { openOfficialWhatsApp } from '../SiteNavigation.tsx';
import { FreeDownloads } from '../FreeDownloads.tsx';
import { RelatedResources } from './ResourcesPage.tsx';
import { PracticalFileSampleGallery } from './PracticalFileSampleGallery.tsx';
import { RELATED_RESOURCES_BY_PAGE } from './resourcesData.ts';

interface SeoToolLandingPageProps {
  slug: SeoToolPageSlug;
  onNavigate: (tabId: any) => void;
  /** Optional embedded interactive tool rendered AFTER the readable intro, table/checklist, and disclaimer. */
  children: React.ReactNode;
}

export const SeoToolLandingPage: React.FC<SeoToolLandingPageProps> = ({
  slug,
  onNavigate,
  children
}) => {
  const page = SEO_TOOL_PAGES_BY_SLUG[slug];
  const relatedLinks = getRelatedSeoToolLinks(slug);

  const handleInternalLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, tabId: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(tabId);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleJumpToTool = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = document.getElementById('interactive-tool');
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="flex flex-col gap-4 sm:gap-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="order-1 text-xs font-semibold text-slate-600 flex items-center gap-1.5 flex-wrap print:hidden">
        <a
          href="/"
          onClick={(e) => handleInternalLinkClick(e, 'dashboard')}
          className="inline-flex items-center gap-1 hover:text-[#0D2B52] hover:underline"
        >
          <Home size={13} />
          <span>Home</span>
        </a>
        <span aria-hidden="true" className="text-slate-400">/</span>
        <span className="text-[#0D2B52] font-bold">{page.navLabel}</span>
      </nav>

      {/* Brand-Aligned SEO Header */}
      <header className="order-2 bg-[#0D2B52] text-white rounded-2xl p-4 sm:p-8 lg:p-10 border border-[#D4A017]/80 space-y-2.5 sm:space-y-4 shadow-[0_10px_28px_rgba(13,43,82,0.18)] print:hidden">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <p className="text-sm sm:text-base font-black font-display tracking-[0.01em] text-white">
            SMART PE INDIA
          </p>
          <p className="flex items-center gap-2 text-[11px] sm:text-sm font-bold text-white/95">
            <span aria-hidden="true" className="h-px w-4 bg-[#D4A017]" />
            Plan Smarter. Teach Better.
          </p>
          <p className="hidden sm:block text-xs sm:text-sm font-bold text-slate-200">
            Your Digital PE Department
          </p>
        </div>

        <h1 className="text-[22px] leading-[1.12] sm:text-3xl lg:text-4xl font-black font-display tracking-tight text-white">
          {page.h1}
        </h1>

        <p className="text-[13px] sm:text-base text-slate-200 max-w-3xl leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
          {page.subtitle}
        </p>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 pt-0.5 sm:pt-1">
          <a
            href="#interactive-tool"
            onClick={handleJumpToTool}
            className="min-h-[42px] sm:min-h-[46px] px-4 sm:px-5 py-2.5 sm:py-3 bg-[#D4A017] hover:bg-[#BE8E14] text-[#0D2B52] font-extrabold text-xs sm:text-sm rounded-xl inline-flex items-center justify-center gap-2 transition-colors shadow-sm whitespace-nowrap"
          >
            <span>{page.freeToolButtonLabel}</span>
            <ArrowDown size={15} className="shrink-0" />
          </a>

          <button
            type="button"
            onClick={() => openOfficialWhatsApp(page.whatsappPrefill)}
            className="min-h-[42px] sm:min-h-[46px] px-4 sm:px-5 py-2.5 sm:py-3 bg-white hover:bg-slate-50 text-[#0D2B52] font-extrabold text-xs sm:text-sm rounded-xl border border-slate-200 hover:border-slate-300 inline-flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
          >
            <MessageCircle size={15} className="shrink-0" />
            <span>Contact Us</span>
          </button>
        </div>
      </header>

      {/* Readable Intro Text BEFORE the Tool (150–300 words, always visible without login or click) */}
      <article className="order-4 sm:order-3 bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-3.5 shadow-sm print:hidden">
        <div className="space-y-3 text-sm sm:text-[15px] text-slate-700 leading-relaxed max-w-4xl">
          {page.introParagraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        {/* Independent Platform Disclaimer */}
        <div
          role="note"
          aria-label="Independent Platform Disclaimer"
          className="mt-4 bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-700 leading-relaxed"
        >
          <Info size={16} className="text-[#0D2B52] shrink-0 mt-0.5" />
          <p className="font-medium">{page.disclaimer}</p>
        </div>
      </article>

      {/* Table or Checklist BEFORE the Tool */}
      <section className="order-5 sm:order-4 bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-4 shadow-sm print:hidden">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-black text-[#0D2B52] font-display">
            {page.structuredHeading}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">{page.structuredCaption}</p>
        </div>

        {page.structuredKind === 'table' && page.tableHeaders && page.tableRows ? (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#0D2B52] text-white">
                  {page.tableHeaders.map((header) => (
                    <th key={header} scope="col" className="px-4 py-3 font-extrabold whitespace-nowrap">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {page.tableRows.map((row, idx) => (
                  <tr key={idx} className="align-top odd:bg-white even:bg-slate-50/70">
                    <th scope="row" className="px-4 py-3 font-bold text-[#0D2B52]">
                      {row.col1}
                    </th>
                    <td className="px-4 py-3 font-semibold text-slate-800 whitespace-nowrap">
                      {row.col2}
                    </td>
                    {row.col3 !== undefined && (
                      <td className="px-4 py-3 text-slate-700 leading-relaxed">
                        {row.col3}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : page.checklistItems ? (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {page.checklistItems.map((item, idx) => (
              <li
                key={idx}
                className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-start gap-2.5"
              >
                <CheckCircle2 size={17} className="text-[#0D2B52] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="text-xs sm:text-sm font-extrabold text-[#0D2B52]">{item.title}</p>
                  <p className="text-xs text-slate-700 leading-relaxed">{item.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {page.extraSection && (
        <section
          aria-label={page.extraSection.heading}
          className="order-6 sm:order-5 bg-white border-2 border-[#D4A017] rounded-2xl p-5 sm:p-7 space-y-4 shadow-sm"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-amber-200 pb-3.5">
            <div className="space-y-1">
              <span className="inline-block text-[11px] font-black uppercase tracking-wider bg-[#FFF9E6] text-[#0D2B52] border border-[#D4A017] px-2.5 py-0.5 rounded">
                {page.extraSection.badge}
              </span>
              <h2 className="text-lg sm:text-xl font-black text-[#0D2B52] font-display">
                {page.extraSection.heading}
              </h2>
              <p className="text-xs sm:text-sm font-bold text-[#0D2B52]">
                {page.extraSection.note}
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-extrabold text-[#0D2B52] shrink-0">
              Switch: {page.extraSection.toggleLabel}
            </div>
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {page.extraSection.topics.map((topic, idx) => (
              <li
                key={idx}
                className="bg-amber-50/40 border border-amber-200 rounded-xl p-3.5 space-y-1"
              >
                <p className="text-xs sm:text-sm font-extrabold text-[#0D2B52]">{topic.title}</p>
                <p className="text-xs text-slate-700 leading-relaxed">{topic.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Embedded Live Interactive Tool */}
      <section
        id="interactive-tool"
        aria-label={page.toolSectionHeading}
        className="order-3 sm:order-6 scroll-mt-24 space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1 px-0.5 print:hidden">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-[#0D2B52] font-display">
              {page.toolSectionHeading}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">{page.toolSectionHint}</p>
          </div>
        </div>
        {children}
      </section>

      {(slug === 'cbse-pe-record-file' || slug === 'cbse-class-12-pe-practical') && (
        <div className="order-7 space-y-4">
          <PracticalFileSampleGallery />
          <FreeDownloads ids={['record-file-sample']} />
        </div>
      )}

      <div className="order-8"><RelatedResources slugs={RELATED_RESOURCES_BY_PAGE[slug] || []} onNavigate={onNavigate} /></div>

      {/* 5 FAQs — ALL visible by default without login or button click */}
      <section className="order-9 bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-4 shadow-sm print:hidden">
        <div className="flex items-center gap-2">
          <HelpCircle size={20} className="text-[#0D2B52]" />
          <h2 className="text-lg sm:text-xl font-black text-[#0D2B52] font-display">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
          {page.faqs.map((faq, idx) => (
            <article key={idx} className="p-4 sm:p-5 bg-white space-y-1.5">
              <h3 className="text-sm sm:text-base font-extrabold text-[#0D2B52]">
                {faq.question}
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {faq.answer}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Internal Links to All Other SEO Pages + Home */}
      <section className="order-10 bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-4 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-black text-[#0D2B52] font-display">
            More SmartPE India Tools for Schools &amp; Coaches
          </h2>
          <a
            href="/"
            onClick={(e) => handleInternalLinkClick(e, 'dashboard')}
            className="text-xs font-extrabold text-[#0D2B52] hover:underline inline-flex items-center gap-1"
          >
            <span>Back to SmartPE India Home</span>
            <ArrowRight size={13} />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {relatedLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleInternalLinkClick(e, link.tabId)}
              className="p-4 bg-white border border-slate-200 hover:border-[#0D2B52] rounded-xl transition-colors flex flex-col justify-between gap-1.5 group"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-black text-[#0D2B52] group-hover:underline">
                  {link.label}
                </h3>
                <ArrowRight size={15} className="text-[#D4A017] shrink-0" />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{link.summary}</p>
            </a>
          ))}
        </div>

        <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => openOfficialWhatsApp(page.whatsappPrefill)}
            className="min-h-[44px] px-4 py-2.5 bg-[#0D2B52] hover:bg-[#164077] text-white font-extrabold text-xs rounded-xl inline-flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer whitespace-nowrap"
          >
            <MessageCircle size={14} className="text-[#D4A017]" />
            <span>Contact Us</span>
          </button>
        </div>
      </section>
    </div>
  );
};

export default SeoToolLandingPage;
