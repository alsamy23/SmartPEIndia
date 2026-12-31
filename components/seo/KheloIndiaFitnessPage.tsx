import React, { useEffect } from 'react';
import {
  Activity,
  CheckCircle2,
  FileText,
  ChevronRight,
  BarChart3,
  Zap
} from 'lucide-react';
import { trackEvent } from '../../services/analytics.ts';
import { DualActionButtons } from '../SiteNavigation.tsx';
import { PageEditorialGuide } from './PageEditorialGuide.tsx';
import { PAGE_EDITORIAL_GUIDES } from './pageGuidesData.ts';

interface KheloIndiaFitnessPageProps {
  onNavigate: (tab: any) => void;
  onOpenAuth?: () => void;
}

export const KheloIndiaFitnessPage: React.FC<KheloIndiaFitnessPageProps> = ({
  onNavigate
}) => {
  useEffect(() => {
    window.scrollTo(0, 0);

    const handleScroll = () => {
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return;
      const scrolledRatio = scrollY / docHeight;
      if (scrolledRatio >= 0.5 && !sessionStorage.getItem('scrolled_khelo_50')) {
        sessionStorage.setItem('scrolled_khelo_50', 'true');
        trackEvent('scroll_50', {
          page_location: '/khelo-india-fitness-assessment',
          page_title: 'Khelo India Fitness Assessment Battery Portal | SmartPE India'
        });
      }
      if (scrolledRatio >= 0.9 && !sessionStorage.getItem('scrolled_khelo_90')) {
        sessionStorage.setItem('scrolled_khelo_90', 'true');
        trackEvent('scroll_90', {
          page_location: '/khelo-india-fitness-assessment',
          page_title: 'Khelo India Fitness Assessment Battery Portal | SmartPE India'
        });
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const guide = PAGE_EDITORIAL_GUIDES['khelo-india-fitness-assessment'];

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
        <span className="text-[#0D2B52] font-bold">Khelo India Fitness Assessment</span>
      </nav>

      {/* Navy & Gold Hero Section */}
      <header className="bg-[#0D2B52] text-white rounded-2xl p-6 sm:p-8 lg:p-10 border-2 border-[#D4A017] space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 border border-[#D4A017]/50 rounded-full">
          <Activity size={14} className="text-[#D4A017]" />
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

        <DualActionButtons
          onNavigate={onNavigate}
          primaryLabel="Calculate Fitness Percentiles"
          primaryHref="/khelo-india-fitness-test-calculator"
          primaryTabId="khelo-india-fitness-test-calculator"
          className="pt-1"
        />
      </header>

      {/* Battery Protocols */}
      <section className="space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D2B52]/70">
            BATTERY TEST PROTOCOLS
          </p>
          <h2 className="text-xl sm:text-2xl font-black text-[#0D2B52] font-display">
            Record, Organize and Report Student Fitness Data with SmartPE India
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <span className="px-3 py-1 bg-[#0D2B52] text-[#D4A017] rounded-lg font-black text-xs uppercase">Class 1 to 3</span>
              <span className="text-xs font-bold text-slate-500">Age 5–8 Years</span>
            </div>
            <h3 className="text-lg font-black text-[#0D2B52] font-display">Foundation Fitness Battery</h3>
            <ul className="space-y-2.5 text-xs text-slate-700">
              <li className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-[#0D2B52] shrink-0 mt-0.5" />
                <span><strong>Body Composition (BMI):</strong> Height (cm) and Weight (kg) measurement with age-gender norm benchmarking.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-[#0D2B52] shrink-0 mt-0.5" />
                <span><strong>Flamingo Balance Test:</strong> Static balance on preferred foot to evaluate posture and stability.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-[#0D2B52] shrink-0 mt-0.5" />
                <span><strong>Plate Tapping Test:</strong> Speed and limb coordination assessment over 25 cycles.</span>
              </li>
            </ul>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <span className="px-3 py-1 bg-[#0D2B52] text-[#D4A017] rounded-lg font-black text-xs uppercase">Class 4 to 12</span>
              <span className="text-xs font-bold text-slate-500">Age 9–18+ Years</span>
            </div>
            <h3 className="text-lg font-black text-[#0D2B52] font-display">Comprehensive Fitness Battery</h3>
            <ul className="space-y-2.5 text-xs text-slate-700">
              <li className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-[#0D2B52] shrink-0 mt-0.5" />
                <span><strong>50m Dash (Standing Start):</strong> Measures sprint speed and acceleration power.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-[#0D2B52] shrink-0 mt-0.5" />
                <span><strong>600m Run / Walk:</strong> Assesses aerobic cardiorespiratory endurance.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-[#0D2B52] shrink-0 mt-0.5" />
                <span><strong>Sit &amp; Reach Test:</strong> Measures hamstring and lower back flexibility.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-[#0D2B52] shrink-0 mt-0.5" />
                <span><strong>Partial Curl-Ups &amp; Push-Ups:</strong> Core abdominal and upper-body muscular endurance.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Key Advantages */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">EFFICIENCY &amp; REPORTING</p>
          <h2 className="text-xl sm:text-2xl font-black text-[#0D2B52] font-display">
            Why Indian Schools Choose SmartPE India for Fitness Tracking
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <div className="w-9 h-9 rounded-xl bg-[#0D2B52] text-[#D4A017] flex items-center justify-center font-bold">
              <Zap size={18} />
            </div>
            <h3 className="text-sm font-black text-[#0D2B52]">Instant Rating Calculation</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Automatic scoring, percentile assignment, and rating bands aligned with standard Indian youth fitness norms.
            </p>
          </div>

          <div className="p-5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <div className="w-9 h-9 rounded-xl bg-[#0D2B52] text-[#D4A017] flex items-center justify-center font-bold">
              <FileText size={18} />
            </div>
            <h3 className="text-sm font-black text-[#0D2B52]">Print-Ready Report Cards</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Generate student fitness report cards complete with percentile ratings, level badges, and educator recommendations.
            </p>
          </div>

          <div className="p-5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <div className="w-9 h-9 rounded-xl bg-[#0D2B52] text-[#D4A017] flex items-center justify-center font-bold">
              <BarChart3 size={18} />
            </div>
            <h3 className="text-sm font-black text-[#0D2B52]">School-Wide Analytics</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Class-by-class fitness summaries helping coordinators and Principals monitor student participation across grades.
            </p>
          </div>
        </div>
      </section>

      <PageEditorialGuide guide={guide} onNavigate={onNavigate} showHeroHeader={false} />
    </div>
  );
};

export default KheloIndiaFitnessPage;
