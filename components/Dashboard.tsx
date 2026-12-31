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
  FileCheck2,
  Trophy,
  Users
} from 'lucide-react';
import { CONTACT_EMAIL, PILOT_CONTACT_HREF, rememberPilotIntent } from '../utils/contactLead.ts';
import { FreeDownloads } from './FreeDownloads.tsx';
import TeacherHome from './TeacherHome.tsx';

interface DashboardProps {
  apiStatus?: 'checking' | 'ok' | 'missing' | 'quota';
  debugInfo?: any;
  onTestConnection?: () => Promise<void>;
  isTesting?: boolean;
  onNavigate?: (tab: any) => void;
  mobileBelowHeroSearch?: React.ReactNode;
  /** Logged-in teacher: show the simple routine home above the public hero. */
  user?: any;
}

const QUICK_TOOLS_CARDS = [
  {
    id: 'cbse-pe-lesson-planner',
    href: '/cbse-pe-lesson-planner',
    title: 'CBSE PE Lesson Planner',
    shortTitle: 'Lesson Plan',
    line: 'Make a PE plan in 60 seconds',
    buttonText: 'Open Planner',
    icon: Sparkles
  },
  {
    id: 'khelo-india-fitness-test-calculator',
    href: '/khelo-india-fitness-test-calculator',
    title: 'Khelo India Fitness Calculator',
    shortTitle: 'Khelo Calculator',
    line: 'BMI, 50m & 600m test norms',
    buttonText: 'Open Calculator',
    icon: Activity
  },
  {
    id: 'cbse-class-12-pe-practical',
    href: '/cbse-class-12-pe-practical?examiner=1',
    title: 'Class 12 Board Practical Examiner',
    shortTitle: 'Board Examiner',
    line: 'External examiner: scan 30 names, marks + viva',
    buttonText: 'Start Examiner Mode',
    icon: Award,
    examiner: true
  },
  {
    id: 'fitness-reports',
    href: '/fitness-reports',
    title: 'Fitness Reports & Parent QR',
    shortTitle: 'Fitness Report',
    line: 'Baseline to progress, parent QR report',
    buttonText: 'Open Reports',
    icon: ClipboardCheck
  },
  {
    id: 'school-tournament-fixture-generator',
    href: '/school-tournament-fixture-generator',
    title: 'Tournament Fixture Maker',
    shortTitle: 'Tournament',
    line: 'Knockout & league brackets',
    buttonText: 'Open Generator',
    icon: Trophy
  },
  {
    id: 'theory',
    href: '/theory',
    title: 'CBSE PE Theory 2026-27',
    shortTitle: 'PE Theory',
    line: 'Class 11-12 theory chapters & notes',
    buttonText: 'Open Theory',
    icon: FileCheck2
  },
  {
    id: 'cbse-class-12-pe-practical',
    href: '/cbse-class-12-pe-practical',
    title: 'CBSE Class 12 PE Practical',
    shortTitle: 'Class 12 Practical',
    line: '30-mark format & award sheet',
    buttonText: 'Open Practical',
    icon: ClipboardCheck
  },
  {
    id: 'cbse-pe-record-file',
    href: '/cbse-pe-record-file',
    title: 'CBSE PE Record File',
    shortTitle: 'Record File',
    line: 'Practical file & viva checklist',
    buttonText: 'Open Checklist',
    icon: FileCheck2
  },
  {
    id: 'coaching-academy',
    href: '/coaching-academy',
    title: 'Coaching & Academy',
    shortTitle: 'Academy',
    line: 'Player profiles & skill tracking',
    buttonText: 'Open Academy',
    icon: Users
  },
  {
    id: 'coaching-assessment',
    href: '/coaching-assessment',
    title: 'Coaching Assessment',
    shortTitle: 'Assessment',
    line: '6-skill rating & parent reports',
    buttonText: 'Open Assessment',
    icon: Activity
  }
];

const DEPARTMENT_CARDS = [
  {
    id: 'cbse-class-12-pe-practical',
    href: '/cbse-class-12-pe-practical',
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
    line: 'Fitness coverage & reports for Principals',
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

const Dashboard: React.FC<DashboardProps> = ({ onNavigate, mobileBelowHeroSearch, user }) => {
  const handleNavigate = (tabId: string) => {
    onNavigate?.(tabId);
  };

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, tabId: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (tabId === 'cbse-class-12-pe-practical' && (e.currentTarget as HTMLAnchorElement).href.includes('examiner=1')) {
      try { sessionStorage.setItem('smartpe_open_examiner', '1'); } catch { /* ignore */ }
    }
    handleNavigate(tabId);
  };

  return (
    <div className="space-y-3 sm:space-y-10 pb-8 sm:pb-4">
      {/* Logged-in teacher: simple routine first, all tools below as More tools */}
      {user && <TeacherHome user={user} onNavigate={onNavigate} />}
      {/* Top Brand Strip + Short Clear Hero */}
      <div className="space-y-2 sm:space-y-3">
      <section className="bg-[#0D2B52] text-white rounded-2xl p-3.5 sm:p-10 lg:p-12 border border-[#D4A017]/80 space-y-2.5 sm:space-y-6 shadow-[0_10px_28px_rgba(13,43,82,0.18)]">
        <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-2 sm:pb-4">
          <p className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-[#D4A017] whitespace-nowrap">
            For CBSE Schools in India
          </p>
          <p className="hidden min-[390px]:block text-[10px] sm:text-xs text-slate-200 whitespace-nowrap">
            PE Teachers &middot; HODs &middot; Principals
          </p>
        </div>

        <div className="max-w-3xl space-y-1.5 sm:space-y-3">
          <p className="hidden sm:block text-sm sm:text-base font-extrabold text-white">
            SMART PE INDIA
          </p>
          <h1 className="text-[23px] leading-[1.08] sm:text-4xl lg:text-5xl font-black font-display tracking-tight text-white">
            Plan CBSE PE lessons in 60 seconds
          </h1>

          <p className="flex items-center gap-2 text-[11px] sm:text-base font-bold text-white/95">
            <span aria-hidden="true" className="h-px w-5 bg-[#D4A017]" />
            Plan Smarter. Teach Better.
          </p>

          <p className="hidden sm:block text-base sm:text-xl font-bold text-white leading-snug">
            Your Digital PE Department
          </p>

          <p className="text-[12px] sm:text-lg text-slate-100 leading-snug sm:leading-relaxed max-w-2xl">
            <span className="sm:hidden">5 free AI lesson plans &middot; fitness tests &middot; reports. No login.</span>
            <span className="hidden sm:inline">Plan PE lessons in about 60 seconds, record fitness tests, and prepare reports for CBSE schools. 5 free AI lesson plans, no login needed.</span>
          </p>

          <div className="grid grid-cols-2 gap-2 sm:gap-3.5 max-w-lg pt-1 sm:pt-2">
            <a
              href="/cbse-pe-lesson-planner"
              onClick={(e) => handleLinkClick(e, 'cbse-pe-lesson-planner')}
              className="min-h-[42px] sm:min-h-[48px] px-2 min-[360px]:px-3 sm:px-5 py-2.5 sm:py-3 bg-[#D4A017] hover:bg-[#BE8E14] text-[#0D2B52] font-extrabold text-[11.5px] min-[360px]:text-xs sm:text-sm rounded-xl inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-colors shadow-sm min-w-0"
            >
              <Sparkles size={15} className="shrink-0" />
              <span className="whitespace-nowrap">Try Free Lesson Plan</span>
            </a>

            <a
              href={PILOT_CONTACT_HREF}
              onClick={(e) => { if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) { e.preventDefault(); rememberPilotIntent(); handleNavigate('contact'); } }}
              className="min-h-[42px] sm:min-h-[48px] px-2 min-[360px]:px-3 sm:px-5 py-2.5 sm:py-3 bg-white hover:bg-slate-50 text-[#0D2B52] font-extrabold text-[11.5px] min-[360px]:text-xs sm:text-sm rounded-xl border border-slate-200 hover:border-slate-300 inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-colors shadow-sm cursor-pointer min-w-0"
            >
              <MessageCircle size={15} className="shrink-0 text-[#0D2B52]" />
              <span className="whitespace-nowrap">Start Free School Pilot</span>
            </a>
          </div>

          <p className="hidden sm:block text-xs sm:text-sm text-slate-200 pt-1">
            Built by <strong className="text-white">L Samy, PE teacher with 15+ years</strong> experience
            &middot; Free 1-term school pilot &middot; No card, no payment &middot; Contact: <a href={`mailto:${CONTACT_EMAIL}`} className="font-bold text-[#D4A017] underline underline-offset-4">{CONTACT_EMAIL}</a>
          </p>
        </div>
      </section>

      <p className="hidden text-xs font-medium text-slate-600 px-1 leading-snug">
        Built by a PE teacher. Independent platform for CBSE PE and fitness tests.
      </p>

      {mobileBelowHeroSearch && (
        <div className="lg:hidden relative z-20 isolate">
          {mobileBelowHeroSearch}
        </div>
      )}
      </div>

      {/* Quick Tools Grid (Uniform Height) */}
      <section id="quick-tools" aria-label="Quick Tools" className="space-y-2 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1.5">
          <div>
            <h2 className="text-base sm:text-2xl font-black text-[#0D2B52] font-display">
              Quick Tools <span className="sm:hidden text-[11px] font-bold text-slate-500">— tap a tool</span>
            </h2>
            <p className="hidden sm:block text-xs sm:text-sm text-slate-600">
              Open core CBSE PE tools directly — built for fast mobile and field use.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-5 items-stretch">
          {QUICK_TOOLS_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={`${card.id}-${card.href}`}
                className={`relative min-w-0 h-full min-h-[78px] sm:min-h-0 rounded-xl sm:rounded-2xl p-2.5 sm:p-5 flex flex-col justify-between gap-2 sm:gap-5 shadow-sm hover:shadow-md transition-all border ${'examiner' in card && card.examiner ? 'lg:col-span-2 bg-[#0D2B52] border-[#D4A017] text-white' : 'bg-white border-slate-200 hover:border-[#D4A017]'}`}
              >
                <div className="space-y-1.5 sm:space-y-2 min-w-0">
                  <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-[#0D2B52] text-[#D4A017] flex items-center justify-center shrink-0">
                    <Icon size={19} className="sm:w-[22px] sm:h-[22px]" />
                  </div>
                  <h3 className={`text-[11px] min-[390px]:text-xs sm:text-base lg:text-lg font-black font-display leading-tight sm:leading-snug tracking-[-0.015em] sm:tracking-tight line-clamp-2 ${'examiner' in card && card.examiner ? 'text-white' : 'text-[#0D2B52]'}`}>
                    <a
                      href={card.href}
                      onClick={(e) => handleLinkClick(e, card.id)}
                      className="after:absolute after:inset-0 after:rounded-xl hover:underline focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-[#D4A017] focus-visible:after:ring-offset-2"
                      aria-label={card.title}
                    >
                      <span className="sm:hidden">{card.shortTitle}</span>
                      <span className="hidden sm:inline">{card.title}</span>
                    </a>
                  </h3>
                  <p className={`hidden sm:block text-[11px] sm:text-sm font-medium leading-snug ${'examiner' in card && card.examiner ? 'text-slate-200' : 'text-slate-600'}`}>
                    {card.line}
                  </p>
                </div>

                <a
                  href={card.href}
                  onClick={(e) => handleLinkClick(e, card.id)}
                  className="relative z-10 hidden sm:inline-flex min-h-[46px] px-4 py-2.5 bg-[#0D2B52] hover:bg-[#164077] text-white font-extrabold text-sm rounded-xl items-center justify-between gap-1.5 transition-colors"
                >
                  <span className="truncate">{card.buttonText}</span>
                  <ArrowRight size={15} className="text-[#D4A017] shrink-0" />
                </a>
              </article>
            );
          })}
        </div>
      </section>

      {/* Department & Compliance Modules */}
      <section aria-label="Department and Compliance Modules" className="space-y-3.5 sm:space-y-4">
        <div>
          <h2 className="text-lg sm:text-2xl font-black text-[#0D2B52] font-display">
            Everything Your School PE Department Needs
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Practical marks, HPE + SEWA guidance, Principal reports, and free school pilots.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5 items-stretch">
          {DEPARTMENT_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.id}
                className="h-full bg-white border border-slate-200 hover:border-[#D4A017] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-sm hover:shadow-md transition-all"
              >
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-[#0D2B52] text-[#D4A017] flex items-center justify-center shrink-0">
                    <Icon size={20} />
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-[#0D2B52] font-display leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-xs sm:text-sm font-medium text-slate-600 leading-snug">
                    {card.line}
                  </p>
                </div>

                <a
                  href={card.href}
                  onClick={(e) => handleLinkClick(e, card.id)}
                  className="min-h-[44px] px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-[#0D2B52] border border-slate-200 hover:border-slate-300 font-extrabold text-xs sm:text-sm rounded-xl inline-flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="whitespace-nowrap">{card.buttonText}</span>
                  <ArrowRight size={16} className="text-[#0D2B52] shrink-0" />
                </a>
              </article>
            );
          })}
        </div>
      </section>

      <FreeDownloads />

      <section aria-label="Free Resources for PE Teachers" className="bg-[#0D2B52] text-white border-2 border-[#D4A017] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-black font-display">Free Resources for PE Teachers in India</h2>
          <p className="text-sm text-slate-200 leading-relaxed">
            Class 12 viva questions, practical file format, Khelo India test guide, HPE strands explained and lesson plan format — free, no login.
          </p>
        </div>
        <a
          href="/resources"
          onClick={(e) => { if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) { e.preventDefault(); onNavigate?.('resources'); } }}
          className="min-h-[44px] px-5 py-3 bg-[#D4A017] hover:bg-[#b98d14] text-[#0D2B52] font-extrabold text-sm rounded-xl inline-flex items-center justify-center gap-2 transition-colors shrink-0"
        >
          <span>Browse Free Resources</span>
          <ArrowRight size={16} />
        </a>
      </section>

      <section aria-label="SmartPE India Events and Tournaments" className="bg-white border-2 border-[#D4A017] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-black font-display text-[#0D2B52]">First Inter-School Football Tournament Conducted in Chennai</h2>
          <p className="text-sm text-slate-600 leading-relaxed">U8 &amp; U10 school and club teams, trophies, medals and certificates — see details from the first edition.</p>
        </div>
        <a href="/events" onClick={(e) => { if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) { e.preventDefault(); onNavigate?.('events'); } }} className="min-h-[44px] px-5 py-3 bg-[#0D2B52] text-white font-extrabold text-sm rounded-xl inline-flex items-center justify-center gap-2 shrink-0">
          <span>See Events</span><ArrowRight size={16} />
        </a>
      </section>

      {/* 1 Trust Section */}
      <section
        aria-label="Trust and Founder Credentials"
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 lg:p-10 space-y-5 shadow-sm"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <h2 className="text-xl sm:text-3xl font-black text-[#0D2B52] font-display">
              Built by L Samy, PE Teacher, 15+ years, Founder and Physical Education Lead
            </h2>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              SmartPE India is built from real Indian CBSE PE staffroom experience for PE Teachers, HODs, and Principals. Each school workspace keeps its student records separate, and teachers can export reports as PDF or print them.
            </p>
          </div>

          <div className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-black text-[#0D2B52] uppercase tracking-wide">
              What SmartPE India Includes
            </h3>
            <ul className="space-y-2 text-sm text-slate-700">
              <li>1. CBSE HPE Strands 1–4 &amp; Class 11–12 30-mark ready</li>
              <li>2. Khelo India fitness test scoring and records</li>
              <li>3. Free 1-term school pilot — no card, no payment</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;