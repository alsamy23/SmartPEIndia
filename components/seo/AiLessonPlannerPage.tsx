import React, { useEffect } from 'react';
import { Sparkles, ChevronRight } from 'lucide-react';
import { trackEvent } from '../../services/analytics.ts';
import { DualActionButtons } from '../SiteNavigation.tsx';
import { PageEditorialGuide } from './PageEditorialGuide.tsx';
import { PAGE_EDITORIAL_GUIDES } from './pageGuidesData.ts';

interface AiLessonPlannerPageProps {
  onNavigate: (tab: any) => void;
  onOpenAuth?: () => void;
}

export const AiLessonPlannerPage: React.FC<AiLessonPlannerPageProps> = ({
  onNavigate
}) => {
  useEffect(() => {
    window.scrollTo(0, 0);

    const handleScroll = () => {
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return;
      const scrolledRatio = scrollY / docHeight;
      if (scrolledRatio >= 0.5 && !sessionStorage.getItem('scrolled_planner_50')) {
        sessionStorage.setItem('scrolled_planner_50', 'true');
        trackEvent('scroll_50', {
          page_location: '/ai-pe-lesson-planner',
          page_title: 'CBSE PE Lesson Planner for Class 6 to 12 | SmartPE India'
        });
      }
      if (scrolledRatio >= 0.9 && !sessionStorage.getItem('scrolled_planner_90')) {
        sessionStorage.setItem('scrolled_planner_90', 'true');
        trackEvent('scroll_90', {
          page_location: '/ai-pe-lesson-planner',
          page_title: 'CBSE PE Lesson Planner for Class 6 to 12 | SmartPE India'
        });
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const guide = PAGE_EDITORIAL_GUIDES['ai-pe-lesson-planner'];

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
        <span className="text-[#0D2B52] font-bold">CBSE PE Lesson Planner for Class 6 to 12</span>
      </nav>

      {/* Navy & Gold Hero Section */}
      <header className="bg-[#0D2B52] text-white rounded-2xl p-6 sm:p-8 lg:p-10 border-2 border-[#D4A017] space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 border border-[#D4A017]/50 rounded-full">
          <Sparkles size={14} className="text-[#D4A017]" />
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

      {/* Structured Lesson Architecture */}
      <section className="space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D2B52]/70">
            LESSON PLAN STRUCTURE
          </p>
          <h2 className="text-xl sm:text-2xl font-black text-[#0D2B52] font-display">
            What Every SmartPE India Lesson Plan Includes
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { num: '1', title: 'Dynamic Warm-Up', desc: '5–10 minute pulse-raisers, joint mobility routines, and sport-specific movement drills to prevent injuries.' },
            { num: '2', title: 'Progressive Skill Drills', desc: 'Step-by-step mechanics, teaching cues, batch spacing, and difficulty progressions for large Indian classes.' },
            { num: '3', title: 'Small-Sided Lead-Up Game', desc: 'Modified game formats so 40+ students remain active and practice decision-making during the period.' },
            { num: '4', title: 'Cool-Down & Static Stretches', desc: 'Heart-rate recovery exercises and muscle stretches paired with a 2-minute reflection debrief.' },
            { num: '5', title: 'Safety & Ground Precautions', desc: 'Surface checks, spacing rules, hydration breaks, and weather-appropriate ground modifications.' },
            { num: '6', title: 'Assessment Rubric & Outcomes', desc: 'Observable skill criteria and CBSE Strands 1 to 4 alignment ready for school registers.' }
          ].map((item) => (
            <div key={item.num} className="bg-white p-6 rounded-2xl border border-slate-200 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-[#0D2B52] text-[#D4A017] flex items-center justify-center font-black text-xs">
                {item.num}
              </div>
              <h3 className="text-sm font-black text-[#0D2B52] font-display">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Broad Sports Library */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">
            CURRICULUM VERSATILITY
          </p>
          <h2 className="text-xl sm:text-2xl font-black text-[#0D2B52] font-display">
            Supports All Major Indian School Sports &amp; Activities
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            'Track & Field (Athletics)',
            'Football',
            'Basketball',
            'Cricket',
            'Badminton',
            'Volleyball',
            'Yoga & Pranayama',
            'Kho-Kho',
            'Kabaddi',
            'Table Tennis',
            'Handball',
            'Gymnastics Basics',
            'Aerobics & Fitness',
            'Indigenous Indian Games'
          ].map((sport, idx) => (
            <span
              key={idx}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-[#0D2B52]"
            >
              {sport}
            </span>
          ))}
        </div>
      </section>

      <PageEditorialGuide guide={guide} onNavigate={onNavigate} showHeroHeader={false} />
    </div>
  );
};

export default AiLessonPlannerPage;
