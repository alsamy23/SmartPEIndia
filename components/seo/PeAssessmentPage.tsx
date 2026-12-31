import React, { useEffect } from 'react';
import {
  ClipboardCheck,
  FileText,
  Activity,
  Award,
  ChevronRight,
  BarChart2,
  Users
} from 'lucide-react';
import { trackEvent } from '../../services/analytics.ts';
import { DualActionButtons } from '../SiteNavigation.tsx';
import { PageEditorialGuide } from './PageEditorialGuide.tsx';
import { PAGE_EDITORIAL_GUIDES } from './pageGuidesData.ts';

interface PeAssessmentPageProps {
  onNavigate: (tab: any) => void;
  onOpenAuth?: () => void;
}

export const PeAssessmentPage: React.FC<PeAssessmentPageProps> = ({
  onNavigate
}) => {
  useEffect(() => {
    window.scrollTo(0, 0);

    const handleScroll = () => {
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return;
      const scrolledRatio = scrollY / docHeight;
      if (scrolledRatio >= 0.5 && !sessionStorage.getItem('scrolled_pe_assess_50')) {
        sessionStorage.setItem('scrolled_pe_assess_50', 'true');
        trackEvent('scroll_50', {
          page_location: '/physical-education-assessment',
          page_title: 'Physical Education Assessment & Report Cards | SmartPE India'
        });
      }
      if (scrolledRatio >= 0.9 && !sessionStorage.getItem('scrolled_pe_assess_90')) {
        sessionStorage.setItem('scrolled_pe_assess_90', 'true');
        trackEvent('scroll_90', {
          page_location: '/physical-education-assessment',
          page_title: 'Physical Education Assessment & Report Cards | SmartPE India'
        });
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const guide = PAGE_EDITORIAL_GUIDES['physical-education-assessment'];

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
        <span className="text-[#0D2B52] font-bold">Physical Education Assessment &amp; Report Cards</span>
      </nav>

      {/* Navy & Gold Hero Section */}
      <header className="bg-[#0D2B52] text-white rounded-2xl p-6 sm:p-8 lg:p-10 border-2 border-[#D4A017] space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 border border-[#D4A017]/50 rounded-full">
          <ClipboardCheck size={14} className="text-[#D4A017]" />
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
          primaryLabel="Open Practical Assessment"
          primaryHref="/cbse-class-12-pe-practical"
          primaryTabId="cbse-class-12-pe-practical"
          className="pt-1"
        />
      </header>

      {/* Assessment Modules Grid */}
      <section className="space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D2B52]/70">
            ASSESSMENT CAPABILITIES
          </p>
          <h2 className="text-xl sm:text-2xl font-black text-[#0D2B52] font-display">
            Comprehensive CBSE PE Assessment in SmartPE India
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              icon: Activity,
              title: 'Student Fitness Assessment',
              desc: 'Record BMI, 600m aerobic endurance, 50m dash speed, Sit & Reach flexibility, and Partial Curl-Ups with automatic percentiles.'
            },
            {
              icon: ClipboardCheck,
              title: 'Class 11–12 Practical Assessment',
              desc: 'Digital scoring registers for CBSE 30-mark practical exams covering fitness, yoga, game proficiency, record file, and viva.'
            },
            {
              icon: Award,
              title: 'Sports Skill Rubrics',
              desc: 'Graded skill checklists for athletics, football, basketball, cricket, badminton, and yoga to evaluate technique objectively.'
            },
            {
              icon: Users,
              title: 'Cumulative Student Records',
              desc: 'Maintain longitudinal physical education records across Baseline, Term 1, and Term 2 comparison milestones.'
            },
            {
              icon: FileText,
              title: 'Printable Fitness Reports',
              desc: 'Generate individual student report cards with percentile ratings, teacher remarks, and parent wellness guidance.'
            },
            {
              icon: BarChart2,
              title: 'PE Department Reporting',
              desc: 'Instant class-wise wellness summaries and inspection packs for HODs and school Principals across CBSE schools.'
            }
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#0D2B52] text-[#D4A017] flex items-center justify-center">
                  <Icon size={20} />
                </div>
                <h3 className="text-base font-black text-[#0D2B52] font-display">{card.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <PageEditorialGuide guide={guide} onNavigate={onNavigate} showHeroHeader={false} />
    </div>
  );
};

export default PeAssessmentPage;
