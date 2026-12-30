import { PAGE_EDITORIAL_GUIDES, PageEditorialGuideData } from "../components/seo/pageGuidesData.js";
import { SOCIAL_LINKS, WHATSAPP_URL } from "../utils/socialLinks.js";
import {
  LEGAL_CONTACT_EMAIL,
  LEGAL_LAST_UPDATED,
  PRIVACY_HIGHLIGHTS,
  PRIVACY_SECTIONS,
  TERMS_HIGHLIGHTS,
  TERMS_SECTIONS,
  type LegalSection
} from "../utils/legalCopy.js";
import { ALIAS_REDIRECTS } from "../utils/appRoutes.js";
import { EVENTS_HUB, TOURNAMENT_EVENT } from "../utils/eventsData.js";
import { DEPARTMENT_GUIDE_LINKS } from "../components/seo/resourcesData.js";
import { FREE_DOWNLOADS, freeDownloadsByIds, type FreeDownload } from "../utils/freeDownloads.js";
import {
  RESOURCE_CATEGORIES,
  RESOURCE_PAGES,
  RESOURCE_PAGES_BY_SLUG,
  RESOURCES_HUB,
  RELATED_RESOURCES_BY_PAGE,
  ResourcePageData
} from "../components/seo/resourcesData.js";
import {
  SEO_TOOL_PAGES,
  SEO_TOOL_PAGES_BY_SLUG,
  SEO_SHARE_IMAGE_URL,
  SeoToolPageData,
  getRelatedSeoToolLinks
} from "../components/seo/seoToolPagesData.js";

const CANONICAL_ORIGIN = "https://smartpeindia.app";

export interface SsrRouteMetadata {
  canonicalPath: string;
  title: string;
  description: string;
  keywords: string;
  guideKey?: string;
  isHome?: boolean;
  isResourcesHub?: boolean;
  isEventsHub?: boolean;
  isEventDetail?: boolean;
  resourcePage?: ResourcePageData;
  seoToolPage?: SeoToolPageData;
  shareImage?: string;
  shareImageAlt?: string;
}

const TOP_MENU_LINKS = [
  { href: "/", label: "Home" },
  { href: "/cbse-pe-lesson-planner", label: "Lesson Planner" },
  { href: "/khelo-india-fitness-test-calculator", label: "Khelo India Calculator" },
  { href: "/cbse-class-12-pe-practical", label: "Class 11-12 Practical" },
  { href: "/compliance", label: "HPE + SEWA" },
  { href: "/principal-dashboard", label: "Principal Dashboard" },
  { href: "/resources", label: "Resources" },
  { href: "/events", label: "Events" },
  { href: "/pricing", label: "Pricing / Pilot" },
  { href: "/contact", label: "Contact" }
];

const HOME_CARDS = SEO_TOOL_PAGES.map((page) => ({
  href: page.path,
  title: page.cardTitle,
  line: page.cardSubtitle,
  buttonText: page.cardButtonText
}));

const CANONICAL_REDIRECTS: Record<string, string> = { ...ALIAS_REDIRECTS, "/index.html": "/" };

const SEO_TOOL_SSR_ROUTES: Record<string, SsrRouteMetadata> = SEO_TOOL_PAGES.reduce(
  (acc, page) => {
    acc[page.path] = {
      canonicalPath: page.path,
      title: page.title,
      description: page.description,
      keywords: page.keywords,
      seoToolPage: page,
      shareImage: page.shareImage,
      shareImageAlt: page.shareImageAlt
    };
    return acc;
  },
  {} as Record<string, SsrRouteMetadata>
);

const SSR_ROUTE_MAP: Record<string, SsrRouteMetadata> = {
  "/": {
    canonicalPath: "/",
    isHome: true,
    title: "SmartPE India: CBSE PE Lesson Planner, Khelo India & Practical 30M Tools",
    description:
      "SmartPE India is a Physical Education platform for CBSE schools, not a payment or wallet app. Free PE lesson planner, Khelo India calculator & practical tools.",
    keywords:
      "SmartPE India, Digital PE Department, CBSE PE lesson planner, Khelo India calculator, Class 11-12 PE practical 30 marks, CBSE HPE Strands 1-4, SEWA guide, Principal Dashboard"
  },
  ...SEO_TOOL_SSR_ROUTES,
  "/resources": {
    canonicalPath: "/resources",
    isResourcesHub: true,
    title: RESOURCES_HUB.title,
    description: RESOURCES_HUB.description,
    keywords: RESOURCES_HUB.keywords
  },
  "/events": {
    canonicalPath: "/events",
    isEventsHub: true,
    title: EVENTS_HUB.title,
    description: EVENTS_HUB.description,
    keywords: EVENTS_HUB.keywords,
    shareImage: `${CANONICAL_ORIGIN}${TOURNAMENT_EVENT.heroPhoto.src}`,
    shareImageAlt: TOURNAMENT_EVENT.heroPhoto.alt
  },
  "/events/inter-school-football-tournament-2026": {
    canonicalPath: "/events/inter-school-football-tournament-2026",
    isEventDetail: true,
    title: TOURNAMENT_EVENT.title,
    description: TOURNAMENT_EVENT.description,
    keywords: EVENTS_HUB.keywords,
    shareImage: `${CANONICAL_ORIGIN}${TOURNAMENT_EVENT.heroPhoto.src}`,
    shareImageAlt: TOURNAMENT_EVENT.heroPhoto.alt
  },
  ...RESOURCE_PAGES.reduce(
    (acc, page) => {
      acc[page.path] = {
        canonicalPath: page.path,
        title: page.title,
        description: page.description,
        keywords: page.keywords,
        resourcePage: page
      };
      return acc;
    },
    {} as Record<string, SsrRouteMetadata>
  ),
  "/lesson-planner": {
    canonicalPath: "/cbse-pe-lesson-planner",
    guideKey: "planner",
    title: SEO_TOOL_PAGES_BY_SLUG["cbse-pe-lesson-planner"].title,
    description: SEO_TOOL_PAGES_BY_SLUG["cbse-pe-lesson-planner"].description,
    keywords: SEO_TOOL_PAGES_BY_SLUG["cbse-pe-lesson-planner"].keywords,
    seoToolPage: SEO_TOOL_PAGES_BY_SLUG["cbse-pe-lesson-planner"],
    shareImage: SEO_TOOL_PAGES_BY_SLUG["cbse-pe-lesson-planner"].shareImage,
    shareImageAlt: SEO_TOOL_PAGES_BY_SLUG["cbse-pe-lesson-planner"].shareImageAlt
  },
  "/khelo-india": {
    canonicalPath: "/khelo-india-fitness-test-calculator",
    guideKey: "khelo",
    title: SEO_TOOL_PAGES_BY_SLUG["khelo-india-fitness-test-calculator"].title,
    description: SEO_TOOL_PAGES_BY_SLUG["khelo-india-fitness-test-calculator"].description,
    keywords: SEO_TOOL_PAGES_BY_SLUG["khelo-india-fitness-test-calculator"].keywords,
    seoToolPage: SEO_TOOL_PAGES_BY_SLUG["khelo-india-fitness-test-calculator"],
    shareImage: SEO_TOOL_PAGES_BY_SLUG["khelo-india-fitness-test-calculator"].shareImage,
    shareImageAlt: SEO_TOOL_PAGES_BY_SLUG["khelo-india-fitness-test-calculator"].shareImageAlt
  },
  "/cbse-practical": {
    canonicalPath: "/cbse-class-12-pe-practical",
    guideKey: "cbse-practical",
    title: SEO_TOOL_PAGES_BY_SLUG["cbse-class-12-pe-practical"].title,
    description: SEO_TOOL_PAGES_BY_SLUG["cbse-class-12-pe-practical"].description,
    keywords: SEO_TOOL_PAGES_BY_SLUG["cbse-class-12-pe-practical"].keywords,
    seoToolPage: SEO_TOOL_PAGES_BY_SLUG["cbse-class-12-pe-practical"],
    shareImage: SEO_TOOL_PAGES_BY_SLUG["cbse-class-12-pe-practical"].shareImage,
    shareImageAlt: SEO_TOOL_PAGES_BY_SLUG["cbse-class-12-pe-practical"].shareImageAlt
  },
  "/tournament-fixtures": {
    canonicalPath: "/school-tournament-fixture-generator",
    title: SEO_TOOL_PAGES_BY_SLUG["school-tournament-fixture-generator"].title,
    description: SEO_TOOL_PAGES_BY_SLUG["school-tournament-fixture-generator"].description,
    keywords: SEO_TOOL_PAGES_BY_SLUG["school-tournament-fixture-generator"].keywords,
    seoToolPage: SEO_TOOL_PAGES_BY_SLUG["school-tournament-fixture-generator"],
    shareImage: SEO_TOOL_PAGES_BY_SLUG["school-tournament-fixture-generator"].shareImage,
    shareImageAlt: SEO_TOOL_PAGES_BY_SLUG["school-tournament-fixture-generator"].shareImageAlt
  },
  "/compliance": {
    canonicalPath: "/compliance",
    guideKey: "compliance",
    title: "CBSE HPE Strands 1-4 + SEWA Guide for Schools | SmartPE India",
    description:
      "Download the free CBSE HPE Strands 1-4 and SEWA guide from SmartPE India. Track Games, Health & Fitness, SEWA logs, and Health Cards for school compliance.",
    keywords: "CBSE HPE Strands 1-4, SEWA guide for CBSE schools, Health Card format, SmartPE India"
  },
  "/principal-dashboard": {
    canonicalPath: "/principal-dashboard",
    guideKey: "principal-dashboard",
    title: "Principal Dashboard - PE Reports Inspection Ready | SmartPE India",
    description:
      "Explore the SmartPE India Principal Dashboard for free inspection-ready CBSE PE reports, class fitness coverage charts, teacher logs, and audit downloads.",
    keywords: "Principal Dashboard PE reports, CBSE school PE inspection report, SmartPE India"
  },
  "/pricing": {
    canonicalPath: "/pricing",
    guideKey: "subscription-plans",
    title: "Pricing + Free Pilot for Schools - SmartPE India",
    description:
      "Founding Educator Pass free for 1 year for PE teachers, active automatically on signup with no card or payment; optional Pro ₹299/year after. Schools: free 1-term pilot, then optional ₹1,999/year whole school.",
    keywords: "SmartPE India pricing, free 1 term pilot for schools, CBSE PE subscription"
  },
  "/contact": {
    canonicalPath: "/contact",
    guideKey: "contact",
    title: "Contact SmartPE India - Book Free School Pilot & Support",
    description:
      "Contact SmartPE India for a free 1-term school PE pilot, CBSE onboarding, or WhatsApp help. Speak directly with founder L Samy and our PE educator team.",
    keywords: "Contact SmartPE India, book free PE school pilot, WhatsApp PE support"
  },
  "/cbse-physical-education": {
    canonicalPath: "/cbse-physical-education",
    guideKey: "cbse-physical-education",
    title: "CBSE Physical Education Department Platform | SmartPE India",
    description:
      "Manage CBSE physical education Strands 1-4, free lesson planning, 30-mark practical rubrics, and inspection reports for Indian schools with SmartPE India.",
    keywords: "CBSE physical education platform, CBSE PE department software, SmartPE India"
  },
  "/khelo-india-fitness-assessment": {
    canonicalPath: "/khelo-india-fitness-test-calculator",
    title: SEO_TOOL_PAGES_BY_SLUG["khelo-india-fitness-test-calculator"].title,
    description: SEO_TOOL_PAGES_BY_SLUG["khelo-india-fitness-test-calculator"].description,
    keywords: SEO_TOOL_PAGES_BY_SLUG["khelo-india-fitness-test-calculator"].keywords,
    seoToolPage: SEO_TOOL_PAGES_BY_SLUG["khelo-india-fitness-test-calculator"],
    shareImage: SEO_TOOL_PAGES_BY_SLUG["khelo-india-fitness-test-calculator"].shareImage,
    shareImageAlt: SEO_TOOL_PAGES_BY_SLUG["khelo-india-fitness-test-calculator"].shareImageAlt
  },
  "/ai-pe-lesson-planner": {
    canonicalPath: "/cbse-pe-lesson-planner",
    title: SEO_TOOL_PAGES_BY_SLUG["cbse-pe-lesson-planner"].title,
    description: SEO_TOOL_PAGES_BY_SLUG["cbse-pe-lesson-planner"].description,
    keywords: SEO_TOOL_PAGES_BY_SLUG["cbse-pe-lesson-planner"].keywords,
    seoToolPage: SEO_TOOL_PAGES_BY_SLUG["cbse-pe-lesson-planner"],
    shareImage: SEO_TOOL_PAGES_BY_SLUG["cbse-pe-lesson-planner"].shareImage,
    shareImageAlt: SEO_TOOL_PAGES_BY_SLUG["cbse-pe-lesson-planner"].shareImageAlt
  },
  "/physical-education-assessment": {
    canonicalPath: "/physical-education-assessment",
    guideKey: "physical-education-assessment",
    title: "Physical Education Assessment & Report Cards | SmartPE India",
    description:
      "Build cumulative student fitness reports, practical 30-mark registers, and free parent progress cards for CBSE schools across India using SmartPE India.",
    keywords: "physical education assessment, PE student report cards, SmartPE India"
  },
  "/yearly-planner": {
    canonicalPath: "/yearly-planner",
    guideKey: "planner",
    title: "Yearly 40-Week CBSE PE Curriculum Planner | SmartPE India",
    description:
      "Auto-map a full 40-week CBSE PE syllabus across Term 1 and Term 2 for free with SmartPE India. Align sports, yoga, SEWA, and fitness testing weeks easily.",
    keywords: "Yearly PE Plan, 40-week CBSE PE curriculum, SmartPE India"
  },
  "/weekly-planner": {
    canonicalPath: "/weekly-planner",
    guideKey: "planner",
    title: "Weekly PE Timetable & Lesson Split Planner | SmartPE India",
    description:
      "Schedule weekly CBSE PE theory, practical periods, and free student homework sheets in one workspace with SmartPE India for school sports teachers.",
    keywords: "Weekly PE Planner, CBSE PE timetable, SmartPE India"
  },
  "/workload-planner": {
    canonicalPath: "/workload-planner",
    guideKey: "principal-dashboard",
    title: "PE Department Workload & Timetable Planner | SmartPE India",
    description:
      "Balance PE teacher period loads, ground allocations, and master school timetables quickly with free educator tools built inside SmartPE India.",
    keywords: "PE workload planner, school PE timetable manager, SmartPE India"
  },
  "/fitness-tests": {
    canonicalPath: "/fitness-tests",
    guideKey: "khelo-india-fitness-assessment",
    title: "School Student Fitness Tests & BMI Tracker | SmartPE India",
    description:
      "Run free school student fitness tests, record 50m sprint, 600m run, sit & reach, and track BMI zones across classes with SmartPE India.",
    keywords: "school student fitness tests, BMI tracker, SmartPE India"
  },
  "/about": {
    canonicalPath: "/about",
    title: "About SmartPE India & Founder L. Samy | PLAN SMARTER. TEACH BETTER.",
    description:
      "Meet L. Samy, PE Teacher with 15+ years experience and Founder of SmartPE India — building free digital PE department tools for CBSE schools across India.",
    keywords: "About SmartPE India, L. Samy PE teacher, founder SmartPE India"
  },
  "/privacy": {
    canonicalPath: "/privacy",
    title: "Data Privacy Policy & Student Protection | SmartPE India",
    description:
      "Read the SmartPE India DPDP student data protection policy, offline browser storage notice, and terms of service for CBSE schools in India.",
    keywords: "SmartPE India privacy policy, school student data protection"
  },
  "/terms": {
    canonicalPath: "/terms",
    title: "Terms of Service | SmartPE India",
    description:
      "Review the SmartPE India Terms of Service covering school data ownership, educator usage guidelines, independent educational notices, and institutional responsibilities.",
    keywords: "SmartPE India terms of service, school software terms, CBSE PE platform terms"
  }
};

export function normalizeSsrPath(rawPath: string): string {
  const withoutQuery = (rawPath || "/").split("?")[0].split("#")[0];
  const lower = withoutQuery.toLowerCase().replace(/\/+$/, "");
  return lower || "/";
}

export function getCanonicalRedirectTarget(rawPath: string): string | null {
  const normalized = normalizeSsrPath(rawPath);
  return CANONICAL_REDIRECTS[normalized] || null;
}

export function getSsrRouteMetadata(rawPath: string): SsrRouteMetadata | null {
  const normalized = normalizeSsrPath(rawPath);
  return SSR_ROUTE_MAP[normalized] || null;
}

export function escapeHtml(input: string): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderTopNavHtml(currentPath: string): string {
  const linksHtml = TOP_MENU_LINKS.map((item) => {
    const active = item.href === currentPath ? ' class="ssr-nav-link is-active"' : ' class="ssr-nav-link"';
    return `<a href="${escapeHtml(item.href)}"${active}>${escapeHtml(item.label)}</a>`;
  }).join("");
  return `<nav aria-label="Primary Site Navigation" class="ssr-nav"><div class="ssr-wrap ssr-nav-row"><a href="/" class="ssr-brand" aria-label="SmartPE India Home"><img src="/icon-192.png" alt="SmartPE India Logo - Plan Smarter. Teach Better." width="40" height="40" class="ssr-brand-img"><span class="ssr-brand-text"><span class="ssr-brand-name">SmartPE India</span><span class="ssr-brand-tagline">PLAN SMARTER. TEACH BETTER.</span></span></a>${linksHtml}</div></nav>`;
}


const GUIDE_DOWNLOAD_IDS: Record<string, FreeDownload["id"][]> = {
  compliance: ["hpe-checklist"],
  "cbse-practical": ["record-file-sample"],
  khelo: ["khelo-score-sheet"]
};

const SEO_TOOL_DOWNLOAD_IDS: Record<string, FreeDownload["id"][]> = {
  "cbse-pe-record-file": ["record-file-sample"],
  "cbse-class-12-pe-practical": ["record-file-sample"],
  "khelo-india-fitness-test-calculator": ["khelo-score-sheet"]
};

function renderDownloadsHtml(downloads: FreeDownload[]): string {
  if (!downloads.length) return "";
  const cards = downloads
    .map(
      (d) => `
        <article class="ssr-card">
          <h3>${escapeHtml(d.title)}</h3>
          <p>${escapeHtml(d.description)}</p>
          <p class="ssr-muted">${escapeHtml(d.meta)}</p>
          <a href="${escapeHtml(d.href)}" download class="ssr-btn-navy">Download Free PDF</a>
        </article>`
    )
    .join("");
  return `
        <section class="ssr-section" aria-label="Free Downloads for PE Teachers">
          <h2>Free Downloads for PE Teachers</h2>
          <p class="ssr-muted">Free PDF downloads, no login needed. Print and use on the ground.</p>
          <div class="ssr-grid-3">${cards}</div>
        </section>`;
}

function renderFooterHtml(): string {
  const footerLinks = [
    ...SEO_TOOL_PAGES.map((p) => ({ href: p.path, label: p.navLabel })),
    { href: "/compliance", label: "HPE + SEWA Compliance" },
    { href: "/principal-dashboard", label: "Principal Dashboard" },
    ...DEPARTMENT_GUIDE_LINKS.map((l) => ({ href: l.href, label: l.label })),
    { href: "/resources", label: "Free Resources for PE Teachers" },
    { href: "/events", label: "Events & Tournaments" },
    { href: "/pricing", label: "Pricing / Pilot" }
  ];
  const quickLinks = footerLinks
    .map((l) => `<a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a>`)
    .join(' <span aria-hidden="true">|</span> ');

  const resourceLinks = RESOURCE_PAGES.map(
    (p) => `<a href="${escapeHtml(p.path)}">${escapeHtml(p.cardTitle)}</a>`
  ).join(' <span aria-hidden="true">|</span> ');

  const legalLinks = [
    { href: "/about", label: "About SmartPE India" },
    { href: "/privacy", label: "Privacy Policy" },
    { href: "/terms", label: "Terms of Service" },
    { href: "/contact", label: "Contact" }
  ]
    .map((l) => `<a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a>`)
    .join(' <span aria-hidden="true">|</span> ');

  const socialLinks = SOCIAL_LINKS.map(
    (l) =>
      `<a href="${escapeHtml(l.href)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(l.ariaLabel)}">${escapeHtml(l.label)} &middot; ${escapeHtml(l.handle)}</a>`
  ).join(' <span aria-hidden="true">|</span> ');

  return `
    <footer class="ssr-footer">
      <div class="ssr-wrap ssr-footer-inner">
        <div class="ssr-footer-brand">
          <a href="/" class="ssr-brand" aria-label="SmartPE India Home"><img src="/icon-192.png" alt="SmartPE India Logo - Plan Smarter. Teach Better." width="40" height="40" class="ssr-brand-img"><span class="ssr-brand-text"><span class="ssr-brand-name">SmartPE India</span><span class="ssr-brand-tagline">PLAN SMARTER. TEACH BETTER.</span></span></a>
          <p class="ssr-footer-sub">Your Digital PE Department</p>
        </div>
        <div class="ssr-footer-links"><strong>Quick Links:</strong> ${quickLinks}</div>
        <div class="ssr-footer-links"><strong>Free Resources:</strong> ${resourceLinks}</div>
        <div class="ssr-footer-links"><strong>About &amp; Legal:</strong> ${legalLinks}</div>
        <nav aria-label="SmartPE India on social media" class="ssr-footer-links"><strong>Follow SmartPE India:</strong> ${socialLinks}</nav>
        <div class="ssr-footer-meta">
          <p><strong>SmartPE India is a Physical Education platform for schools. Not a payment, recharge or wallet app.</strong></p>
          <p>Founder: L Samy, PE Teacher, 15+ years, Founder and Physical Education Lead</p>
          <p>SmartPE India is an independent platform built by a PE teacher. It is aligned with CBSE and Khelo India guidelines. It is not owned, endorsed, or approved by CBSE, SAI, or Khelo India.</p>
        </div>
      </div>
    </footer>`;
}

function renderHomeBodyHtml(): string {
  const cardsHtml = HOME_CARDS.map(
    (card) => `
      <article class="ssr-card">
        <h3><a href="${escapeHtml(card.href)}" class="ssr-card-title-link">${escapeHtml(card.title)}</a></h3>
        <p>${escapeHtml(card.line)}</p>
        <a href="${escapeHtml(card.href)}" class="ssr-btn-navy">${escapeHtml(card.buttonText)} &rarr;</a>
      </article>`
  ).join("");

  return `
    <div class="smartpe-ssr-shell">
      ${renderTopNavHtml("/")}
      <main class="ssr-wrap ssr-main">
        <section class="ssr-hero">
          <p class="ssr-brand-overline">FOR CBSE SCHOOLS IN INDIA &middot; PE Teachers &middot; HODs &middot; Principals</p>
          <p class="ssr-hero-brand">SmartPE India</p>
          <h1>Plan CBSE PE lessons in 60 seconds</h1>
          <p class="ssr-hero-tagline">PLAN SMARTER. TEACH BETTER.</p>
          <p class="ssr-hero-descriptor">Your Digital PE Department</p>
          <p class="ssr-hero-copy">
            Plan PE lessons in 60 seconds, assess fitness, and generate inspection-ready reports for CBSE schools.
          </p>
          <div class="ssr-cta-row">
            <a href="/cbse-pe-lesson-planner" class="ssr-btn-gold">Try 1 Free Lesson Plan</a>
            <a href="${escapeHtml(WHATSAPP_URL)}" target="_blank" rel="noopener noreferrer" class="ssr-btn-white">WhatsApp Us</a>
          </div>
          <p class="ssr-hero-copy">Built by L Samy, PE teacher with 15+ years experience &middot; Free 1-term school pilot &middot; No card needed</p>
        </section>

        <section id="quick-tools" class="ssr-section" aria-label="Quick Tools">
          <h2>Quick Tools</h2>
          <p class="ssr-muted">Open core CBSE PE tools directly &mdash; built for fast mobile and field use.</p>
          <div class="ssr-grid-3">${cardsHtml}</div>
        </section>

        ${renderDownloadsHtml(FREE_DOWNLOADS)}

        <section class="ssr-box" aria-label="Free Resources for PE Teachers">
          <h2>Free Resources for PE Teachers in India</h2>
          <p>Class 12 viva questions, practical file format, Khelo India test guide, HPE strands explained and lesson plan format — free, no login needed.</p>
          <a href="/resources" class="ssr-btn-navy">Browse Free Resources &rarr;</a>
        </section>

        <section class="ssr-box" aria-label="SmartPE India Events and Tournaments">
          <h2>First Inter-School Football Tournament Conducted in Chennai</h2>
          <p>U8 &amp; U10 school and club teams, trophies, medals and certificates — see photos from the first edition.</p>
          <a href="/events" class="ssr-btn-navy">See Events &rarr;</a>
        </section>

        <section class="ssr-trust" aria-label="Trust and Founder Credentials">
          <h2>Built by L Samy, PE Teacher, 15+ years, Founder and Physical Education Lead</h2>
          <p>
            SmartPE India is crafted directly from real Indian CBSE PE staffrooms for PE Teachers, HODs, and Principals.
            Every school workspace keeps student records private, supports offline field access, and delivers inspection-ready PDF reports in one click.
          </p>
          <ul>
            <li>1. CBSE HPE Strands 1&ndash;4 &amp; Class 11&ndash;12 30-mark ready</li>
            <li>2. Instant Khelo India &amp; SAI fitness percentile scoring</li>
            <li>3. Free 1-Term School Pilot with zero setup hassle</li>
          </ul>
        </section>
      </main>
      ${renderFooterHtml()}
    </div>`;
}

function renderGuideBodyHtml(meta: SsrRouteMetadata, guide: PageEditorialGuideData): string {
  const problemHtml = guide.problemParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
  const solutionHtml = guide.solutionParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
  const stepsHtml = guide.steps
    .map(
      (step) => `
      <div class="ssr-step">
        <p class="ssr-step-num">Step ${escapeHtml(step.stepNumber)}</p>
        <h3>${escapeHtml(step.title)}</h3>
        <p>${escapeHtml(step.description)}</p>
      </div>`
    )
    .join("");
  const whatYouGetHtml = guide.whatYouGet.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  const sampleRowsHtml = guide.sampleRows
    .map(
      (row) => `
      <tr>
        <th>${escapeHtml(row.label)}</th>
        <td>${escapeHtml(row.value)}</td>
      </tr>`
    )
    .join("");
  const faqsHtml = guide.faqs
    .map(
      (faq) => `
      <article class="ssr-faq-item">
        <h3>${escapeHtml(faq.question)}</h3>
        <p>${escapeHtml(faq.answer)}</p>
      </article>`
    )
    .join("");
  const internalLinksHtml = guide.internalLinks
    .map(
      (link) => `
      <a href="${escapeHtml(link.href)}" class="ssr-link-card">
        <h3>${escapeHtml(link.label)} &rarr;</h3>
        <p>${escapeHtml(link.summary)}</p>
      </a>`
    )
    .join("");

  return `
    <div class="smartpe-ssr-shell">
      ${renderTopNavHtml(meta.canonicalPath)}
      <main class="ssr-wrap ssr-main">
        <header class="ssr-hero">
          <p class="ssr-hero-brand">SmartPE India</p>
          <p class="ssr-hero-tagline">PLAN SMARTER. TEACH BETTER.</p>
          <p class="ssr-hero-descriptor">Your Digital PE Department</p>
          <h1>${escapeHtml(guide.h1)}</h1>
          <p class="ssr-hero-copy">${escapeHtml(guide.subtitle)}</p>
          <div class="ssr-cta-row">
            <a href="${escapeHtml(
              meta.canonicalPath === "/contact"
                ? "/contact#contact-form"
                : meta.canonicalPath === "/about"
                  ? "/tools"
                  : meta.canonicalPath === "/pricing"
                    ? "/pricing"
                    : "/cbse-pe-lesson-planner"
            )}" class="ssr-btn-gold">${escapeHtml(
              meta.canonicalPath === "/contact"
                ? "Send a Message"
                : meta.canonicalPath === "/about"
                  ? "Explore Tools"
                  : meta.canonicalPath === "/pricing"
                    ? "View School Plans"
                    : "Try 1 Free Lesson Plan"
            )}</a>
            <a href="${escapeHtml(WHATSAPP_URL)}" target="_blank" rel="noopener noreferrer" class="ssr-btn-white">WhatsApp Us</a>
          </div>
        </header>

        <section class="ssr-grid-2">
          <article class="ssr-box">
            <p class="ssr-kicker">The Staffroom Problem</p>
            <h2>${escapeHtml(guide.problemTitle)}</h2>
            ${problemHtml}
          </article>
          <article class="ssr-box">
            <p class="ssr-kicker">The SmartPE India Solution</p>
            <h2>${escapeHtml(guide.solutionTitle)}</h2>
            ${solutionHtml}
          </article>
        </section>

        <section class="ssr-box">
          <p class="ssr-kicker">Simple 3-Step Workflow</p>
          <h2>${escapeHtml(guide.stepsTitle)}</h2>
          <div class="ssr-grid-3">${stepsHtml}</div>
        </section>

        <section class="ssr-grid-2">
          <article class="ssr-box">
            <h2>${escapeHtml(guide.whatYouGetTitle)}</h2>
            <ul class="ssr-list">${whatYouGetHtml}</ul>
          </article>
          <article class="ssr-box ssr-sample-box">
            <div class="ssr-sample-head">
              ${guide.key !== "subscription-plans" && guide.key !== "contact" && guide.key !== "principal-dashboard" ? '<span class="ssr-sample-badge">SAMPLE DATA</span>' : ""}
              <span class="ssr-muted">${escapeHtml(guide.sampleBadge)}</span>
            </div>
            <h2>${escapeHtml(guide.sampleTitle)}</h2>
            <p>${escapeHtml(guide.sampleDescription)}</p>
            <table class="ssr-table"><tbody>${sampleRowsHtml}</tbody></table>
          </article>
        </section>

        ${renderDownloadsHtml(freeDownloadsByIds(GUIDE_DOWNLOAD_IDS[guide.key] || []))}

        ${renderRelatedResourcesHtml(RELATED_RESOURCES_BY_PAGE[guide.key] || [])}

        <section class="ssr-box">
          <h2>Frequently Asked Questions</h2>
          <div class="ssr-faq-list">${faqsHtml}</div>
        </section>

        <section class="ssr-box">
          <h2>Explore Related SmartPE India Tools for Your School</h2>
          <div class="ssr-grid-3">${internalLinksHtml}</div>
        </section>
      </main>
      ${renderFooterHtml()}
    </div>`;
}

function renderAboutBodyHtml(): string {
  return `
    <div class="smartpe-ssr-shell">
      ${renderTopNavHtml("/about")}
      <main class="ssr-wrap ssr-main">
        <header class="ssr-hero">
          <p class="ssr-hero-brand">SmartPE India</p>
          <p class="ssr-hero-tagline">PLAN SMARTER. TEACH BETTER.</p>
          <p class="ssr-hero-descriptor">Your Digital PE Department</p>
          <h1>Built by an educator. For CBSE PE teachers.</h1>
          <p class="ssr-hero-copy">
            SmartPE India is Your Digital PE Department &mdash; lesson plans, Khelo India fitness data, 30-mark practical registers, HPE + SEWA Compliance records, and inspection reports in one platform.
          </p>
          <div class="ssr-cta-row">
            <a href="/cbse-pe-lesson-planner" class="ssr-btn-gold">Explore Tools</a>
            <a href="/pricing" class="ssr-btn-white">Pricing / Pilot</a>
          </div>
        </header>

        <section class="ssr-grid-2">
          <article class="ssr-box">
            <p class="ssr-kicker">01. Our Founder</p>
            <h2>Built by L. Samy &mdash; for every PE teacher in India.</h2>
            <p>
              SmartPE India is built by <strong>L. Samy, Founder &amp; Physical Education Lead</strong> (15+ years PE teaching experience), holding B.P.E.S, M.P.Ed, M.Phil, and a Post-Graduate Diploma in Yoga.
            </p>
            <p>
              SmartPE India gives PE teachers, HODs, and Principals a clean digital PE department for CBSE lesson planning, Khelo India fitness assessments, Class 11&ndash;12 30-mark practicals, and HPE + SEWA Compliance documentation.
            </p>
          </article>
          <article class="ssr-box">
            <p class="ssr-kicker">02. Core Platform Pillars</p>
            <h2>Give every Indian PE teacher their evenings back.</h2>
            <ul class="ssr-list">
              <li><strong>Academic depth:</strong> Built with B.P.E.S, M.P.Ed, M.Phil, and PG Diploma in Yoga expertise.</li>
              <li><strong>Curriculum-first:</strong> Aligned with CBSE Physical Education, HPE + SEWA Compliance, NEP 2020, and Khelo India protocols.</li>
              <li><strong>Free for teachers:</strong> Core PE planning and assessment tools are free, supported by transparent Pricing / Pilot school plans.</li>
            </ul>
          </article>
        </section>

        <section class="ssr-box">
          <h2>Explore SmartPE India Modules</h2>
          <div class="ssr-grid-3">
            <a href="/cbse-pe-lesson-planner" class="ssr-link-card"><h3>Lesson Planner &rarr;</h3><p>Generate 40-minute CBSE PE lesson plans in 60 seconds.</p></a>
            <a href="/khelo-india-fitness-test-calculator" class="ssr-link-card"><h3>Khelo India Calculator &rarr;</h3><p>Compute fitness percentiles for ages 5 to 18.</p></a>
            <a href="/cbse-class-12-pe-practical" class="ssr-link-card"><h3>Class 11-12 Practical &rarr;</h3><p>30-mark CBSE Code 048 format and award sheets.</p></a>
            <a href="/compliance" class="ssr-link-card"><h3>HPE + SEWA Compliance &rarr;</h3><p>Track Strands 1 to 4, SEWA hours, and Health Cards.</p></a>
            <a href="/principal-dashboard" class="ssr-link-card"><h3>Principal Dashboard &rarr;</h3><p>Generate inspection-ready school PE reports in 1 click.</p></a>
            <a href="/pricing" class="ssr-link-card"><h3>Pricing / Pilot &rarr;</h3><p>Compare free teacher access and whole-school term pilots.</p></a>
          </div>
        </section>
      </main>
      ${renderFooterHtml()}
    </div>`;
}

function renderLegalSectionsHtml(sections: LegalSection[]): string {
  return sections
    .map((section) => {
      const paragraphs = (section.paragraphs || [])
        .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
        .join("");
      const bullets = section.bullets?.length
        ? `<ul class="ssr-list">${section.bullets
            .map((bullet) => `<li>${escapeHtml(bullet)}</li>`)
            .join("")}</ul>`
        : "";
      return `<article class="ssr-box"><h2>${escapeHtml(section.heading)}</h2>${paragraphs}${bullets}</article>`;
    })
    .join("");
}

function renderLegalBodyHtml(kind: "privacy" | "terms"): string {
  const isPrivacy = kind === "privacy";
  const highlights = isPrivacy ? PRIVACY_HIGHLIGHTS : TERMS_HIGHLIGHTS;
  const sections = isPrivacy ? PRIVACY_SECTIONS : TERMS_SECTIONS;
  return `
    <div class="smartpe-ssr-shell">
      ${renderTopNavHtml(isPrivacy ? "/privacy" : "/terms")}
      <main class="ssr-wrap ssr-main">
        <header class="ssr-hero">
          <p class="ssr-hero-brand">SmartPE India</p>
          <p class="ssr-hero-tagline">PLAN SMARTER. TEACH BETTER.</p>
          <p class="ssr-hero-descriptor">Your Digital PE Department</p>
          <h1>${isPrivacy ? "Privacy Policy" : "Terms of Service"}</h1>
          <p class="ssr-hero-copy">
            ${
              isPrivacy
                ? "SmartPE India is a Physical Education digital platform built for educators. Schools and academies retain ownership of their student records, fitness assessments, and uploaded institutional branding. This page describes, in plain language, what the platform actually does with data."
                : "Terms governing school data ownership, educator usage guidelines, independent educational notices, and institutional responsibilities on SmartPE India."
            }
          </p>
          <p class="ssr-hero-copy">Last updated: ${escapeHtml(LEGAL_LAST_UPDATED)} &middot; Privacy &amp; grievance contact: <a href="mailto:${escapeHtml(LEGAL_CONTACT_EMAIL)}">${escapeHtml(LEGAL_CONTACT_EMAIL)}</a></p>
          <div class="ssr-cta-row">
            <a href="${isPrivacy ? "/terms" : "/privacy"}" class="ssr-btn-gold">${isPrivacy ? "Terms of Service" : "Privacy Policy"}</a>
            <a href="/contact" class="ssr-btn-white">Contact Support</a>
          </div>
        </header>
        <section class="ssr-box">
          <h2>${isPrivacy ? "Key Privacy Highlights" : "Key Terms Highlights"}</h2>
          <ul class="ssr-list">
            ${highlights.map((highlight) => `<li>${escapeHtml(highlight)}</li>`).join("")}
          </ul>
        </section>
        ${renderLegalSectionsHtml(sections)}
      </main>
      ${renderFooterHtml()}
    </div>`;
}

function renderPrivacyBodyHtml(): string {
  return renderLegalBodyHtml("privacy");
}

function renderTermsBodyHtml(): string {
  return renderLegalBodyHtml("terms");
}

function renderSeoToolPageBodyHtml(page: SeoToolPageData): string {
  const introHtml = page.introParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("");

  let structuredHtml = "";
  if (page.structuredKind === "table" && page.tableHeaders && page.tableRows) {
    const headerCells = page.tableHeaders.map((h) => `<th scope="col">${escapeHtml(h)}</th>`).join("");
    const bodyRows = page.tableRows
      .map(
        (row) => `
          <tr>
            <th scope="row">${escapeHtml(row.col1)}</th>
            <td>${escapeHtml(row.col2)}</td>
            ${row.col3 !== undefined ? `<td>${escapeHtml(row.col3)}</td>` : ""}
          </tr>`
      )
      .join("");
    structuredHtml = `
      <table class="ssr-table ssr-table-3">
        <thead><tr>${headerCells}</tr></thead>
        <tbody>${bodyRows}</tbody>
      </table>`;
  } else if (page.checklistItems) {
    const itemsHtml = page.checklistItems
      .map(
        (item) => `
          <li class="ssr-checklist-item">
            <strong>${escapeHtml(item.title)}</strong>
            <p>${escapeHtml(item.detail)}</p>
          </li>`
      )
      .join("");
    structuredHtml = `<ul class="ssr-checklist">${itemsHtml}</ul>`;
  }

  const faqsHtml = page.faqs
    .map(
      (faq) => `
        <article class="ssr-faq-item">
          <h3>${escapeHtml(faq.question)}</h3>
          <p>${escapeHtml(faq.answer)}</p>
        </article>`
    )
    .join("");

  const relatedLinksHtml = getRelatedSeoToolLinks(page.slug)
    .map(
      (link) => `
        <a href="${escapeHtml(link.href)}" class="ssr-link-card">
          <h3>${escapeHtml(link.label)} &rarr;</h3>
          <p>${escapeHtml(link.summary)}</p>
        </a>`
    )
    .join("");

  return `
    <div class="smartpe-ssr-shell">
      ${renderTopNavHtml(page.path)}
      <main class="ssr-wrap ssr-main">
        <nav aria-label="Breadcrumb" class="ssr-breadcrumb">
          <a href="/">Home</a> <span aria-hidden="true">/</span> <span>${escapeHtml(page.navLabel)}</span>
        </nav>

        <header class="ssr-hero">
          <p class="ssr-hero-brand">SmartPE India</p>
          <p class="ssr-hero-tagline">PLAN SMARTER. TEACH BETTER.</p>
          <p class="ssr-hero-descriptor">Your Digital PE Department</p>
          <h1>${escapeHtml(page.h1)}</h1>
          <p class="ssr-hero-copy">${escapeHtml(page.subtitle)}</p>
          <div class="ssr-cta-row">
            <a href="#interactive-tool" class="ssr-btn-gold">${escapeHtml(page.freeToolButtonLabel)}</a>
            <a href="${escapeHtml(WHATSAPP_URL)}" target="_blank" rel="noopener noreferrer" class="ssr-btn-white">WhatsApp Us</a>
          </div>
        </header>

        <article class="ssr-box">
          ${introHtml}
          <div class="ssr-disclaimer" role="note" aria-label="Independent Platform Disclaimer">
            <p>${escapeHtml(page.disclaimer)}</p>
          </div>
        </article>

        <section class="ssr-box">
          <h2>${escapeHtml(page.structuredHeading)}</h2>
          <p class="ssr-muted">${escapeHtml(page.structuredCaption)}</p>
          ${structuredHtml}
        </section>

        ${page.extraSection ? `
        <section class="ssr-box ssr-extra-box" aria-label="${escapeHtml(page.extraSection.heading)}">
          <p class="ssr-kicker">${escapeHtml(page.extraSection.badge)}</p>
          <h2>${escapeHtml(page.extraSection.heading)}</h2>
          <p><strong>${escapeHtml(page.extraSection.note)}</strong></p>
          <p class="ssr-muted">Switch: ${escapeHtml(page.extraSection.toggleLabel)}</p>
          <ul class="ssr-checklist">
            ${page.extraSection.topics.map((topic) => `
              <li class="ssr-checklist-item ssr-extra-item">
                <strong>${escapeHtml(topic.title)}</strong>
                <p>${escapeHtml(topic.detail)}</p>
              </li>`).join("")}
          </ul>
        </section>` : ""}

        <section id="interactive-tool" class="ssr-box" aria-label="${escapeHtml(page.toolSectionHeading)}">
          <h2>${escapeHtml(page.toolSectionHeading)}</h2>
          <p>${escapeHtml(page.toolSectionHint)}</p>
          <p class="ssr-muted">The interactive tool loads directly in your browser with no login required to preview.</p>
        </section>

        ${renderDownloadsHtml(freeDownloadsByIds(SEO_TOOL_DOWNLOAD_IDS[page.slug] || []))}

        ${renderRelatedResourcesHtml(RELATED_RESOURCES_BY_PAGE[page.slug] || [])}

        <section class="ssr-box">
          <h2>Frequently Asked Questions</h2>
          <div class="ssr-faq-list">${faqsHtml}</div>
        </section>

        <section class="ssr-box">
          <div class="ssr-related-head">
            <h2>More SmartPE India Tools for Schools &amp; Coaches</h2>
            <a href="/" class="ssr-back-home">Back to SmartPE India Home &rarr;</a>
          </div>
          <div class="ssr-grid-3">${relatedLinksHtml}</div>
          <div class="ssr-disclaimer ssr-disclaimer-row" role="note">
            <p>${escapeHtml(page.disclaimer)}</p>
            <a href="${escapeHtml(WHATSAPP_URL)}" target="_blank" rel="noopener noreferrer" class="ssr-btn-navy">WhatsApp Us</a>
          </div>
        </section>
      </main>
      ${renderFooterHtml()}
    </div>`;
}


function renderRelatedResourcesHtml(slugs: ResourcePageData["slug"][]): string {
  if (!slugs.length) return "";
  const cards = slugs
    .map((slug) => RESOURCE_PAGES_BY_SLUG[slug])
    .filter(Boolean)
    .map(
      (page) => `
        <a href="${escapeHtml(page.path)}" class="ssr-link-card">
          <h3>${escapeHtml(page.cardTitle)} &rarr;</h3>
          <p>${escapeHtml(page.cardSummary)}</p>
        </a>`
    )
    .join("");
  return `
        <section class="ssr-box" aria-label="Related Resources">
          <h2>Related Resources</h2>
          <div class="ssr-grid-3">${cards}</div>
          <p><a href="/resources">All free resources for PE teachers &rarr;</a></p>
        </section>`;
}

function renderPilotCtaHtml(): string {
  return `
        <section class="ssr-hero" aria-label="Free School Pilot">
          <h2>Want this for your whole PE department?</h2>
          <p class="ssr-hero-copy">Schools get a free 1-term pilot, no card needed. Lesson plans, fitness records, practical award sheets and inspection reports in one place.</p>
          <div class="ssr-cta-row">
            <a href="${escapeHtml(WHATSAPP_URL)}" target="_blank" rel="noopener noreferrer" class="ssr-btn-gold">Book Free Pilot on WhatsApp</a>
            <a href="/pricing" class="ssr-btn-white">Pricing / Pilot</a>
          </div>
        </section>`;
}

function renderDepartmentGuidesHtml(): string {
  const cards = DEPARTMENT_GUIDE_LINKS.map(
    (link) => `
          <article class="ssr-card">
            <h3><a href="${escapeHtml(link.href)}" class="ssr-card-title-link">${escapeHtml(link.label)}</a></h3>
            <p>${escapeHtml(link.summary)}</p>
            <p class="ssr-muted">Free guide &middot; No login</p>
            <a href="${escapeHtml(link.href)}" class="ssr-btn-navy">Read Free Guide &rarr;</a>
          </article>`
  ).join("");
  return `
        <section class="ssr-section" aria-label="PE Department Guides">
          <h2>PE Department Guides</h2>
          <div class="ssr-grid-3">${cards}</div>
        </section>`;
}

function renderNotFoundBodyHtml(): string {
  const popular = [
    { href: "/cbse-pe-lesson-planner", label: "CBSE PE Lesson Planner", summary: "Full lesson plan in 60 seconds — 5 free, no login needed." },
    { href: "/khelo-india-fitness-test-calculator", label: "Khelo India Fitness Calculator", summary: "BMI, sprint, 600m and battery scores with honest percentiles." },
    { href: "/cbse-class-12-pe-practical", label: "Class 12 PE Practical (30 Marks)", summary: "Practical scoring, record file and viva preparation." },
    { href: "/resources", label: "Free Resources for PE Teachers", summary: "Viva questions, file formats, HPE strands and printable PDFs." },
    { href: "/pricing", label: "Pricing / Free School Pilot", summary: "Free 1-term pilot for schools, no card needed." },
    { href: "/", label: "SmartPE India Home", summary: "Your Digital PE Department for CBSE schools." }
  ];
  const cards = popular
    .map(
      (link) => `
          <article class="ssr-card">
            <h3><a href="${escapeHtml(link.href)}" class="ssr-card-title-link">${escapeHtml(link.label)}</a></h3>
            <p>${escapeHtml(link.summary)}</p>
            <a href="${escapeHtml(link.href)}" class="ssr-btn-navy">Open &rarr;</a>
          </article>`
    )
    .join("");
  return `
    <div class="smartpe-ssr-shell">
      ${renderTopNavHtml("")}
      <main class="ssr-wrap ssr-main">
        <header class="ssr-hero">
          <p class="ssr-hero-brand">SmartPE India</p>
          <p class="ssr-hero-tagline">PLAN SMARTER. TEACH BETTER.</p>
          <p class="ssr-hero-descriptor">Your Digital PE Department</p>
          <h1>Page not found — ye page nahi mila</h1>
          <p class="ssr-hero-copy">Sorry sir/madam, ye link galat type ho gaya hoga, ya page move ho gaya hai. Neeche popular free tools hain — wahin se shuru kijiye. Kuch aur chahiye to WhatsApp par poochh lijiye, hum sahi link bhej denge.</p>
          <div class="ssr-cta-row">
            <a href="/" class="ssr-btn-gold">Go to Home</a>
            <a href="${escapeHtml(WHATSAPP_URL)}" target="_blank" rel="noopener noreferrer" class="ssr-btn-white">WhatsApp Help</a>
          </div>
        </header>
        <section class="ssr-section" aria-label="Popular pages">
          <h2>Popular Pages</h2>
          <div class="ssr-grid-3">${cards}</div>
        </section>
        ${renderDownloadsHtml(FREE_DOWNLOADS)}
      </main>
      ${renderFooterHtml()}
    </div>`;
}

/**
 * Prerendered dist/404.html. Vercel serves this file with a real HTTP 404
 * for any path that matches no static file, redirect, or rewrite.
 * noindex, no canonical, no page schema.
 */
export function renderNotFoundHtml(templateHtml: string): string {
  let html = templateHtml;
  const title = "Page Not Found — Ye Page Nahi Mila | SmartPE India";
  const description =
    "Ye page nahi mila. Open free CBSE PE tools instead: lesson planner, Khelo India calculator, Class 12 practical, free resources and PDF downloads for PE teachers.";
  html = replaceTag(html, /<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = replaceTag(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(description)}">`
  );
  html = html.replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, '<meta name="robots" content="noindex, nofollow">');
  if (!/name="robots"/i.test(html)) {
    html = html.replace("</head>", () => '<meta name="robots" content="noindex, nofollow">\n</head>');
  }
  html = html.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, "");
  html = html.replace(
    /<!--\s*Schema\.org (?:SoftwareApplication|FAQPage)\s*-->\s*<script\s+type="application\/ld\+json">[\s\S]*?<\/script>\s*/gi,
    ""
  );
  html = html.replace(
    /<script\s+type="application\/ld\+json"\s+id="smartpe-ssr-page-schema">[\s\S]*?<\/script>\s*/i,
    ""
  );
  if (!html.includes('id="smartpe-ssr-style"')) {
    html = html.replace("</head>", () => `${SSR_INLINE_STYLES}\n</head>`);
  }
  html = html.replace(
    /<div\s+id="root"\s*>(?:<!--smartpe-ssr-start-->[\s\S]*?<!--smartpe-ssr-end-->)?<\/div>/i,
    () => `<div id="root">${SSR_START_MARKER}${renderNotFoundBodyHtml()}${SSR_END_MARKER}</div>`
  );
  return html;
}

function renderResourcesHubBodyHtml(): string {
  const categorySections = RESOURCE_CATEGORIES.map((category) => {
    const pages = RESOURCE_PAGES.filter((p) => p.category === category);
    if (!pages.length) return "";
    const cards = pages
      .map(
        (page) => `
          <article class="ssr-card">
            <h3><a href="${escapeHtml(page.path)}" class="ssr-card-title-link">${escapeHtml(page.cardTitle)}</a></h3>
            <p>${escapeHtml(page.cardSummary)}</p>
            <p class="ssr-muted">Free guide &middot; No login</p>
            <a href="${escapeHtml(page.path)}" class="ssr-btn-navy">Read Free Guide &rarr;</a>
          </article>`
      )
      .join("");
    return `
        <section class="ssr-section" aria-label="${escapeHtml(category)}">
          <h2>${escapeHtml(category)}</h2>
          <div class="ssr-grid-3">${cards}</div>
        </section>`;
  }).join("");

  return `
    <div class="smartpe-ssr-shell">
      ${renderTopNavHtml("/resources")}
      <main class="ssr-wrap ssr-main">
        <nav aria-label="Breadcrumb" class="ssr-breadcrumb">
          <a href="/">Home</a> <span aria-hidden="true">/</span> <span>Resources</span>
        </nav>
        <header class="ssr-hero">
          <p class="ssr-hero-brand">SmartPE India</p>
          <p class="ssr-hero-tagline">PLAN SMARTER. TEACH BETTER.</p>
          <p class="ssr-hero-descriptor">Your Digital PE Department</p>
          <h1>${escapeHtml(RESOURCES_HUB.h1)}</h1>
          <p class="ssr-hero-copy">${escapeHtml(RESOURCES_HUB.subtitle)}</p>
          <p class="ssr-hero-copy">By L Samy, PE teacher, 15+ years &middot; Free &middot; No login needed</p>
        </header>

        ${renderDownloadsHtml(FREE_DOWNLOADS)}
        ${categorySections}
        ${renderDepartmentGuidesHtml()}
        ${renderPilotCtaHtml()}
      </main>
      ${renderFooterHtml()}
    </div>`;
}

function renderResourceArticleBodyHtml(page: ResourcePageData): string {
  const introHtml = page.introParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
  const sectionsHtml = page.sections
    .map((section) => {
      const paragraphs = (section.paragraphs || []).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
      let table = "";
      if (section.table) {
        const head = section.table.headers.map((h) => `<th scope="col">${escapeHtml(h)}</th>`).join("");
        const rows = section.table.rows
          .map(
            (row) => `<tr><th scope="row">${escapeHtml(row[0])}</th><td>${escapeHtml(row[1])}</td><td>${escapeHtml(row[2])}</td></tr>`
          )
          .join("");
        table = `<table class="ssr-table ssr-table-3"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`;
      }
      const list = section.list
        ? `<ul class="ssr-list">${section.list.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
        : "";
      const qa = section.qaItems
        ? `<div class="ssr-faq-list">${section.qaItems
            .map(
              (item) => `<article class="ssr-faq-item"><h3>Q. ${escapeHtml(item.question)}</h3><p><strong>Answer:</strong> ${escapeHtml(item.answer)}</p></article>`
            )
            .join("")}</div>`
        : "";
      return `
        <section class="ssr-box">
          <h2>${escapeHtml(section.heading)}</h2>
          ${paragraphs}${table}${list}${qa}
        </section>`;
    })
    .join("");
  const faqsHtml = page.faqs
    .map(
      (faq) => `<article class="ssr-faq-item"><h3>${escapeHtml(faq.question)}</h3><p>${escapeHtml(faq.answer)}</p></article>`
    )
    .join("");

  return `
    <div class="smartpe-ssr-shell">
      ${renderTopNavHtml("/resources")}
      <main class="ssr-wrap ssr-main">
        <nav aria-label="Breadcrumb" class="ssr-breadcrumb">
          <a href="/">Home</a> <span aria-hidden="true">/</span> <a href="/resources">Resources</a> <span aria-hidden="true">/</span> <span>${escapeHtml(page.cardTitle)}</span>
        </nav>
        <header class="ssr-hero">
          <p class="ssr-hero-brand">SmartPE India</p>
          <p class="ssr-hero-tagline">PLAN SMARTER. TEACH BETTER.</p>
          <p class="ssr-hero-descriptor">Your Digital PE Department</p>
          <h1>${escapeHtml(page.h1)}</h1>
          <p class="ssr-hero-copy">${escapeHtml(page.subtitle)}</p>
          <p class="ssr-hero-copy">By L Samy, PE teacher, 15+ years &middot; Free &middot; No login needed</p>
          <div class="ssr-cta-row">
            <a href="${escapeHtml(page.toolLink.href)}" class="ssr-btn-gold">${escapeHtml(page.toolLink.label)}</a>
            <a href="${escapeHtml(WHATSAPP_URL)}" target="_blank" rel="noopener noreferrer" class="ssr-btn-white">WhatsApp Us</a>
          </div>
        </header>

        <article class="ssr-box">
          ${introHtml}
          <div class="ssr-disclaimer" role="note"><p>${escapeHtml(page.disclaimer)}</p></div>
        </article>

        ${sectionsHtml}

        <section class="ssr-box" aria-label="Free Tool">
          <p class="ssr-kicker">Free Tool</p>
          <h2>${escapeHtml(page.toolLink.label)}</h2>
          <p>${escapeHtml(page.toolLink.summary)}</p>
          <a href="${escapeHtml(page.toolLink.href)}" class="ssr-btn-navy">Open Free Tool &rarr;</a>
        </section>

        ${renderDownloadsHtml(freeDownloadsByIds(page.downloadIds))}

        <section class="ssr-box">
          <h2>Frequently Asked Questions</h2>
          <div class="ssr-faq-list">${faqsHtml}</div>
        </section>

        ${renderRelatedResourcesHtml([...page.relatedSlugs])}
        ${renderPilotCtaHtml()}
      </main>
      ${renderFooterHtml()}
    </div>`;
}

function renderEventsBodyHtml(detail: boolean): string {
  const ev = TOURNAMENT_EVENT;
  const gallery = ev.photos.map((p) => `<figure><img src="${escapeHtml(p.src)}" alt="${escapeHtml(p.alt)}" loading="lazy"><figcaption>${escapeHtml(p.caption)}</figcaption></figure>`).join("");
  const highlights = ev.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("");
  return `
    <div class="smartpe-ssr-shell">
      ${renderTopNavHtml("/events")}
      <main class="ssr-wrap ssr-main">
        <nav aria-label="Breadcrumb" class="ssr-breadcrumb"><a href="/">Home</a> <span aria-hidden="true">/</span> <a href="/events">Events</a>${detail ? ` <span aria-hidden="true">/</span> <span>${escapeHtml(ev.shortTitle)}</span>` : ""}</nav>
        <header class="ssr-hero">
          <p class="ssr-brand-overline">SmartPE India · Events &amp; Tournaments</p>
          <h1>${detail ? escapeHtml(ev.shortTitle) : "Events &amp; Tournaments by SmartPE India"}</h1>
          <p class="ssr-hero-tagline">PLAN SMARTER. TEACH BETTER.</p>
          <p class="ssr-hero-copy">${detail ? escapeHtml(ev.description) : "Real tournaments, real teams, real trophies. SmartPE India conducts school and academy events in Chennai — and gives coaches free tools to run fixtures, attendance and progress reports."}</p>
          <div class="ssr-cta-row">
            ${detail ? "" : `<a href="${escapeHtml(ev.path)}" class="ssr-btn-gold">See First Edition</a>`}
            <a href="/contact" class="ssr-btn-white">Register Interest for Next Tournament</a>
            <a href="/school-tournament-fixture-generator" class="ssr-btn-white">Free Fixture Generator</a>
          </div>
        </header>
        <section><img class="ssr-event-hero-img" src="${escapeHtml(ev.heroPhoto.src)}" alt="${escapeHtml(ev.heroPhoto.alt)}"><p class="ssr-photo-caption">${escapeHtml(ev.heroPhoto.caption)}</p></section>
        <section class="ssr-grid-3" aria-label="Tournament details">
          <article class="ssr-card"><h3>Date</h3><p>${escapeHtml(ev.dateLabel)}</p></article>
          <article class="ssr-card"><h3>Venue</h3><p>${escapeHtml(ev.venue)}</p></article>
          <article class="ssr-card"><h3>Categories</h3><p>${escapeHtml(ev.categories)} · ${escapeHtml(ev.format)}</p></article>
          <article class="ssr-card"><h3>Participants</h3><p>${escapeHtml(ev.participants)}</p></article>
        </section>
        <section class="ssr-box">
          <h2>More than a tournament, it's an experience</h2>
          <p>The first edition brought school and club teams from Chennai together in two age categories — Under-8 and Under-10 — in a 5-a-side format. Entry fee on the first-edition poster was ${escapeHtml(ev.entryFee)}. Every child went home with recognition: medals, trophies and participation certificates.</p>
          <ul class="ssr-list">${highlights}</ul>
          <p>Planning your own school or academy tournament? Use the free <a href="/school-tournament-fixture-generator">tournament fixture generator</a> for knockout and round-robin fixtures, or read free guides in <a href="/resources">Resources</a>.</p>
        </section>
        <section class="ssr-box" aria-label="Tournament poster">
          <h2>First Edition Poster</h2>
          <div class="ssr-gallery"><figure><img src="${escapeHtml(ev.posterPhoto.src)}" alt="${escapeHtml(ev.posterPhoto.alt)}" loading="lazy" style="height:auto"><figcaption>${escapeHtml(ev.posterPhoto.caption)}</figcaption></figure></div>
        </section>
        <section class="ssr-box" aria-label="Tournament photo gallery">
          <h2>Tournament Gallery</h2>
          <div class="ssr-gallery">${gallery}</div>
        </section>
        <section class="ssr-box" aria-label="Tournament centre concept">
          <h2>Tournament Centre — everything linked in one place</h2>
          <p>Different from other apps: registration, fixtures, points, results, photos and certificates for one tournament, linked game-wise — for schools, academies, coaches and parents.</p>
          <ul class="ssr-list">
            <li><strong>Upcoming &amp; Past Events:</strong> first edition published here; next edition on this page. Live now.</li>
            <li><strong>Team Registration:</strong> register interest via Contact today; online team registration coming.</li>
            <li><strong>Fixtures &amp; Schedule:</strong> free fixture generator live; published schedule and reschedule updates coming.</li>
            <li><strong>Points Table:</strong> game-wise points from real match results coming — no fake table.</li>
            <li><strong>Live Results:</strong> match-wise scores during tournament day coming.</li>
            <li><strong>Live Pictures &amp; Sharing:</strong> gallery live; tournament-day uploads with permission coming.</li>
            <li><strong>Certificates:</strong> printable participation and winner certificates coming.</li>
          </ul>
        </section>
        <section class="ssr-hero" aria-label="Next tournament registration">
          <h2>Next tournament — register your school or academy team</h2>
          <p class="ssr-hero-copy">Limited slots. Tell us your school/academy, age group and city — we will share next edition details.</p>
          <div class="ssr-cta-row"><a href="/contact" class="ssr-btn-gold">Register Interest</a></div>
        </section>
      </main>
      ${renderFooterHtml()}
    </div>`;
}

function buildEventJsonLd(meta: SsrRouteMetadata, canonicalUrl: string): string {
  const ev = TOURNAMENT_EVENT;
  const graph: Record<string, unknown>[] = [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${CANONICAL_ORIGIN}/` },
        { "@type": "ListItem", position: 2, name: "Events", item: `${CANONICAL_ORIGIN}/events` },
        ...(meta.isEventDetail ? [{ "@type": "ListItem", position: 3, name: ev.shortTitle, item: canonicalUrl }] : [])
      ]
    }
  ];
  if (meta.isEventDetail) {
    graph.unshift({
      "@type": "SportsEvent",
      name: ev.title,
      description: ev.description,
      startDate: ev.dateIso,
      endDate: ev.dateIso,
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: { "@type": "Place", name: ev.venue, address: { "@type": "PostalAddress", addressLocality: "Chennai", addressRegion: "Tamil Nadu", addressCountry: "IN" } },
      organizer: { "@type": "Organization", name: "SmartPE India", url: `${CANONICAL_ORIGIN}/` },
      image: [`${CANONICAL_ORIGIN}${ev.heroPhoto.src}`],
      url: canonicalUrl
    });
  } else {
    graph.unshift({
      "@type": "CollectionPage",
      name: EVENTS_HUB.title,
      description: EVENTS_HUB.description,
      url: canonicalUrl,
      hasPart: [{ "@type": "SportsEvent", name: ev.title, startDate: ev.dateIso, url: `${CANONICAL_ORIGIN}${ev.path}` }]
    });
  }
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/<\/script/gi, "<\\/script");
}

function buildResourceJsonLd(meta: SsrRouteMetadata, canonicalUrl: string): string {
  const breadcrumb = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${CANONICAL_ORIGIN}/` },
      { "@type": "ListItem", position: 2, name: "Resources", item: `${CANONICAL_ORIGIN}/resources` },
      ...(meta.resourcePage
        ? [{ "@type": "ListItem", position: 3, name: meta.resourcePage.cardTitle, item: canonicalUrl }]
        : [])
    ]
  };
  const graph: Record<string, unknown>[] = [breadcrumb];
  if (meta.resourcePage) {
    graph.unshift(
      {
        "@type": "Article",
        headline: meta.resourcePage.h1,
        description: meta.resourcePage.description,
        url: canonicalUrl,
        isAccessibleForFree: true,
        author: { "@type": "Person", name: "L Samy", jobTitle: "PE Teacher, Founder and Physical Education Lead" },
        publisher: { "@type": "Organization", name: "SmartPE India", url: `${CANONICAL_ORIGIN}/` }
      },
      {
        "@type": "FAQPage",
        mainEntity: meta.resourcePage.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer }
        }))
      }
    );
  } else {
    graph.unshift({
      "@type": "CollectionPage",
      name: RESOURCES_HUB.h1,
      description: RESOURCES_HUB.description,
      url: canonicalUrl,
      isAccessibleForFree: true,
      hasPart: RESOURCE_PAGES.map((page) => ({
        "@type": "Article",
        headline: page.h1,
        url: `${CANONICAL_ORIGIN}${page.path}`
      }))
    });
  }
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/<\/script/gi, "<\\/script");
}

function buildSeoToolPageJsonLd(page: SeoToolPageData, canonicalUrl: string): string {
  const payload = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: page.navLabel,
        url: canonicalUrl,
        description: page.description,
        applicationCategory: page.applicationCategory,
        operatingSystem: "All",
        image: page.shareImage || SEO_SHARE_IMAGE_URL,
        isAccessibleForFree: true,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "INR"
        },
        publisher: {
          "@type": "Organization",
          name: "SmartPE India",
          url: `${CANONICAL_ORIGIN}/`
        }
      },
      {
        "@type": "FAQPage",
        mainEntity: page.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer
          }
        }))
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: `${CANONICAL_ORIGIN}/`
          },
          {
            "@type": "ListItem",
            position: 2,
            name: page.navLabel,
            item: canonicalUrl
          }
        ]
      }
    ]
  };
  return JSON.stringify(payload).replace(/<\/script/gi, "<\\/script");
}

const SSR_INLINE_STYLES = `<style id="smartpe-ssr-style">
  .smartpe-ssr-shell { font-family: 'Poppins', Arial, sans-serif; color: #333333; background: #F5F7FA; }
  .ssr-wrap { max-width: 1200px; margin: 0 auto; padding: 0 20px; }
  .ssr-nav { background: #0D2B52; border-bottom: 2px solid #D4A017; padding: 10px 0; }
  .ssr-nav-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
  .ssr-nav-link { color: #FFFFFF; text-decoration: none; font-size: 13px; font-weight: 700; padding: 8px 12px; border-radius: 8px; }
  .ssr-nav-link.is-active { background: #FFFFFF; color: #0D2B52; }
  .ssr-brand { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; min-width: 0; margin-right: 6px; }
  .ssr-brand-img { width: 40px; height: 40px; border-radius: 10px; border: 2px solid #D4A017; background: #FFFFFF; object-fit: contain; flex-shrink: 0; }
  .ssr-brand-text { display: flex; flex-direction: column; line-height: 1.2; min-width: 0; }
  .ssr-brand-name { color: #FFFFFF; font-size: 16px; font-weight: 900; letter-spacing: -0.01em; white-space: nowrap; }
  .ssr-brand-tagline { color: #D4A017; font-size: 9px; font-weight: 800; letter-spacing: 0.04em; white-space: nowrap; }
  @media (max-width: 400px) { .ssr-brand-tagline { font-size: 8.5px; letter-spacing: 0.02em; } .ssr-hero { padding: 20px; } .ssr-hero-tagline { font-size: 12px; letter-spacing: 0.05em; } .ssr-hero h1, .ssr-hero-brand { font-size: 28px; } }
  .ssr-main { padding-top: 24px; padding-bottom: 32px; display: flex; flex-direction: column; gap: 24px; }
  .ssr-hero { background: #0D2B52; color: #FFFFFF; border: 2px solid #D4A017; border-radius: 16px; padding: 32px; }
  .ssr-hero h1, .ssr-hero-brand { font-size: 36px; font-weight: 900; margin: 4px 0; color: #FFFFFF; line-height: 1.15; }
  .ssr-hero-tagline { color: #D4A017; font-size: 15px; font-weight: 800; letter-spacing: 0.08em; margin: 6px 0 4px; text-transform: uppercase; }
  .ssr-hero-descriptor { color: #FFFFFF; font-size: 18px; font-weight: 700; margin: 0 0 12px; }
  .ssr-brand-overline { color: #D4A017; font-size: 12px; font-weight: 800; text-transform: uppercase; margin: 0 0 8px; }
  .ssr-hero-copy { color: #E2E8F0; font-size: 16px; line-height: 1.6; max-width: 720px; margin: 0 0 18px; }
  .ssr-cta-row { display: flex; flex-wrap: wrap; gap: 12px; }
  .ssr-btn-gold { background: #D4A017; color: #0D2B52; padding: 12px 20px; border-radius: 10px; font-weight: 800; text-decoration: none; font-size: 14px; }
  .ssr-btn-white { background: #FFFFFF; color: #0D2B52; padding: 12px 20px; border-radius: 10px; font-weight: 800; text-decoration: none; font-size: 14px; }
  .ssr-btn-navy { background: #0D2B52; color: #FFFFFF; padding: 10px 16px; border-radius: 10px; font-weight: 800; text-decoration: none; font-size: 14px; display: inline-block; margin-top: 10px; }
  .ssr-grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 18px; margin-top: 14px; }
  .ssr-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 18px; }
  .ssr-card, .ssr-box, .ssr-trust { background: #FFFFFF; border: 2px solid #0D2B52; border-radius: 16px; padding: 22px; }
  .ssr-card h3, .ssr-box h2, .ssr-trust h2 { margin-top: 0; color: #0D2B52; }
  .ssr-card-title-link { color: #0D2B52; text-decoration: none; }
  .ssr-card-title-link:hover { text-decoration: underline; }
  .ssr-extra-box { border-color: #D4A017; }
  .ssr-extra-item { background: #FFFBEB; border-color: #FCD34D; }
  .ssr-step { background: #F5F7FA; border: 1px solid #CBD5E1; border-radius: 12px; padding: 16px; }
  .ssr-step-num { color: #0D2B52; font-weight: 900; font-size: 12px; text-transform: uppercase; margin: 0 0 6px; }
  .ssr-kicker { color: #0D2B52; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 6px; }
  .ssr-sample-badge { display: inline-block; background: #FEF3C7; color: #0D2B52; border: 1px solid #F59E0B; border-radius: 6px; padding: 2px 8px; font-size: 11px; font-weight: 900; margin-right: 8px; }
  .ssr-table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
  .ssr-table th, .ssr-table td { border: 1px solid #CBD5E1; padding: 8px 10px; text-align: left; }
  .ssr-table th { background: #F5F7FA; width: 34%; color: #0D2B52; }
  .ssr-list { padding-left: 18px; line-height: 1.6; }
  .ssr-faq-item { border-bottom: 1px solid #E2E8F0; padding: 12px 0; }
  .ssr-link-card { display: block; border: 1px solid #CBD5E1; border-radius: 12px; padding: 16px; text-decoration: none; color: #0D2B52; }
  .ssr-footer { background: #0D2B52; color: #FFFFFF; border-top: 4px solid #D4A017; padding: 28px 0; margin-top: 24px; }
  .ssr-footer-title { font-size: 18px; font-weight: 900; margin: 0; }
  .ssr-footer-sub { color: #D4A017; font-size: 14px; font-weight: 700; margin: 4px 0 12px; }
  .ssr-footer-links { font-size: 13px; margin-bottom: 12px; }
  .ssr-footer-links a { color: #FFFFFF; text-decoration: underline; }
  .ssr-footer-meta { font-size: 12px; color: #CBD5E1; border-top: 1px solid rgba(255,255,255,0.2); padding-top: 12px; }
  .ssr-muted { color: #475569; font-size: 13px; }
  .ssr-breadcrumb { font-size: 12px; font-weight: 700; color: #475569; }
  .ssr-breadcrumb a { color: #0D2B52; text-decoration: none; }
  .ssr-breadcrumb a:hover { text-decoration: underline; }
  .ssr-disclaimer { background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 10px; padding: 12px 14px; margin-top: 14px; font-size: 13px; color: #334155; }
  .ssr-disclaimer p { margin: 0; }
  .ssr-disclaimer-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
  .ssr-checklist { list-style: none; padding: 0; margin: 14px 0 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; }
  .ssr-checklist-item { background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 10px; padding: 12px 14px; }
  .ssr-checklist-item p { margin: 4px 0 0; font-size: 13px; color: #334155; }
  .ssr-table-3 thead th { background: #0D2B52; color: #FFFFFF; width: auto; }
  .ssr-related-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
  .ssr-back-home { font-size: 13px; font-weight: 800; color: #0D2B52; text-decoration: none; }
  .ssr-event-hero-img { width: 100%; max-height: 560px; object-fit: cover; border-radius: 16px; border: 2px solid #D4A017; display: block; }
  .ssr-gallery { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 18px; margin-top: 14px; }
  .ssr-gallery figure { margin: 0; background: #FFFFFF; border: 1px solid #CBD5E1; border-radius: 12px; overflow: hidden; }
  .ssr-gallery img { width: 100%; height: 288px; object-fit: cover; display: block; }
  .ssr-gallery figcaption, .ssr-photo-caption { font-size: 12px; color: #475569; padding: 10px 14px; margin: 0; }
</style>`;

const SSR_START_MARKER = "<!--smartpe-ssr-start-->";
const SSR_END_MARKER = "<!--smartpe-ssr-end-->";

function replaceTag(html: string, pattern: RegExp, replacement: string): string {
  return html.replace(pattern, () => replacement);
}

export function renderSsrPageHtml(templateHtml: string, rawPath: string): string {
  const meta = getSsrRouteMetadata(rawPath);
  if (!meta) return templateHtml;

  const guide = meta.guideKey ? PAGE_EDITORIAL_GUIDES[meta.guideKey] : undefined;
  const canonicalUrl = `${CANONICAL_ORIGIN}${meta.canonicalPath === "/" ? "/" : meta.canonicalPath}`;
  const shareImageUrl = meta.shareImage || SEO_SHARE_IMAGE_URL;
  const shareImageAlt = meta.shareImageAlt || "SmartPE India Logo - Plan Smarter. Teach Better.";

  const safeTitle = escapeHtml(meta.title);
  const safeDesc = escapeHtml(meta.description);
  const safeKeywords = escapeHtml(meta.keywords);
  const safeCanonical = escapeHtml(canonicalUrl);
  const safeImage = escapeHtml(shareImageUrl);
  const safeImageAlt = escapeHtml(shareImageAlt);

  const bodyContent = meta.isEventsHub || meta.isEventDetail
    ? renderEventsBodyHtml(Boolean(meta.isEventDetail))
    : meta.isResourcesHub
    ? renderResourcesHubBodyHtml()
    : meta.resourcePage
      ? renderResourceArticleBodyHtml(meta.resourcePage)
      : meta.seoToolPage
        ? renderSeoToolPageBodyHtml(meta.seoToolPage)
    : meta.canonicalPath === "/about"
      ? renderAboutBodyHtml()
      : meta.canonicalPath === "/privacy"
        ? renderPrivacyBodyHtml()
        : meta.canonicalPath === "/terms"
          ? renderTermsBodyHtml()
          : meta.isHome || !guide
            ? renderHomeBodyHtml()
            : renderGuideBodyHtml(meta, guide);

  let html = templateHtml;

  html = replaceTag(html, /<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  html = replaceTag(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}">`
  );
  html = replaceTag(
    html,
    /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="keywords" content="${safeKeywords}">`
  );
  html = replaceTag(
    html,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${safeCanonical}" />`
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${safeTitle}">`
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}">`
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${safeCanonical}">`
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${safeImage}">`
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:image:secure_url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:secure_url" content="${safeImage}">`
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:alt" content="${safeImageAlt}">`
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${safeTitle}">`
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${safeDesc}">`
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${safeImage}">`
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image:alt" content="${safeImageAlt}">`
  );

  // Strip any previously injected page-specific schema for idempotency
  html = html.replace(
    /<script\s+type="application\/ld\+json"\s+id="smartpe-ssr-page-schema">[\s\S]*?<\/script>\s*/i,
    ""
  );

  // Keep homepage SoftwareApplication schema strictly on "/"
  if (!meta.isHome) {
    html = html.replace(
      /<!--\s*Schema\.org SoftwareApplication\s*-->\s*<script\s+type="application\/ld\+json">[\s\S]*?<\/script>\s*/i,
      ""
    );
  }

  if (meta.isEventsHub || meta.isEventDetail) {
    const jsonLd = buildEventJsonLd(meta, canonicalUrl);
    const schemaTag = `<script type="application/ld+json" id="smartpe-ssr-page-schema">${jsonLd}</script>`;
    const homeFaqPattern = /<!--\s*Schema\.org FAQPage\s*-->\s*<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i;
    if (homeFaqPattern.test(html)) {
      html = replaceTag(html, homeFaqPattern, schemaTag);
    } else {
      html = html.replace("</head>", () => `${schemaTag}\n</head>`);
    }
  } else if (meta.isResourcesHub || meta.resourcePage) {
    const jsonLd = buildResourceJsonLd(meta, canonicalUrl);
    const schemaTag = `<script type="application/ld+json" id="smartpe-ssr-page-schema">${jsonLd}</script>`;
    const homeFaqPattern = /<!--\s*Schema\.org FAQPage\s*-->\s*<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i;
    if (homeFaqPattern.test(html)) {
      html = replaceTag(html, homeFaqPattern, schemaTag);
    } else {
      html = html.replace("</head>", () => `${schemaTag}\n</head>`);
    }
  } else if (meta.seoToolPage) {
    const jsonLd = buildSeoToolPageJsonLd(meta.seoToolPage, canonicalUrl);
    const schemaTag = `<script type="application/ld+json" id="smartpe-ssr-page-schema">${jsonLd}</script>`;
    const homeFaqPattern = /<!--\s*Schema\.org FAQPage\s*-->\s*<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i;
    if (homeFaqPattern.test(html)) {
      html = replaceTag(html, homeFaqPattern, schemaTag);
    } else {
      html = html.replace("</head>", () => `${schemaTag}\n</head>`);
    }
  } else if (guide) {
    const guideSchema = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "FAQPage",
          mainEntity: guide.faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.answer
            }
          }))
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${CANONICAL_ORIGIN}/` },
            { "@type": "ListItem", position: 2, name: guide.h1, item: canonicalUrl }
          ]
        }
      ]
    }).replace(/<\/script/gi, "<\\/script");
    const schemaTag = `<script type="application/ld+json" id="smartpe-ssr-page-schema">${guideSchema}</script>`;
    const homeFaqPattern = /<!--\s*Schema\.org FAQPage\s*-->\s*<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i;
    if (homeFaqPattern.test(html)) {
      html = replaceTag(html, homeFaqPattern, schemaTag);
    } else {
      html = html.replace("</head>", () => `${schemaTag}\n</head>`);
    }
  } else if (!meta.isHome) {
    html = html.replace(
      /<!--\s*Schema\.org FAQPage\s*-->\s*<script\s+type="application\/ld\+json">[\s\S]*?<\/script>\s*/i,
      ""
    );
  }

  if (!html.includes('id="smartpe-ssr-style"')) {
    html = html.replace("</head>", () => `${SSR_INLINE_STYLES}\n</head>`);
  }

  html = html.replace(
    /<div\s+id="root"\s*>(?:<!--smartpe-ssr-start-->[\s\S]*?<!--smartpe-ssr-end-->)?<\/div>/i,
    () => `<div id="root">${SSR_START_MARKER}${bodyContent}${SSR_END_MARKER}</div>`
  );
  return html;
}
