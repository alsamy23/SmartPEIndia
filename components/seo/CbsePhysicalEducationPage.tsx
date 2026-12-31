import React, { useEffect } from 'react';
import {
  GraduationCap,
  ClipboardCheck,
  FileText,
  Activity,
  ChevronRight,
  BookOpen
} from 'lucide-react';
import { trackEvent } from '../../services/analytics.ts';
import { DualActionButtons } from '../SiteNavigation.tsx';
import { PageEditorialGuide } from './PageEditorialGuide.tsx';
import { PAGE_EDITORIAL_GUIDES } from './pageGuidesData.ts';

interface CbsePhysicalEducationPageProps {
  onNavigate: (tab: any) => void;
  onOpenAuth?: () => void;
}

export const CbsePhysicalEducationPage: React.FC<CbsePhysicalEducationPageProps> = ({
  onNavigate
}) => {
  useEffect(() => {
    window.scrollTo(0, 0);

    const handleScroll = () => {
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return;
      const scrolledRatio = scrollY / docHeight;
      if (scrolledRatio >= 0.5 && !sessionStorage.getItem('scrolled_cbse_50')) {
        sessionStorage.setItem('scrolled_cbse_50', 'true');
        trackEvent('scroll_50', {
          page_location: '/cbse-physical-education',
          page_title: 'CBSE Physical Education Department Platform | SmartPE India'
        });
      }
      if (scrolledRatio >= 0.9 && !sessionStorage.getItem('scrolled_cbse_90')) {
        sessionStorage.setItem('scrolled_cbse_90', 'true');
        trackEvent('scroll_90', {
          page_location: '/cbse-physical-education',
          page_title: 'CBSE Physical Education Department Platform | SmartPE India'
        });
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const guide = PAGE_EDITORIAL_GUIDES['cbse-physical-education'];

  return (
    <div className="space-y-10 pb-12 text-slate-800">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="text-xs font-semibold text-slate-500 flex items-center gap-2">
        <a
          href="/"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            onNavigate('dashboard');
          }}
          className="hover:text-[#0D2B52] transition-colors flex items-center gap-1 font-bold"
        >
          Home
        </a>
        <ChevronRight size={14} />
        <span className="text-[#0D2B52] font-bold">CBSE Physical Education Department Platform</span>
      </nav>

      {/* Navy & Gold Hero Section */}
      <header className="bg-[#0D2B52] text-white rounded-2xl p-6 sm:p-8 lg:p-10 border-2 border-[#D4A017] space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 border border-[#D4A017]/50 rounded-full">
          <GraduationCap size={14} className="text-[#D4A017]" />
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#D4A017]">
            SMART PE INDIA · Plan Smarter. Teach Better.
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black font-display tracking-tight text-white">
          {guide.h1}
        </h1>

        <p className="text-sm sm:text-base text-slate-200 max-w-3xl leading-relaxed font-medium">
          {guide.subtitle}
        </p>

        <DualActionButtons onNavigate={onNavigate} className="pt-1" />
      </header>

      {/* Core Workflow Pillars */}
      <section className="space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D2B52]/70">
            CURRICULUM ALIGNMENT
          </p>
          <h2 className="text-xl sm:text-2xl font-black text-[#0D2B52] font-display">
            Complete CBSE Physical Education Department Workflow
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <a
            href="/cbse-pe-lesson-planner"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              onNavigate('cbse-pe-lesson-planner');
            }}
            className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-[#0D2B52] transition-colors space-y-3 block"
          >
            <div className="w-10 h-10 rounded-xl bg-[#0D2B52] text-[#D4A017] flex items-center justify-center">
              <BookOpen size={20} />
            </div>
            <h3 className="text-base font-black text-[#0D2B52] font-display">CBSE PE Lesson Planning</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Generate daily and weekly PE lesson plans mapped to Strands 1 to 4 with warm-ups, safety protocols, and drills.
            </p>
          </a>

          <a
            href="/cbse-class-12-pe-practical"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              onNavigate('cbse-class-12-pe-practical');
            }}
            className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-[#0D2B52] transition-colors space-y-3 block"
          >
            <div className="w-10 h-10 rounded-xl bg-[#0D2B52] text-[#D4A017] flex items-center justify-center">
              <ClipboardCheck size={20} />
            </div>
            <h3 className="text-base font-black text-[#0D2B52] font-display">Practical Assessment (30 Marks)</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Digital award sheets and rubric calculators for Class 11 and Class 12 CBSE Board practical examinations.
            </p>
          </a>

          <a
            href="/khelo-india-fitness-test-calculator"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              onNavigate('khelo-india-fitness-test-calculator');
            }}
            className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-[#0D2B52] transition-colors space-y-3 block"
          >
            <div className="w-10 h-10 rounded-xl bg-[#0D2B52] text-[#D4A017] flex items-center justify-center">
              <Activity size={20} />
            </div>
            <h3 className="text-base font-black text-[#0D2B52] font-display">Khelo India Fitness Records</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Maintain student health cards, BMI metrics, sprint speed, flexibility, and SAI norms compliant fitness records.
            </p>
          </a>

          <a
            href="/principal-dashboard"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('principal-dashboard');
            }}
            className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-[#0D2B52] transition-colors space-y-3 block"
          >
            <div className="w-10 h-10 rounded-xl bg-[#0D2B52] text-[#D4A017] flex items-center justify-center">
              <FileText size={20} />
            </div>
            <h3 className="text-base font-black text-[#0D2B52] font-display">Principal Inspection Reports</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Inspection-ready sports summaries for Principals, SEWA logs, parent letters, and substitute teacher coverage.
            </p>
          </a>
        </div>
      </section>

      {/* CBSE Strands Breakdown */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">
            CBSE CURRICULUM ARCHITECTURE
          </p>
          <h2 className="text-xl sm:text-2xl font-black text-[#0D2B52] font-display">
            Built Around CBSE Health &amp; Physical Education Strands 1 to 4
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-3">
            <span className="w-7 h-7 rounded-lg bg-[#0D2B52] text-[#D4A017] flex items-center justify-center text-xs font-black shrink-0">1</span>
            <div>
              <h3 className="text-sm font-black text-[#0D2B52]">Strand 1: Athletics, Games &amp; Sports</h3>
              <p className="text-xs text-slate-600 mt-1">Individual athletics, major team sports (football, basketball, cricket, volleyball), and movement progressions.</p>
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-3">
            <span className="w-7 h-7 rounded-lg bg-[#0D2B52] text-[#D4A017] flex items-center justify-center text-xs font-black shrink-0">2</span>
            <div>
              <h3 className="text-sm font-black text-[#0D2B52]">Strand 2: Health, Fitness &amp; Yoga</h3>
              <p className="text-xs text-slate-600 mt-1">Yoga asanas, pranayama, posture correction, nutritional hygiene, and cardiorespiratory endurance development.</p>
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-3">
            <span className="w-7 h-7 rounded-lg bg-[#0D2B52] text-[#D4A017] flex items-center justify-center text-xs font-black shrink-0">3</span>
            <div>
              <h3 className="text-sm font-black text-[#0D2B52]">Strand 3: SEWA (Social Empowerment)</h3>
              <p className="text-xs text-slate-600 mt-1">Student sports leadership, community physical activity drives, peer first-aid responders, and fair-play tournaments.</p>
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-3">
            <span className="w-7 h-7 rounded-lg bg-[#0D2B52] text-[#D4A017] flex items-center justify-center text-xs font-black shrink-0">4</span>
            <div>
              <h3 className="text-sm font-black text-[#0D2B52]">Strand 4: Health and Activity Card</h3>
              <p className="text-xs text-slate-600 mt-1">Continuous diagnostic health cards, baseline and term assessments, and comprehensive student report cards.</p>
            </div>
          </div>
        </div>
      </section>

      <PageEditorialGuide guide={guide} onNavigate={onNavigate} showHeroHeader={false} />
    </div>
  );
};

export default CbsePhysicalEducationPage;
