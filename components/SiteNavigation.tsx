import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Instagram, MessageCircle, Sparkles, Youtube } from 'lucide-react';
import { trackEvent } from '../services/analytics.ts';
import { SOCIAL_LINKS, whatsappUrl } from '../utils/socialLinks.ts';
import Logo from './Logo.tsx';
import ReportProblemButton from './ReportProblemButton.tsx';
import { CONTACT_EMAIL, PILOT_CONTACT_HREF, rememberPilotIntent } from '../utils/contactLead.ts';

export interface TopMenuLink {
  id: string;
  label: string;
  href: string;
}

export const TOP_MENU_ITEMS: TopMenuLink[] = [
  { id: 'dashboard', label: 'Home', href: '/' },
  { id: 'cbse-pe-lesson-planner', label: 'Lesson Planner', href: '/cbse-pe-lesson-planner' },
  { id: 'khelo-india-fitness-test-calculator', label: 'Khelo India Calculator', href: '/khelo-india-fitness-test-calculator' },
  { id: 'cbse-class-12-pe-practical', label: 'Class 11-12 Practical', href: '/cbse-class-12-pe-practical' },
  { id: 'compliance', label: 'HPE + SEWA', href: '/compliance' },
  { id: 'principal-dashboard', label: 'Principal Dashboard', href: '/principal-dashboard' },
  { id: 'resources', label: 'Resources', href: '/resources' },
  { id: 'events', label: 'Events', href: '/events' },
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
  { id: 'compliance', label: 'HPE + SEWA Compliance', href: '/compliance' },
  { id: 'principal-dashboard', label: 'Principal Dashboard', href: '/principal-dashboard' },
  { id: 'cbse-physical-education', label: 'CBSE Physical Education Guide', href: '/cbse-physical-education' },
  { id: 'physical-education-assessment', label: 'PE Assessment & Report Cards', href: '/physical-education-assessment' },
  { id: 'resources', label: 'Free Resources for PE Teachers', href: '/resources' },
  { id: 'events', label: 'Events & Tournaments', href: '/events' },
  { id: 'subscription-plans', label: 'Pricing / Pilot', href: '/pricing' }
];

export const FOOTER_LEGAL_LINKS: TopMenuLink[] = [
  { id: 'about', label: 'About SmartPE India', href: '/about' },
  { id: 'privacy', label: 'Privacy Policy', href: '/privacy' },
  { id: 'terms', label: 'Terms of Service', href: '/terms' },
  { id: 'contact', label: 'Contact', href: '/contact' }
];

const NAV_TAB_CANONICAL_MAP: Record<string, string> = {
  planner: 'cbse-pe-lesson-planner',
  khelo: 'khelo-india-fitness-test-calculator',
  'cbse-practical': 'cbse-class-12-pe-practical',
  'tournament-fixtures': 'school-tournament-fixture-generator',
  'coaching-assessment': 'coaching-academy'
};

const normalizeNavTab = (tabId: string): string => NAV_TAB_CANONICAL_MAP[tabId] || tabId;

/**
 * Opens a real WhatsApp chat (wa.me click-to-chat) with a pre-filled
 * message. The visitor presses send in their own WhatsApp, so the message
 * genuinely reaches the SmartPE India number. Number lives in
 * utils/socialLinks.ts (WHATSAPP_NUMBER).
 */
export const openOfficialWhatsApp = (customMessage?: string) => {
  if (typeof window === 'undefined') return;
  trackEvent('whatsapp_click', {
    source: 'whatsapp_click_to_chat',
    route_path: window.location.pathname
  });
  window.open(whatsappUrl(customMessage), '_blank', 'noopener,noreferrer');
};

interface SiteTopNavProps {
  activeTab: string;
  onNavigate: (tabId: any) => void;
  mode?: 'school' | 'academy';
  activeAcademyTab?: string;
  onNavigateAcademyTab?: (subTab: any) => void;
  hideOnMobile?: boolean;
}

const LG_VISIBLE_COUNT = 5;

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
  const overflowItems = menuItems.slice(LG_VISIBLE_COUNT);
  const normalizedActiveTab = normalizeNavTab(activeTab);

  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMoreOpen(false);
  }, [activeTab, activeAcademyTab, mode]);

  useEffect(() => {
    if (!moreOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(event.target as Node)) {
        setMoreOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [moreOpen]);

  const isItemActive = (itemId: string) =>
    isAcademy
      ? activeAcademyTab === itemId
      : normalizedActiveTab === normalizeNavTab(itemId) ||
        (itemId === 'resources' && normalizedActiveTab.startsWith('resources/'));

  const hasActiveOverflow = overflowItems.some((item) => isItemActive(item.id));

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, itemId: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setMoreOpen(false);
    if (isAcademy && onNavigateAcademyTab) {
      onNavigateAcademyTab(itemId);
    } else {
      onNavigate(itemId);
    }
  };

  return (
    <nav
      aria-label={isAcademy ? 'Coaching and Academy Navigation' : 'Primary Site Navigation'}
      className={`${hideOnMobile ? 'hidden lg:block' : ''} bg-[#0D2B52] border-b-2 border-[#D4A017] text-white print:hidden relative z-30`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-3 xl:px-4 2xl:px-8">
        <div className="flex items-center gap-1 sm:gap-1.5 lg:gap-1 xl:gap-1 2xl:gap-1.5 overflow-x-auto lg:overflow-visible no-scrollbar py-1.5 lg:py-2 scroll-smooth">
          {menuItems.map((item, idx) => {
            const isActive = isItemActive(item.id);
            const hideInLgBar = idx >= LG_VISIBLE_COUNT;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`${hideInLgBar ? 'flex lg:hidden xl:flex' : 'flex'} min-h-[42px] lg:min-h-[38px] 2xl:min-h-[42px] px-2.5 lg:px-2 xl:px-1.5 2xl:px-3 py-1.5 rounded-lg text-xs lg:text-[11.5px] xl:text-[11.5px] 2xl:text-[13px] font-bold whitespace-nowrap transition-colors duration-75 items-center shrink-0 border-b-2 ${
                  isActive
                    ? 'bg-white text-[#0D2B52] border-[#D4A017]'
                    : 'text-white/90 hover:text-[#D4A017] border-transparent hover:bg-white/10'
                }`}
              >
                {item.label}
              </a>
            );
          })}

          {overflowItems.length > 0 && (
            <div ref={moreRef} className="hidden lg:block xl:hidden relative ml-auto shrink-0">
              <button
                type="button"
                onClick={() => setMoreOpen((prev) => !prev)}
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold whitespace-nowrap transition-colors duration-75 inline-flex items-center gap-1 border-b-2 cursor-pointer ${
                  hasActiveOverflow || moreOpen
                    ? 'bg-white text-[#0D2B52] border-[#D4A017]'
                    : 'text-white/90 hover:text-[#D4A017] border-transparent hover:bg-white/10'
                }`}
              >
                <span>More</span>
                <ChevronDown size={14} className={`transition-transform duration-150 ${moreOpen ? 'rotate-180' : ''}`} />
              </button>

              {moreOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-52 rounded-xl bg-[#0D2B52] border border-[#D4A017]/60 shadow-2xl py-1.5 z-50"
                >
                  {overflowItems.map((item) => {
                    const isActive = isItemActive(item.id);
                    return (
                      <a
                        key={item.id}
                        role="menuitem"
                        href={item.href}
                        onClick={(e) => handleLinkClick(e, item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`block px-3.5 py-2.5 text-xs font-bold whitespace-nowrap transition-colors duration-75 ${
                          isActive
                            ? 'bg-white text-[#0D2B52]'
                            : 'text-white/90 hover:bg-white/10 hover:text-[#D4A017]'
                        }`}
                      >
                        {item.label}
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

interface DualActionButtonsProps {
  onNavigate: (tabId: any) => void;
  className?: string;
  primaryLabel?: string;
  primaryHref?: string;
  primaryTabId?: string;
  onPrimaryClick?: () => void;
  primaryIcon?: React.ReactNode;
  whatsappMessage?: string;
}

export const DualActionButtons: React.FC<DualActionButtonsProps> = ({
  onNavigate,
  className = '',
  primaryLabel = 'Try 1 Free Lesson Plan',
  primaryHref = '/cbse-pe-lesson-planner',
  primaryTabId = 'cbse-pe-lesson-planner',
  onPrimaryClick,
  primaryIcon,
  whatsappMessage = 'Hello SmartPE India, I would like a Free 1-Term Pilot / CBSE PE walkthrough for our school.'
}) => {
  const handlePrimaryClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (onPrimaryClick) {
      e.preventDefault();
      onPrimaryClick();
      return;
    }
    if (primaryHref.startsWith('#') && typeof document !== 'undefined') {
      const target = document.getElementById(primaryHref.slice(1));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    e.preventDefault();
    onNavigate(primaryTabId);
  };

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${className}`}>
      <a
        href={primaryHref}
        onClick={handlePrimaryClick}
        className="min-h-[48px] px-6 py-3.5 bg-[#D4A017] hover:bg-[#BE8E14] text-[#0D2B52] font-extrabold text-sm rounded-xl border border-[#D4A017] inline-flex items-center justify-center gap-2 transition-colors shadow-sm whitespace-nowrap"
      >
        {primaryIcon !== undefined ? primaryIcon : <Sparkles size={17} className="shrink-0" />}
        <span>{primaryLabel}</span>
      </a>

      <a
        href={PILOT_CONTACT_HREF}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          rememberPilotIntent();
          onNavigate('contact');
        }}
        className="min-h-[48px] px-6 py-3.5 bg-white hover:bg-slate-50 text-[#0D2B52] font-extrabold text-sm rounded-xl border border-slate-200 hover:border-slate-300 inline-flex items-center justify-center gap-2 transition-colors shadow-sm whitespace-nowrap"
      >
        <MessageCircle size={17} className="shrink-0 text-[#0D2B52]" />
        <span>Start Free School Pilot</span>
      </a>
    </div>
  );
};

interface SocialLinksProps {
  /** 'dark' for navy backgrounds (footer, Contact hero); 'light' for white backgrounds (About hero). */
  variant?: 'dark' | 'light';
  className?: string;
  showHeading?: boolean;
}

export const SocialLinks: React.FC<SocialLinksProps> = ({
  variant = 'dark',
  className = '',
  showHeading = true
}) => {
  const isDark = variant === 'dark';
  return (
    <nav
      aria-label="SmartPE India on social media"
      className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${className}`}
    >
      {showHeading && (
        <span className={`font-bold text-xs sm:text-sm ${isDark ? 'text-[#D4A017]' : 'text-[#0D2B52]'}`}>
          Follow SmartPE India:
        </span>
      )}
      {SOCIAL_LINKS.map((link) => (
        <a
          key={link.id}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={link.ariaLabel}
          className={
            isDark
              ? 'min-h-[40px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold border border-white/25 hover:border-[#D4A017] inline-flex items-center gap-2 transition-colors'
              : 'min-h-[40px] px-4 py-2 rounded-xl bg-[#0D2B52] hover:bg-[#123a6b] text-white text-xs sm:text-sm font-bold border border-[#D4A017] inline-flex items-center gap-2 transition-colors'
          }
        >
          {link.id === 'instagram' ? (
            <Instagram size={16} className="shrink-0 text-[#D4A017]" aria-hidden="true" />
          ) : (
            <Youtube size={16} className="shrink-0 text-[#D4A017]" aria-hidden="true" />
          )}
          <span>
            {link.label} · {link.handle}
          </span>
        </a>
      ))}
    </nav>
  );
};

interface SiteFooterProps {
  onNavigate: (tabId: any) => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({ onNavigate }) => {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, tabId: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(tabId);
  };

  return (
    <footer className="bg-[#0D2B52] text-white border-t-4 border-[#D4A017] mt-12 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-white/15 pb-5">
          <div>
            <Logo variant="light" size="lg" />
            <p className="text-sm font-semibold text-[#D4A017] mt-1.5">
              Your Digital PE Department
            </p>
          </div>

          <div className="flex flex-col gap-2 self-start md:self-auto">
            <a
              href={PILOT_CONTACT_HREF}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                rememberPilotIntent();
                onNavigate('contact');
              }}
              className="min-h-[44px] px-5 py-2.5 bg-[#D4A017] hover:bg-[#BE8E14] text-[#0D2B52] font-extrabold text-sm rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle size={17} />
              <span>Start Free School Pilot — no card, no payment</span>
            </a>
            <p className="text-sm text-white/90">
              Contact: <a href={`mailto:${CONTACT_EMAIL}`} className="font-bold text-[#D4A017] underline underline-offset-4">{CONTACT_EMAIL}</a>
            </p>
          </div>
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

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-sm">
          <span className="font-bold text-[#D4A017]">About &amp; Legal:</span>
          {FOOTER_LEGAL_LINKS.map((link, idx) => (
            <React.Fragment key={link.id}>
              <a
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.id)}
                className="text-white/90 hover:text-[#D4A017] underline-offset-4 hover:underline font-medium py-1"
              >
                {link.label}
              </a>
              {idx < FOOTER_LEGAL_LINKS.length - 1 && (
                <span className="text-white/30" aria-hidden="true">|</span>
              )}
            </React.Fragment>
          ))}
                  <span className="text-white/30" aria-hidden="true">|</span>
          <ReportProblemButton />
        </div>

        <SocialLinks variant="dark" className="text-xs sm:text-sm" />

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
