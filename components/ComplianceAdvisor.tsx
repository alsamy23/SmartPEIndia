
import React, { useState, useRef } from 'react';
import { ShieldCheck, Search, Info, AlertCircle, FileText, Loader2 } from 'lucide-react';
import { BoardType } from '../types.ts';
import { getStateRegulationInsights } from '../services/geminiService.ts';
import { exportToPdf, exportToWord } from '../lib/exportUtils.ts';
import { toast } from '../services/toast.ts';
import { trackEvent } from '../services/analytics.ts';
import { PageEditorialGuide } from './seo/PageEditorialGuide.tsx';
import { PAGE_EDITORIAL_GUIDES } from './seo/pageGuidesData.ts';
import { DualActionButtons } from './SiteNavigation.tsx';
import { whatsappUrl } from '../utils/socialLinks.ts';

interface ComplianceAdvisorProps {
  onNavigate?: (tab: any) => void;
}

const ComplianceAdvisor: React.FC<ComplianceAdvisorProps> = ({ onNavigate }) => {
  const [state, setState] = useState('Maharashtra');
  const [board, setBoard] = useState<BoardType>(BoardType.STATE);
  const [loading, setLoading] = useState(false);
  const [insights, setInsights] = useState<string | null>(null);
  const [insightsSource, setInsightsSource] = useState<'ai' | 'template' | null>(null);
  const [insightsError, setInsightsError] = useState<string | null>(null);
  const reportRef = useRef<HTMLDivElement>(null);

  const handleDownloadManual = () => {
    if (insights && reportRef.current) {
      trackEvent('resource_downloaded', {
        resource_name: `${state} ${board} Compliance Guide`,
        resource_type: 'State Compliance',
        format: 'PDF'
      });
      exportToPdf(reportRef.current, `${state}_${board}_Compliance_Analysis`);
      toast.success('Downloading your compliance report PDF...');
      return;
    }

    const html = `
      <html>
        <head><meta charset="utf-8"><title>CBSE HPE &amp; NEP-2020 Reference Manual</title></head>
        <body style="font-family: Arial, sans-serif; padding: 32px; color: #0f172a; line-height: 1.6;">
          <h1>Health &amp; Physical Education (HPE) Compliance Quick Reference</h1>
          <p><strong>Selected State:</strong> ${state} | <strong>Education Board:</strong> ${board}</p>
          <hr />
          <h2>1. Daily PE &amp; Sports Time (Guidance)</h2>
          <ul>
            <li>The CBSE Mainstreaming HPE framework encourages regular daily PE time; many schools schedule 1 period (40–45 minutes) daily for Grades I–XII. Confirm current allocation in the latest CBSE circular and your school policy.</li>
            <li>Equitable strand distribution across Games/Sports, Health &amp; Fitness, SEWA, and Health &amp; Activity Card maintenance.</li>
          </ul>
          <h2>2. Assessment &amp; Health Card Maintenance</h2>
          <ul>
            <li>Maintain annual Health &amp; Activity Cards recording BMI, Khelo India fitness battery scores, and participation logs.</li>
            <li>Record formative &amp; summative assessments before annual board result submissions.</li>
          </ul>
          <h2>3. NEP 2020 Physical Literacy Alignment</h2>
          <ul>
            <li>Integrate yoga, indigenous games, inclusive Adapted PE modifications, and age-appropriate motor progression across Foundational, Preparatory, Middle, and Secondary stages.</li>
          </ul>
          <p style="margin-top:24px;color:#475569;font-size:12px;">Template guidance prepared by SmartPE India — not official CBSE or state advice. Verify with the latest board circular, your school policy, and your District Education Officer (DEO).</p>
        </body>
      </html>
    `;
    exportToWord(html, `${state}_${board}_HPE_Compliance_Guide.doc`);
    trackEvent('resource_downloaded', {
      resource_name: `${state} ${board} Compliance Guide`,
      resource_type: 'State Compliance',
      format: 'Word'
    });
    toast.success('HPE & NEP-2020 compliance reference guide downloaded!');
  };

  const handleAnalyze = async () => {
    setLoading(true);
    setInsightsError(null);
    try {
      const result = await getStateRegulationInsights(state, board);
      if (result.text && result.text.trim()) {
        setInsights(result.text);
        setInsightsSource(result.source);
      } else {
        setInsights(null);
        setInsightsSource(null);
        setInsightsError('No guidance could be generated right now. Please try again.');
      }
    } catch (e: any) {
      console.warn("Compliance guidance failed:", e?.message || e);
      setInsights(null);
      setInsightsSource(null);
      setInsightsError('Unable to load compliance guidance right now. Please try again, or ask us on WhatsApp.');
    }
    setLoading(false);
  };

  const states = ["Andhra Pradesh", "Delhi", "Gujarat", "Karnataka", "Kerala", "Maharashtra", "Punjab", "Tamil Nadu", "Uttar Pradesh", "West Bengal"];
  const navigateSafe = onNavigate || (() => {});

  return (
    <div className="space-y-8 pb-12">
      <header className="bg-[#0D2B52] text-white rounded-2xl p-6 sm:p-8 lg:p-10 border-2 border-[#D4A017] space-y-4">
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">
          SmartPE India · PLAN SMARTER. TEACH BETTER. · CBSE HPE &amp; NEP 2020 Compliance
        </p>
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black font-display tracking-tight text-white">
          CBSE HPE Strands 1-4 + SEWA Guide for Schools
        </h1>
        <p className="text-sm sm:text-base text-slate-200 max-w-3xl leading-relaxed">
          CBSE Mainstreaming Health and Physical Education guidance covering Strand 1 Games, Strand 2 Health &amp; Fitness, Strand 3 SEWA, and Strand 4 Health &amp; Activity Cards. Guidance only — not official CBSE advice; always verify with the latest CBSE circular and your school policy.
        </p>
        <DualActionButtons
          onNavigate={navigateSafe}
          primaryLabel="Explore HPE + SEWA Guide"
          primaryHref="#hpe-compliance-content"
          primaryTabId="compliance"
          className="pt-1"
        />
      </header>

      <div className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4 text-sm text-amber-900 font-medium" role="note">
        <strong>Disclaimer:</strong> This page and the Compliance Finder provide AI/template guidance only — not official CBSE or state advice, and not live verified data. Period allocation and record requirements can change; always verify with the latest CBSE/board circular and your school policy.
      </div>

      <div id="hpe-compliance-content" className="grid grid-cols-1 lg:grid-cols-3 gap-8 scroll-mt-24">
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
            <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center">
              <ShieldCheck className="mr-2 text-indigo-600" /> Compliance Finder
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Select State</label>
                <select 
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-slate-700"
                  value={state}
                  onChange={e => setState(e.target.value)}
                >
                  {states.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Education Board</label>
                <select 
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-slate-700"
                  value={board}
                  onChange={e => setBoard(e.target.value as BoardType)}
                >
                  {Object.values(BoardType).map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>

              <button 
                onClick={handleAnalyze}
                disabled={loading}
                className="w-full py-5 bg-indigo-600 text-white rounded-[1.5rem] font-black shadow-xl shadow-indigo-600/20 hover:bg-indigo-700 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {loading ? <Loader2 className="animate-spin" /> : <Search size={20} />}
                <span>{loading ? 'Checking Records...' : 'Get Compliance Info'}</span>
              </button>
            </div>
          </div>

          <div className="bg-orange-500 p-8 rounded-[2.5rem] text-white shadow-xl shadow-orange-500/20">
            <h4 className="font-black text-lg mb-2 uppercase tracking-tight">Need Manual?</h4>
            <p className="text-orange-100 text-sm mb-6 leading-relaxed">Download our HPE (Health and Physical Education) template guidance or your generated summary. Verify requirements with the latest board circular.</p>
            <button
              type="button"
              onClick={handleDownloadManual}
              className="flex items-center space-x-2 bg-white text-orange-600 font-black px-6 py-3 rounded-2xl text-xs hover:bg-orange-50 transition-colors uppercase"
            >
              <FileText size={16} />
              <span>{insights ? 'Download Report PDF' : 'Download HPE Guide'}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-2">
          {insightsError && !loading ? (
            <div className="bg-white border-2 border-red-100 rounded-[2.5rem] h-full min-h-[400px] flex flex-col items-center justify-center p-12 text-center">
              <AlertCircle size={48} className="text-red-400 mb-6" />
              <h3 className="text-2xl font-black text-slate-800 mb-4 tracking-tight">Guidance unavailable</h3>
              <p className="text-slate-500 max-w-sm font-medium leading-relaxed mb-8">{insightsError}</p>
              <div className="flex flex-wrap gap-3 justify-center">
                <button type="button" onClick={handleAnalyze} className="bg-indigo-600 text-white font-black px-6 py-3 rounded-2xl text-xs uppercase hover:bg-indigo-700">Try again</button>
                <a href={whatsappUrl('Hello SmartPE India, I need help with CBSE HPE compliance guidance.')} target="_blank" rel="noopener noreferrer" className="bg-emerald-600 text-white font-black px-6 py-3 rounded-2xl text-xs uppercase hover:bg-emerald-700">Ask on WhatsApp</a>
              </div>
            </div>
          ) : !insights && !loading ? (
            <div className="bg-white border-4 border-dashed border-slate-100 rounded-[2.5rem] h-full min-h-[500px] flex flex-col items-center justify-center p-12 text-center">
              <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mb-8 border border-slate-100 shadow-sm">
                <ShieldCheck size={48} className="text-slate-200" />
              </div>
              <h3 className="text-2xl font-black text-slate-800 mb-4 tracking-tight">Regulatory Analysis Hub</h3>
              <p className="text-slate-400 max-w-sm font-medium leading-relaxed">
                Select your State and Board to get AI/template guidance on marks weightage, suggested PE hours, and curriculum frameworks. Guidance only — verify with the latest board circular and your school policy.
              </p>
            </div>
          ) : loading ? (
            <div className="bg-white rounded-[2.5rem] h-full min-h-[500px] flex flex-col items-center justify-center p-12">
              <Loader2 className="w-16 h-16 text-indigo-600 animate-spin mb-6" />
              <h3 className="text-xl font-bold text-slate-800 mb-2">Preparing Guidance</h3>
              <p className="text-slate-400 font-medium">Preparing AI/template guidance for your state and board...</p>
            </div>
          ) : (
            <div ref={reportRef} className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-slate-100 h-full animate-in fade-in zoom-in-95 duration-500 overflow-y-auto">
              <div className="flex items-center space-x-3 mb-8 pb-6 border-b border-slate-50">
                <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600">
                  <Info size={24} />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-800">{state} {board} Insights</h3>
                  <p className="text-amber-600 font-black text-[10px] uppercase tracking-widest flex items-center">
                    <AlertCircle size={12} className="mr-1" /> {insightsSource === 'template' ? 'Template guidance — not live or official data' : 'AI guidance — verify with latest CBSE circular'}
                  </p>
                </div>
              </div>

              <div className="prose prose-indigo max-w-none text-slate-600 font-medium leading-loose space-y-6">
                {insights?.split('\n').map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>

              <div className="mt-12 bg-indigo-900 rounded-[2rem] p-8 text-white relative overflow-hidden">
                <div className="flex items-start space-x-4 relative z-10">
                  <AlertCircle size={32} className="text-orange-400 flex-shrink-0" />
                  <div>
                    <h4 className="font-black text-lg mb-1 uppercase tracking-tight">Disclaimer</h4>
                    <p className="text-indigo-200 text-sm leading-relaxed">
                      This is AI/template guidance based on general frameworks — not official CBSE or state advice, and not live verified data. Always verify with the latest board circular, your school policy, school administration, or local District Education Officer (DEO).
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <PageEditorialGuide
        guide={PAGE_EDITORIAL_GUIDES.compliance}
        onNavigate={navigateSafe}
        showHeroHeader={false}
      />
    </div>
  );
};

export default ComplianceAdvisor;
