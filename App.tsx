
import React, { useState, useEffect, useCallback, useMemo, useRef, useTransition, Suspense, lazy } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { SEOHead } from './components/SEOHead.tsx';
import { OfflineBanner } from './components/OfflineBanner.tsx';
import { SiteTopNav, SiteFooter } from './components/SiteNavigation.tsx';
import { 
  Users, 
  BookOpen, 
  Sparkles, 
  LayoutDashboard, 
  Menu, 
  X, 
  Dumbbell, 
  Target, 
  ShieldCheck, 
  TrendingUp, 
  Wrench, 
  Wifi, 
  AlertTriangle, 
  CalendarRange, 
  RotateCcw, 
  Loader2, 
  GraduationCap, 
  Trophy, 
  Microscope, 
  Book, 
  Activity, 
  AlertCircle, 
  ClipboardList, 
  ClipboardCheck, 
  FileText, 
  UserCheck, 
  Mail, 
  Zap, 
  Shield, 
  Video, 
  Terminal,
  School,
  MessageSquareHeart,
  LifeBuoy,
  Camera,
  Clock
} from 'lucide-react';
import Dashboard from './components/Dashboard.tsx';
import AIPlanner from './components/AIPlanner.tsx';
import ComplianceAdvisor from './components/ComplianceAdvisor.tsx';
import About from './components/About.tsx';
import Contact from './components/Contact.tsx';
import KheloIndia from './components/KheloIndia.tsx';
import Logo from './components/Logo.tsx';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import Auth from './components/Auth.tsx';
import PrincipalDashboard from './components/PrincipalDashboard.tsx';
import PricingAndPlans from './components/PricingAndPlans.tsx';
import PracticalAssessmentHub from './components/PracticalAssessmentHub.tsx';
import WelcomeOnboardingModal from './components/WelcomeOnboardingModal.tsx';
import CbsePhysicalEducationPage from './components/seo/CbsePhysicalEducationPage.tsx';
import KheloIndiaFitnessPage from './components/seo/KheloIndiaFitnessPage.tsx';
import AiLessonPlannerPage from './components/seo/AiLessonPlannerPage.tsx';
import PeAssessmentPage from './components/seo/PeAssessmentPage.tsx';
import { SeoToolLandingPage } from './components/seo/SeoToolLandingPage.tsx';
import { ResourcesPage } from './components/seo/ResourcesPage.tsx';
import { EventsPage } from './components/EventsPage.tsx';
import type { ResourceSlug } from './components/seo/resourcesData.ts';
import { GlobalSearch } from './components/GlobalSearch.tsx';
import { UserSupportModal } from './components/UserSupportModal.tsx';
import TeacherFeedbackModal from './components/TeacherFeedbackModal.tsx';
import PrivacyPolicyPage from './components/privacy/PrivacyPolicyPage.tsx';
import { NotFoundPage } from './components/NotFoundPage.tsx';
// Eager (not lazy): Report is a core teacher route — a lazy chunk that a
// deploy invalidates must never block it again (permanent stale-chunk fix).
import FitnessReports from './components/FitnessReports.tsx';
import { lazyWithRetry } from './utils/lazyWithRetry.ts';

// Lazy-loaded heavy & secondary modules to keep initial mobile load under 3 seconds
const YearlyPlanner = lazyWithRetry(() => import('./components/YearlyPlanner.tsx'));
const SkillMastery = lazyWithRetry(() => import('./components/SkillMastery.tsx'));
const AIToolCenter = lazyWithRetry(() => import('./components/AIToolCenter.tsx'));
const TheoryHub = lazyWithRetry(() => import('./components/TheoryHub.tsx'));
const RulesBot = lazyWithRetry(() => import('./components/RulesBot.tsx'));
const FitnessDashboard = lazyWithRetry(() => import('./components/FitnessDashboard.tsx'));
const StudentManagement = lazyWithRetry(() => import('./components/StudentManagement.tsx'));
const TeamManagement = lazyWithRetry(() => import('./components/TeamManagement.tsx'));
const TestPaperGenerator = lazyWithRetry(() => import('./components/TestPaperGenerator.tsx'));
const TournamentMaker = lazyWithRetry(() => import('./components/TournamentMaker.tsx'));
const LiveTournamentViewer = lazyWithRetry(() => import('./components/tournament/LiveTournamentViewer.tsx'));
const ParentLetters = lazyWithRetry(() => import('./components/ParentLetters.tsx'));
const ParentReportPage = lazyWithRetry(() =>
  import('./components/ParentReportPage.tsx').then((m) => ({ default: m.ParentReportPage }))
);
const AcademyProfilePage = lazyWithRetry(() =>
  import('./components/AcademyProfilePage.tsx').then((m) => ({ default: m.AcademyProfilePage }))
);
const ClassroomWidgets = lazyWithRetry(() => import('./components/ClassroomWidgets.tsx'));
const FitnessManagementIntro = lazyWithRetry(() => import('./components/FitnessManagementIntro.tsx'));
const SchoolAdmin = lazyWithRetry(() => import('./components/SchoolAdmin.tsx'));
const SkillAnalysis = lazyWithRetry(() => import('./components/SkillAnalysis.tsx'));
const AdminLogs = lazyWithRetry(() => import('./components/AdminLogs.tsx'));
const DepartmentWorkloadPlanner = lazyWithRetry(() => import('./components/DepartmentWorkloadPlanner.tsx'));
const AcademicWeeklyPlanner = lazyWithRetry(() => import('./components/AcademicWeeklyPlanner.tsx'));
const DepartmentOffice = lazyWithRetry(() => import('./components/DepartmentOffice.tsx'));
const BrandWelcomeHub = lazyWithRetry(() => import('./components/BrandWelcomeHub.tsx'));
import type { CoachingSubTab } from './components/coaching/CoachingAcademyHub.tsx';
const CoachingAcademyHub = lazyWithRetry(() =>
  import('./components/coaching/CoachingAcademyHub.tsx').then((m) => ({ default: m.CoachingAcademyHub }))
);
const UnifiedPhysicalDevelopmentHub = lazyWithRetry(() =>
  import('./components/fitness/UnifiedPhysicalDevelopmentHub.tsx').then((m) => ({
    default: m.UnifiedPhysicalDevelopmentHub
  }))
);
const AICameraFitnessModule = lazyWithRetry(() =>
  import('./components/fitness/AICameraFitnessModule.tsx').then((m) => ({
    default: m.AICameraFitnessModule
  }))
);
const SuperAdminDashboard = lazyWithRetry(() => import('./components/SuperAdminDashboard.tsx'));

import { logError } from './services/logService.ts';
import { fitnessService } from './services/fitnessService.ts';
import { offlineCacheService, type IdleTimeoutMinutes } from './services/offlineCacheService.ts';
import { auth, db } from './services/firebase.ts';
import { doc, getDoc } from 'firebase/firestore';
import { formatPassDate } from './utils/softGate.ts';
import { onAuthStateChanged, User as FirebaseUser, signOut } from 'firebase/auth';
import {
  trackEvent,
  trackPageView,
  trackRoutePageViewOnce,
  setAnalyticsUser,
  normalizeAnalyticsPath,
  buildCanonicalAnalyticsLocation
} from './services/analytics.ts';
import { toast, SHOW_TOAST_EVENT, SHOW_CONFIRM_EVENT, ToastConfig, ConfirmConfig } from './services/toast.ts';
import { userActivityService } from './services/userActivityService.ts';
import { isBrandSuperAdmin, SchoolMember } from './types.ts';
import { resolveUserAccessLevel, getAccessLevelMeta, UserAccessLevel } from './utils/accessControl.ts';
import { purgeLegacyAcademyDemoStorage } from './utils/academyDemoPurge.ts';

const isVerifiedSuperAdminUser = (u?: FirebaseUser | null): boolean =>
  Boolean(u && u.emailVerified === true && isBrandSuperAdmin(u.email));

type Tab = 'dashboard' | 'not-found' | 'super-admin-dashboard' | 'cbse-physical-education' | 'khelo-india-fitness-assessment' | 'ai-pe-lesson-planner' | 'physical-education-assessment' | 'cbse-class-12-pe-practical' | 'khelo-india-fitness-test-calculator' | 'cbse-pe-lesson-planner' | 'cbse-pe-record-file' | 'school-tournament-fixture-generator' | 'planner' | 'yearly' | 'weekly-planner' | 'skillmastery' | 'workload-planner' | 'compliance' | 'tools' | 'theory' | 'khelo' | 'ai-camera-fitness' | 'rules' | 'fitness' | 'cbse-practical' | 'physical-development' | 'coaching-assessment' | 'coaching-academy' | 'testpaper' | 'tournament-fixtures' | 'parentletters' | 'widgets' | 'school-results' | 'school-students' | 'school-teams' | 'school-overview' | 'school-admin' | 'skill-analysis' | 'logs' | 'fitness-reports' | 'about' | 'contact' | 'privacy' | 'terms' | 'principal-dashboard' | 'department-office' | 'brand-welcome' | 'subscription-plans' | 'resources' | 'resources/cbse-class-12-pe-viva-questions' | 'resources/cbse-class-12-pe-practical-file-format' | 'resources/khelo-india-fitness-test-guide' | 'resources/cbse-hpe-strands-explained' | 'resources/cbse-pe-lesson-plan-format' | 'events' | 'events/inter-school-football-tournament-2026';

const CANONICAL_TAB_MAP: Partial<Record<Tab, Tab>> = {
  'planner': 'cbse-pe-lesson-planner',
  'ai-pe-lesson-planner': 'cbse-pe-lesson-planner',
  'khelo': 'khelo-india-fitness-test-calculator',
  'khelo-india-fitness-assessment': 'khelo-india-fitness-test-calculator',
  'cbse-practical': 'cbse-class-12-pe-practical',
  'tournament-fixtures': 'school-tournament-fixture-generator'
};

const canonicalizeTab = (tab: Tab): Tab => CANONICAL_TAB_MAP[tab] || tab;

const TAB_ROUTES: Record<Tab, string> = {
  'dashboard': '/',
  'not-found': '/404',
  'super-admin-dashboard': '/super-admin',
  'brand-welcome': '/welcome',
  'coaching-academy': '/coaching-academy',
  'coaching-assessment': '/coaching-assessment',
  'cbse-class-12-pe-practical': '/cbse-class-12-pe-practical',
  'khelo-india-fitness-test-calculator': '/khelo-india-fitness-test-calculator',
  'cbse-pe-lesson-planner': '/cbse-pe-lesson-planner',
  'cbse-pe-record-file': '/cbse-pe-record-file',
  'school-tournament-fixture-generator': '/school-tournament-fixture-generator',
  'cbse-physical-education': '/cbse-physical-education',
  'khelo-india-fitness-assessment': '/khelo-india-fitness-test-calculator',
  'ai-pe-lesson-planner': '/cbse-pe-lesson-planner',
  'physical-education-assessment': '/physical-education-assessment',
  'planner': '/cbse-pe-lesson-planner',
  'yearly': '/yearly-planner',
  'weekly-planner': '/weekly-planner',
  'workload-planner': '/workload-planner',
  'skillmastery': '/skill-progressions',
  'theory': '/theory',
  'physical-development': '/physical-development',
  'fitness': '/fitness-tests',
  'cbse-practical': '/cbse-class-12-pe-practical',
  'khelo': '/khelo-india-fitness-test-calculator',
  'ai-camera-fitness': '/ai-camera-fitness',
  'tournament-fixtures': '/school-tournament-fixture-generator',
  'testpaper': '/testpaper',
  'skill-analysis': '/skill-analysis',
  'rules': '/rules',
  'principal-dashboard': '/principal-dashboard',
  'department-office': '/department-office',
  'parentletters': '/parent-letters',
  'widgets': '/widgets',
  'compliance': '/compliance',
  'tools': '/tools',
  'school-overview': '/school-fitness-database',
  'school-students': '/students',
  'school-results': '/school-results',
  'fitness-reports': '/fitness-reports',
  'school-teams': '/teams',
  'school-admin': '/school-admin',
  'logs': '/logs',
  'subscription-plans': '/pricing',
  'privacy': '/privacy',
  'terms': '/terms',
  'about': '/about',
  'contact': '/contact',
  'resources': '/resources',
  'resources/cbse-class-12-pe-viva-questions': '/resources/cbse-class-12-pe-viva-questions',
  'resources/cbse-class-12-pe-practical-file-format': '/resources/cbse-class-12-pe-practical-file-format',
  'resources/khelo-india-fitness-test-guide': '/resources/khelo-india-fitness-test-guide',
  'resources/cbse-hpe-strands-explained': '/resources/cbse-hpe-strands-explained',
  'resources/cbse-pe-lesson-plan-format': '/resources/cbse-pe-lesson-plan-format',
  'events': '/events',
  'events/inter-school-football-tournament-2026': '/events/inter-school-football-tournament-2026',
};

const PROTECTED_ROUTE_COPY: Record<string, { title: string; subtitle: string; badge: string }> = {
  'school-students': {
    badge: 'Student Directory',
    title: 'Sign In Required for Student Directory',
    subtitle: 'Sign in with your school educator account to enroll students, manage class rosters, and sync student fitness profiles.',
  },
  'school-results': {
    badge: 'Live Results',
    title: 'Sign In Required for Live Results',
    subtitle: 'Sign in with your school educator account to inspect live student fitness test submissions and class benchmarks.',
  },
  'fitness-reports': {
    badge: 'Fitness Reports',
    title: 'Sign In Required for Fitness Reports',
    subtitle: 'Sign in with your school educator account to generate, filter, and print student fitness and health report cards.',
  },
  'school-teams': {
    badge: 'Teams & Classes',
    title: 'Sign In Required for Teams & Classes',
    subtitle: 'Sign in with your school educator account to organize school houses, grade squads, and team rosters.',
  },
  'school-admin': {
    badge: 'School Settings',
    title: 'Sign In Required for School Settings',
    subtitle: 'Sign in as a school administrator or PE teacher to configure school branding, report headers, and staff access.',
  },
  'logs': {
    badge: 'System Logs',
    title: 'Sign In Required for System Logs',
    subtitle: 'Sign in with your educator account to inspect real-time diagnostic logs and sync audit records.',
  },
  'principal-dashboard': {
    badge: 'Principal Dashboard',
    title: 'Sign In Required for Principal Dashboard',
    subtitle: 'Sign in with your school educator or administrator account to inspect school fitness coverage, practical scores, and compliance dashboards.',
  },
  'super-admin-dashboard': {
    badge: 'Super Admin Hub',
    title: 'Sign In Required for Super Admin Hub',
    subtitle: 'Sign in with the authorized brand administrator account to view registered schools, teachers, and platform analytics.',
  },
};

// Helper to extract live tournament ID from /live/:id or ?live=:id
const getLiveTournamentIdFromLocation = (): string | null => {
  if (typeof window === 'undefined') return null;
  const pathname = window.location.pathname || '';
  const pathMatch = /^\/live\/([a-zA-Z0-9_-]+)\/?$/i.exec(pathname);
  if (pathMatch && pathMatch[1]) {
    return pathMatch[1];
  }
  const searchParams = new URLSearchParams(window.location.search);
  const queryId = searchParams.get('live');
  if (queryId && /^[a-zA-Z0-9_-]+$/.test(queryId)) {
    return queryId;
  }
  return null;
};

// Helper to extract parent report token from /parent-report/:token (public, no login)
const getParentReportTokenFromLocation = (): string | null => {
  if (typeof window === 'undefined') return null;
  const pathMatch = /^\/parent-report\/([A-Za-z0-9_-]+)\/?$/.exec(window.location.pathname || '');
  return pathMatch && pathMatch[1] ? pathMatch[1] : null;
};

// Helper to extract academy slug from /academy/:slug (public profile)
const getAcademySlugFromLocation = (): string | null => {
  if (typeof window === 'undefined') return null;
  const pathMatch = /^\/academy\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/.exec(window.location.pathname || '');
  return pathMatch && pathMatch[1] ? pathMatch[1] : null;
};

// Helper to determine initial tab from URL pathname, query, or hash
const getInitialTab = (): Tab => {
  if (typeof window === 'undefined') return 'dashboard';
  
  const path = window.location.pathname.replace(/^\/+/, '').replace(/\/+$/, '').toLowerCase();
  const hash = window.location.hash.replace(/^#+/, '').toLowerCase();

  if (path === 'privacy' && hash === 'terms') return 'terms';

  const seoPathMap: Record<string, Tab> = {
    'cbse-class-12-pe-practical': 'cbse-class-12-pe-practical',
    'khelo-india-fitness-test-calculator': 'khelo-india-fitness-test-calculator',
    'cbse-pe-lesson-planner': 'cbse-pe-lesson-planner',
    'cbse-pe-record-file': 'cbse-pe-record-file',
    'school-tournament-fixture-generator': 'school-tournament-fixture-generator',
    'cbse-physical-education': 'cbse-physical-education',
    'khelo-india-fitness-assessment': 'khelo-india-fitness-test-calculator',
    'ai-pe-lesson-planner': 'cbse-pe-lesson-planner',
    'physical-education-assessment': 'physical-education-assessment',
    'coaching-academy': 'coaching-academy',
    'coaching-assessment': 'coaching-assessment',
    'theory': 'theory',
    'resources': 'resources',
    'resources/cbse-class-12-pe-viva-questions': 'resources/cbse-class-12-pe-viva-questions',
    'resources/cbse-class-12-pe-practical-file-format': 'resources/cbse-class-12-pe-practical-file-format',
    'resources/khelo-india-fitness-test-guide': 'resources/khelo-india-fitness-test-guide',
    'resources/cbse-hpe-strands-explained': 'resources/cbse-hpe-strands-explained',
    'resources/cbse-pe-lesson-plan-format': 'resources/cbse-pe-lesson-plan-format',
    'events': 'events',
    'events/inter-school-football-tournament-2026': 'events/inter-school-football-tournament-2026',
  };

  const hashToTab: Record<string, Tab> = {
    'home': 'dashboard',
    'index': 'dashboard',
    'index.html': 'dashboard',
    'dashboard': 'dashboard',
    'physical-development': 'physical-development',
    'development-profile': 'physical-development',
    'cbse-practical': 'cbse-class-12-pe-practical',
    'cbse-practical-alt': 'cbse-class-12-pe-practical',
    'coaching-academy': 'coaching-academy',
    'coaching-assessment': 'coaching-assessment',
    'lesson-planner': 'cbse-pe-lesson-planner',
    'planner': 'cbse-pe-lesson-planner',
    'yearly-planner': 'yearly',
    'curriculum': 'yearly',
    'weekly-planner': 'weekly-planner',
    'workload-planner': 'workload-planner',
    'skill-progressions': 'skillmastery',
    'skillmastery': 'skillmastery',
    'theory': 'theory',
    'fitness-tests': 'fitness',
    'fitness': 'fitness',
    'khelo-india': 'khelo-india-fitness-test-calculator',
    'khelo': 'khelo-india-fitness-test-calculator',
    'ai-camera-fitness': 'ai-camera-fitness',
    'tournament-fixtures': 'school-tournament-fixture-generator',
    'testpaper': 'testpaper',
    'skill-analysis': 'skill-analysis',
    'rules': 'rules',
    'principal-dashboard': 'principal-dashboard',
    'department-office': 'department-office',
    'parent-letters': 'parentletters',
    'parentletters': 'parentletters',
    'widgets': 'widgets',
    'compliance': 'compliance',
    'hpe-sewa': 'compliance',
    'tools': 'tools',
    'school-fitness-database': 'school-overview',
    'school-overview': 'school-overview',
    'students': 'school-students',
    'school-students': 'school-students',
    'school-results': 'school-results',
    'teams': 'school-teams',
    'school-teams': 'school-teams',
    'fitness-reports': 'fitness-reports',
    'school-admin': 'school-admin',
    'logs': 'logs',
    'super-admin': 'super-admin-dashboard',
    'super-admin-dashboard': 'super-admin-dashboard',
    'pricing': 'subscription-plans',
    'welcome': 'brand-welcome',
    'brand-welcome': 'brand-welcome',
    'privacy': 'privacy',
    'privacy-policy': 'privacy',
    'terms': 'terms',
    'about': 'about',
    'contact': 'contact'
  };

  if (seoPathMap[path]) return seoPathMap[path];
  if (hashToTab[path]) return hashToTab[path];
  if (!path) {
    if (seoPathMap[hash]) return seoPathMap[hash];
    if (hashToTab[hash]) return hashToTab[hash];
    const savedWs = localStorage.getItem('smartpe_active_workspace');
    return savedWs === 'academy' ? 'coaching-academy' : 'dashboard';
  }
  // Unknown path: show the 404 view instead of silently landing on the
  // homepage (soft-404). /login and /live/:id are handled separately.
  if (path === 'login' || /^live\/[a-z0-9_-]+$/i.test(path) || /^parent-report\/[a-z0-9_-]+$/i.test(path) || /^academy\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path)) return 'dashboard';
  return 'not-found';
};

import { BoardType, Language } from './types.ts';

// Static Navigation Catalog (Moved outside to ensure stable memory reference)
const navigation = [
  { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },

  {
    section: 'Core Tools',
    items: [
      { id: 'planner', name: 'PE Lesson Plan', icon: Sparkles, subtitle: 'Generate today\'s PE lesson in under 60 seconds.' },
      { id: 'physical-development', name: 'PE Fitness & Development', icon: Activity, isNew: true, subtitle: 'Fitness tests & BMI, 100-mark term grading (30+20+50) & report cards.' },
      { id: 'khelo', name: 'Khelo India Battery', icon: Trophy, subtitle: 'Standardized fitness battery tests and student profiles.' },
      { id: 'cbse-practical', name: 'CBSE Practical (30M)', icon: ClipboardCheck, subtitle: 'Class 11 & 12 30-mark practical scoring & award sheet.' },
      { id: 'fitness-reports', name: 'Fitness Reports', icon: FileText, protected: true, subtitle: 'Generate progress and performance reports.' },
      { id: 'coaching-academy', name: 'Coaching & Academy', icon: Trophy, isNew: true, subtitle: 'Individual player development, sports library, assessments & parent reports.' }
    ]
  },

  {
    section: 'More Tools / Beta',
    items: [
      { id: 'yearly', name: 'Yearly Planner', icon: CalendarRange, subtitle: 'Auto-map 40 weeks of PE for your classes.' },
      { id: 'weekly-planner', name: 'Weekly Academic Planner', icon: CalendarRange, subtitle: '1-click lesson & homework splitter for classes.' },
      { id: 'workload-planner', name: 'Workload & Timetable', icon: CalendarRange, subtitle: 'Schedules, curriculum slots, and lessons suggester.' },
      { id: 'skillmastery', name: 'Skill Progressions', icon: Target, subtitle: 'Long-term curriculum maps and checklists.' },
      { id: 'theory', name: 'Theory Master (CBSE)', icon: GraduationCap, subtitle: 'Resources matched to CBSE guidelines.' },
      { id: 'ai-camera-fitness', name: 'AI Camera Fitness (SAI)', icon: Camera, isNew: true, subtitle: 'One-click MediaPipe rep counter, 50m tripwire & SAI percentiles.' },
      { id: 'tournament-fixtures', name: 'Tournament Fixtures', icon: Trophy, subtitle: 'Generate Knockout Brackets & Round Robin League schedules.' },
      { id: 'testpaper', name: 'Question Paper Generator', icon: ClipboardList, subtitle: 'Create MCQ and theory papers for PE.' },
      { id: 'skill-analysis', name: 'Skill Analysis Lab', icon: Video, subtitle: 'Compare and analyze sports techniques.' },
      { id: 'rules', name: 'Game Rules Bot', icon: Book, subtitle: 'Ask AI about sports rules and doubts.' },
      { id: 'principal-dashboard', name: 'Principal Dashboard', icon: ShieldCheck, subtitle: 'Deliver inspection-ready reports to decision makers.' },
      { id: 'school-students', name: 'Student Directory', icon: Users, protected: true },
      { id: 'school-overview', name: 'School Fitness Database', icon: Zap, subtitle: 'Store and track every student\'s scores.' },
      { id: 'school-results', name: 'Live Results', icon: Activity, protected: true },
      { id: 'department-office', name: 'PE Department Office', icon: ClipboardList, subtitle: 'Substitute plans, equipment logs, and house points.' },
      { id: 'parentletters', name: 'Parent Letters', icon: Mail, subtitle: 'Draft ready-to-print letters for parents.' },
      { id: 'school-teams', name: 'Teams/Classes', icon: UserCheck, protected: true },
      { id: 'widgets', name: 'PE Classroom Widgets', icon: Zap, subtitle: 'Interactive timers and tools.' },
      { id: 'compliance', name: 'HPE + SEWA Compliance', icon: ShieldCheck, subtitle: 'CBSE and NEP 2020 alignment.' },
      { id: 'tools', name: 'AI Tool Center', icon: Wrench, subtitle: 'AI tools that save you time daily.' },
      { id: 'school-admin', name: 'School Settings', icon: Shield, protected: true, subtitle: 'Manage school profile, logo branding, and add/remove teachers.' },
      { id: 'logs', name: 'System Logs', icon: Terminal, protected: true, superAdminOnly: true, subtitle: 'Monitor real-time error reports.' }
    ]
  },

  {
    section: 'Corporate Info',
    items: [
      { id: 'brand-welcome', name: 'Brand & Email Console', icon: Sparkles, superAdminOnly: true, subtitle: 'Internal Brevo diagnostics, nurture simulator & welcome email templates.' },
      { id: 'subscription-plans', name: 'Pricing / Pilot', icon: Zap, subtitle: 'View 1-Term Free Pilot & affordable school plans.' },
      { id: 'privacy', name: 'Privacy & Terms', icon: ShieldCheck, subtitle: 'Data privacy policy, student protection & terms.' },
      { id: 'about', name: 'About SmartPE India', icon: GraduationCap, subtitle: 'Meet the founder L Samy and our mission.' },
      { id: 'contact', name: 'Contact & Support', icon: Mail, subtitle: 'Get help, report a bug, or collaborate directly.' }
    ]
  },

  {
    section: 'Super Admin',
    items: [
      { id: 'super-admin-dashboard', name: 'Super Admin Hub', icon: Shield, protected: true, superAdminOnly: true, subtitle: 'Registered schools, assigned teachers, app usage, downloads & teacher feedback.' }
    ]
  }
];

const getSectionHeaderMeta = (tab: Tab): { title: string; section: string } => {
  const canonical = canonicalizeTab(tab);
  const explicit: Partial<Record<Tab, { title: string; section: string }>> = {
    'terms': { title: 'Terms of Service', section: 'Corporate Info' },
    'privacy': { title: 'Privacy Policy & Terms', section: 'Corporate Info' },
    'cbse-pe-record-file': { title: 'CBSE PE Record File', section: 'Assess' },
    'cbse-pe-lesson-planner': { title: 'PE Lesson Plan', section: 'Plan' },
    'khelo-india-fitness-test-calculator': { title: 'Khelo India Battery', section: 'Assess' },
    'cbse-class-12-pe-practical': { title: 'CBSE Practical (30M)', section: 'Assess' },
    'school-tournament-fixture-generator': { title: 'Tournament Fixtures', section: 'Assess' },
    'cbse-physical-education': { title: 'CBSE Physical Education', section: 'Curriculum Guide' },
    'khelo-india-fitness-assessment': { title: 'Khelo India Assessment', section: 'Curriculum Guide' },
    'ai-pe-lesson-planner': { title: 'AI PE Lesson Planner', section: 'Curriculum Guide' },
    'physical-education-assessment': { title: 'PE Assessment Guide', section: 'Curriculum Guide' },
    'resources': { title: 'Free Resources', section: 'Resources' },
    'not-found': { title: 'Page Not Found', section: 'SmartPE India' }
  };
  if (explicit[canonical]) return explicit[canonical]!;

  for (const item of navigation) {
    if ('section' in item && item.items) {
      const match = item.items.find((sub: any) => canonicalizeTab(sub.id as Tab) === canonical);
      if (match) return { title: match.name, section: item.section };
    } else if ('id' in item && canonicalizeTab(item.id as Tab) === canonical) {
      return { title: item.name, section: 'School PE Department' };
    }
  }
  return { title: 'Dashboard', section: 'School PE Department' };
};

// Static permission selector
const isProtectedTab = (tabId: string) => {
  const canonical = canonicalizeTab(tabId as Tab);
  for (const item of navigation) {
    if ('section' in item && item.items) {
      if (item.items.some((i: any) => canonicalizeTab(i.id as Tab) === canonical && i.protected)) return true;
    } else if ('id' in item && canonicalizeTab((item as any).id as Tab) === canonical && (item as any).protected) {
      return true;
    }
  }
  return false;
};

// Memoized Mobile Header Component
interface MobileHeaderProps {
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
  schoolName?: string | null;
  schoolLogo?: string | null;
}
const MobileHeader: React.FC<MobileHeaderProps> = React.memo(({ isSidebarOpen, setIsSidebarOpen, schoolName, schoolLogo }) => {
  return (
    <header className="lg:hidden sticky top-0 bg-white/95 backdrop-blur-xl text-slate-900 px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 z-30 border-b border-slate-200 shadow-sm overflow-hidden print:hidden">
      <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
        <button 
          type="button"
          onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
          className="relative z-10 min-w-[44px] min-h-[44px] p-2 bg-slate-50 border border-slate-200 rounded-xl active:scale-90 transition-all flex items-center justify-center hover:bg-slate-100 text-[#0D2B52] shrink-0 cursor-pointer"
          aria-label="Toggle Navigation Menu"
          aria-expanded={isSidebarOpen}
        >
          {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <div className="min-w-0 flex-1 overflow-hidden flex items-center">
          <Logo variant="color" size="md" showTagline={true} customLogoUrl={schoolLogo} customSchoolName={schoolName} />
        </div>
      </div>
    </header>
  );
});

// Memoized Sidebar Component to isolate re-render triggers during tab transition
interface SidebarProps {
  activeTab: Tab;
  handleTabChange: (tabId: Tab) => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
  apiStatus: 'checking' | 'ok' | 'missing' | 'quota';
  handleSelectKey: () => void;
  user: FirebaseUser | null;
  handleLogout: () => void;
  setIsAuthView: (view: boolean) => void;
  schoolName?: string | null;
  schoolLogo?: string | null;
  activeWorkspace: 'school' | 'academy';
  setActiveWorkspace: (ws: 'school' | 'academy') => void;
  onOpenFeedback: () => void;
  accessLevel: UserAccessLevel;
}
const Sidebar: React.FC<SidebarProps> = React.memo(({
  activeTab,
  handleTabChange,
  isSidebarOpen,
  setIsSidebarOpen,
  apiStatus,
  handleSelectKey,
  user,
  handleLogout,
  setIsAuthView,
  schoolName,
  schoolLogo,
  activeWorkspace,
  setActiveWorkspace,
  onOpenFeedback,
  accessLevel
}) => {
  const accessMeta = getAccessLevelMeta(accessLevel);
  return (
    <aside className={`
      fixed inset-y-0 left-0 z-50 w-80 lg:w-72 max-w-[85vw] bg-[#0D2B52] text-white flex flex-col h-[100dvh] lg:h-full overflow-hidden transform transition-[transform,visibility,opacity] duration-300 ease-out lg:relative lg:translate-x-0 lg:visible lg:pointer-events-auto lg:opacity-100
      ${isSidebarOpen ? 'translate-x-0 visible pointer-events-auto opacity-100' : '-translate-x-full invisible pointer-events-none opacity-0'}
      border-r border-[#D4A017]/25
      print:hidden
    `}>
      {/* Sidebar Header with Logo and Close Button (Mobile & Tablet Only) */}
      <div className="p-5 lg:p-6 flex items-center gap-2 border-b border-white/10 lg:border-b-0 shrink-0">
        <a
          href="/"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            handleTabChange('dashboard');
          }}
          className="min-w-0 flex-1 overflow-hidden block focus:outline-none"
          aria-label="SmartPE India Home"
        >
          <Logo variant="light" className="origin-left" customLogoUrl={schoolLogo} customSchoolName={schoolName} />
        </a>
        <button 
          type="button"
          onClick={() => setIsSidebarOpen(false)}
          className="lg:hidden ml-auto flex-shrink-0 min-w-[44px] min-h-[44px] p-2.5 bg-white/10 border border-white/15 rounded-2xl active:scale-90 transition-all flex items-center justify-center hover:bg-white/20 text-white/80 hover:text-white cursor-pointer"
          aria-label="Close Navigation Menu"
        >
          <X size={18} />
        </button>
      </div>

      {/* Workspace Switcher Selector */}
      <div className="mx-4 lg:mx-5 mb-4 p-1.5 bg-[#081C38] border border-white/15 rounded-2xl shadow-inner">
        <div className="text-[10px] font-black uppercase tracking-widest text-white/75 px-2 py-1 mb-1 flex items-center justify-between">
          <span>Active Workspace</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveWorkspace('school');
              localStorage.setItem('smartpe_active_workspace', 'school');
              handleTabChange('dashboard');
            }}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl font-black text-[11px] uppercase tracking-wider transition-all whitespace-nowrap ${
              activeWorkspace === 'school'
                ? 'bg-[#0D2B52] text-white border border-[#D4A017] shadow-lg'
                : 'text-white/75 hover:text-white hover:bg-white/10'
            }`}
          >
            <School size={14} className="shrink-0" />
            <span>School PE</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveWorkspace('academy');
              localStorage.setItem('smartpe_active_workspace', 'academy');
              handleTabChange('coaching-academy');
            }}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl font-black text-[11px] uppercase tracking-wider transition-all whitespace-nowrap ${
              activeWorkspace === 'academy'
                ? 'bg-[#D4A017] text-[#0D2B52] shadow-lg'
                : 'text-white/75 hover:text-white hover:bg-white/10'
            }`}
          >
            <Trophy size={14} className="shrink-0" />
            <span>Academy</span>
          </button>
        </div>
      </div>

      {/* API Status Badge - Interactive */}
      <div className="mx-4 lg:mx-5 mb-4">
        <button 
          onClick={handleSelectKey}
          className="w-full bg-white/10 border border-white/15 rounded-2xl p-3 flex items-center justify-between hover:bg-white/15 transition-all group"
        >
          <div className="flex items-center space-x-3">
            <div className={`w-2 h-2 rounded-full ${
              apiStatus === 'ok' 
                ? 'bg-emerald-400' 
                : 'bg-[#D4A017]'
            }`}></div>
            <div className="flex flex-col items-start">
              <span className="text-[10px] font-black uppercase tracking-widest text-white">
                {apiStatus === 'ok' ? 'AI Connected' : 'AI Engine Ready'}
              </span>
            </div>
          </div>
          <Wifi size={12} className="text-white/75 group-hover:text-white transition-colors" />
        </button>
      </div>

      <nav aria-label="Sidebar Navigation" className="mt-2 px-3 lg:px-4 space-y-1.5 flex-1 min-h-0 overflow-y-auto custom-scrollbar">
        {navigation.map((item, idx) => {
          if ('section' in item && item.items) {
            const visibleItems = item.items.filter(
              (subItem: any) => !subItem.superAdminOnly || isVerifiedSuperAdminUser(user)
            );
            if (visibleItems.length === 0) return null;
            return (
              <div key={`section-${idx}`} className="py-2.5">
                <p className="px-4 mb-2 text-[10px] font-black text-[#D4A017]/90 uppercase tracking-[0.2em]">{item.section}</p>
                <div className="space-y-1">
                  {visibleItems.map((subItem) => {
                    const targetTab = canonicalizeTab(subItem.id as Tab);
                    const href = TAB_ROUTES[targetTab] || '/';
                    const isActive =
                      canonicalizeTab(activeTab) === targetTab ||
                      (subItem.id === 'privacy' && activeTab === 'terms');
                    return (
                      <a
                        key={subItem.id}
                        href={href}
                        aria-current={isActive ? 'page' : undefined}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                          e.preventDefault();
                          handleTabChange(subItem.id as Tab);
                        }}
                        className={`
                          w-full flex items-center justify-start text-left space-x-3.5 px-4 py-3 rounded-2xl transition-colors duration-75 relative group
                          ${isActive
                            ? 'bg-white text-[#0D2B52] shadow-lg shadow-black/15 font-black font-sans'
                            : 'text-white/80 hover:bg-white/10 hover:text-white font-bold font-sans'}
                        `}
                      >
                        <subItem.icon size={18} className={`flex-shrink-0 transition-colors duration-75 ${isActive ? 'text-[#0D2B52]' : 'text-white/70 group-hover:text-white'}`} />
                        <span className="text-[13px] tracking-wide uppercase font-display text-left flex-1 leading-snug">{subItem.name}</span>
                      </a>
                    );
                  })}
                </div>
              </div>
            );
          }
          if ('id' in item) {
            const targetTab = canonicalizeTab(item.id as Tab);
            const href = TAB_ROUTES[targetTab] || '/';
            const isActive = canonicalizeTab(activeTab) === targetTab;
            return (
              <a
                key={item.id}
                href={href}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  handleTabChange(item.id as Tab);
                }}
                className={`
                  w-full flex items-center justify-start text-left space-x-3.5 px-4 py-3 rounded-2xl transition-colors duration-75 relative group
                  ${isActive
                    ? 'bg-white text-[#0D2B52] shadow-lg shadow-black/15 font-black'
                    : 'text-white/80 hover:bg-white/10 hover:text-white font-bold'}
                `}
              >
                <item.icon size={18} className={`flex-shrink-0 transition-colors duration-75 ${isActive ? 'text-[#0D2B52]' : 'text-white/70 group-hover:text-white'}`} />
                <span className="text-[13px] tracking-wide uppercase font-display text-left flex-1 leading-snug">{item.name}</span>
              </a>
            );
          }
          return null;
        })}
      </nav>

      {/* Profile Footer */}
      <div className="shrink-0 p-4 sm:p-5 bg-[#081C38] border-t border-white/10 space-y-2.5">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              onOpenFeedback();
              setIsSidebarOpen(false);
            }}
            className="min-h-[44px] py-2 px-3 bg-white/5 hover:bg-white/10 border border-white/15 text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
          >
            <MessageSquareHeart size={15} className="text-[#D4A017] shrink-0" />
            <span>Feedback</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsSidebarOpen(false);
              window.dispatchEvent(new CustomEvent('smartpe:open_support'));
            }}
            className="min-h-[44px] py-2 px-3 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-200 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
          >
            <LifeBuoy size={15} className="text-emerald-400 shrink-0" />
            <span>Help</span>
          </button>
        </div>

        {user ? (
          <div className="w-full bg-white/5 border border-white/10 rounded-[2rem] p-4 flex items-center space-x-4">
            <div className="relative">
              <div className="w-12 h-12 bg-[#0D2B52] rounded-2xl border-2 border-[#D4A017]/50 flex items-center justify-center text-white font-black text-lg font-display">
                {user.displayName?.charAt(0) || user.email?.charAt(0)}
              </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-[#D4A017] border-2 border-[#081C38] rounded-full"></div>
            </div>
            <div className="overflow-hidden text-left flex-1">
              <p className="text-sm font-black truncate leading-none mb-1 text-white font-display uppercase">{user.displayName || 'Teacher'}</p>
              <p className="text-[10px] text-white/70 font-bold uppercase truncate tracking-widest mb-1">{user.email}</p>
              <span className={`inline-flex px-2 py-0.5 rounded-md border text-[9px] font-black uppercase tracking-wider ${accessMeta.darkBadgeClassName}`}>
                {accessMeta.shortLabel}
              </span>
            </div>
            <button 
              onClick={() => {
                handleLogout();
                setIsSidebarOpen(false);
              }}
              className="p-2 hover:bg-white/10 rounded-xl text-white/70 hover:text-white transition-colors flex items-center justify-center border border-white/15 hover:border-white/30"
              title="Logout"
              style={{ width: '36px', height: '36px' }}
            >
              <RotateCcw size={16} />
            </button>
          </div>
        ) : (
          <button 
            onClick={() => {
              setIsAuthView(true);
              setIsSidebarOpen(false);
            }}
            className="w-full py-4 bg-[#D4A017] text-[#0D2B52] border-2 border-[#D4A017] rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-[#BE8E14] transition-all shadow-md flex items-center justify-center gap-2"
          >
            <Users size={16} />
            <span>Teacher Login</span>
          </button>
        )}
      </div>
    </aside>
  );
});

// Memoized Sticky Header Component to encapsulate Logo and GlobalSearch
interface StickyHeaderProps {
  activeTab: Tab;
  handleTabChange: (tabId: Tab) => void;
  setHighlightStudentId: (id: string | null) => void;
  schoolName?: string | null;
  schoolLogo?: string | null;
  activeWorkspace: 'school' | 'academy';
  setActiveWorkspace: (ws: 'school' | 'academy') => void;
  user?: FirebaseUser | null;
  accessLevel: UserAccessLevel;
  hideOnMobile?: boolean;
}
const StickyHeader: React.FC<StickyHeaderProps> = React.memo(({
  activeTab,
  handleTabChange,
  setHighlightStudentId,
  schoolName,
  schoolLogo,
  activeWorkspace,
  setActiveWorkspace,
  user,
  accessLevel,
  hideOnMobile = false
}) => {
  const accessMeta = getAccessLevelMeta(accessLevel);
  const sectionMeta = getSectionHeaderMeta(activeTab);
  return (
    <div className={`${hideOnMobile ? 'hidden lg:flex' : 'flex'} relative lg:sticky lg:top-0 z-[25] bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 py-2.5 lg:px-8 lg:py-3 print:hidden shadow-sm items-center justify-between gap-4`}>
      {/* Compact desktop context bar (primary brand lockup & workspace switcher live in the left sidebar) */}
      <div className="hidden lg:flex items-center gap-3 min-w-0">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#D4A017] leading-none truncate">
            {schoolName ? schoolName : sectionMeta.section}
          </p>
          <p className="text-sm font-black uppercase tracking-tight text-[#0D2B52] leading-tight mt-0.5 truncate">
            {sectionMeta.title}
          </p>
        </div>

        {/* User Welcome Headline & Access Level Badge */}
        {user && (
          <div className="hidden xl:flex items-center gap-2 px-3 py-1 bg-slate-100 border border-slate-200 rounded-full text-xs font-bold text-slate-700 shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Welcome, <strong className="text-slate-900">{user.displayName || user.email?.split('@')[0] || 'Educator'}</strong></span>
            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-black uppercase ${accessMeta.badgeClassName}`}>
              {accessMeta.shortLabel}
            </span>
          </div>
        )}

        {/* Super Admin Quick Access to Complete Command Center */}
        {isVerifiedSuperAdminUser(user) && (
          <button
            type="button"
            onClick={() => handleTabChange('super-admin-dashboard')}
            className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-extrabold whitespace-nowrap transition-colors shrink-0 cursor-pointer ${
              activeTab === 'super-admin-dashboard'
                ? 'bg-emerald-600 border-emerald-500 text-white'
                : 'bg-[#0D2B52] border-[#D4A017] text-white hover:bg-[#164077]'
            }`}
            title="Super Admin: Registered Schools, Assigned Teachers, App Usage, Downloads & Teacher Feedback"
          >
            <Shield size={13} className={activeTab === 'super-admin-dashboard' ? 'text-white' : 'text-[#D4A017]'} />
            <span>Super Admin Hub</span>
          </button>
        )}
      </div>

      <div className="w-full lg:max-w-sm">
        <GlobalSearch 
          onNavigate={(tabId, data) => {
            handleTabChange(tabId as Tab);
            if (data?.studentId) {
              setHighlightStudentId(data.studentId);
            } else {
              setHighlightStudentId(null);
            }
          }} 
        />
      </div>
    </div>
  );
});

// Memoized Mobile Bottom Navigation component
interface MobileBottomNavProps {
  activeTab: Tab;
  handleTabChange: (tabId: Tab) => void;
  isAcademyMode?: boolean;
  activeAcademyTab?: CoachingSubTab;
  onNavigateAcademyTab?: (subTab: CoachingSubTab) => void;
  dockedFlush?: boolean;
}
const MobileBottomNav: React.FC<MobileBottomNavProps> = React.memo(({
  activeTab,
  handleTabChange,
  isAcademyMode = false,
  activeAcademyTab = 'dashboard',
  onNavigateAcademyTab,
  dockedFlush = false
}) => {
  const schoolItems = useMemo(() => [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Home' },
    { id: 'planner', icon: Sparkles, label: 'Planner' },
    { id: 'testpaper', icon: ClipboardList, label: 'Tests' },
    { id: 'tools', icon: Wrench, label: 'Tools' },
    { id: 'theory', icon: GraduationCap, label: 'Theory' }
  ] as const, []);

  const academyItems = useMemo(() => [
    { id: 'dashboard', icon: Activity, label: 'Home' },
    { id: 'players', icon: Users, label: 'Players' },
    { id: 'assessments', icon: ClipboardCheck, label: 'Assess' },
    { id: 'skill-progress', icon: TrendingUp, label: 'Progress' },
    { id: 'reports', icon: FileText, label: 'Reports' }
  ] as const, []);

  const bottomItems = isAcademyMode ? academyItems : schoolItems;

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className={
        dockedFlush
          ? 'lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-5 items-center z-40 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] overflow-hidden print:hidden'
          : 'lg:hidden fixed bottom-3 left-3 right-3 bg-white/95 backdrop-blur-xl border border-slate-200/80 p-1.5 rounded-[1.5rem] flex justify-around items-center z-40 shadow-[0_8px_30px_rgb(0,0,0,0.08)] print:hidden'
      }
    >
      {bottomItems.map((item) => {
        const isActive = isAcademyMode
          ? activeAcademyTab === item.id
          : canonicalizeTab(activeTab) === canonicalizeTab(item.id as Tab);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              if (isAcademyMode && onNavigateAcademyTab) {
                onNavigateAcademyTab(item.id as CoachingSubTab);
              } else {
                handleTabChange(item.id as Tab);
              }
            }}
            className={`min-h-[44px] flex-1 min-w-0 flex flex-col items-center justify-center py-1.5 px-1 sm:px-3 rounded-2xl transition-all duration-200 active:scale-95 relative ${
              isActive 
                ? 'text-[#0D2B52] bg-[#0D2B52]/10 font-extrabold' 
                : 'text-slate-500 hover:text-[#0D2B52]'
            }`}
          >
            <item.icon size={18} className={`transition-transform duration-200 ${isActive ? 'scale-110 stroke-[2.5px] text-[#0D2B52]' : 'stroke-[2px]'}`} />
            <span className={`text-[10px] font-extrabold uppercase tracking-wider mt-0.5 whitespace-nowrap ${isActive ? 'text-[#0D2B52]' : 'text-slate-500'}`}>
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
});

const App: React.FC = () => {
  const initialTabResolved = useMemo(() => getInitialTab(), []);
  const [activeTab, setActiveTab] = useState<Tab>(initialTabResolved);
  const [isRoutePending, startRouteTransition] = useTransition();
  const [activeWorkspace, setActiveWorkspace] = useState<'school' | 'academy'>(() => {
    if (initialTabResolved === 'coaching-academy' || initialTabResolved === 'coaching-assessment') {
      return 'academy';
    }
    return (localStorage.getItem('smartpe_active_workspace') as 'school' | 'academy') || 'school';
  });
  const [coachingSubTab, setCoachingSubTab] = useState<CoachingSubTab>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState<'checking' | 'ok' | 'missing' | 'quota'>('checking');
  const [aiProviders, setAiProviders] = useState<{ gemini: boolean, groq: boolean }>({ gemini: false, groq: false });
  const [apiSource, setApiSource] = useState<string>('');
  const [debugInfo, setDebugInfo] = useState<any>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [schoolMember, setSchoolMember] = useState<SchoolMember | null>(null);
  const [schoolAdminUid, setSchoolAdminUid] = useState<string | null>(null);
  const accessLevel = useMemo(
    () =>
      resolveUserAccessLevel({
        user,
        member: schoolMember,
        schoolAdminId: schoolAdminUid
      }),
    [user, schoolMember, schoolAdminUid]
  );
  const [schoolBranding, setSchoolBranding] = useState<{ schoolName: string | null; schoolLogo: string | null }>({
    schoolName: null,
    schoolLogo: null
  });
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isAuthView, setIsAuthView] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.pathname.replace(/^\/+/, '').replace(/\/+$/, '').toLowerCase() === 'login';
  });
  const [selectedReportStudentId, setSelectedReportStudentId] = useState<string | null>(null);
  const [coachingReportId, setCoachingReportId] = useState<string | null>(null);
  const [highlightStudentId, setHighlightStudentId] = useState<string | null>(null);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [foundingPassExpiresAt, setFoundingPassExpiresAt] = useState<string | null>(null);
  const [liveTournamentId, setLiveTournamentId] = useState<string | null>(() => getLiveTournamentIdFromLocation());
  const [parentReportToken, setParentReportToken] = useState<string | null>(() => getParentReportTokenFromLocation());
  const [academySlug, setAcademySlug] = useState<string | null>(() => getAcademySlugFromLocation());
  const liveTournamentIdRef = useRef<string | null>(liveTournamentId);
  useEffect(() => {
    liveTournamentIdRef.current = liveTournamentId;
  }, [liveTournamentId]);
  const [toasts, setToasts] = useState<ToastConfig[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmConfig | null>(null);
  const [idleTimeoutMinutes, setIdleTimeoutMinutes] = useState<IdleTimeoutMinutes>(() =>
    offlineCacheService.getIdleTimeoutMinutes()
  );
  const [idleWarningSecondsLeft, setIdleWarningSecondsLeft] = useState<number | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const idleWarningActiveRef = useRef<boolean>(false);
  const hadAuthenticatedUserRef = useRef<boolean>(false);
  const mainRef = useRef<HTMLElement>(null);

  // Link-sharing and direct hash deep link handler for athletic merit reports
  useEffect(() => {
    const handleUrlHashOrQuery = () => {
      const hash = window.location.hash;
      const searchParams = new URLSearchParams(window.location.search);
      const repId = searchParams.get('reportId') || 
                    searchParams.get('meritReportId') ||
                    (hash.startsWith('#merit-report-') ? hash.replace('#merit-report-', '') : null) ||
                    (hash.startsWith('#report-') ? hash.replace('#report-', '') : null);

      if (repId) {
        setCoachingReportId(repId);
        setActiveWorkspace('academy');
        localStorage.setItem('smartpe_active_workspace', 'academy');
        setActiveTab('coaching-academy');
      }
    };

    handleUrlHashOrQuery();
    window.addEventListener('hashchange', handleUrlHashOrQuery);
    return () => window.removeEventListener('hashchange', handleUrlHashOrQuery);
  }, []);

  useEffect(() => {
    const handleToastEvent = (e: Event) => {
      const customEvent = e as CustomEvent<ToastConfig>;
      if (customEvent.detail) {
        const newToast = customEvent.detail;
        setToasts(prev => [...prev, newToast]);
        if (newToast.duration !== 0) {
          setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== newToast.id));
          }, newToast.duration || 3000);
        }
      }
    };

    const handleConfirmEvent = (e: Event) => {
      const customEvent = e as CustomEvent<ConfirmConfig>;
      if (customEvent.detail) {
        setConfirmDialog(customEvent.detail);
      }
    };

    window.addEventListener(SHOW_TOAST_EVENT, handleToastEvent);
    window.addEventListener(SHOW_CONFIRM_EVENT, handleConfirmEvent);

    return () => {
      window.removeEventListener(SHOW_TOAST_EVENT, handleToastEvent);
      window.removeEventListener(SHOW_CONFIRM_EVENT, handleConfirmEvent);
    };
  }, []);

  // Reset scroll offset on every view/route switch
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, [activeTab, isAuthView]);

  // Emit a single normalized GA4 page_view once auth resolves (prevents Super Admin pre-auth leaks,
  // duplicate initial views, and raw /live/trn_* IDs in GA4 "Pages and screens" reports)
  const lastTrackedGaRouteKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (typeof window === 'undefined' || !isAuthReady) return;

    const timer = setTimeout(() => {
      // Parent report tokens must never reach analytics — track path only.
      const rawPath = academySlug
        ? `/academy/${academySlug}`
        : parentReportToken
        ? '/parent-report'
        : liveTournamentId
          ? `/live/${liveTournamentId}`
          : isAuthView
            ? '/login'
            : (TAB_ROUTES[activeTab] || window.location.pathname || '/');
      const resolvedTitle = academySlug
        ? 'Academy Profile | SmartPE India'
        : parentReportToken
        ? 'Parent Fitness Report | SmartPE India'
        : liveTournamentId
          ? 'Live Tournament Match Center | SmartPE India'
          : isAuthView
            ? 'Sign In | SmartPE India'
            : document.title;
      trackRoutePageViewOnce(lastTrackedGaRouteKeyRef, {
        rawPath,
        routeKey: academySlug ? `academy:${academySlug}` : parentReportToken ? 'parent-report' : liveTournamentId ? `live:${liveTournamentId}` : undefined,
        pageTitle: resolvedTitle,
        origin: window.location.origin
      });
    }, 150);

    return () => clearTimeout(timer);
  }, [isAuthReady, activeTab, liveTournamentId, isAuthView, parentReportToken, academySlug]);

  // Normalize duplicate & legacy route aliases to their canonical paths on load
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const rawPath = window.location.pathname.replace(/^\/+/, '').replace(/\/+$/, '').toLowerCase();
    const rawHash = window.location.hash.replace(/^#+/, '').toLowerCase();
    const aliasRedirects: Record<string, { tab: Tab; path: string }> = {
      'home': { tab: 'dashboard', path: '/' },
      'index': { tab: 'dashboard', path: '/' },
      'index.html': { tab: 'dashboard', path: '/' },
      'dashboard': { tab: 'dashboard', path: '/' },
      'hpe-sewa': { tab: 'compliance', path: '/compliance' },
      'lesson-planner': { tab: 'cbse-pe-lesson-planner', path: '/cbse-pe-lesson-planner' },
      'planner': { tab: 'cbse-pe-lesson-planner', path: '/cbse-pe-lesson-planner' },
      'khelo-india': { tab: 'khelo-india-fitness-test-calculator', path: '/khelo-india-fitness-test-calculator' },
      'cbse-practical': { tab: 'cbse-class-12-pe-practical', path: '/cbse-class-12-pe-practical' },
      'cbse-practical-alt': { tab: 'cbse-class-12-pe-practical', path: '/cbse-class-12-pe-practical' },
      'tournament-fixtures': { tab: 'school-tournament-fixture-generator', path: '/school-tournament-fixture-generator' },
      'privacy-policy': { tab: 'privacy', path: '/privacy' }
    };
    if (rawPath === 'privacy' && rawHash === 'terms') {
      window.history.replaceState({ tab: 'terms' }, '', '/terms');
    } else if (aliasRedirects[rawPath]) {
      const target = aliasRedirects[rawPath];
      window.history.replaceState({ tab: target.tab }, '', target.path);
    }
  }, []);

  // Listen for browser popstate events (Forward/Back button navigation across paths, /live/:id, and /login)
  useEffect(() => {
    const handlePopState = () => {
      const currentPath = window.location.pathname.replace(/^\/+/, '').replace(/\/+$/, '').toLowerCase();
      if (currentPath === 'login') {
        setIsAuthView(true);
      } else {
        setIsAuthView(false);
        const liveId = getLiveTournamentIdFromLocation();
        setLiveTournamentId(liveId);
        setParentReportToken(getParentReportTokenFromLocation());
        setAcademySlug(getAcademySlugFromLocation());
        if (!liveId) {
          const resolvedTab = getInitialTab();
          const nextWs = (resolvedTab === 'coaching-academy' || resolvedTab === 'coaching-assessment') ? 'academy' : 'school';
          setActiveWorkspace(nextWs);
          localStorage.setItem('smartpe_active_workspace', nextWs);
          setActiveTab(resolvedTab);
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const openAuth = useCallback(() => {
    setIsAuthView(true);
    if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
      window.history.pushState({ authOpen: true, tab: activeTab, liveTournamentId }, '', '/login');
    }
  }, [activeTab, liveTournamentId]);

  const handleCloseAuth = useCallback(() => {
    setIsAuthView(false);
    if (typeof window !== 'undefined' && window.location.pathname === '/login') {
      const targetPath = liveTournamentId ? `/live/${liveTournamentId}` : (TAB_ROUTES[activeTab] || '/');
      window.history.replaceState({ tab: activeTab, liveTournamentId }, '', targetPath);
    }
  }, [activeTab, liveTournamentId]);

  const openLiveTournament = useCallback((id: string) => {
    if (!id) return;
    setLiveTournamentId(id);
    setIsAuthView(false);
    if (typeof window !== 'undefined') {
      const target = `/live/${id}`;
      if (window.location.pathname !== target) {
        window.history.pushState({ liveTournamentId: id }, '', target);
      }
    }
  }, []);

  const exitLiveTournament = useCallback(() => {
    setLiveTournamentId(null);
    setActiveTab('school-tournament-fixture-generator');
    if (typeof window !== 'undefined') {
      window.history.pushState(
        { tab: 'school-tournament-fixture-generator' },
        '',
        '/school-tournament-fixture-generator'
      );
    }
  }, []);
  
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser: FirebaseUser | null) => {
      console.log("Auth state changed:", currentUser?.email);
      setUser(currentUser);
      setIsAuthReady(true);
      purgeLegacyAcademyDemoStorage();
      if (currentUser) {
        hadAuthenticatedUserRef.current = true;
        setIsAuthView(false); // Reset auth view when user logs in
        const isSuperAdmin = isVerifiedSuperAdminUser(currentUser);
        if (isSuperAdmin) {
          offlineCacheService.clearSuperAdminCrossTenantCache(currentUser.uid);
        }
        const storedWorkspace = (localStorage.getItem('smartpe_active_workspace') as 'school' | 'academy') || 'school';
        setAnalyticsUser(currentUser.uid, {
          isSuperAdmin,
          workspace: storedWorkspace
        });
        userActivityService.ensureUserProfileAndSession(currentUser).catch(() => {});
        getDoc(doc(db, 'users', currentUser.uid))
          .then((snap) => {
            const expires = snap.exists() ? formatPassDate(snap.data()?.planExpiresAt) : null;
            setFoundingPassExpiresAt(expires);
          })
          .catch(() => setFoundingPassExpiresAt(null));

        const activeLiveId = liveTournamentIdRef.current;
        let landedOnSuperAdmin = false;
        if (!activeLiveId && isSuperAdmin) {
          if (sessionStorage.getItem('smartpe_superadmin_landed') !== currentUser.uid) {
            sessionStorage.setItem('smartpe_superadmin_landed', currentUser.uid);
            const currentPath = window.location.pathname.replace(/^\/+/, '').replace(/\/+$/, '').toLowerCase();
            if (!currentPath || currentPath === 'dashboard' || currentPath === 'login') {
              setActiveTab('super-admin-dashboard');
              window.history.replaceState({ tab: 'super-admin-dashboard' }, '', '/super-admin');
              landedOnSuperAdmin = true;
            }
          }
        }

        if (!landedOnSuperAdmin && window.location.pathname === '/login') {
          const fallbackPath = activeLiveId ? `/live/${activeLiveId}` : (TAB_ROUTES[getInitialTab()] || '/');
          window.history.replaceState({}, '', fallbackPath);
        }

        if (sessionStorage.getItem('smartpe_show_onboarding') === 'true') {
          sessionStorage.removeItem('smartpe_show_onboarding');
          setShowOnboardingModal(true);
        } else if (!sessionStorage.getItem('welcome_notified')) {
          const name = currentUser.displayName || currentUser.email?.split('@')[0] || 'Educator';
          toast.success(`Welcome back, ${name}!`);
          sessionStorage.setItem('welcome_notified', 'true');
        }
      } else {
        if (hadAuthenticatedUserRef.current) {
          offlineCacheService.clearSensitiveCacheOnLogout();
          hadAuthenticatedUserRef.current = false;
        }
        setIdleWarningSecondsLeft(null);
        idleWarningActiveRef.current = false;
        setAnalyticsUser(null);
        setSchoolMember(null);
        setSchoolAdminUid(null);
        setSchoolBranding({ schoolName: null, schoolLogo: null });
        try {
          localStorage.removeItem('smartpe_school_name');
          localStorage.removeItem('smartpe_school_logo');
        } catch {
          // ignore
        }
      }
    }, (error) => {
      console.error("Auth state change error:", error);
      try {
        logError(error, 'error', { context: 'onAuthStateChanged failed' }).catch(() => {});
      } catch (e) {}
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Listen to live school branding updates globally (authenticated users only)
  useEffect(() => {
    const handleBrandingUpdated = (e: Event) => {
      if (!auth.currentUser) {
        setSchoolBranding({ schoolName: null, schoolLogo: null });
        return;
      }
      const customEvent = e as CustomEvent<{ schoolName?: string; schoolLogo?: string }>;
      if (customEvent.detail) {
        const name = customEvent.detail.schoolName || null;
        const logo = customEvent.detail.schoolLogo || null;
        if (name) localStorage.setItem('smartpe_school_name', name);
        else localStorage.removeItem('smartpe_school_name');
        if (logo) localStorage.setItem('smartpe_school_logo', logo);
        else localStorage.removeItem('smartpe_school_logo');
        setSchoolBranding({
          schoolName: name,
          schoolLogo: logo
        });
      }
    };

    window.addEventListener('school_branding_updated', handleBrandingUpdated);
    return () => {
      window.removeEventListener('school_branding_updated', handleBrandingUpdated);
    };
  }, []);

  // Fetch registered school branding & resolved member role from Firestore when user logs in
  useEffect(() => {
    if (!user?.uid) {
      setSchoolMember(null);
      setSchoolAdminUid(null);
      setSchoolBranding({ schoolName: null, schoolLogo: null });
      return;
    }

    let isMounted = true;
    const fetchBranding = async () => {
      try {
        if (isVerifiedSuperAdminUser(user)) {
          offlineCacheService.clearSuperAdminCrossTenantCache(user.uid);
          if (isMounted) {
            setSchoolMember(null);
            setSchoolAdminUid(null);
            setSchoolBranding({ schoolName: null, schoolLogo: null });
          }
          return;
        }
        const member = await fitnessService.getSchoolMember(user.uid);
        if (member && isMounted) {
          setSchoolMember(member);
          let name = member.schoolName || null;
          let logo = member.schoolLogo || null;

          if (member.schoolId && !member.schoolId.startsWith('personal_')) {
            const schoolData = await fitnessService.getSchool(member.schoolId, true);
            if (schoolData && isMounted) {
              setSchoolAdminUid(schoolData.adminId || null);
              if (schoolData.name) name = schoolData.name;
              if (schoolData.logoUrl) logo = schoolData.logoUrl;
            }
          } else {
            setSchoolAdminUid(null);
          }

          if (name) localStorage.setItem('smartpe_school_name', name);
          else localStorage.removeItem('smartpe_school_name');
          if (logo) localStorage.setItem('smartpe_school_logo', logo);
          else localStorage.removeItem('smartpe_school_logo');
          setSchoolBranding({ schoolName: name, schoolLogo: logo });
        } else if (isMounted) {
          setSchoolMember(null);
          setSchoolAdminUid(null);
          localStorage.removeItem('smartpe_school_name');
          localStorage.removeItem('smartpe_school_logo');
          setSchoolBranding({ schoolName: null, schoolLogo: null });
        }
      } catch (err) {
        console.error("Error fetching school branding:", err);
      }
    };

    fetchBranding();
  }, [user?.uid]);

  const executeSignOut = useCallback(async (reasonMessage?: string) => {
    try {
      await signOut(auth);
      offlineCacheService.clearSensitiveCacheOnLogout();
      purgeLegacyAcademyDemoStorage();
      setIdleWarningSecondsLeft(null);
      idleWarningActiveRef.current = false;
      setSchoolMember(null);
      setSchoolAdminUid(null);
      setSchoolBranding({ schoolName: null, schoolLogo: null });
      sessionStorage.removeItem('welcome_notified');
      sessionStorage.removeItem('smartpe_superadmin_landed');
      localStorage.removeItem('smartpe_ga_superadmin');
      if (reasonMessage) {
        toast.info(reasonMessage);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  const handleLogout = useCallback(() => {
    toast.confirm('Are you sure you want to log out?', async () => {
      await executeSignOut();
    });
  }, [executeSignOut]);

  // Keep idle timeout preference synchronized when updated on Auth or Data & Privacy
  useEffect(() => {
    const handleTimeoutChanged = (e: Event) => {
      const custom = e as CustomEvent<{ minutes?: IdleTimeoutMinutes }>;
      const next = custom.detail?.minutes ?? offlineCacheService.getIdleTimeoutMinutes();
      setIdleTimeoutMinutes(next);
      lastActivityRef.current = Date.now();
      setIdleWarningSecondsLeft(null);
      idleWarningActiveRef.current = false;
    };
    window.addEventListener('smartpe:idle_timeout_changed', handleTimeoutChanged);
    return () => window.removeEventListener('smartpe:idle_timeout_changed', handleTimeoutChanged);
  }, []);

  // Configurable idle session timeout with 60-second warning for shared school devices
  useEffect(() => {
    if (!user || idleTimeoutMinutes <= 0) {
      setIdleWarningSecondsLeft(null);
      idleWarningActiveRef.current = false;
      return;
    }

    lastActivityRef.current = Date.now();
    const timeoutMs = idleTimeoutMinutes * 60_000;
    const warningWindowMs = 60_000;
    let lastTouchRecorded = Date.now();

    const recordActivity = () => {
      if (idleWarningActiveRef.current) return;
      const now = Date.now();
      if (now - lastTouchRecorded >= 5_000) {
        lastTouchRecorded = now;
        lastActivityRef.current = now;
      }
    };

    const events: Array<keyof WindowEventMap> = ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'];
    events.forEach((evt) => window.addEventListener(evt, recordActivity, { passive: true }));

    const intervalId = window.setInterval(() => {
      const remainingMs = timeoutMs - (Date.now() - lastActivityRef.current);
      if (remainingMs <= 0) {
        window.clearInterval(intervalId);
        executeSignOut('Signed out automatically after inactivity to protect school records.');
      } else if (remainingMs <= warningWindowMs) {
        idleWarningActiveRef.current = true;
        setIdleWarningSecondsLeft(Math.ceil(remainingMs / 1000));
      } else if (idleWarningActiveRef.current) {
        idleWarningActiveRef.current = false;
        setIdleWarningSecondsLeft(null);
      }
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
      events.forEach((evt) => window.removeEventListener(evt, recordActivity));
    };
  }, [user, idleTimeoutMinutes, executeSignOut]);

  const checkApiStatus = useCallback(async (retryCount = 0) => {
    try {
      console.log("Checking API health...");
      const response = await fetch(`/api/health?t=${Date.now()}`); // Cache busting
      
      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }

      const text = await response.text();
      const contentType = response.headers.get("content-type");
      
      if (!contentType || !contentType.includes("application/json")) {
        if (retryCount < 2) {
          console.log(`Retrying health check (${retryCount + 1}/2)...`);
          setTimeout(() => checkApiStatus(retryCount + 1).catch(() => {}), 2000);
          return;
        }
        setApiStatus('missing');
        return;
      }

      const data = JSON.parse(text);
      
      if (data.status === 'ok') {
        setApiStatus('ok');
        setAiProviders({ gemini: Boolean(data.hasGemini), groq: false });
        setApiSource(data.hasGemini ? 'Gemini' : '');
        setDebugInfo(data);
      } else if (data.status === 'error' && (data.message?.toLowerCase().includes('429') || data.message?.toLowerCase().includes('quota'))) {
        setApiStatus('quota');
        setAiProviders({ gemini: false, groq: false });
        setApiSource('');
      } else {
        setApiStatus('missing');
        setAiProviders({ gemini: false, groq: false });
        setApiSource('');
      }
    } catch (error: any) {
      console.warn("Health check probe note:", error?.message || error);
      
      if (retryCount < 2) {
        setTimeout(() => checkApiStatus(retryCount + 1).catch(() => {}), 2000);
      } else {
        setApiStatus('missing');
      }
    }
  }, []);

  useEffect(() => {
    const handleRejection = (e: PromiseRejectionEvent) => {
      // Suppress Vite's red error overlay for background promise rejections
      e.preventDefault();
      console.debug("Silenced background promise rejection:", e.reason);
    };
    const handleError = (e: ErrorEvent) => {
      // Only prevent default if it's a known non-critical error or vite WebSocket error
      if (e.message && (e.message.includes('WebSocket') || e.message.includes('fetch'))) {
        e.preventDefault();
      }
    };
    
    window.addEventListener('unhandledrejection', handleRejection);
    window.addEventListener('error', handleError);
    
    return () => {
      window.removeEventListener('unhandledrejection', handleRejection);
      window.removeEventListener('error', handleError);
    };
  }, []);

  useEffect(() => {
    checkApiStatus().catch(() => {});
  }, [checkApiStatus]);

  const handleSelectKey = useCallback(async () => {
    try {
      await checkApiStatus();
    } catch (err) {
      console.error(err);
    }
  }, [checkApiStatus]);

  const handleTestConnection = useCallback(async () => {
    if (!isVerifiedSuperAdminUser(auth.currentUser)) {
      toast.error('AI diagnostic testing is restricted to verified Super Administrators.');
      return;
    }
    setIsTesting(true);
    setGlobalError(null);
    try {
      const headers: Record<string, string> = {};
      if (auth.currentUser) {
        try {
          const idToken = await auth.currentUser.getIdToken();
          headers['Authorization'] = `Bearer ${idToken}`;
        } catch {
          // Handled by server auth check
        }
      }
      const response = await fetch('/api/ai/test', { headers });
      const text = await response.text();
      
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error(`Server returned non-JSON response`);
      }

      if (!text) throw new Error("Empty response from server");
      
      const data = JSON.parse(text);
      if (response.ok && data.message) {
        toast.success("AI Connected: " + data.message);
        checkApiStatus().catch(console.error);
      } else {
        const err = data.error || "Unknown error";
        setGlobalError(err);
        toast.error("AI Diagnostic: " + err);
      }
    } catch (error: any) {
      setGlobalError(error.message);
      toast.error("Test failed: " + error.message);
    } finally {
      setIsTesting(false);
    }
  }, [checkApiStatus]);

  // Unified memoized transition handler to switch routes easily and prevent layout delay
  const handleTabChange = useCallback((tabId: Tab) => {
    const resolvedTab = canonicalizeTab(tabId);

    // Analytics: track screen transitions
    trackEvent('screen_view_custom', { screen_name: resolvedTab, previous_screen: activeTab });

    // Analytics: track if a tool is used
    const toolTabs: Record<string, string> = {
      'planner': 'AI Lesson Planner',
      'yearly': 'Yearly Planner',
      'weekly-planner': 'Weekly Academic Planner',
      'workload-planner': 'Workload & Timetable',
      'khelo': 'Khelo India Calculator',
      'ai-camera-fitness': 'AI Camera Fitness Assessment',
      'testpaper': 'Question Paper Generator',
      'skill-analysis': 'Skill Analysis Lab',
      'rules': 'Game Rules Bot',
      'widgets': 'Classroom Widgets',
      'coaching-academy': 'Coaching & Academy',
      'tournament-fixtures': 'Tournament Fixtures',
      'physical-development': 'PE Fitness & Development',
      'cbse-practical': 'CBSE Practical (30M)',
      'cbse-class-12-pe-practical': 'CBSE Class 12 PE Practical',
      'khelo-india-fitness-test-calculator': 'Khelo India Fitness Test Calculator',
      'cbse-pe-lesson-planner': 'CBSE PE Lesson Planner',
      'cbse-pe-record-file': 'CBSE PE Record File',
      'school-tournament-fixture-generator': 'School Tournament Fixture Generator'
    };
    if (toolTabs[resolvedTab]) {
      trackEvent('tool_used', { tool_name: toolTabs[resolvedTab] });
    }

    // Synchronize workspace state automatically with active tab
    const targetWorkspace = resolvedTab === 'coaching-academy' ? 'academy' : 'school';
    setActiveWorkspace(targetWorkspace);
    localStorage.setItem('smartpe_active_workspace', targetWorkspace);

    // Synchronize browser URL pathname across all sidebar & page routes
    const targetPath = TAB_ROUTES[resolvedTab];
    if (targetPath && (window.location.pathname !== targetPath || window.location.hash)) {
      window.history.pushState({ tab: resolvedTab }, '', targetPath);
    }

    setIsAuthView(false);
    setHighlightStudentId(null);
    setIsSidebarOpen(false);
    startRouteTransition(() => {
      setActiveTab(resolvedTab);
    });
  }, [activeTab]);

  const renderContent = () => {
    if (isProtectedTab(activeTab)) {
      if (!isAuthReady) {
        return (
          <div className="h-full min-h-[400px] flex flex-col items-center justify-center">
            <Loader2 className="animate-spin text-primary mb-4" size={48} />
            <p className="text-slate-500 font-medium">Verifying access...</p>
          </div>
        );
      }
      if (!user) {
        const copy = PROTECTED_ROUTE_COPY[activeTab] || {
          badge: 'Protected Workspace',
          title: 'Sign In Required',
          subtitle: 'Sign in with your school educator account to access this section.',
        };
        return (
          <div className="max-w-2xl mx-auto my-8 sm:my-16 bg-white border-4 border-slate-900 rounded-[2.5rem] p-8 sm:p-12 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-amber-100 border border-amber-300 text-amber-900 rounded-full text-[11px] font-black uppercase tracking-widest">
              <Shield size={14} className="text-amber-700" />
              <span>{copy.badge}</span>
            </div>
            <div className="space-y-3">
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 uppercase tracking-tight font-display">
                {copy.title}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 font-medium leading-relaxed max-w-lg mx-auto">
                {copy.subtitle}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={openAuth}
                className="w-full sm:w-auto px-7 py-4 bg-primary hover:bg-primary-container text-white border-2 border-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] transition-all flex items-center justify-center gap-2"
              >
                <Users size={16} />
                <span>Teacher Login</span>
              </button>
              <button
                type="button"
                onClick={() => handleTabChange('fitness')}
                className="w-full sm:w-auto px-6 py-4 bg-slate-100 hover:bg-slate-200 text-slate-900 border-2 border-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest transition-all"
              >
                Try Public Fitness Tests
              </button>
            </div>
          </div>
        );
      }
    }

    const renderDashboard = () => (
      <Dashboard
        apiStatus={apiStatus}
        debugInfo={debugInfo}
        onTestConnection={handleTestConnection}
        isTesting={isTesting}
        onNavigate={handleTabChange}
        user={user}
        mobileBelowHeroSearch={
          user ? (
            <GlobalSearch
              onNavigate={(tabId, data) => {
                handleTabChange(tabId as Tab);
                if (data?.studentId) {
                  setHighlightStudentId(data.studentId);
                } else {
                  setHighlightStudentId(null);
                }
              }}
            />
          ) : null
        }
      />
    );
    switch (activeTab) {
      case 'dashboard': return renderDashboard();
      case 'super-admin-dashboard':
        if (isVerifiedSuperAdminUser(user)) {
          return <SuperAdminDashboard onNavigate={handleTabChange} />;
        }
        return renderDashboard();
      case 'cbse-physical-education': return <CbsePhysicalEducationPage onNavigate={handleTabChange} onOpenAuth={openAuth} />;
      case 'khelo-india-fitness-assessment': return <KheloIndiaFitnessPage onNavigate={handleTabChange} onOpenAuth={openAuth} />;
      case 'ai-pe-lesson-planner': return <AiLessonPlannerPage onNavigate={handleTabChange} onOpenAuth={openAuth} />;
      case 'physical-education-assessment': return <PeAssessmentPage onNavigate={handleTabChange} onOpenAuth={openAuth} />;
      case 'yearly': return <YearlyPlanner onNavigate={handleTabChange} />;
      case 'weekly-planner': return <AcademicWeeklyPlanner />;
      case 'workload-planner': return <DepartmentWorkloadPlanner />;
      case 'principal-dashboard': return <PrincipalDashboard onNavigate={handleTabChange} onOpenAuth={openAuth} />;
      case 'department-office': return <DepartmentOffice />;
      case 'tools': return <AIToolCenter />;
      case 'theory':
        return (
          <SeoToolLandingPage slug="theory" onNavigate={handleTabChange}>
            <TheoryHub />
          </SeoToolLandingPage>
        );
      case 'planner': return <AIPlanner onNavigate={handleTabChange} onOpenAuth={openAuth} />;
      case 'skillmastery': return <SkillMastery />;
      case 'compliance': return <ComplianceAdvisor onNavigate={handleTabChange} />;
      case 'khelo': return <KheloIndia onNavigate={handleTabChange} />;
      case 'ai-camera-fitness': return (
        <AICameraFitnessModule
          initialStudentId={selectedReportStudentId || undefined}
          onFirestoreSaved={(_results, payload) => {
            trackEvent('fitness_assessment_click', {
              source: 'ai_camera_save_cloud',
              assessment_type: payload.testType || 'ai_camera_sai'
            });
            toast.success(`Saved ${payload.studentName} (${payload.saiLevel}, ${payload.percentileOrdinal}) to School Database`);
          }}
          onSaveAssessment={(payload) => {
            if (!payload.cloudSynced) {
              trackEvent('fitness_assessment_click', {
                source: 'ai_camera_save_local',
                assessment_type: payload.testType || 'ai_camera_sai'
              });
              toast.success(`Saved ${payload.saiLevel} (${payload.percentileOrdinal}) for Roll #${payload.rollNo}`);
            }
          }}
        />
      );
      case 'rules': return <RulesBot />;
      case 'physical-development': return <UnifiedPhysicalDevelopmentHub onNavigate={handleTabChange} initialStudentId={selectedReportStudentId || undefined} initialMode="term_grading" />;
      case 'fitness': return <UnifiedPhysicalDevelopmentHub onNavigate={handleTabChange} initialStudentId={selectedReportStudentId || undefined} initialMode="fitness_tests" />;
      case 'cbse-class-12-pe-practical':
        return (
          <SeoToolLandingPage slug="cbse-class-12-pe-practical" onNavigate={handleTabChange}>
            <PracticalAssessmentHub onNavigate={handleTabChange} hideEditorialGuide />
          </SeoToolLandingPage>
        );
      case 'khelo-india-fitness-test-calculator':
        return (
          <SeoToolLandingPage slug="khelo-india-fitness-test-calculator" onNavigate={handleTabChange}>
            <KheloIndia onNavigate={handleTabChange} hideEditorialGuide />
          </SeoToolLandingPage>
        );
      case 'cbse-pe-lesson-planner':
        return (
          <SeoToolLandingPage slug="cbse-pe-lesson-planner" onNavigate={handleTabChange}>
            <AIPlanner onNavigate={handleTabChange} onOpenAuth={openAuth} hideEditorialGuide />
          </SeoToolLandingPage>
        );
      case 'cbse-pe-record-file':
        return (
          <SeoToolLandingPage slug="cbse-pe-record-file" onNavigate={handleTabChange}>
            <PracticalAssessmentHub onNavigate={handleTabChange} hideEditorialGuide mode="record-file" />
          </SeoToolLandingPage>
        );
      case 'school-tournament-fixture-generator':
        return (
          <SeoToolLandingPage slug="school-tournament-fixture-generator" onNavigate={handleTabChange}>
            <TournamentMaker user={user} onOpenAuth={openAuth} onOpenLiveView={openLiveTournament} />
          </SeoToolLandingPage>
        );
      case 'cbse-practical': return <PracticalAssessmentHub onNavigate={handleTabChange} />;
      case 'coaching-assessment':
      case 'coaching-academy': {
        const academyHub = (
          <CoachingAcademyHub
            activeSubTab={coachingSubTab}
            onSubTabChange={setCoachingSubTab}
            onSwitchToSchoolPe={() => handleTabChange('dashboard')}
            initialReportId={coachingReportId || undefined}
          />
        );
        if (coachingSubTab === 'dashboard' && !coachingReportId) {
          return (
            <SeoToolLandingPage slug={activeTab === 'coaching-assessment' ? 'coaching-assessment' : 'coaching-academy'} onNavigate={handleTabChange}>
              {academyHub}
            </SeoToolLandingPage>
          );
        }
        return academyHub;
      }
      case 'school-results': return <FitnessDashboard onNavigate={handleTabChange} onSelectStudent={(id) => { setSelectedReportStudentId(id); handleTabChange('fitness-reports'); }} />;
      case 'school-students': return <StudentManagement onNavigate={handleTabChange} onSelectStudent={(id) => { setSelectedReportStudentId(id); handleTabChange('fitness-reports'); }} onLaunchAICamera={(id) => { setSelectedReportStudentId(id); handleTabChange('ai-camera-fitness'); }} highlightStudentId={highlightStudentId} />;
      case 'school-teams': return <TeamManagement />;
      case 'school-admin': return <SchoolAdmin />;
      case 'logs':
        if (isVerifiedSuperAdminUser(user)) {
          return <AdminLogs />;
        }
        return renderDashboard();
      case 'fitness-reports': return <FitnessReports initialStudentId={selectedReportStudentId || undefined} />;
      case 'testpaper': return <TestPaperGenerator />;
      case 'tournament-fixtures': return <TournamentMaker user={user} onOpenAuth={openAuth} onOpenLiveView={openLiveTournament} />;
      case 'parentletters': return <ParentLetters />;
      case 'widgets': return <ClassroomWidgets />;
      case 'skill-analysis': return <SkillAnalysis />;
      case 'brand-welcome':
        if (isVerifiedSuperAdminUser(user)) {
          return <BrandWelcomeHub userEmail={user?.email} userName={user?.displayName} schoolName={schoolBranding.schoolName} onNavigateToPlans={() => handleTabChange('subscription-plans')} />;
        }
        return renderDashboard();
      case 'subscription-plans': return <PricingAndPlans userEmail={user?.email} onNavigate={handleTabChange} />;
      case 'privacy': return <PrivacyPolicyPage initialTab="privacy" onNavigate={handleTabChange} />;
      case 'terms': return <PrivacyPolicyPage initialTab="terms" onNavigate={handleTabChange} />;
      case 'school-overview': return <FitnessManagementIntro onLogin={() => {
        if (auth.currentUser) {
          handleTabChange('school-results');
        } else {
          openAuth();
        }
      }} onTryDemo={() => handleTabChange('fitness')} />;
      case 'resources': return <ResourcesPage onNavigate={handleTabChange} />;
      case 'resources/cbse-class-12-pe-viva-questions':
      case 'resources/cbse-class-12-pe-practical-file-format':
      case 'resources/khelo-india-fitness-test-guide':
      case 'resources/cbse-hpe-strands-explained':
      case 'resources/cbse-pe-lesson-plan-format':
        return <ResourcesPage slug={activeTab.replace('resources/', '') as ResourceSlug} onNavigate={handleTabChange} />;
      case 'not-found': return <NotFoundPage onNavigate={handleTabChange} />;
      case 'events': return <EventsPage onNavigate={handleTabChange} />;
      case 'events/inter-school-football-tournament-2026': return <EventsPage detail onNavigate={handleTabChange} />;
      case 'about': return <About onNavigate={handleTabChange} />;
      case 'contact': return <Contact onNavigate={handleTabChange} />;
      default: return renderDashboard();
    }
  };

  if (!user && isAuthView) {
    return (
      <HelmetProvider>
        <SEOHead activeTab="login" customTitle="Sign In | SmartPE India" />
        <ErrorBoundary>
          <Auth onBack={handleCloseAuth} />
          <UserSupportModal />
        </ErrorBoundary>
      </HelmetProvider>
    );
  }

  if (academySlug) {
    return (
      <HelmetProvider>
        <SEOHead activeTab="academy-profile" customTitle="Academy Profile | SmartPE India"
          canonicalPath={`/academy/${academySlug}`} robotsOverride="noindex, nofollow" />
        <ErrorBoundary>
          <Suspense
            fallback={
              <div className="min-h-[320px] flex flex-col items-center justify-center p-8 text-center">
                <Loader2 className="animate-spin text-[#0D2B52] mb-3" size={36} />
                <p className="text-sm font-bold text-slate-600">Loading academy profile…</p>
              </div>
            }
          >
            <AcademyProfilePage slug={academySlug} />
          </Suspense>
        </ErrorBoundary>
      </HelmetProvider>
    );
  }

  if (parentReportToken) {
    return (
      <HelmetProvider>
        <SEOHead activeTab="parent-report" customTitle="Parent Fitness Report | SmartPE India" />
        <ErrorBoundary>
          <Suspense
            fallback={
              <div className="min-h-[320px] flex flex-col items-center justify-center p-8 text-center">
                <Loader2 className="animate-spin text-[#0D2B52] mb-3" size={36} />
                <p className="text-sm font-bold text-slate-600">Loading report…</p>
              </div>
            }
          >
            <ParentReportPage token={parentReportToken} />
          </Suspense>
        </ErrorBoundary>
      </HelmetProvider>
    );
  }

  if (liveTournamentId) {
    return (
      <HelmetProvider>
        <SEOHead activeTab="live-tournament" customTitle="Live Tournament Match Center | SmartPE India" />
        <ErrorBoundary>
          <div className="font-sans">
            <div className="fixed top-20 right-4 sm:right-6 z-[200] space-y-3 max-w-sm w-[calc(100%-2rem)] sm:w-full pointer-events-none">
              {toasts.map(t => (
                <div
                  key={t.id}
                  className="p-4 rounded-2xl shadow-xl border-4 border-slate-900 pointer-events-auto flex items-center space-x-3 text-xs font-black uppercase tracking-wider animate-slide-up bg-white text-slate-900"
                >
                  <div className={`w-3.5 h-3.5 rounded-full flex-shrink-0 ${
                    t.type === 'success' ? 'bg-emerald-500' : t.type === 'error' ? 'bg-rose-500' : 'bg-[#D4A017]'
                  }`} />
                  <p className="flex-1 text-slate-900 leading-tight">{t.message}</p>
                  <button
                    onClick={() => setToasts(prev => prev.filter(item => item.id !== t.id))}
                    className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-900 transition-colors pointer-events-auto"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
            <Suspense
              fallback={
                <div className="min-h-[320px] flex flex-col items-center justify-center p-8 text-center">
                  <Loader2 className="animate-spin text-[#0D2B52] mb-3" size={36} />
                  <p className="text-sm font-bold text-slate-600">Loading SmartPE India Live Module...</p>
                </div>
              }
            >
              <LiveTournamentViewer
                tournamentId={liveTournamentId}
                user={user}
                isAuthReady={isAuthReady}
                onOpenAuth={openAuth}
                onExitLive={exitLiveTournament}
              />
            </Suspense>
          </div>
        </ErrorBoundary>
      </HelmetProvider>
    );
  }

  const isHomePage =
    activeTab === 'dashboard' ||
    ((activeTab === 'super-admin-dashboard' || activeTab === 'logs' || activeTab === 'brand-welcome') &&
      !isVerifiedSuperAdminUser(user));

  return (
    <HelmetProvider>
      <SEOHead activeTab={activeTab} />
      <ErrorBoundary>
        <div className="min-h-[100dvh] lg:h-dvh lg:overflow-hidden overflow-x-clip bg-[#F5F7FA] flex flex-col lg:flex-row print:h-auto print:overflow-visible font-sans">
        {/* Toast Notification Container */}
        <div className="fixed top-20 right-4 sm:right-6 z-[200] space-y-3 max-w-sm w-[calc(100%-2rem)] sm:w-full pointer-events-none">
          {toasts.map(t => (
            <div
              key={t.id}
              className="p-4 rounded-2xl shadow-xl border-4 border-slate-900 pointer-events-auto flex items-center space-x-3 text-xs font-black uppercase tracking-wider animate-slide-up bg-white text-slate-900"
            >
              <div className={`w-3.5 h-3.5 rounded-full flex-shrink-0 ${
                t.type === 'success' ? 'bg-emerald-500' : t.type === 'error' ? 'bg-rose-500' : 'bg-[#D4A017]'
              }`} />
              <p className="flex-1 text-slate-900 leading-tight">{t.message}</p>
              <button
                onClick={() => setToasts(prev => prev.filter(item => item.id !== t.id))}
                className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-900 transition-colors pointer-events-auto"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>

        {/* Custom Confirm Dialog Overlay */}
        {confirmDialog && (
          <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-[250] flex items-center justify-center p-4 pointer-events-auto">
            <div className="bg-[#FFFDF9] border-4 border-slate-900 rounded-[2rem] p-6 max-w-md w-full shadow-[12px_12px_0px_0px_rgba(15,23,42,1)] space-y-6 animate-slide-up">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-black shadow-md flex-shrink-0 border-2 border-slate-900">
                  <AlertTriangle size={24} />
                </div>
                <div className="space-y-1.5 flex-1">
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Confirmation Required</h3>
                  <p className="text-xs text-slate-600 font-bold leading-relaxed">{confirmDialog.message}</p>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => {
                    if (confirmDialog.onCancel) confirmDialog.onCancel();
                    setConfirmDialog(null);
                  }}
                  className="px-5 py-3 border-2 border-slate-900 hover:bg-slate-50 text-slate-900 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    confirmDialog.onConfirm();
                    setConfirmDialog(null);
                  }}
                  className="px-5 py-3 bg-slate-900 hover:bg-slate-800 text-white border-2 border-slate-900 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Idle Session Timeout Warning Banner (Shared Device Protection) */}
        {user && idleWarningSecondsLeft !== null && (
          <div
            role="alert"
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[260] w-[calc(100%-2rem)] max-w-lg bg-[#0D2B52] text-white border-2 border-[#D4A017] rounded-2xl p-4 shadow-2xl flex flex-col sm:flex-row sm:items-center gap-3 print:hidden"
          >
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#D4A017]/20 border border-[#D4A017] flex items-center justify-center shrink-0 text-[#D4A017]">
                <Clock size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black uppercase tracking-wider text-white">
                  Signing out in {idleWarningSecondsLeft}s
                </p>
                <p className="text-[11px] text-white/80 font-medium leading-snug">
                  You have been inactive. Local student caches will be cleared automatically to protect school records.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  lastActivityRef.current = Date.now();
                  idleWarningActiveRef.current = false;
                  setIdleWarningSecondsLeft(null);
                }}
                className="px-3.5 py-2 bg-[#D4A017] hover:bg-[#BE8E14] text-[#0D2B52] rounded-xl text-[11px] font-black uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
              >
                Stay Signed In
              </button>
              <button
                type="button"
                onClick={() => executeSignOut()}
                className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
              >
                Sign Out
              </button>
            </div>
          </div>
        )}

        {/* Mobile Header */}
        <MobileHeader 
          isSidebarOpen={isSidebarOpen} 
          setIsSidebarOpen={setIsSidebarOpen} 
          schoolName={user ? schoolBranding.schoolName : null}
          schoolLogo={user ? schoolBranding.schoolLogo : null}
        />

        {/* Mobile & Tablet Sidebar Backdrop */}
        {isSidebarOpen && (
          <div 
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Navigation Sidebar */}
        <Sidebar 
          isSidebarOpen={isSidebarOpen} 
          activeTab={activeTab} 
          apiStatus={apiStatus} 
          user={user} 
          handleTabChange={handleTabChange} 
          handleSelectKey={handleSelectKey} 
          handleLogout={handleLogout} 
          setIsAuthView={(open) => (open ? openAuth() : handleCloseAuth())} 
          setIsSidebarOpen={setIsSidebarOpen} 
          schoolName={user ? schoolBranding.schoolName : null}
          schoolLogo={user ? schoolBranding.schoolLogo : null}
          activeWorkspace={activeWorkspace}
          setActiveWorkspace={setActiveWorkspace}
          onOpenFeedback={() => setIsFeedbackModalOpen(true)}
          accessLevel={accessLevel}
        />

        {/* Content Area */}
        <main
          ref={mainRef}
          className={`flex-1 min-w-0 min-h-0 lg:overflow-y-auto bg-[#F5F7FA] relative print:overflow-visible print:h-auto print:bg-white ${
            isHomePage ? 'pb-[calc(7.5rem+env(safe-area-inset-bottom))] lg:pb-16' : 'pb-28 lg:pb-16'
          }`}
        >
          {/* Outdoor Offline Status Banner (inline inside content pane) */}
          <OfflineBanner />

          <StickyHeader 
            activeTab={activeTab} 
            handleTabChange={handleTabChange} 
            setHighlightStudentId={setHighlightStudentId} 
            schoolName={user ? schoolBranding.schoolName : null}
            schoolLogo={user ? schoolBranding.schoolLogo : null}
            activeWorkspace={activeWorkspace}
            setActiveWorkspace={setActiveWorkspace}
            user={user}
            accessLevel={accessLevel}
            hideOnMobile={isHomePage}
          />

          <SiteTopNav
            activeTab={activeTab}
            onNavigate={handleTabChange}
            mode={activeTab === 'coaching-academy' || activeTab === 'coaching-assessment' ? 'academy' : 'school'}
            activeAcademyTab={coachingSubTab}
            hideOnMobile={isHomePage}
            onNavigateAcademyTab={(subTab) => {
              setCoachingSubTab(subTab);
              if (activeTab !== 'coaching-academy') {
                handleTabChange('coaching-academy');
              }
            }}
          />
          {isRoutePending && (
            <div className="h-0.5 w-full bg-[#D4A017]/25 overflow-hidden print:hidden" aria-hidden="true">
              <div className="h-full w-1/3 bg-[#D4A017] animate-pulse" />
            </div>
          )}
          {globalError && (
            <div className="max-w-7xl mx-auto px-6 pt-6 md:px-12">
              <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-4 flex items-center space-x-4 text-red-700">
                <AlertTriangle className="flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-black uppercase tracking-tight">System Error Detected</p>
                  <p className="text-xs font-medium opacity-80 mb-2">{globalError}</p>
                  <button 
                    onClick={handleSelectKey}
                    className="px-4 py-1.5 bg-red-600 text-white text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-red-700 transition-colors shadow-sm"
                  >
                    Retry Connection
                  </button>
                </div>
                <button 
                  onClick={() => setGlobalError(null)}
                  className="p-2 hover:bg-red-100 rounded-lg transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          )}
          <div className={`max-w-7xl mx-auto p-3 sm:p-4 md:p-6 lg:p-6 min-h-full print:p-0 ${isHomePage ? 'pb-10 lg:pb-10' : 'pb-28 lg:pb-10'}`}>
            <Suspense
              fallback={
                <div className="min-h-[120px] space-y-4 pt-2">
                  <div className="h-1 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full w-1/3 bg-[#D4A017] animate-pulse rounded-full" />
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 animate-pulse">
                    <div className="h-4 w-48 bg-slate-200 rounded" />
                    <div className="h-3 w-full max-w-md bg-slate-100 rounded" />
                    <div className="h-3 w-full max-w-sm bg-slate-100 rounded" />
                  </div>
                </div>
              }
            >
              {renderContent()}
            </Suspense>
          </div>
          <SiteFooter onNavigate={handleTabChange} />

          {/* Sidebar Help & Private Support Modal */}
          <UserSupportModal />

          {/* Teacher Feedback Modal */}
          <TeacherFeedbackModal
            isOpen={isFeedbackModalOpen}
            onClose={() => setIsFeedbackModalOpen(false)}
            onRequireLogin={() => {
              setIsFeedbackModalOpen(false);
              openAuth();
            }}
          />

          {/* First-Signup Quick-Start Onboarding Modal */}
          <WelcomeOnboardingModal
            isOpen={showOnboardingModal}
            onClose={() => setShowOnboardingModal(false)}
            userName={user?.displayName || user?.email?.split('@')[0] || 'Educator'}
            schoolName={schoolBranding.schoolName}
            foundingPassExpiresAt={foundingPassExpiresAt}
            onNavigateTab={handleTabChange}
          />

          {/* Mobile Bottom Navigation - Adapts cleanly between School PE and Coaching & Academy */}
          <MobileBottomNav
            activeTab={activeTab}
            handleTabChange={handleTabChange}
            isAcademyMode={activeTab === 'coaching-academy' || activeTab === 'coaching-assessment'}
            activeAcademyTab={coachingSubTab}
            dockedFlush={isHomePage}
            onNavigateAcademyTab={(subTab) => {
              setCoachingSubTab(subTab);
              if (activeTab !== 'coaching-academy') {
                handleTabChange('coaching-academy');
              }
            }}
          />
        </main>
    </div>
  </ErrorBoundary>
</HelmetProvider>
);
};

export default App;
    