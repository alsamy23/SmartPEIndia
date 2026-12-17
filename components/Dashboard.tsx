import React from 'react';
import {
  ArrowRight,
  Sparkles,
  Activity,
  ClipboardCheck,
  ShieldCheck,
  Award,
  Layers,
  MessageCircle,
  Wrench,
  GraduationCap,
  ClipboardList
} from 'lucide-react';
import { openOfficialWhatsApp } from './SiteNavigation.tsx';

interface DashboardProps {
  apiStatus?: 'checking' | 'ok' | 'missing' | 'quota';
  debugInfo?: any;
  onTestConnection?: () => Promise<void>;
  isTesting?: boolean;
  onNavigate?: (tab: any) => void;
}

const QUICK_TOOLS_CARDS = [
  {
    id: 'planner',
    href: '/lesson-planner',
    title: 'CBSE Lesson Planner',
    line: 'Make a PE plan in 60s',
    buttonText: 'Open Planner',
    icon: Sparkles
  },
  {
    id: 'khelo',
    href: '/khelo-india',
    title: 'Khelo India Calculator',
    line: 'BMI, 50m & 600m percentiles',
    buttonText: 'Open Calculator',
    icon: Activity
  },
  {
    id: 'theory',
    href: '/theory',
    title: 'CBSE Theory & Notes',
    line: 'Class 11–12 units & study guide',
    buttonText: 'Open Notes',
    icon: GraduationCap
  },
  {
    id: 'testpaper',
    href: '/testpaper',
    title: 'Question Paper Maker',
    line: '2026–27 Code 048 exam format',
    buttonText: 'Open Maker',
    icon: ClipboardList
  }
];

const DEPARTMENT_CARDS = [
  {
    id: 'cbse-practical',
    href: '/cbse-practical',
    title: 'Class 11-12 Practical 30 Marks',
    line: 'Full format + Free Award Sheet',
    buttonText: 'Open Guide',
    icon: ClipboardCheck
  },
  {
    id: 'compliance',
    href: '/compliance',
    title: 'HPE + SEWA',
    line: 'Strands 1 to 4, Health Card',
    buttonText: 'Open Guide',
    icon: Layers
  },
  {
    id: 'principal-dashboard',
    href: '/principal-dashboard',
    title: 'Principal Dashboard',
    line: 'Inspection Ready Report in 1 click',
    buttonText: 'See Dashboard',
    icon: ShieldCheck
  },
  {
    id: 'subscription-plans',
    href: '/pricing',
    title: 'Pricing + Free Pilot',
    line: 'Free 1 Term Pilot for Schools',
    buttonText: 'See Pricing',
    icon: Award
  }
];

const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const handleNavigate = (tabId: string) => {
    onNavigate?.(tabId);
  };

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, tabId: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    handleNavigate(tabId);
  };

  return (
    <div className="space-y-7 sm:space-y-10 pb-6 sm:pb-4">
      {/* Top Brand Strip + Short Clear Hero */}
      <section className="bg-[#0B192C] text-white rounded-2xl p-4 sm:p-10 lg:p-12 border-2 border-[#D4AF37] space-y-5 sm:space-y-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 border-b border-white/15 pb-3.5 sm:pb-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4AF37]">
            FOR CBSE SCHOOLS IN INDIA
          </p>
          <p className="text-xs text-slate-200">
            PE Teachers &middot; HODs &middot; Principals
          </p>
        </div>

        <div className="max-w-3xl space-y-2.5 sm:space-y-3">
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black font-display tracking-tight leading-tight text-white">
            SmartPE India
          </h1>

          <p className="text-xs sm:text-base font-extrabold uppercase tracking-widest text-[#D4AF37]">
            PLAN SMARTER. TEACH BETTER.
          </p>

          <p className="text-base sm:text-xl font-bold text-white leading-snug">
            Your Digital PE Department
          </p>

          <p className="text-sm sm:text-lg text-slate-100 leading-relaxed max-w-2xl pt-0.5">
            Plan PE lessons in 60 seconds, assess fitness, and generate inspection-ready reports for CBSE schools.
          </p>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 max-w-lg pt-2">
            <button
              type="button"
              onClick={() =>
                openOfficialWhatsApp(
                  'Hello SmartPE India, I would like a Free 1-Term Pilot / CBSE PE walkthrough for our school.'
                )
              }
              className="min-h-[46px] sm:min-h-[48px] px-2 sm:px-5 py-3 bg-[#D4AF37] hover:bg-[#c5a02e] text-[#0B192C] font-extrabold text-[11px] sm:text-sm rounded-xl inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-colors shadow-sm cursor-pointer min-w-0"
            >
              <MessageCircle size={15} className="shrink-0" />
              <span className="truncate">Contact on WhatsApp</span>
            </button>

            <a
              href="/tools"
              onClick={(e) => handleLinkClick(e, 'tools')}
              className="min-h-[46px] sm:min-h-[48px] px-2 sm:px-5 py-3 bg-white hover:bg-slate-50 text-[#0B192C] font-extrabold text-[11px] sm:text-sm rounded-xl border border-slate-200 hover:border-slate-300 inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-colors shadow-sm min-w-0"
            >
              <Wrench size={15} className="shrink-0 text-[#0B192C]" />
              <span className="truncate">Explore Tools</span>
            </a>
          </div>
        </div>
      </section>

      {/* 2x2 Quick Tools Grid (Uniform Height) */}
      <section id="quick-tools" aria-label="Quick Tools" className="space-y-3.5 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1.5">
          <div>
            <h2 className="text-lg sm:text-2xl font-black text-[#0B192C] font-display">
              Quick Tools
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Open core CBSE PE tools directly — built for fast mobile and field use.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-5 items-stretch">
          {QUICK_TOOLS_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.id}
                className="min-w-0 h-full bg-white border border-slate-200 hover:border-[#D4AF37] rounded-2xl p-3 sm:p-5 flex flex-col justify-between gap-3.5 sm:gap-5 shadow-sm hover:shadow-md transition-all"
              >
                <div className="space-y-2 min-w-0">
                  <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#0B192C] text-[#D4AF37] flex items-center justify-center shrink-0">
                    <Icon size={19} className="sm:w-[22px] sm:h-[22px]" />
                  </div>
                  <h3 className="text-[11.5px] sm:text-base lg:text-lg font-black text-[#0B192C] font-display leading-snug tracking-[-0.02em] sm:tracking-tight truncate">
                    {card.title}
                  </h3>
                  <p className="text-[11px] sm:text-sm font-medium text-slate-600 leading-snug">
                    {card.line}
                  </p>
                </div>

                <a
                  href={card.href}
                  onClick={(e) => handleLinkClick(e, card.id)}
                  className="min-h-[44px] sm:min-h-[46px] px-2.5 sm:px-4 py-2.5 bg-[#0B192C] hover:bg-[#13294d] text-white font-extrabold text-xs sm:text-sm rounded-xl inline-flex items-center justify-between gap-1.5 transition-colors"
                >
                  <span className="truncate">{card.buttonText}</span>
                  <ArrowRight size={15} className="text-[#D4AF37] shrink-0" />
                </a>
              </article>
            );
          })}
        </div>
      </section>

      {/* Department & Compliance Modules */}
      <section aria-label="Department and Compliance Modules" className="space-y-3.5 sm:space-y-4">
        <div>
          <h2 className="text-lg sm:text-2xl font-black text-[#0B192C] font-display">
            Everything Your School PE Department Needs
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Practical marks, HPE + SEWA compliance, Principal inspection reports, and free school pilots.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5 items-stretch">
          {DEPARTMENT_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.id}
                className="h-full bg-white border border-slate-200 hover:border-[#D4AF37] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-sm hover:shadow-md transition-all"
              >
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-[#0B192C] text-[#D4AF37] flex items-center justify-center shrink-0">
                    <Icon size={20} />
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-[#0B192C] font-display leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-xs sm:text-sm font-medium text-slate-600 leading-snug">
                    {card.line}
                  </p>
                </div>

                <a
                  href={card.href}
                  onClick={(e) => handleLinkClick(e, card.id)}
                  className="min-h-[44px] px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-[#0B192C] border border-slate-200 hover:border-slate-300 font-extrabold text-xs sm:text-sm rounded-xl inline-flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="whitespace-nowrap">{card.buttonText}</span>
                  <ArrowRight size={16} className="text-[#0B192C] shrink-0" />
                </a>
              </article>
            );
          })}
        </div>
      </section>

      {/* 1 Trust Section */}
      <section
        aria-label="Trust and Founder Credentials"
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 lg:p-10 space-y-5 shadow-sm"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4AF37] bg-[#0B192C] inline-block px-3 py-1 rounded">
              Trusted by CBSE PE Educators Across India
            </p>
            <h2 className="text-xl sm:text-3xl font-black text-[#0B192C] font-display">
              Built by L Samy, PE Teacher, 15+ years, Founder and Physical Education Lead
            </h2>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              SmartPE India is crafted directly from real Indian CBSE PE staffrooms for PE Teachers, HODs, and Principals. Every school workspace keeps student records private, supports offline field access, and delivers inspection-ready PDF reports in one click.
            </p>
          </div>

          <div className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-black text-[#0B192C] uppercase tracking-wide">
              Why CBSE Schools Choose SmartPE India
            </h3>
            <ul className="space-y-2 text-sm text-slate-700">
              <li>1. CBSE HPE Strands 1–4 &amp; Class 11–12 30-mark ready</li>
              <li>2. Instant Khelo India &amp; SAI fitness percentile scoring</li>
              <li>3. Free 1-Term School Pilot with zero setup hassle</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;