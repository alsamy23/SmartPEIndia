import React from 'react';
import { ArrowRight, Download, Home, MessageCircle, SearchX } from 'lucide-react';
import { FREE_DOWNLOADS } from '../utils/freeDownloads.ts';
import { openOfficialWhatsApp } from './SiteNavigation.tsx';

/**
 * Client-side 404 view. Shown when the SPA is already loaded and the
 * visitor navigates (or back/forward) to an unknown path, so a mistyped
 * link never silently lands on the homepage. Direct hits on unknown URLs
 * get the prerendered dist/404.html with a real HTTP 404 from Vercel —
 * keep the copy/links in api/ssrPages.ts (renderNotFoundHtml) in sync.
 */
const POPULAR_LINKS: { tabId: string; href: string; label: string; summary: string }[] = [
  {
    tabId: 'cbse-pe-lesson-planner',
    href: '/cbse-pe-lesson-planner',
    label: 'CBSE PE Lesson Planner',
    summary: 'Full lesson plan in 60 seconds — 5 free, no login needed.'
  },
  {
    tabId: 'khelo-india-fitness-test-calculator',
    href: '/khelo-india-fitness-test-calculator',
    label: 'Khelo India Fitness Calculator',
    summary: 'BMI, sprint, 600m and battery scores with honest percentiles.'
  },
  {
    tabId: 'cbse-class-12-pe-practical',
    href: '/cbse-class-12-pe-practical',
    label: 'Class 12 PE Practical (30 Marks)',
    summary: 'Practical scoring, record file and viva preparation.'
  },
  {
    tabId: 'resources',
    href: '/resources',
    label: 'Free Resources for PE Teachers',
    summary: 'Viva questions, file formats, HPE strands and printable PDFs.'
  },
  {
    tabId: 'subscription-plans',
    href: '/pricing',
    label: 'Pricing / Free School Pilot',
    summary: 'Free 1-term pilot for schools, no card needed.'
  },
  {
    tabId: 'dashboard',
    href: '/',
    label: 'SmartPE India Home',
    summary: 'Your Digital PE Department for CBSE schools.'
  }
];

export const NotFoundPage: React.FC<{ onNavigate: (tabId: any) => void }> = ({ onNavigate }) => (
  <div className="space-y-6 sm:space-y-8 pb-12">
    <header className="bg-[#0D2B52] text-white rounded-2xl p-5 sm:p-8 lg:p-10 border-2 border-[#D4A017] space-y-4 shadow-sm">
      <p className="text-xs sm:text-sm font-extrabold uppercase tracking-widest text-[#D4A017]">
        SmartPE India · Plan Smarter. Teach Better.
      </p>
      <div className="flex items-start gap-3">
        <SearchX size={36} className="text-[#D4A017] shrink-0 mt-1" aria-hidden="true" />
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black leading-tight font-display">
          Page not found — ye page nahi mila
        </h1>
      </div>
      <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-3xl">
        Sorry sir/madam, ye link galat type ho gaya hoga, ya page move ho gaya hai. Neeche popular
        free tools hain — wahin se shuru kijiye. Kuch aur chahiye to WhatsApp par poochh lijiye, hum
        sahi link bhej denge.
      </p>
      <div className="flex flex-wrap gap-3 pt-1">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="min-h-[44px] px-4 py-2.5 bg-[#D4A017] hover:bg-[#b98d14] text-[#0D2B52] font-extrabold text-sm rounded-xl inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Home size={16} />
          <span>Go to Home</span>
        </button>
        <button
          type="button"
          onClick={() =>
            openOfficialWhatsApp('Hello SmartPE India, I opened a wrong link on your website. Please help me find the right page.')
          }
          className="min-h-[44px] px-4 py-2.5 bg-white hover:bg-slate-100 text-[#0D2B52] font-extrabold text-sm rounded-xl inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <MessageCircle size={16} />
          <span>WhatsApp Help</span>
        </button>
      </div>
    </header>

    <section aria-label="Popular pages" className="space-y-3">
      <h2 className="text-lg sm:text-xl font-black text-[#0D2B52] font-display">Popular Pages</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {POPULAR_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              onNavigate(link.tabId);
            }}
            className="p-5 bg-white border border-slate-200 hover:border-[#0D2B52] rounded-xl transition-colors flex flex-col gap-2 group"
          >
            <span className="flex items-start justify-between gap-2">
              <span className="text-sm sm:text-base font-black text-[#0D2B52] group-hover:underline leading-snug">
                {link.label}
              </span>
              <ArrowRight size={16} className="text-[#D4A017] shrink-0 mt-0.5" aria-hidden="true" />
            </span>
            <span className="text-xs sm:text-sm text-slate-600 leading-relaxed">{link.summary}</span>
          </a>
        ))}
      </div>
    </section>

    <section aria-label="Free downloads" className="space-y-3">
      <h2 className="text-lg sm:text-xl font-black text-[#0D2B52] font-display">
        Free Downloads for PE Teachers
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {FREE_DOWNLOADS.map((download) => (
          <article
            key={download.id}
            className="p-5 bg-white border border-slate-200 rounded-xl flex flex-col gap-2"
          >
            <h3 className="text-sm sm:text-base font-black text-[#0D2B52] leading-snug">{download.title}</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed flex-1">{download.description}</p>
            <a
              href={download.href}
              download
              className="min-h-[44px] px-4 py-2.5 bg-[#0D2B52] hover:bg-[#123a6b] text-white font-extrabold text-sm rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Download size={16} aria-hidden="true" />
              <span>Download Free PDF</span>
            </a>
          </article>
        ))}
      </div>
    </section>
  </div>
);

export default NotFoundPage;
