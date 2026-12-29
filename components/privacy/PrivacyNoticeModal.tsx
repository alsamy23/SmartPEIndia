import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  FileText,
  X,
  Printer,
  Scale
} from 'lucide-react';
import {
  LEGAL_CONTACT_EMAIL,
  LEGAL_LAST_UPDATED,
  PRIVACY_HIGHLIGHTS,
  PRIVACY_SECTIONS,
  TERMS_HIGHLIGHTS,
  TERMS_SECTIONS,
  type LegalSection,
} from '../../utils/legalCopy.ts';

const LegalSections: React.FC<{ sections: LegalSection[] }> = ({ sections }) => (
  <>
    {sections.map((section) => (
      <section key={section.heading} className="space-y-2">
        <h3 className="text-sm font-black uppercase tracking-tight text-slate-900">{section.heading}</h3>
        {section.paragraphs?.map((paragraph) => (
          <p key={paragraph.slice(0, 60)}>{paragraph}</p>
        ))}
        {section.bullets && (
          <ul className="list-disc list-outside pl-5 space-y-1.5 text-slate-600 text-xs">
            {section.bullets.map((bullet) => (
              <li key={bullet.slice(0, 60)}>{bullet}</li>
            ))}
          </ul>
        )}
      </section>
    ))}
  </>
);

interface PrivacyNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'privacy' | 'terms';
}

export const PrivacyNoticeModal: React.FC<PrivacyNoticeModalProps> = ({
  isOpen,
  onClose,
  defaultTab = 'privacy'
}) => {
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms'>(defaultTab);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-[2.5rem] border-4 border-slate-900 max-w-4xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh] my-auto">
        {/* Modal Header */}
        <div className="p-6 sm:p-8 bg-[#0D2B52] text-white flex items-center justify-between border-b-4 border-[#0D2B52]">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#D4A017]/20 border-2 border-[#D4A017] flex items-center justify-center text-[#F5D061]">
              <Scale size={28} />
            </div>
            <div>
              <span className="px-2.5 py-0.5 bg-[#D4A017]/20 text-[#F5D061] border border-[#D4A017]/50 rounded text-[9px] font-black uppercase tracking-widest">
                Educational PE Platform Compliance
              </span>
              <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white mt-1">
                Terms of Service &amp; Privacy Notice
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold"
              title="Print Policy"
            >
              <Printer size={16} />
              <span className="hidden sm:inline">Print</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b-2 border-slate-200 bg-slate-100 px-6 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`px-6 py-3 text-xs font-black uppercase tracking-wider border-b-2 -mb-[2px] transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === 'privacy'
                ? 'border-[#0D2B52] text-[#0D2B52] bg-white rounded-t-xl'
                : 'border-transparent text-slate-500 hover:text-[#0D2B52]'
            }`}
          >
            <ShieldCheck size={16} />
            <span>Privacy Notice</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('terms')}
            className={`px-6 py-3 text-xs font-black uppercase tracking-wider border-b-2 -mb-[2px] transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === 'terms'
                ? 'border-[#0D2B52] text-[#0D2B52] bg-white rounded-t-xl'
                : 'border-transparent text-slate-500 hover:text-[#0D2B52]'
            }`}
          >
            <FileText size={16} />
            <span>Terms of Service</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-slate-700 text-xs sm:text-sm leading-relaxed font-medium bg-slate-50">
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="p-4 bg-indigo-50 border-2 border-indigo-200 rounded-2xl space-y-2">
              <div className="font-black text-indigo-950 text-sm uppercase tracking-wide flex items-center gap-2">
                <ShieldCheck size={18} className="text-indigo-600" />
                {activeTab === 'privacy' ? 'Key Privacy Highlights (India DPDP Principles)' : 'Key Terms Highlights'}
              </div>
              <ul className="list-disc list-outside pl-5 text-xs text-indigo-900/90 space-y-1 font-semibold">
                {(activeTab === 'privacy' ? PRIVACY_HIGHLIGHTS : TERMS_HIGHLIGHTS).map((highlight) => (
                  <li key={highlight.slice(0, 60)}>{highlight}</li>
                ))}
              </ul>
              <p className="text-[11px] text-indigo-900/80 font-semibold">
                Last updated: {LEGAL_LAST_UPDATED}. The full text below is the same as{' '}
                <a href={activeTab === 'privacy' ? '/privacy' : '/terms'} className="underline font-bold">
                  {activeTab === 'privacy' ? '/privacy' : '/terms'}
                </a>
                . Privacy &amp; grievance contact:{' '}
                <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="underline font-bold">
                  {LEGAL_CONTACT_EMAIL}
                </a>
                .
              </p>
            </div>
            <LegalSections sections={activeTab === 'privacy' ? PRIVACY_SECTIONS : TERMS_SECTIONS} />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-6 bg-white border-t-2 border-slate-900 flex items-center justify-between">
          <div className="text-xs text-slate-500 font-medium">
            SmartPE India • Data Privacy & Compliance
          </div>
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
          >
            I Understand
          </button>
        </div>
      </div>
    </div>
  );
};
