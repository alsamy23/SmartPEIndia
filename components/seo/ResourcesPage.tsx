import React from 'react';
import { ArrowRight, BookOpen, CheckCircle2, HelpCircle, Home, Info, MessageCircle } from 'lucide-react';
import {
  DEPARTMENT_GUIDE_LINKS,
  RESOURCE_CATEGORIES,
  RESOURCE_PAGES,
  RESOURCE_PAGES_BY_SLUG,
  RESOURCES_HUB,
  ResourcePageData,
  ResourceSlug
} from './resourcesData.ts';
import { FreeDownloads } from '../FreeDownloads.tsx';
import { PracticalFileSampleGallery } from './PracticalFileSampleGallery.tsx';
import { openOfficialWhatsApp } from '../SiteNavigation.tsx';

/** Map a public href to the SPA tab id used by App.tsx routing. */
const HREF_TO_TAB: Record<string, string> = {
  '/': 'dashboard',
  '/resources': 'resources',
  '/pricing': 'subscription-plans',
  '/compliance': 'compliance'
};

export const hrefToTabId = (href: string): string =>
  HREF_TO_TAB[href] || href.replace(/^\//, '');

interface ResourcesPageProps {
  /** Undefined = hub page; otherwise the resource article slug. */
  slug?: ResourceSlug;
  onNavigate: (tabId: any) => void;
}

export const ResourcesPage: React.FC<ResourcesPageProps> = ({ slug, onNavigate }) => {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(hrefToTabId(href));
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!slug) return <ResourcesHub onLinkClick={handleLinkClick} />;
  const page = RESOURCE_PAGES_BY_SLUG[slug];
  return <ResourceArticle page={page} onLinkClick={handleLinkClick} />;
};

type LinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => void;

const PageHeader: React.FC<{ h1: string; subtitle: string }> = ({ h1, subtitle }) => (
  <header className="bg-[#0D2B52] text-white rounded-2xl p-5 sm:p-8 lg:p-10 border-2 border-[#D4A017] space-y-4 shadow-sm print:hidden">
    <div className="space-y-1">
      <p className="text-sm sm:text-base font-black tracking-tight text-white">SmartPE India</p>
      <p className="text-xs sm:text-sm font-extrabold uppercase tracking-widest text-[#D4A017]">
        Plan Smarter. Teach Better.
      </p>
      <p className="text-xs sm:text-sm font-bold text-slate-200">Your Digital PE Department</p>
    </div>
    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black leading-tight font-display">{h1}</h1>
    <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-3xl">{subtitle}</p>
    <p className="text-xs sm:text-sm font-bold text-[#D4A017]">
      By L Samy, PE teacher, 15+ years · Free · No login needed
    </p>
  </header>
);

const Breadcrumb: React.FC<{ current: string; onLinkClick: LinkClick; showHub?: boolean }> = ({
  current,
  onLinkClick,
  showHub
}) => (
  <nav aria-label="Breadcrumb" className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 flex-wrap print:hidden">
    <a href="/" onClick={(e) => onLinkClick(e, '/')} className="inline-flex items-center gap-1 hover:text-[#0D2B52] hover:underline">
      <Home size={13} />
      <span>Home</span>
    </a>
    <span aria-hidden="true" className="text-slate-400">/</span>
    {showHub ? (
      <>
        <a href="/resources" onClick={(e) => onLinkClick(e, '/resources')} className="hover:text-[#0D2B52] hover:underline">
          Resources
        </a>
        <span aria-hidden="true" className="text-slate-400">/</span>
      </>
    ) : null}
    <span className="text-[#0D2B52] font-bold">{current}</span>
  </nav>
);

const ResourceCard: React.FC<{ page: ResourcePageData; onLinkClick: LinkClick }> = ({ page, onLinkClick }) => (
  <a
    href={page.path}
    onClick={(e) => onLinkClick(e, page.path)}
    className="p-5 bg-white border border-slate-200 hover:border-[#0D2B52] rounded-xl transition-colors flex flex-col gap-2 group"
  >
    <div className="flex items-start justify-between gap-2">
      <h3 className="text-sm sm:text-base font-black text-[#0D2B52] group-hover:underline leading-snug">
        {page.cardTitle}
      </h3>
      <ArrowRight size={16} className="text-[#D4A017] shrink-0 mt-0.5" />
    </div>
    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed flex-1">{page.cardSummary}</p>
    <p className="text-xs font-bold text-slate-500">Free guide · No login</p>
  </a>
);

const ResourcesHub: React.FC<{ onLinkClick: LinkClick }> = ({ onLinkClick }) => (
  <div className="space-y-6 sm:space-y-8">
    <Breadcrumb current="Resources" onLinkClick={onLinkClick} />
    <PageHeader h1={RESOURCES_HUB.h1} subtitle={RESOURCES_HUB.subtitle} />

    <FreeDownloads heading="Downloads — Free PDFs for PE Teachers" />

    {RESOURCE_CATEGORIES.map((category) => {
      const pages = RESOURCE_PAGES.filter((p) => p.category === category);
      if (!pages.length) return null;
      return (
        <section key={category} aria-label={category} className="space-y-3 print:hidden">
          <div className="flex items-center gap-2">
            <BookOpen size={20} className="text-[#0D2B52]" />
            <h2 className="text-lg sm:text-xl font-black text-[#0D2B52] font-display">{category}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {pages.map((page) => (
              <ResourceCard key={page.slug} page={page} onLinkClick={onLinkClick} />
            ))}
          </div>
        </section>
      );
    })}

    <section aria-label="PE Department Guides" className="space-y-3 print:hidden">
      <div className="flex items-center gap-2">
        <BookOpen size={20} className="text-[#0D2B52]" />
        <h2 className="text-lg sm:text-xl font-black text-[#0D2B52] font-display">PE Department Guides</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {DEPARTMENT_GUIDE_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            onClick={(e) => onLinkClick(e, link.href)}
            className="p-5 bg-white border border-slate-200 hover:border-[#0D2B52] rounded-xl transition-colors flex flex-col gap-2 group"
          >
            <span className="flex items-start justify-between gap-2">
              <span className="text-sm sm:text-base font-black text-[#0D2B52] group-hover:underline leading-snug">
                {link.label}
              </span>
              <ArrowRight size={16} className="text-[#D4A017] shrink-0 mt-0.5" />
            </span>
            <span className="text-xs sm:text-sm text-slate-600 leading-relaxed flex-1">{link.summary}</span>
            <span className="text-xs font-bold text-slate-500">Free guide · No login</span>
          </a>
        ))}
      </div>
    </section>

    <PilotCta />
  </div>
);

const PilotCta: React.FC = () => (
  <section className="bg-[#0D2B52] text-white rounded-2xl p-5 sm:p-7 border-2 border-[#D4A017] space-y-3 print:hidden">
    <h2 className="text-lg sm:text-xl font-black font-display">Want this for your whole PE department?</h2>
    <p className="text-sm text-slate-200 leading-relaxed">
      Schools get a <strong className="text-white">free 1-term pilot</strong>, no card needed. Lesson plans,
      fitness records, practical award sheets and inspection reports in one place.
    </p>
    <button
      type="button"
      onClick={() =>
        openOfficialWhatsApp('Hello SmartPE India, I saw your free resources. I want to know about the free 1-term school pilot.')
      }
      className="min-h-[44px] px-4 py-2.5 bg-[#D4A017] hover:bg-[#b98d14] text-[#0D2B52] font-extrabold text-sm rounded-xl inline-flex items-center gap-2 transition-colors cursor-pointer"
    >
      <MessageCircle size={16} />
      <span>Book Free Pilot</span>
    </button>
  </section>
);

const ResourceArticle: React.FC<{ page: ResourcePageData; onLinkClick: LinkClick }> = ({ page, onLinkClick }) => (
  <div className="space-y-6 sm:space-y-8">
    <Breadcrumb current={page.cardTitle} onLinkClick={onLinkClick} showHub />
    <PageHeader h1={page.h1} subtitle={page.subtitle} />

    <article className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-4 shadow-sm">
      {page.introParagraphs.map((p, i) => (
        <p key={i} className="text-sm sm:text-base text-slate-700 leading-relaxed">{p}</p>
      ))}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex gap-2.5" role="note">
        <Info size={16} className="text-[#0D2B52] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{page.disclaimer}</p>
      </div>
    </article>

    {page.slug === 'cbse-class-12-pe-practical-file-format' && <PracticalFileSampleGallery />}

    {page.sections.map((section, i) => (
      <section key={i} className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-4 shadow-sm">
        <h2 className="text-lg sm:text-xl font-black text-[#0D2B52] font-display">{section.heading}</h2>
        {section.paragraphs?.map((p, j) => (
          <p key={j} className="text-sm sm:text-base text-slate-700 leading-relaxed">{p}</p>
        ))}
        {section.table && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs sm:text-sm min-w-[520px]">
              <thead>
                <tr>
                  {section.table.headers.map((h) => (
                    <th key={h} scope="col" className="bg-[#0D2B52] text-white text-left p-2.5 border border-slate-300 font-extrabold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {section.table.rows.map((row, r) => (
                  <tr key={r} className={r % 2 ? 'bg-[#F5F7FA]' : 'bg-white'}>
                    <th scope="row" className="text-left p-2.5 border border-slate-300 font-bold text-[#0D2B52]">{row[0]}</th>
                    <td className="p-2.5 border border-slate-300 text-slate-700">{row[1]}</td>
                    <td className="p-2.5 border border-slate-300 text-slate-700">{row[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {section.list && (
          <ul className="space-y-2.5">
            {section.list.map((item, j) => (
              <li key={j} className="flex gap-2.5 text-sm sm:text-base text-slate-700 leading-relaxed">
                <CheckCircle2 size={17} className="text-[#D4A017] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
        {section.qaItems && (
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            {section.qaItems.map((qa, j) => (
              <article key={j} className="p-4 sm:p-5 bg-white space-y-1.5">
                <h3 className="text-sm sm:text-base font-extrabold text-[#0D2B52]">Q. {qa.question}</h3>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed"><strong>Answer:</strong> {qa.answer}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    ))}

    <section className="bg-[#F5F7FA] border-2 border-[#0D2B52] rounded-2xl p-5 sm:p-7 space-y-2 print:hidden">
      <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D2B52]/70">Free tool</p>
      <h2 className="text-lg sm:text-xl font-black text-[#0D2B52] font-display">{page.toolLink.label}</h2>
      <p className="text-sm text-slate-600 leading-relaxed">{page.toolLink.summary}</p>
      <a
        href={page.toolLink.href}
        onClick={(e) => onLinkClick(e, page.toolLink.href)}
        className="min-h-[44px] px-4 py-2.5 bg-[#D4A017] hover:bg-[#b98d14] text-[#0D2B52] font-extrabold text-sm rounded-xl inline-flex items-center gap-2 transition-colors"
      >
        <span>Open Free Tool</span>
        <ArrowRight size={16} />
      </a>
    </section>

    {page.downloadIds.length > 0 && <FreeDownloads ids={page.downloadIds} />}

    <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-4 shadow-sm print:hidden">
      <div className="flex items-center gap-2">
        <HelpCircle size={20} className="text-[#0D2B52]" />
        <h2 className="text-lg sm:text-xl font-black text-[#0D2B52] font-display">Frequently Asked Questions</h2>
      </div>
      <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
        {page.faqs.map((faq, i) => (
          <article key={i} className="p-4 sm:p-5 bg-white space-y-1.5">
            <h3 className="text-sm sm:text-base font-extrabold text-[#0D2B52]">{faq.question}</h3>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{faq.answer}</p>
          </article>
        ))}
      </div>
    </section>

    <section className="space-y-3 print:hidden" aria-label="Related resources">
      <h2 className="text-lg sm:text-xl font-black text-[#0D2B52] font-display">Related Resources</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {page.relatedSlugs.map((relatedSlug) => (
          <ResourceCard key={relatedSlug} page={RESOURCE_PAGES_BY_SLUG[relatedSlug]} onLinkClick={onLinkClick} />
        ))}
      </div>
      <a
        href="/resources"
        onClick={(e) => onLinkClick(e, '/resources')}
        className="text-sm font-extrabold text-[#0D2B52] hover:underline inline-flex items-center gap-1"
      >
        <span>All free resources for PE teachers</span>
        <ArrowRight size={14} />
      </a>
    </section>

    <PilotCta />
  </div>
);

/** "Related resources" strip for existing tool/guide pages. */
export const RelatedResources: React.FC<{
  slugs: ResourceSlug[];
  onNavigate: (tabId: any) => void;
}> = ({ slugs, onNavigate }) => {
  if (!slugs.length) return null;
  const handleLinkClick: LinkClick = (e, href) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(hrefToTabId(href));
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  return (
    <section className="space-y-3 print:hidden" aria-label="Related resources">
      <h2 className="text-base sm:text-lg font-black text-[#0D2B52] font-display">Related Resources</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {slugs.map((relatedSlug) => (
          <ResourceCard key={relatedSlug} page={RESOURCE_PAGES_BY_SLUG[relatedSlug]} onLinkClick={handleLinkClick} />
        ))}
      </div>
    </section>
  );
};

export default ResourcesPage;
