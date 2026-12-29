import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  FileText,
  Lock,
  Mail,
  Database,
  Brain,
  WifiOff,
  Scale,
  ArrowRight,
} from 'lucide-react';
import {
  LEGAL_CONTACT_EMAIL,
  LEGAL_LAST_UPDATED,
  PRIVACY_SECTIONS,
  TERMS_SECTIONS,
  type LegalSection,
} from '../../utils/legalCopy.ts';

interface PrivacyPolicyPageProps {
  initialTab?: 'privacy' | 'terms';
  onNavigate?: (tabId: any) => void;
}

const resolveTabFromLocation = (fallback: 'privacy' | 'terms'): 'privacy' | 'terms' => {
  if (typeof window === 'undefined') return fallback;
  const path = window.location.pathname.replace(/^\/+/, '').replace(/\/+$/, '').toLowerCase();
  const hash = window.location.hash.replace(/^#+/, '').toLowerCase();
  if (path === 'terms' || hash === 'terms') return 'terms';
  if (path === 'privacy' || path === 'privacy-policy') return 'privacy';
  return fallback;
};

const LegalSections: React.FC<{ sections: LegalSection[] }> = ({ sections }) => (
  <>
    {sections.map((section) => (
      <section key={section.heading} className="space-y-2">
        <h3 className="text-base font-black uppercase tracking-tight text-[#0D2B52]">
          {section.heading}
        </h3>
        {section.paragraphs?.map((paragraph) => (
          <p key={paragraph.slice(0, 60)} className="text-slate-700">
            {paragraph}
          </p>
        ))}
        {section.bullets && (
          <ul className="list-disc list-outside pl-5 space-y-1.5 text-slate-600">
            {section.bullets.map((bullet) => (
              <li key={bullet.slice(0, 60)}>{bullet}</li>
            ))}
          </ul>
        )}
      </section>
    ))}
  </>
);

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({
  initialTab = 'privacy',
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms'>(() =>
    resolveTabFromLocation(initialTab)
  );

  useEffect(() => {
    setActiveTab(resolveTabFromLocation(initialTab));
  }, [initialTab]);

  useEffect(() => {
    const syncFromUrl = () => {
      setActiveTab(resolveTabFromLocation(initialTab));
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
  }, [initialTab]);

  const handleSwitchTab = (nextTab: 'privacy' | 'terms') => {
    setActiveTab(nextTab);
    if (onNavigate) {
      onNavigate(nextTab);
    } else if (typeof window !== 'undefined') {
      const targetPath = nextTab === 'terms' ? '/terms' : '/privacy';
      if (window.location.pathname !== targetPath || window.location.hash) {
        window.history.pushState({ tab: nextTab }, '', targetPath);
      }
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-4 md:py-8">
      {/* Header Banner */}
      <div className="bg-[#0D2B52] text-white rounded-[2rem] p-6 sm:p-10 border-2 border-[#0D2B52] shadow-xl space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D4A017]/20 border border-[#D4A017]/50 text-[#F5D061] rounded-full text-[10px] font-black uppercase tracking-widest">
          <Scale size={14} />
          <span>India DPDP Act, 2023 &amp; School Trust</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-tight">
          {activeTab === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
        </h1>
        <p className="text-white/80 text-xs sm:text-sm max-w-2xl leading-relaxed font-medium">
          SmartPE India is a Physical Education digital platform built for educators. Schools and
          academies retain ownership of their student records, fitness assessments, and uploaded
          institutional branding. This page describes, in plain language, what the platform
          actually does with data.
        </p>
        <p className="text-white/70 text-xs font-semibold">
          Last updated: {LEGAL_LAST_UPDATED} · Privacy &amp; grievance contact:{' '}
          <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="underline font-bold text-white">
            {LEGAL_CONTACT_EMAIL}
          </a>
        </p>

        {/* Tab Switcher */}
        <div className="flex flex-wrap gap-2 pt-2" role="tablist" aria-label="Legal documents">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'privacy'}
            onClick={() => handleSwitchTab('privacy')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'privacy'
                ? 'bg-white text-[#0D2B52] shadow-md'
                : 'bg-white/10 text-white/80 hover:bg-white/20 hover:text-white'
            }`}
          >
            <ShieldCheck size={16} />
            <span>Privacy Policy</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'terms'}
            onClick={() => handleSwitchTab('terms')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'terms'
                ? 'bg-white text-[#0D2B52] shadow-md'
                : 'bg-white/10 text-white/80 hover:bg-white/20 hover:text-white'
            }`}
          >
            <FileText size={16} />
            <span>Terms of Service</span>
          </button>
        </div>
      </div>

      {activeTab === 'privacy' ? (
        <div className="space-y-6">
          {/* Summary cards — short version; full text below controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-5 space-y-2 shadow-[4px_4px_0px_0px_rgba(13,43,82,1)]">
              <Lock size={20} className="text-emerald-600" />
              <h2 className="text-xs font-black uppercase tracking-wider text-[#0D2B52]">School Isolation</h2>
              <p className="text-xs text-slate-600 font-medium leading-relaxed">
                Database security rules are designed to isolate student and assessment data within
                your assigned school or academy workspace.
              </p>
            </div>
            <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-5 space-y-2 shadow-[4px_4px_0px_0px_rgba(13,43,82,1)]">
              <Brain size={20} className="text-[#0D2B52]" />
              <h2 className="text-xs font-black uppercase tracking-wider text-[#0D2B52]">AI: Names Out, Metrics May Go</h2>
              <p className="text-xs text-slate-600 font-medium leading-relaxed">
                Names are kept out of AI prompts and redacted again on our server, but coaching
                insights may send age, gender, scores, rubrics, and camera metrics to Gemini. Never
                type or speak student names into AI or voice features.
              </p>
            </div>
            <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-5 space-y-2 shadow-[4px_4px_0px_0px_rgba(13,43,82,1)]">
              <WifiOff size={20} className="text-[#D4A017]" />
              <h2 className="text-xs font-black uppercase tracking-wider text-[#0D2B52]">Some Data Stays On Device</h2>
              <p className="text-xs text-slate-600 font-medium leading-relaxed">
                Some records persist in localStorage / IndexedDB (including academy records and
                video clips), not only for the session. On shared computers, sign out and clear
                browser site data after use.
              </p>
            </div>
            <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-5 space-y-2 shadow-[4px_4px_0px_0px_rgba(13,43,82,1)]">
              <Database size={20} className="text-sky-600" />
              <h2 className="text-xs font-black uppercase tracking-wider text-[#0D2B52]">Export &amp; Delete</h2>
              <p className="text-xs text-slate-600 font-medium leading-relaxed">
                Export and self-service deletion are available in School Settings → Data &amp;
                Privacy, with the scope and limits explained below. Verify deletion, and contact
                us if anything remains.
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-[2rem] p-6 sm:p-10 space-y-6 text-[#333333] text-xs sm:text-sm leading-relaxed">
            <LegalSections sections={PRIVACY_SECTIONS} />
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={`mailto:${LEGAL_CONTACT_EMAIL}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0D2B52] text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-[#164077] transition-colors"
              >
                <Mail size={15} />
                <span>{LEGAL_CONTACT_EMAIL}</span>
              </a>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('school-admin')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#D4A017]/15 text-[#0D2B52] border border-[#D4A017] rounded-xl text-xs font-black uppercase tracking-wider hover:bg-[#D4A017]/25 transition-colors cursor-pointer"
                >
                  <span>Open School Data &amp; Privacy Portal</span>
                  <ArrowRight size={15} />
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-[2rem] p-6 sm:p-10 space-y-6 text-[#333333] text-xs sm:text-sm leading-relaxed">
          <LegalSections sections={TERMS_SECTIONS} />
          <a
            href={`mailto:${LEGAL_CONTACT_EMAIL}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0D2B52] text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-[#164077] transition-colors"
          >
            <Mail size={15} />
            <span>{LEGAL_CONTACT_EMAIL}</span>
          </a>
        </div>
      )}
    </div>
  );
};

export default PrivacyPolicyPage;
