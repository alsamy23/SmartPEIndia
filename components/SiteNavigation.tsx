import React from 'react';
import { MessageCircle, Sparkles } from 'lucide-react';

export interface TopMenuLink {
  id: string;
  label: string;
  href: string;
}

export const TOP_MENU_ITEMS: TopMenuLink[] = [
  { id: 'dashboard', label: 'Home', href: '/' },
  { id: 'planner', label: 'Lesson Planner', href: '/lesson-planner' },
  { id: 'khelo', label: 'Khelo India Calculator', href: '/khelo-india' },
  { id: 'cbse-practical', label: 'Class 11-12 Practical', href: '/cbse-practical' },
  { id: 'compliance', label: 'HPE + SEWA', href: '/compliance' },
  { id: 'principal-dashboard', label: 'Principal Dashboard', href: '/principal-dashboard' },
  { id: 'subscription-plans', label: 'Pricing / Pilot', href: '/pricing' },
  { id: 'contact', label: 'Contact', href: '/contact' }
];

export const ACADEMY_MENU_ITEMS: TopMenuLink[] = [
  { id: 'dashboard', label: 'Academy Home', href: '/coaching-academy' },
  { id: 'players', label: 'Players', href: '/coaching-academy' },
  { id: 'teams-batches', label: 'Teams & Batches', href: '/coaching-academy' },
  { id: 'sports', label: 'Sports', href: '/coaching-academy' },
  { id: 'assessments', label: 'Assessments', href: '/coaching-academy' },
  { id: 'skill-progress', label: 'Player Progress', href: '/coaching-academy' },
  { id: 'reports', label: 'Reports', href: '/coaching-academy' },
  { id: 'training-plans', label: 'Training Goals', href: '/coaching-academy' }
];

export const FOOTER_QUICK_LINKS: TopMenuLink[] = [
  { id: 'cbse-class-12-pe-practical', label: 'CBSE Class 12 PE Practical', href: '/cbse-class-12-pe-practical' },
  { id: 'khelo-india-fitness-test-calculator', label: 'Khelo India Calculator', href: '/khelo-india-fitness-test-calculator' },
  { id: 'cbse-pe-lesson-planner', label: 'CBSE PE Lesson Planner', href: '/cbse-pe-lesson-planner' },
  { id: 'cbse-pe-record-file', label: 'CBSE PE Record File', href: '/cbse-pe-record-file' },
  { id: 'school-tournament-fixture-generator', label: 'Tournament Fixture Generator', href: '/school-tournament-fixture-generator' },
  { id: 'coaching-academy', label: 'Coaching & Academy', href: '/coaching-academy' },
  { id: 'compliance', label: 'HPE + SEWA', href: '/compliance' },
  { id: 'principal-dashboard', label: 'Principal Dashboard', href: '/principal-dashboard' },
  { id: 'subscription-plans', label: 'Pricing', href: '/pricing' }
];

/**
 * Opens the private in-app WhatsApp Support drawer without exposing admin phone numbers publicly.
 */
export const openOfficialWhatsApp = (customMessage?: string) => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('smartpe:open_support', {
      detail: {
        tab: 'whatsapp',
        prefill: customMessage || ''
      }
    })
  );
};

interface SiteTopNavProps {
  activeTab: string;
  onNavigate: (tabId: any) => void;
  mode?: 'school' | 'academy';
  activeAcademyTab?: string;
  onNavigateAcademyTab?: (subTab: any) => void;
  hideOnMobile?: boolean;
}

export const SiteTopNav: React.FC<SiteTopNavProps> = ({
  activeTab,
  onNavigate,
  mode = 'school',
  activeAcademyTab = 'dashboard',
  onNavigateAcademyTab,
  hideOnMobile = false
}) => {
  const isAcademy = mode === 'academy';
  const menuItems = isAcademy ? ACADEMY_MENU_ITEMS : TOP_MENU_ITEMS;

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, itemId: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (isAcademy && onNavigateAcademyTab) {
      onNavigateAcademyTab(itemId);
    } else {
      onNavigate(itemId);
    }
  };

  return (
    <nav
      aria-label={isAcademy ? 'Coaching and Academy Navigation' : 'Primary Site Navigation'}
      className={`${hideOnMobile ? 'hidden lg:block' : ''} bg-[#0D2B52] border-b-2 border-[#D4A017] text-white print:hidden relative z-20`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-2 pr-4 scroll-smooth">
          {menuItems.map((item) => {
            const isActive = isAcademy ? activeAcademyTab === item.id : activeTab === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.id)}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-[13px] font-bold whitespace-nowrap transition-colors flex items-center shrink-0 border-b-2 ${
                  isActive
                    ? 'bg-white text-[#0D2B52] border-[#D4A017]'
                    : 'text-white/90 hover:text-[#D4A017] border-transparent hover:bg-white/10'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

interface DualActionButtonsProps {
  onNavigate: (tabId: any) => void;
  className?: string;
}

export const DualActionButtons: React.FC<DualActionButtonsProps> = ({ onNavigate, className = '' }) => {
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${className}`}>
      <a
        href="/lesson-planner"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          onNavigate('planner');
        }}
        className="min-h-[48px] px-6 py-3.5 bg-[#D4A017] hover:bg-[#BE8E14] text-[#0D2B52] font-extrabold text-sm rounded-xl border border-[#D4A017] inline-flex items-center justify-center gap-2 transition-colors shadow-sm whitespace-nowrap"
      >
        <Sparkles size={17} className="shrink-0" />
        <span>Try 1 Free Lesson Plan</span>
      </a>

      <a
        href="/contact"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          openOfficialWhatsApp('Hello SmartPE India, I would like a Free 1-Term Pilot / CBSE PE walkthrough for our school.');
        }}
        className="min-h-[48px] px-6 py-3.5 bg-white hover:bg-slate-50 text-[#0D2B52] font-extrabold text-sm rounded-xl border border-slate-200 hover:border-slate-300 inline-flex items-center justify-center gap-2 transition-colors shadow-sm whitespace-nowrap"
      >
        <MessageCircle size={17} className="shrink-0 text-[#0D2B52]" />
        <span>WhatsApp Us</span>
      </a>
    </div>
  );
};

interface SiteFooterProps {
  onNavigate: (tabId: any) => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({ onNavigate }) => {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, tabId: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(tabId);
  };

  return (
    <footer className="bg-[#0D2B52] text-white border-t-4 border-[#D4A017] mt-12 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-white/15 pb-5">
          <div>
            <p className="text-base sm:text-lg font-black tracking-tight text-white">
              SmartPE India - Plan Smarter. Teach Better.
            </p>
            <p className="text-sm font-semibold text-[#D4A017] mt-0.5">
              Your Digital PE Department
            </p>
          </div>

          <a
            href="/contact"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              openOfficialWhatsApp();
            }}
            className="min-h-[44px] px-5 py-2.5 bg-[#D4A017] hover:bg-[#BE8E14] text-[#0D2B52] font-extrabold text-sm rounded-xl inline-flex items-center justify-center gap-2 transition-colors self-start md:self-auto"
          >
            <MessageCircle size={17} />
            <span>Contact: WhatsApp Us</span>
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-sm">
          <span className="font-bold text-[#D4A017]">Quick Links:</span>
          {FOOTER_QUICK_LINKS.map((link, idx) => (
            <React.Fragment key={link.id}>
              <a
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.id)}
                className="text-white/90 hover:text-[#D4A017] underline-offset-4 hover:underline font-medium py-1"
              >
                {link.label}
              </a>
              {idx < FOOTER_QUICK_LINKS.length - 1 && (
                <span className="text-white/30" aria-hidden="true">|</span>
              )}
            </React.Fragment>
          ))}
        </div>

        <div className="pt-3 border-t border-white/15 space-y-2 text-xs text-slate-300">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <p className="font-semibold text-white">
              SmartPE India is a Physical Education platform for schools. Not a payment, recharge or wallet app.
            </p>
            <p className="text-slate-400">
              Founder: L Samy, PE Teacher, 15+ years, Founder and Physical Education Lead
            </p>
          </div>
          <p className="text-[11px] text-slate-300/90 leading-relaxed">
            SmartPE India is an independent platform built by a PE teacher. It is aligned with CBSE and Khelo India guidelines. It is not owned, endorsed, or approved by CBSE, SAI, or Khelo India.
          </p>
        </div>
      </div>
    </footer>
  );
};
