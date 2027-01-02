import React from 'react';
import { Download } from 'lucide-react';

/**
 * Sample-page gallery for the CBSE Class 12 PE practical file.
 * These are layout references showing how each section should look —
 * students write their own readings, asanas and game in their own words.
 */
const SamplePage: React.FC<{ title: string; caption: string; children: React.ReactNode }> = ({
  title,
  caption,
  children
}) => (
  <figure className="bg-white border border-slate-300 rounded-xl overflow-hidden shadow-sm">
    <div className="aspect-[3/4] bg-[#FFFDF5] p-4 sm:p-5 relative">
      <div className="absolute left-0 top-0 bottom-0 w-6 border-r border-rose-200 bg-rose-50/50" aria-hidden="true" />
      <div className="pl-5 space-y-2.5 text-[#0D2B52]">
        <p className="text-center text-[11px] sm:text-xs font-black uppercase tracking-wide underline decoration-[#D4A017] decoration-2 underline-offset-4">
          {title}
        </p>
        {children}
      </div>
      <span className="absolute bottom-2 right-3 text-[9px] font-bold uppercase tracking-wider text-slate-400">
        Sample layout
      </span>
    </div>
    <figcaption className="p-3 text-xs sm:text-sm text-slate-700 leading-relaxed border-t border-slate-200">
      {caption}
    </figcaption>
  </figure>
);

const Line: React.FC<{ w?: string }> = ({ w = 'w-full' }) => (
  <div className={`h-1.5 rounded bg-slate-300/80 ${w}`} aria-hidden="true" />
);

export const PracticalFileSampleGallery: React.FC = () => (
  <section
    aria-label="CBSE Class 12 PE practical file sample pages"
    className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-4 shadow-sm"
  >
    <div className="space-y-1.5">
      <h2 className="text-lg sm:text-xl font-black text-[#0D2B52] font-display">
        How the Practical File Should Look — Sample Pages
      </h2>
      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
        Reference layout only: copy the structure, then write your own readings, asanas and game in
        your own words. Examiners ask viva questions from your file, so a self-written file scores
        better than a copied one.
      </p>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      <SamplePage
        title="Index"
        caption="Cover, certificate, acknowledgement, then index: S. No., practical name, page number, date and teacher sign. Fill page numbers last."
      >
        <div className="text-[10px] sm:text-[11px] font-semibold space-y-2 pt-1">
          <p>1. Practical 1 — Fitness Tests … Pg __</p>
          <p>2. Practical 2 — Yoga … Pg __</p>
          <p>3. Practical 3 — My Game … Pg __</p>
          <Line w="w-4/5" />
          <Line w="w-3/5" />
          <p className="pt-2 text-slate-500">Date: ______ &nbsp; Teacher Sign: ______</p>
        </div>
      </SamplePage>

      <SamplePage
        title="Practical 1 · Fitness"
        caption="One test per spread: aim, equipment, procedure, labelled diagram, your observation table with units, result."
      >
        <div className="text-[10px] sm:text-[11px] font-semibold space-y-1.5 pt-1">
          <p>Aim: To measure speed (50m dash)</p>
          <p>Equipment: stopwatch, cones, track</p>
          <Line />
          <Line w="w-5/6" />
          <div className="border border-slate-300 rounded p-1.5 grid grid-cols-3 gap-1 text-center">
            <span className="font-black">Trial</span>
            <span className="font-black">Time</span>
            <span className="font-black">Unit</span>
            <span>1</span>
            <span>__</span>
            <span>sec</span>
          </div>
          <p>Result: ______</p>
        </div>
      </SamplePage>

      <SamplePage
        title="Practical 2 · Yoga"
        caption="One asana per page: name, lifestyle disease, step-by-step procedure, benefits, contraindications, labelled diagram."
      >
        <div className="text-[10px] sm:text-[11px] font-semibold space-y-1.5 pt-1">
          <p>Asana: __________</p>
          <p>For: Diabetes / Obesity / Asthma</p>
          <div className="flex justify-center py-1" aria-hidden="true">
            <svg width="72" height="52" viewBox="0 0 72 52" role="img" aria-label="Sample labelled asana diagram placeholder">
              <circle cx="36" cy="8" r="5" fill="none" stroke="#0D2B52" strokeWidth="2" />
              <path d="M36 13 L36 32 M36 20 L20 28 M36 20 L52 28 M36 32 L24 46 M36 32 L48 46" stroke="#0D2B52" strokeWidth="2" fill="none" strokeLinecap="round" />
              <circle cx="36" cy="8" r="9" fill="none" stroke="#D4A017" strokeWidth="1" strokeDasharray="3 3" />
            </svg>
          </div>
          <p>Procedure: 1… 2… 3…</p>
          <p>Benefits: ______</p>
          <p>Contraindications: ______</p>
        </div>
      </SamplePage>

      <SamplePage
        title="Practical 3 · My Game"
        caption="Your one IOA game: history, labelled court/field diagram with dimensions, equipment, rules, fouls, fundamental skills."
      >
        <div className="text-[10px] sm:text-[11px] font-semibold space-y-1.5 pt-1">
          <div className="border-2 border-emerald-700 rounded p-1" aria-hidden="true">
            <svg viewBox="0 0 120 64" className="w-full" role="img" aria-label="Sample labelled court diagram">
              <rect x="4" y="4" width="112" height="56" fill="#ECFDF5" stroke="#047857" strokeWidth="2" />
              <line x1="60" y1="4" x2="60" y2="60" stroke="#047857" strokeWidth="1.5" />
              <circle cx="60" cy="32" r="10" fill="none" stroke="#047857" strokeWidth="1.5" />
              <rect x="4" y="18" width="18" height="28" fill="none" stroke="#047857" strokeWidth="1.5" />
              <rect x="98" y="18" width="18" height="28" fill="none" stroke="#047857" strokeWidth="1.5" />
              <text x="60" y="12" textAnchor="middle" fontSize="7" fill="#0D2B52" fontWeight="bold">Length × Width</text>
            </svg>
          </div>
          <p>Dimensions: ______ m × ______ m</p>
          <p>Rules &amp; fouls: ______</p>
          <p>Skills: ______</p>
        </div>
      </SamplePage>
    </div>

    <a
      href="/downloads/smartpe-class12-pe-record-file-sample.pdf"
      download
      className="min-h-[44px] px-4 py-2.5 bg-[#0D2B52] hover:bg-[#123a6b] text-white font-extrabold text-sm rounded-xl inline-flex items-center gap-2 transition-colors"
    >
      <Download size={16} />
      <span>Download Complete Sample Practical File (PDF)</span>
    </a>
    <p className="text-[11px] sm:text-xs text-slate-500">
      Free sample format for Subject Code 048. Confirm the current-year CBSE practical guidelines and
      your school / external examiner instructions before submission.
    </p>
  </section>
);

export default PracticalFileSampleGallery;
