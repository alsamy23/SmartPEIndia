import { PAGE_EDITORIAL_GUIDES, PageEditorialGuideData } from "../components/seo/pageGuidesData.js";

const CANONICAL_ORIGIN = "https://www.smartpeindia.app";

export interface SsrRouteMetadata {
  canonicalPath: string;
  title: string;
  description: string;
  keywords: string;
  guideKey?: string;
  isHome?: boolean;
}

const TOP_MENU_LINKS = [
  { href: "/", label: "Home" },
  { href: "/lesson-planner", label: "Lesson Planner" },
  { href: "/khelo-india", label: "Khelo India Calculator" },
  { href: "/cbse-practical", label: "Class 11-12 Practical" },
  { href: "/compliance", label: "HPE + SEWA" },
  { href: "/principal-dashboard", label: "Principal Dashboard" },
  { href: "/pricing", label: "Pricing / Pilot" },
  { href: "/contact", label: "Contact" }
];

const HOME_CARDS = [
  {
    href: "/lesson-planner",
    title: "CBSE PE Lesson Planner",
    line: "Make plan in 60 seconds",
    buttonText: "Open Planner"
  },
  {
    href: "/khelo-india",
    title: "Khelo India Calculator",
    line: "Check BMI, 50m, 600m in 1 click",
    buttonText: "Open Calculator"
  },
  {
    href: "/cbse-practical",
    title: "Class 11-12 Practical 30 Marks",
    line: "Full format + Free Award Sheet",
    buttonText: "Open Guide"
  },
  {
    href: "/compliance",
    title: "HPE + SEWA",
    line: "Strands 1 to 4, Health Card",
    buttonText: "Open Guide"
  },
  {
    href: "/principal-dashboard",
    title: "Principal Dashboard",
    line: "Inspection Ready Report in 1 click",
    buttonText: "See Dashboard"
  },
  {
    href: "/pricing",
    title: "Pricing + Free Pilot",
    line: "Free 1 Term Pilot for Schools",
    buttonText: "See Pricing"
  }
];

const CANONICAL_REDIRECTS: Record<string, string> = {
  "/home": "/",
  "/index": "/",
  "/index.html": "/",
  "/dashboard": "/",
  "/hpe-sewa": "/compliance",
  "/cbse-practical-alt": "/cbse-practical"
};

const SSR_ROUTE_MAP: Record<string, SsrRouteMetadata> = {
  "/": {
    canonicalPath: "/",
    isHome: true,
    title: "SmartPE India - Your Digital PE Department | PLAN SMARTER. TEACH BETTER.",
    description:
      "SmartPE India is Your Digital PE Department for CBSE schools. Free PE lesson plans in 60s, Khelo India calculator & inspection-ready reports for PE teachers.",
    keywords:
      "SmartPE India, Digital PE Department, CBSE PE lesson planner, Khelo India calculator, Class 11-12 PE practical 30 marks, CBSE HPE Strands 1-4, SEWA guide, Principal Dashboard"
  },
  "/lesson-planner": {
    canonicalPath: "/lesson-planner",
    guideKey: "planner",
    title: "CBSE PE Lesson Planner - Make Plan in 60 Seconds | SmartPE India",
    description:
      "Generate a CBSE PE lesson planner output in 60 seconds with SmartPE India. Get free warm-ups, drills, safety notes, Strands 1-4 mapping, and printable PDFs.",
    keywords: "CBSE PE lesson planner, PE lesson plan in 60 seconds, SmartPE India"
  },
  "/khelo-india": {
    canonicalPath: "/khelo-india",
    guideKey: "khelo",
    title: "Khelo India Fitness Calculator - BMI, 50m, 600m | SmartPE India",
    description:
      "Free Khelo India fitness calculator for CBSE schools by SmartPE India. Check BMI, 50m dash, 600m run, sit & reach, and print SAI percentiles in one click.",
    keywords: "Khelo India fitness calculator, BMI 50m 600m calculator, SAI fitness norms, SmartPE India"
  },
  "/cbse-practical": {
    canonicalPath: "/cbse-practical",
    guideKey: "cbse-practical",
    title: "Class 11-12 PE Practical 30 Marks - Full Format + Award Sheet | SmartPE India",
    description:
      "Complete Class 11-12 PE practical 30 marks guide by SmartPE India. Download a free CBSE Board award sheet, SAI fitness rubric, yoga marks & viva questions now.",
    keywords: "Class 11-12 PE practical 30 marks, CBSE subject code 048 award sheet, SmartPE India"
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
      "Start a free 1-term pilot for your CBSE school with SmartPE India. Compare teacher and whole-school PE pricing for lesson planning, testing, and reports.",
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
    canonicalPath: "/khelo-india-fitness-assessment",
    guideKey: "khelo-india-fitness-assessment",
    title: "Khelo India Fitness Assessment Battery Portal | SmartPE India",
    description:
      "Conduct free Khelo India fitness assessments across Ages 5-18 with SmartPE India. Record battery test scores, compute SAI norms, and print student report cards.",
    keywords: "Khelo India fitness assessment, student fitness portal India, SmartPE India"
  },
  "/ai-pe-lesson-planner": {
    canonicalPath: "/ai-pe-lesson-planner",
    guideKey: "ai-pe-lesson-planner",
    title: "CBSE PE Lesson Planner for Class 6 to 12 | SmartPE India",
    description:
      "Plan structured Class 1 to 12 PE periods in 60 seconds using SmartPE India. Get free equipment checklists, safety rules, warm-ups, and lead-up games fast.",
    keywords: "CBSE PE lesson planner for class 6 to 12, AI PE lesson planner, SmartPE India"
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
    guideKey: "contact",
    title: "About SmartPE India & Founder L Samy | PLAN SMARTER. TEACH BETTER.",
    description:
      "Meet L Samy, PE Teacher with 15+ years experience and Founder of SmartPE India — building free digital PE department tools for CBSE schools across India.",
    keywords: "About SmartPE India, L Samy PE teacher, founder SmartPE India"
  },
  "/privacy": {
    canonicalPath: "/privacy",
    guideKey: "contact",
    title: "Data Privacy Policy & Student Protection | SmartPE India",
    description:
      "Read the SmartPE India DPDP student data protection policy, offline browser storage notice, and terms of service for CBSE schools in India.",
    keywords: "SmartPE India privacy policy, school student data protection"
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
  return `<nav aria-label="Primary Site Navigation" class="ssr-nav"><div class="ssr-wrap ssr-nav-row">${linksHtml}</div></nav>`;
}

function renderFooterHtml(): string {
  const quickLinks = TOP_MENU_LINKS.filter((l) => l.href !== "/" && l.href !== "/contact")
    .map((l) => `<a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a>`)
    .join(' <span aria-hidden="true">|</span> ');

  return `
    <footer class="ssr-footer">
      <div class="ssr-wrap ssr-footer-inner">
        <div class="ssr-footer-brand">
          <p class="ssr-footer-title">SmartPE India - Plan Smarter. Teach Better.</p>
          <p class="ssr-footer-sub">Your Digital PE Department</p>
        </div>
        <div class="ssr-footer-links"><strong>Quick Links:</strong> ${quickLinks}</div>
        <div class="ssr-footer-meta">
          <p><strong>SmartPE India is a Physical Education platform for schools. Not a payment, recharge or wallet app.</strong></p>
          <p>Founder: L Samy, PE Teacher, 15+ years, Founder and Physical Education Lead</p>
          <p>SmartPE India is an independent platform built by a PE teacher. It is aligned with CBSE and Khelo India guidelines. It is not owned, endorsed, or officially approved by CBSE, SAI, or Khelo India.</p>
        </div>
      </div>
    </footer>`;
}

function renderHomeBodyHtml(): string {
  const cardsHtml = HOME_CARDS.map(
    (card) => `
      <article class="ssr-card">
        <h3>${escapeHtml(card.title)}</h3>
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
          <h1>SmartPE India</h1>
          <p class="ssr-hero-tagline">PLAN SMARTER. TEACH BETTER.</p>
          <p class="ssr-hero-descriptor">Your Digital PE Department</p>
          <p class="ssr-hero-copy">
            Plan PE lessons in 60 seconds, assess fitness, and generate inspection-ready reports for CBSE schools.
          </p>
          <div class="ssr-cta-row">
            <a href="/lesson-planner" class="ssr-btn-gold">Try 1 Free Lesson Plan</a>
            <a href="/contact" class="ssr-btn-white">WhatsApp Us</a>
          </div>
        </section>

        <section class="ssr-section" aria-label="Core SmartPE India Modules">
          <h2>Everything Your School PE Department Needs</h2>
          <p class="ssr-muted">Open any module directly &mdash; built for fast mobile and desktop use on the ground.</p>
          <div class="ssr-grid-3">${cardsHtml}</div>
        </section>

        <section class="ssr-trust" aria-label="Trust and Founder Credentials">
          <p class="ssr-kicker">Trusted by CBSE PE Educators Across India</p>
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
            <a href="/lesson-planner" class="ssr-btn-gold">Try 1 Free Lesson Plan</a>
            <a href="/contact" class="ssr-btn-white">WhatsApp Us</a>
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
              <span class="ssr-sample-badge">SAMPLE DATA</span>
              <span class="ssr-muted">${escapeHtml(guide.sampleBadge)}</span>
            </div>
            <h2>${escapeHtml(guide.sampleTitle)}</h2>
            <p>${escapeHtml(guide.sampleDescription)}</p>
            <table class="ssr-table"><tbody>${sampleRowsHtml}</tbody></table>
          </article>
        </section>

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

const SSR_INLINE_STYLES = `<style id="smartpe-ssr-style">
  .smartpe-ssr-shell { font-family: 'Poppins', Arial, sans-serif; color: #0A1931; background: #FFFFFF; }
  .ssr-wrap { max-width: 1200px; margin: 0 auto; padding: 0 20px; }
  .ssr-nav { background: #0A1931; border-bottom: 2px solid #D4AF37; padding: 10px 0; }
  .ssr-nav-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
  .ssr-nav-link { color: #FFFFFF; text-decoration: none; font-size: 13px; font-weight: 700; padding: 8px 12px; border-radius: 8px; }
  .ssr-nav-link.is-active { background: #FFFFFF; color: #0A1931; }
  .ssr-main { padding-top: 24px; padding-bottom: 32px; display: flex; flex-direction: column; gap: 24px; }
  .ssr-hero { background: #0A1931; color: #FFFFFF; border: 2px solid #D4AF37; border-radius: 16px; padding: 32px; }
  .ssr-hero h1, .ssr-hero-brand { font-size: 36px; font-weight: 900; margin: 4px 0; color: #FFFFFF; line-height: 1.15; }
  .ssr-hero-tagline { color: #D4AF37; font-size: 15px; font-weight: 800; letter-spacing: 0.08em; margin: 6px 0 4px; text-transform: uppercase; }
  .ssr-hero-descriptor { color: #FFFFFF; font-size: 18px; font-weight: 700; margin: 0 0 12px; }
  .ssr-brand-overline { color: #D4AF37; font-size: 12px; font-weight: 800; text-transform: uppercase; margin: 0 0 8px; }
  .ssr-hero-copy { color: #E2E8F0; font-size: 16px; line-height: 1.6; max-width: 720px; margin: 0 0 18px; }
  .ssr-cta-row { display: flex; flex-wrap: wrap; gap: 12px; }
  .ssr-btn-gold { background: #D4AF37; color: #0A1931; padding: 12px 20px; border-radius: 10px; font-weight: 800; text-decoration: none; font-size: 14px; }
  .ssr-btn-white { background: #FFFFFF; color: #0A1931; padding: 12px 20px; border-radius: 10px; font-weight: 800; text-decoration: none; font-size: 14px; }
  .ssr-btn-navy { background: #0A1931; color: #FFFFFF; padding: 10px 16px; border-radius: 10px; font-weight: 800; text-decoration: none; font-size: 14px; display: inline-block; margin-top: 10px; }
  .ssr-grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 18px; margin-top: 14px; }
  .ssr-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 18px; }
  .ssr-card, .ssr-box, .ssr-trust { background: #FFFFFF; border: 2px solid #0A1931; border-radius: 16px; padding: 22px; }
  .ssr-card h3, .ssr-box h2, .ssr-trust h2 { margin-top: 0; color: #0A1931; }
  .ssr-step { background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 12px; padding: 16px; }
  .ssr-step-num { color: #0A1931; font-weight: 900; font-size: 12px; text-transform: uppercase; margin: 0 0 6px; }
  .ssr-kicker { color: #0A1931; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 6px; }
  .ssr-sample-badge { display: inline-block; background: #FEF3C7; color: #0A1931; border: 1px solid #F59E0B; border-radius: 6px; padding: 2px 8px; font-size: 11px; font-weight: 900; margin-right: 8px; }
  .ssr-table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
  .ssr-table th, .ssr-table td { border: 1px solid #CBD5E1; padding: 8px 10px; text-align: left; }
  .ssr-table th { background: #F8FAFC; width: 34%; color: #0A1931; }
  .ssr-list { padding-left: 18px; line-height: 1.6; }
  .ssr-faq-item { border-bottom: 1px solid #E2E8F0; padding: 12px 0; }
  .ssr-link-card { display: block; border: 1px solid #CBD5E1; border-radius: 12px; padding: 16px; text-decoration: none; color: #0A1931; }
  .ssr-footer { background: #0A1931; color: #FFFFFF; border-top: 4px solid #D4AF37; padding: 28px 0; margin-top: 24px; }
  .ssr-footer-title { font-size: 18px; font-weight: 900; margin: 0; }
  .ssr-footer-sub { color: #D4AF37; font-size: 14px; font-weight: 700; margin: 4px 0 12px; }
  .ssr-footer-links { font-size: 13px; margin-bottom: 12px; }
  .ssr-footer-links a { color: #FFFFFF; text-decoration: underline; }
  .ssr-footer-meta { font-size: 12px; color: #CBD5E1; border-top: 1px solid rgba(255,255,255,0.2); padding-top: 12px; }
  .ssr-muted { color: #475569; font-size: 13px; }
</style>`;

export function renderSsrPageHtml(templateHtml: string, rawPath: string): string {
  const meta = getSsrRouteMetadata(rawPath);
  if (!meta) return templateHtml;

  const guide = meta.guideKey ? PAGE_EDITORIAL_GUIDES[meta.guideKey] : undefined;
  const canonicalUrl = `${CANONICAL_ORIGIN}${meta.canonicalPath === "/" ? "/" : meta.canonicalPath}`;
  const safeTitle = escapeHtml(meta.title);
  const safeDesc = escapeHtml(meta.description);
  const safeKeywords = escapeHtml(meta.keywords);
  const safeCanonical = escapeHtml(canonicalUrl);

  const bodyContent = meta.isHome || !guide
    ? renderHomeBodyHtml()
    : renderGuideBodyHtml(meta, guide);

  let html = templateHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}">`
  );
  html = html.replace(
    /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="keywords" content="${safeKeywords}">`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${safeCanonical}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${safeTitle}">`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}">`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${safeCanonical}">`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${safeTitle}">`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${safeDesc}">`
  );

  if (!html.includes('id="smartpe-ssr-style"')) {
    html = html.replace("</head>", `${SSR_INLINE_STYLES}\n</head>`);
  }

  html = html.replace(/<div\s+id="root"\s*><\/div>/i, `<div id="root">${bodyContent}</div>`);
  return html;
}
