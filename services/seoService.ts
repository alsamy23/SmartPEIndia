import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase.ts';
import { SEO_TOOL_PAGES } from '../components/seo/seoToolPagesData.ts';

export interface RouteSEOOverride {
  title?: string;
  description?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  keywords?: string;
  canonicalPath?: string;
}

export interface SEOConfig {
  canonicalUrl: string;
  allowCrawling: boolean;
  metaTitlePrefix: string;
  metaDescription: string;
  socialTitle: string;
  socialDescription: string;
  socialImageUrl: string;
  shareUrlFormat: 'domain_only' | 'vercel';
  sitemapActive: boolean;
  keywords: string;
  author: string;
  siteName: string;
  twitterHandle: string;
  routeOverrides: Record<string, RouteSEOOverride>;
}

export const CANONICAL_ORIGIN = 'https://smartpeindia.app';

export const DEFAULT_SEO_CONFIG: SEOConfig = {
  canonicalUrl: 'https://smartpeindia.app/',
  allowCrawling: true,
  metaTitlePrefix: 'SmartPE India',
  metaDescription:
    'SmartPE India is a Physical Education platform for CBSE schools, not a payment or wallet app. Free PE lesson planner, Khelo India calculator & practical tools.',
  socialTitle: 'SmartPE India: CBSE PE Lesson Planner, Khelo India & Practical 30M Tools',
  socialDescription:
    'SmartPE India is a Physical Education platform for CBSE schools, not a payment or wallet app. Free PE lesson planner, Khelo India calculator & practical tools.',
  socialImageUrl: 'https://smartpeindia.app/logo.png',
  shareUrlFormat: 'domain_only',
  sitemapActive: true,
  keywords:
    'SmartPE India, Digital PE Department, CBSE PE lesson planner, Khelo India fitness calculator, Class 11-12 PE practical 30 marks, CBSE HPE Strands 1-4, SEWA guide, Principal PE Dashboard, smartpeindia.app',
  author: 'L. Samy, Founder & Physical Education Lead, SmartPE India',
  siteName: 'SmartPE India',
  twitterHandle: '@smartpeindia',
  routeOverrides: {
    dashboard: {
      title: 'SmartPE India: CBSE PE Lesson Planner, Khelo India & Practical 30M Tools',
      description:
        'SmartPE India is a Physical Education platform for CBSE schools, not a payment or wallet app. Free PE lesson planner, Khelo India calculator & practical tools.',
      keywords:
        'SmartPE India, Digital PE Department, CBSE PE lesson planner, Khelo India calculator, PE teacher tools India',
      canonicalPath: '/'
    },
    ...SEO_TOOL_PAGES.reduce((acc, page) => {
      acc[page.slug] = {
        title: page.title,
        description: page.description,
        keywords: page.keywords,
        canonicalPath: page.path,
        ogImage: page.shareImage
      };
      return acc;
    }, {} as Record<string, RouteSEOOverride>),
    planner: {
      title: 'CBSE PE Lesson Planner in 60 Seconds | SmartPE India',
      description:
        'Create structured CBSE PE lesson plans in 60 seconds for Classes 1 to 12. Includes warm-ups, skill drills, safety notes, HPE strand mapping, and PDF.',
      keywords:
        'CBSE PE lesson planner, PE lesson plan in 60 seconds, physical education lesson plan India, SmartPE India',
      canonicalPath: '/cbse-pe-lesson-planner'
    },
    khelo: {
      title: 'Khelo India Fitness Test Calculator Free | SmartPE India',
      description:
        'Free Khelo India fitness test calculator for ages 5 to 18. Check BMI, 50m dash, 600m run, sit and reach, and push-up norms with instant score cards.',
      keywords:
        'Khelo India fitness calculator, BMI 50m 600m calculator, SAI fitness battery percentiles, SmartPE India',
      canonicalPath: '/khelo-india-fitness-test-calculator'
    },
    'cbse-practical': {
      title: 'CBSE Class 12 PE Practical 30 Marks: Record File and Viva | SmartPE India',
      description:
        'Free CBSE Class 12 PE practical 30-mark breakup, SAI fitness norms, yoga rubric, viva topics, and printable award sheet tools for Indian PE teachers.',
      keywords:
        'Class 11-12 PE practical 30 marks, CBSE subject code 048 award sheet, PE viva questions, SmartPE India',
      canonicalPath: '/cbse-class-12-pe-practical'
    },
    compliance: {
      title: 'CBSE HPE Strands 1-4 + SEWA Guide for Schools | SmartPE India',
      description:
        'Download the free CBSE HPE Strands 1-4 and SEWA guide from SmartPE India. Track Games, Health & Fitness, SEWA logs, and Health Cards for school compliance.',
      keywords:
        'CBSE HPE Strands 1-4, SEWA guide for CBSE schools, CBSE Health Card format, SmartPE India',
      canonicalPath: '/compliance'
    },
    'principal-dashboard': {
      title: 'Principal Dashboard - PE Reports Inspection Ready | SmartPE India',
      description:
        'Explore the SmartPE India Principal Dashboard for free inspection-ready CBSE PE reports, class fitness coverage charts, teacher logs, and audit downloads.',
      keywords:
        'Principal Dashboard PE reports, CBSE school PE inspection report, SmartPE India',
      canonicalPath: '/principal-dashboard'
    },
    'subscription-plans': {
      title: 'Pricing + Free Pilot for Schools - SmartPE India',
      description:
        'Start a free 1-term pilot for your CBSE school with SmartPE India. Compare teacher and whole-school PE pricing for lesson planning, testing, and reports.',
      keywords:
        'SmartPE India pricing, free 1 term pilot for schools, CBSE PE platform subscription',
      canonicalPath: '/pricing'
    },
    contact: {
      title: 'Contact SmartPE India - Book Free School Pilot & Support',
      description:
        'Contact SmartPE India for a free 1-term school PE pilot, CBSE onboarding, or WhatsApp help. Speak directly with founder L Samy and our PE educator team.',
      keywords:
        'Contact SmartPE India, book free PE school pilot, WhatsApp PE department support',
      canonicalPath: '/contact'
    },
    'cbse-physical-education': {
      title: 'CBSE Physical Education Department Platform | SmartPE India',
      description:
        'Manage CBSE physical education Strands 1-4, free lesson planning, 30-mark practical rubrics, and inspection reports for Indian schools with SmartPE India.',
      keywords:
        'CBSE physical education tools, CBSE PE department software, SmartPE India',
      canonicalPath: '/cbse-physical-education'
    },
    'khelo-india-fitness-assessment': {
      title: 'Khelo India Fitness Test Calculator Free | SmartPE India',
      description:
        'Free Khelo India fitness test calculator for ages 5 to 18. Check BMI, 50m dash, 600m run, sit and reach, and push-up norms with instant score cards.',
      keywords:
        'Khelo India fitness test calculator, BMI 50m 600m calculator, SAI fitness battery norms, SmartPE India',
      canonicalPath: '/khelo-india-fitness-test-calculator'
    },
    'ai-pe-lesson-planner': {
      title: 'CBSE PE Lesson Planner in 60 Seconds | SmartPE India',
      description:
        'Create structured CBSE PE lesson plans in 60 seconds for Classes 1 to 12. Includes warm-ups, skill drills, safety notes, HPE strand mapping, and PDF.',
      keywords:
        'CBSE PE lesson planner, PE lesson plan in 60 seconds, physical education lesson plan India, SmartPE India',
      canonicalPath: '/cbse-pe-lesson-planner'
    },
    'physical-education-assessment': {
      title: 'Physical Education Assessment & Report Cards | SmartPE India',
      description:
        'Build cumulative student fitness reports, practical 30-mark registers, and free parent progress cards for CBSE schools across India using SmartPE India.',
      keywords:
        'physical education assessment, PE student report cards, SmartPE India',
      canonicalPath: '/physical-education-assessment'
    },
    yearly: {
      title: 'Yearly 40-Week CBSE PE Curriculum Planner | SmartPE India',
      description:
        'Auto-map a full 40-week CBSE PE syllabus across Term 1 and Term 2 for free with SmartPE India. Align sports, yoga, SEWA, and fitness testing weeks easily.',
      keywords: 'Yearly PE Plan, 40-week CBSE PE curriculum, SmartPE India',
      canonicalPath: '/yearly-planner'
    },
    'weekly-planner': {
      title: 'Weekly PE Timetable & Lesson Split Planner | SmartPE India',
      description:
        'Schedule weekly CBSE PE theory, practical periods, and free student homework sheets in one workspace with SmartPE India for school sports teachers.',
      keywords: 'Weekly PE Planner, CBSE PE homework schedule, SmartPE India',
      canonicalPath: '/weekly-planner'
    },
    'workload-planner': {
      title: 'PE Department Workload & Timetable Planner | SmartPE India',
      description:
        'Balance PE teacher period loads, ground allocations, and master school timetables quickly with free educator tools built inside SmartPE India.',
      keywords: 'PE workload planner, school PE timetable manager, SmartPE India',
      canonicalPath: '/workload-planner'
    },
    skillmastery: {
      title: 'Sports Skill Progressions & Rubrics Matrix | SmartPE India',
      description:
        'Track grade-wise sports skill progressions and free observation rubrics for athletics, football, basketball, cricket, and yoga on SmartPE India.',
      keywords: 'PE skill progressions, sports movement rubrics, SmartPE India',
      canonicalPath: '/skill-progressions'
    },
    theory: {
      title: 'CBSE Class 9-12 PE Theory Notes & Study Hub | SmartPE India',
      description:
        'Access free CBSE Class 9 to 12 Physical Education theory notes, anatomy summaries, yoga unit guides, and exam revision sheets on SmartPE India.',
      keywords: 'CBSE PE theory Class 11 12, physical education notes India, SmartPE India',
      canonicalPath: '/theory'
    },
    'physical-development': {
      title: 'PE Fitness & 100-Mark Term Grading Profile | SmartPE India',
      description:
        'Convert playground fitness scores, BMI, and discipline marks into structured 100-mark CBSE student profiles and free report cards with SmartPE India.',
      keywords: '100-mark PE grading, physical development profile, SmartPE India',
      canonicalPath: '/physical-development'
    },
    fitness: {
      title: 'School Student Fitness Tests & BMI Tracker | SmartPE India',
      description:
        'Run free school student fitness tests, record 50m sprint, 600m run, sit & reach, and track BMI zones across classes with SmartPE India.',
      keywords: 'school student fitness tests, BMI and fitness tracker, SmartPE India',
      canonicalPath: '/fitness-tests'
    },
    'cbse-practical-alt': {
      title: 'CBSE Class 12 PE Practical 30 Marks: Record File and Viva | SmartPE India',
      description:
        'Free CBSE Class 12 PE practical 30-mark breakup, SAI fitness norms, yoga rubric, viva topics, and printable award sheet tools for Indian PE teachers.',
      canonicalPath: '/cbse-class-12-pe-practical'
    },
    'coaching-academy': {
      title: 'Sports Academy Player Assessment and Report | SmartPE India',
      description:
        'Free sports coaching and academy workspace for Indian coaches. Manage player rosters, training batches, multi-sport skill ratings, and parent reports.',
      keywords: 'sports coaching academy software India, athlete assessment hub, SmartPE India',
      canonicalPath: '/coaching-academy'
    },
    'ai-camera-fitness': {
      title: 'AI Camera Khelo India Fitness Test Counter | SmartPE India',
      description:
        'Measure student push-ups, curl-ups, balance, and 50m dash using smartphone camera pose tracking and free SAI percentiles inside SmartPE India.',
      keywords: 'AI camera fitness test, automated PE rep counter, SmartPE India',
      canonicalPath: '/ai-camera-fitness'
    },
    'tournament-fixtures': {
      title: 'School Tournament Fixture Generator Free | SmartPE India',
      description:
        'Build free school knockout, round-robin league, and league-cum-knockout fixtures. Generate printable A4 brackets, pool schedules, and live match cards.',
      keywords: 'tournament fixture generator, knockout bracket maker, SmartPE India',
      canonicalPath: '/school-tournament-fixture-generator'
    },
    testpaper: {
      title: 'CBSE PE Question Paper & MCQ Generator | SmartPE India',
      description:
        'Create free CBSE Class 11 and 12 Physical Education question papers, MCQs, case studies, and marking keys in minutes using SmartPE India.',
      keywords: 'CBSE PE question paper generator, physical education MCQs, SmartPE India',
      canonicalPath: '/testpaper'
    },
    'skill-analysis': {
      title: 'Sports Technique & Biomechanics Comparison Lab | SmartPE India',
      description:
        'Analyze running, jumping, and throwing mechanics side by side for school athletes with free coaching cues and drill tips inside SmartPE India.',
      keywords: 'sports skill analysis lab, PE biomechanics cues, SmartPE India',
      canonicalPath: '/skill-analysis'
    },
    rules: {
      title: 'Official Sports Rules & Court Dimensions Reference | SmartPE India',
      description:
        'Check official court markings, field dimensions, fouls, and referee rules for major Indian school sports for free on SmartPE India.',
      keywords: 'sports rules guide, school court dimensions India, SmartPE India',
      canonicalPath: '/rules'
    },
    'department-office': {
      title: 'PE Department Office, Equipment & House Ledger | SmartPE India',
      description:
        'Manage school sports equipment checkout logs, substitute PE lesson plans, and inter-house point standings for free with SmartPE India.',
      keywords: 'PE department office tools, school sports inventory log, SmartPE India',
      canonicalPath: '/department-office'
    },
    parentletters: {
      title: 'Sports Day & Parent Circular Letter Generator | SmartPE India',
      description:
        'Draft free bilingual parent permission slips, annual sports day circulars, and student health notices for CBSE schools in SmartPE India.',
      keywords: 'PE parent letters, school sports day circular format, SmartPE India',
      canonicalPath: '/parent-letters'
    },
    widgets: {
      title: 'PE Field Countdown Timers & Digital Scoreboard | SmartPE India',
      description:
        'Use free interval whistle timers, beep test pacers, and live playground scoreboards built for Indian PE teachers inside SmartPE India.',
      keywords: 'PE classroom widgets, sports interval timer, SmartPE India',
      canonicalPath: '/widgets'
    },
    tools: {
      title: 'All-in-One PE Teacher Utility Tools Center | SmartPE India',
      description:
        'Access free PE period utilities, warm-up generators, rubric builders, and sports calculators built for CBSE educators on SmartPE India.',
      keywords: 'PE teacher utilities, physical education tools India, SmartPE India',
      canonicalPath: '/tools'
    },
    'school-overview': {
      title: 'School Student Fitness Database & Analytics | SmartPE India',
      description:
        'Centralize class-wise fitness records, BMI reports, and student athletic profiles for CBSE schools with a free pilot on SmartPE India.',
      keywords: 'school fitness database, student PE analytics, SmartPE India',
      canonicalPath: '/school-fitness-database'
    },
    'school-students': {
      title: 'Student Directory & PE Class Rosters | SmartPE India',
      description:
        'Manage enrolled student fitness rosters, roll numbers, and class sections securely for your CBSE Physical Education department inside SmartPE India.',
      canonicalPath: '/students'
    },
    'school-results': {
      title: 'Live Student Fitness Test Results | SmartPE India',
      description:
        'Inspect recorded school student fitness results, age-graded percentiles, and term-by-term physical progress inside your SmartPE India workspace.',
      canonicalPath: '/school-results'
    },
    'school-teams': {
      title: 'School Sports Squads & House Rosters | SmartPE India',
      description:
        'Organize school sports team squads, team captains, practice lists, and inter-house intramural rosters quickly inside SmartPE India.',
      canonicalPath: '/teams'
    },
    'fitness-reports': {
      title: 'Printable Student Fitness Report Cards | SmartPE India',
      description:
        'Generate and print structured student physical literacy and health report cards with SAI percentiles for CBSE parent meetings inside SmartPE India.',
      canonicalPath: '/fitness-reports'
    },
    'school-admin': {
      title: 'School Profile, Logo Branding & Staff Access | SmartPE India',
      description:
        'Configure school branding, custom header logos, principal oversight access, and PE teacher faculty roles securely on SmartPE India.',
      canonicalPath: '/school-admin'
    },
    logs: {
      title: 'System Diagnostics Logs | SmartPE India',
      description:
        'Review platform health, email configuration, and sanitized diagnostic incident logs for authorized SmartPE India portal administrators.',
      canonicalPath: '/logs'
    },
    'brand-welcome': {
      title: 'Educator Onboarding & Brand Console | SmartPE India',
      description:
        'Access the SmartPE India onboarding console, educator welcome sequence previews, and school launch checklist for verified administrators.',
      canonicalPath: '/welcome'
    },
    about: {
      title: 'About SmartPE India & Founder L Samy | PLAN SMARTER. TEACH BETTER.',
      description:
        'Meet L Samy, PE Teacher with 15+ years experience and Founder of SmartPE India — building free digital PE department tools for CBSE schools across India.',
      keywords: 'About SmartPE India, L Samy PE teacher, founder SmartPE India',
      canonicalPath: '/about'
    },
    privacy: {
      title: 'Data Privacy Policy & Student Protection | SmartPE India',
      description:
        'Read the SmartPE India DPDP student data protection policy, offline browser storage notice, and terms of service for CBSE schools in India.',
      keywords: 'SmartPE India privacy policy, school student data protection',
      canonicalPath: '/privacy'
    },
    terms: {
      title: 'Terms of Service | SmartPE India',
      description:
        'Review the SmartPE India Terms of Service covering school data ownership, educator usage guidelines, independent educational notices, and institutional responsibilities.',
      keywords: 'SmartPE India terms of service, school software terms, CBSE PE platform terms',
      canonicalPath: '/terms'
    }
  }
};

const SEO_LOCAL_STORAGE_KEY = 'smartpeindia_seo_config_v2';

export async function loadSEOConfig(schoolId?: string): Promise<SEOConfig> {
  try {
    const cached = localStorage.getItem(SEO_LOCAL_STORAGE_KEY);
    let initialConfig: SEOConfig = DEFAULT_SEO_CONFIG;
    if (cached) {
      const parsed = JSON.parse(cached) as Partial<SEOConfig>;
      initialConfig = {
        ...DEFAULT_SEO_CONFIG,
        ...parsed,
        canonicalUrl: CANONICAL_ORIGIN + '/',
        metaTitlePrefix: 'SmartPE India',
        siteName: 'SmartPE India',
        routeOverrides: {
          ...DEFAULT_SEO_CONFIG.routeOverrides,
          ...(parsed.routeOverrides || {})
        }
      };
    }

    if (schoolId) {
      const snap = await getDoc(doc(db, 'seo_configs', schoolId));
      if (snap.exists()) {
        const remoteData = snap.data() as Partial<SEOConfig>;
        initialConfig = {
          ...DEFAULT_SEO_CONFIG,
          ...remoteData,
          canonicalUrl: CANONICAL_ORIGIN + '/',
          metaTitlePrefix: 'SmartPE India',
          siteName: 'SmartPE India',
          routeOverrides: {
            ...DEFAULT_SEO_CONFIG.routeOverrides,
            ...(remoteData.routeOverrides || {})
          }
        };
        localStorage.setItem(SEO_LOCAL_STORAGE_KEY, JSON.stringify(initialConfig));
      }
    }
    return initialConfig;
  } catch (err) {
    console.warn('Error loading SEO config, returning default:', err);
    return DEFAULT_SEO_CONFIG;
  }
}

export async function saveSEOConfig(schoolId: string, config: SEOConfig): Promise<void> {
  const sanitizedConfig: SEOConfig = {
    ...config,
    canonicalUrl: CANONICAL_ORIGIN + '/',
    metaTitlePrefix: 'SmartPE India',
    siteName: 'SmartPE India'
  };

  localStorage.setItem(SEO_LOCAL_STORAGE_KEY, JSON.stringify(sanitizedConfig));

  if (schoolId) {
    await setDoc(doc(db, 'seo_configs', schoolId), sanitizedConfig);
  }

  window.dispatchEvent(new CustomEvent('seo_config_updated', { detail: sanitizedConfig }));
}
