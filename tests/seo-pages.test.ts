import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  SEO_CANONICAL_ORIGIN,
  SEO_SHARE_IMAGE_URL,
  SEO_TOOL_PAGES,
  SEO_TOOL_PAGES_BY_SLUG,
  STRICT_PORTAL_DISCLAIMER,
  countWords
} from '../components/seo/seoToolPagesData.ts';
import { renderSsrPageHtml, getSsrRouteMetadata } from '../api/ssrPages.ts';

const ROOT = process.cwd();
const EXPECTED_PATHS = [
  '/cbse-class-12-pe-practical',
  '/khelo-india-fitness-test-calculator',
  '/cbse-pe-lesson-planner',
  '/cbse-pe-record-file',
  '/school-tournament-fixture-generator',
  '/coaching-academy',
  '/coaching-assessment',
  '/theory'
];
const DEMO_NAMES = [
  'Aarav Sharma',
  'Diya Patel',
  'Rohan Deshmukh',
  'Karan Mehra',
  'Ananya Iyer',
  'Sameer Verma'
];

function stripScriptsAndStyles(html: string): string {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ');
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractRootHtml(html: string): string {
  const match = html.match(/<div\s+id="root"\s*>([\s\S]*?)<\/div>\s*(?:<script|<\/body)/i);
  return match ? match[1] : html;
}

describe('SEO tool pages catalog and constraints', () => {
  it('defines the exact 8 requested public URLs with unique titles, descriptions, and H1s', () => {
    assert.equal(SEO_TOOL_PAGES.length, 8);
    assert.deepEqual(
      SEO_TOOL_PAGES.map((p) => p.path),
      EXPECTED_PATHS
    );

    const titles = new Set(SEO_TOOL_PAGES.map((p) => p.title));
    const descriptions = new Set(SEO_TOOL_PAGES.map((p) => p.description));
    const h1s = new Set(SEO_TOOL_PAGES.map((p) => p.h1));

    assert.equal(titles.size, 8, 'All 8 page titles must be unique');
    assert.equal(descriptions.size, 8, 'All 8 meta descriptions must be unique');
    assert.equal(h1s.size, 8, 'All 8 H1 headings must be unique');

    assert.equal(
      SEO_TOOL_PAGES_BY_SLUG['cbse-class-12-pe-practical'].title,
      'CBSE Class 12 PE Practical 30 Marks: Record File and Viva | SmartPE India'
    );
    assert.equal(
      SEO_TOOL_PAGES_BY_SLUG['cbse-pe-record-file'].title,
      'CBSE Class 12 PE Record File Format and Checklist | SmartPE India'
    );
    assert.equal(
      SEO_TOOL_PAGES_BY_SLUG['coaching-academy'].title,
      'Sports Academy Player Assessment and Report | SmartPE India'
    );

    for (const page of SEO_TOOL_PAGES) {
      assert.ok(
        page.title.length >= 30 && page.title.length <= 80,
        `Title length out of range (${page.title.length}) for ${page.path}: ${page.title}`
      );
      assert.ok(
        page.description.length >= 110 && page.description.length <= 165,
        `Description length out of range (${page.description.length}) for ${page.path}`
      );
      assert.equal(page.shareImage, SEO_SHARE_IMAGE_URL);
    }
  });

  it('keeps intro text strictly between 150 and 300 words, includes table/checklist, and has 5 FAQs', () => {
    for (const page of SEO_TOOL_PAGES) {
      const introText = page.introParagraphs.join(' ');
      const words = countWords(introText);
      assert.ok(
        words >= 150 && words <= 300,
        `${page.path} intro word count must be 150–300, got ${words}`
      );

      if (page.structuredKind === 'table') {
        assert.ok(page.tableHeaders && page.tableHeaders.length === 3, `${page.path} missing 3 table headers`);
        assert.ok(page.tableRows && page.tableRows.length >= 3, `${page.path} missing table rows`);
      } else {
        assert.ok(page.checklistItems && page.checklistItems.length >= 4, `${page.path} missing checklist items`);
      }

      assert.equal(page.faqs.length, 5, `${page.path} must have exactly 5 FAQs`);
      for (const faq of page.faqs) {
        assert.ok(faq.question.trim().length > 10, `${page.path} FAQ question too short`);
        assert.ok(faq.answer.trim().length > 20, `${page.path} FAQ answer too short`);
      }
    }
  });

  it('uses the exact required disclaimer on calculator and practical pages', () => {
    const exact =
      'Independent platform. Not endorsed by CBSE, SAI, or Khelo India. Metrics and reports only. School must register and upload on government portal itself.';
    assert.equal(STRICT_PORTAL_DISCLAIMER, exact);
    assert.equal(SEO_TOOL_PAGES_BY_SLUG['khelo-india-fitness-test-calculator'].disclaimer, exact);
    assert.equal(SEO_TOOL_PAGES_BY_SLUG['cbse-class-12-pe-practical'].disclaimer, exact);
  });

  it('contains zero "official" wording, fake ratings/reviews, or demo player names', () => {
    const rawCatalog = fs.readFileSync(path.join(ROOT, 'components/seo/seoToolPagesData.ts'), 'utf-8');
    assert.equal(/\bofficial\w*/i.test(rawCatalog), false, 'seoToolPagesData.ts must not contain "official"');
    assert.equal(/aggregateRating|"@type"\s*:\s*"Review"|4\.9\s*\/\s*5|5\.0\s*\/\s*5/i.test(rawCatalog), false);
    for (const demoName of DEMO_NAMES) {
      assert.equal(rawCatalog.includes(demoName), false, `Found demo player name "${demoName}" in seoToolPagesData.ts`);
    }
  });
});

describe('SSR rendering and idempotency', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');

  it('renders complete, indexable HTML for all 8 pages both from raw index.html and prerendered home HTML', () => {
    const homeRendered = renderSsrPageHtml(indexHtml, '/');
    assert.ok(homeRendered.includes('<!--smartpe-ssr-start-->'));
    assert.ok(homeRendered.includes('<!--smartpe-ssr-end-->'));

    for (const page of SEO_TOOL_PAGES) {
      const meta = getSsrRouteMetadata(page.path);
      assert.ok(meta, `Missing SSR metadata for ${page.path}`);
      const canonical = `${SEO_CANONICAL_ORIGIN}${page.path}`;

      for (const [label, rendered] of [
        ['raw', renderSsrPageHtml(indexHtml, page.path)],
        ['from-home', renderSsrPageHtml(homeRendered, page.path)]
      ] as const) {
        const expectedTitle = page.title.replace(/&/g, '&amp;');
        assert.ok(
          rendered.includes(`<title>${expectedTitle}</title>`),
          `[${label}] ${page.path} missing expected <title>`
        );
        assert.ok(
          rendered.includes(`<link rel="canonical" href="${canonical}" />`),
          `[${label}] ${page.path} missing canonical ${canonical}`
        );
        assert.ok(
          rendered.includes(`<meta property="og:image" content="${SEO_SHARE_IMAGE_URL}">`),
          `[${label}] ${page.path} missing og:image`
        );
        assert.ok(
          rendered.includes(`<meta name="twitter:image" content="${SEO_SHARE_IMAGE_URL}">`),
          `[${label}] ${page.path} missing twitter:image`
        );
        assert.ok(rendered.includes('SmartPE India'), `[${label}] ${page.path} missing brand`);
        assert.ok(rendered.includes('PLAN SMARTER. TEACH BETTER.'), `[${label}] ${page.path} missing tagline`);
        assert.ok(rendered.includes('Your Digital PE Department'), `[${label}] ${page.path} missing descriptor`);
        assert.ok(rendered.includes(`<h1>${page.h1.replace(/&/g, '&amp;')}</h1>`), `[${label}] ${page.path} missing H1`);
        assert.ok(rendered.includes('Start Free School Pilot'), `[${label}] ${page.path} missing Start Free School Pilot CTA`);
        assert.ok(rendered.includes(page.freeToolButtonLabel.replace(/&/g, '&amp;')), `[${label}] ${page.path} missing free tool CTA`);
        assert.ok(rendered.includes('id="interactive-tool"'), `[${label}] ${page.path} missing interactive-tool anchor`);
        assert.ok(rendered.includes('id="smartpe-ssr-page-schema"'), `[${label}] ${page.path} missing page JSON-LD`);
        assert.ok(rendered.includes('"@type":"WebApplication"'), `[${label}] ${page.path} missing WebApplication JSON-LD`);
        assert.ok(rendered.includes('"@type":"FAQPage"'), `[${label}] ${page.path} missing FAQPage JSON-LD`);
        assert.equal(/aggregateRating|"@type":"Review"/i.test(rendered), false, `[${label}] ${page.path} has fake rating schema`);

        // Intro appears before #interactive-tool
        const introSnippet = page.introParagraphs[0].slice(0, 40).replace(/&/g, '&amp;');
        const introIdx = rendered.indexOf(introSnippet);
        const toolIdx = rendered.indexOf('id="interactive-tool"');
        assert.ok(introIdx !== -1 && introIdx < toolIdx, `[${label}] ${page.path} intro must appear before tool`);

        // Table or checklist appears before #interactive-tool
        const structuredTag = page.structuredKind === 'table' ? '<table ' : '<ul class="ssr-checklist"';
        const structuredIdx = rendered.indexOf(structuredTag);
        assert.ok(structuredIdx !== -1 && structuredIdx < toolIdx, `[${label}] ${page.path} structured block must appear before tool`);

        // All 5 FAQ questions & answers are visible
        for (const faq of page.faqs) {
          assert.ok(rendered.includes(faq.question.replace(/&/g, '&amp;')), `[${label}] ${page.path} missing FAQ Q`);
          assert.ok(rendered.includes(faq.answer.slice(0, 40).replace(/&/g, '&amp;')), `[${label}] ${page.path} missing FAQ A`);
        }

        // Internal links to / and all other 7 pages
        assert.ok(rendered.includes('href="/"'), `[${label}] ${page.path} missing link to /`);
        for (const other of SEO_TOOL_PAGES) {
          assert.ok(
            rendered.includes(`href="${other.path}"`),
            `[${label}] ${page.path} missing link to ${other.path}`
          );
        }

        // Exact disclaimer present exactly once (no repeated disclaimer blocks)
        assert.equal(
          rendered.split(page.disclaimer).length - 1,
          1,
          `[${label}] ${page.path} disclaimer must appear exactly once`
        );

        // Zero "official" in visible HTML or meta/title tags
        const headWithoutScripts = stripScriptsAndStyles(rendered.split('</head>')[0] || '');
        const visibleBody = stripTags(stripScriptsAndStyles(extractRootHtml(rendered)));
        assert.equal(
          /\bofficial\w*/i.test(headWithoutScripts),
          false,
          `[${label}] ${page.path} head contains "official"`
        );
        assert.equal(
          /\bofficial\w*/i.test(visibleBody),
          false,
          `[${label}] ${page.path} visible body contains "official"`
        );

        // Exactly one SSR start/end marker pair
        assert.equal((rendered.match(/<!--smartpe-ssr-start-->/g) || []).length, 1);
        assert.equal((rendered.match(/<!--smartpe-ssr-end-->/g) || []).length, 1);
      }
    }
  });
});

describe('Homepage Quick Tools, footer, sitemap, robots, and prerendered dist', () => {
  it('preserves homepage hero text and links Quick Tools to all 8 SEO URLs', () => {
    const dashboard = fs.readFileSync(path.join(ROOT, 'components/Dashboard.tsx'), 'utf-8');
    assert.ok(dashboard.includes('FOR CBSE SCHOOLS IN INDIA'));
    assert.ok(dashboard.includes('PLAN SMARTER. TEACH BETTER.'));
    assert.ok(dashboard.includes('Your Digital PE Department'));
    assert.ok(dashboard.includes('Start Free School Pilot'));
    assert.ok(dashboard.includes('Quick Tools'));
    for (const p of EXPECTED_PATHS) {
      assert.ok(dashboard.includes(`href: '${p}'`), `Dashboard.tsx Quick Tools missing ${p}`);
    }
  });

  it('links footer to all 8 SEO URLs without "official" wording in disclaimer', () => {
    const nav = fs.readFileSync(path.join(ROOT, 'components/SiteNavigation.tsx'), 'utf-8');
    for (const p of EXPECTED_PATHS) {
      assert.ok(nav.includes(`href: '${p}'`), `SiteNavigation.tsx footer missing ${p}`);
    }
    assert.equal(/officially\s+approved/i.test(nav), false, 'Footer disclaimer still contains "officially approved"');
  });

  it('publishes sitemap.xml with all public non-www URLs and robots.txt with required disallows', () => {
    const sitemap = fs.readFileSync(path.join(ROOT, 'public/sitemap.xml'), 'utf-8');
    const robots = fs.readFileSync(path.join(ROOT, 'public/robots.txt'), 'utf-8');
    const expectedPublicPaths = [
      '/',
      ...EXPECTED_PATHS,
      '/pricing',
      '/about',
      '/contact',
      '/compliance',
      '/principal-dashboard',
      '/cbse-physical-education',
      '/physical-education-assessment',
      '/privacy',
      '/terms',
      '/resources',
      '/resources/cbse-class-12-pe-viva-questions',
      '/resources/cbse-class-12-pe-practical-file-format',
      '/resources/khelo-india-fitness-test-guide',
      '/resources/cbse-hpe-strands-explained',
      '/resources/cbse-pe-lesson-plan-format',
      '/events',
      '/events/inter-school-football-tournament-2026'
    ];

    assert.equal(SEO_CANONICAL_ORIGIN, 'https://smartpeindia.app');
    assert.equal(sitemap.includes('www.smartpeindia.app'), false, 'sitemap.xml must not use www');

    const locs = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1]);
    assert.deepEqual(
      locs,
      expectedPublicPaths.map((p) => `${SEO_CANONICAL_ORIGIN}${p}`)
    );
    for (const excluded of [
      '/lesson-planner',
      '/ai-pe-lesson-planner',
      '/khelo-india-fitness-assessment',
      '/login',
      '/super-admin',
      '/logs',
      '/brand-welcome',
      '/live/'
    ]) {
      assert.equal(locs.some((u) => u.includes(excluded)), false, `sitemap.xml must exclude ${excluded}`);
    }

    const lastmods = Array.from(sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)).map((m) => m[1]);
    assert.equal(lastmods.length, expectedPublicPaths.length);
    assert.ok(lastmods.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)));
    assert.equal(/\bofficial\w*/i.test(sitemap), false, 'sitemap.xml contains "official"');

    for (const directive of [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      'Disallow: /live/',
      'Disallow: /login',
      'Disallow: /super-admin',
      'Disallow: /logs',
      'Disallow: /brand-welcome',
      `Sitemap: ${SEO_CANONICAL_ORIGIN}/sitemap.xml`
    ]) {
      assert.ok(robots.includes(directive), `robots.txt missing directive: ${directive}`);
    }
    assert.equal(/\bofficial\w*/i.test(robots), false, 'robots.txt contains "official"');
  });

  it('configures 301 non-www host redirect and /lesson-planner redirect in vercel.json and valid homepage JSON-LD', () => {
    const vercelConfig = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf-8'));
    const redirects = vercelConfig.redirects || [];
    const wwwRedirect = redirects.find(
      (r: any) =>
        r.source === '/:path*' &&
        r.destination === 'https://smartpeindia.app/:path*' &&
        r.permanent === true &&
        Array.isArray(r.has) &&
        r.has.some((h: any) => h.type === 'host' && h.value === 'www.smartpeindia.app')
    );
    const lessonRedirect = redirects.find(
      (r: any) =>
        r.source === '/lesson-planner' &&
        r.destination === '/cbse-pe-lesson-planner' &&
        r.permanent === true
    );
    const aiPlannerRedirect = redirects.find(
      (r: any) =>
        r.source === '/ai-pe-lesson-planner' &&
        r.destination === '/cbse-pe-lesson-planner' &&
        r.permanent === true
    );
    const kheloAssessmentRedirect = redirects.find(
      (r: any) =>
        r.source === '/khelo-india-fitness-assessment' &&
        r.destination === '/khelo-india-fitness-test-calculator' &&
        r.permanent === true
    );
    assert.ok(wwwRedirect, 'vercel.json missing 301 www -> non-www redirect');
    assert.ok(lessonRedirect, 'vercel.json missing 301 /lesson-planner redirect');
    assert.ok(aiPlannerRedirect, 'vercel.json missing 301 /ai-pe-lesson-planner redirect');
    assert.ok(kheloAssessmentRedirect, 'vercel.json missing 301 /khelo-india-fitness-assessment redirect');

    const rewrites = vercelConfig.rewrites || [];
    assert.equal(
      rewrites.some((r: any) => r.source === '/ai-pe-lesson-planner' || r.source === '/khelo-india-fitness-assessment'),
      false,
      'vercel.json must not rewrite 301-redirected paths'
    );

    const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');
    assert.ok(
      indexHtml.includes('<title>SmartPE India: CBSE PE Lesson Planner, Khelo India &amp; Practical 30M Tools</title>')
    );
    assert.ok(indexHtml.includes('<link rel="canonical" href="https://smartpeindia.app/" />'));
    assert.ok(indexHtml.includes('Physical Education platform for CBSE schools, not a payment or wallet app'));

    const ldScripts = Array.from(
      indexHtml.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)
    ).map((m) => JSON.parse(m[1]));

    const org = ldScripts.find((s) => s['@type'] === 'Organization');
    const person = ldScripts.find((s) => s['@type'] === 'Person');
    const app = ldScripts.find((s) => s['@type'] === 'SoftwareApplication');

    assert.ok(org && org.name === 'SmartPE India' && org.url === 'https://smartpeindia.app');
    assert.equal(org.logo, 'https://smartpeindia.app/logo.png');
    assert.ok(person && person.name === 'L. Samy' && person.jobTitle === 'Founder & Physical Education Lead');
    const creds = (person.hasCredential || []).map((c: any) => c.name);
    assert.deepEqual(creds, ['B.P.E.S', 'M.P.Ed', 'M.Phil', 'PG Diploma in Yoga']);
    assert.equal(JSON.stringify(org.sameAs).includes('instagram'), false, 'sameAs must not link disabled Instagram');
    assert.ok(String(org.disambiguatingDescription).includes('not a payment'), 'org schema needs disambiguatingDescription');
    assert.ok(app && app.name === 'SmartPE India');
    const prices = (app.offers || []).map((o: any) => o.price);
    assert.deepEqual(prices, ['0', '299', '1999']);
    assert.ok(app.offers.every((o: any) => o.priceCurrency === 'INR'));

    const aboutHtml = renderSsrPageHtml(indexHtml, '/about');
    assert.ok(aboutHtml.includes('<link rel="canonical" href="https://smartpeindia.app/about" />'));
    assert.ok(aboutHtml.includes('HPE + SEWA Compliance'));
    assert.ok(aboutHtml.includes('Pricing / Pilot'));
    assert.ok(aboutHtml.includes('L. Samy'));
    assert.equal(aboutHtml.includes('"@type": "SoftwareApplication"'), false);
    assert.equal(aboutHtml.includes('"@type": "FAQPage"'), false);
  });

  it('generates prerendered dist/<slug>/index.html files for all public SEO pages when dist/ exists', () => {
    const distDir = path.join(ROOT, 'dist');
    if (!fs.existsSync(distDir)) return;

    for (const page of SEO_TOOL_PAGES) {
      const filePath = path.join(distDir, page.slug, 'index.html');
      assert.ok(fs.existsSync(filePath), `Missing prerendered file: ${filePath}`);
      const html = fs.readFileSync(filePath, 'utf-8');
      assert.ok(html.includes(`<link rel="canonical" href="${SEO_CANONICAL_ORIGIN}${page.path}" />`));
      assert.ok(html.includes(`<h1>${page.h1.replace(/&/g, '&amp;')}</h1>`));
      assert.equal((html.match(/class="ssr-faq-item"/g) || []).length, 5);
    }

    for (const extraSlug of [
      'pricing',
      'about',
      'contact',
      'compliance',
      'principal-dashboard',
      'cbse-physical-education',
      'physical-education-assessment',
      'privacy',
      'terms'
    ]) {
      const filePath = path.join(distDir, extraSlug, 'index.html');
      assert.ok(fs.existsSync(filePath), `Missing prerendered file: ${filePath}`);
      const html = fs.readFileSync(filePath, 'utf-8');
      assert.ok(html.includes(`<link rel="canonical" href="${SEO_CANONICAL_ORIGIN}/${extraSlug}" />`));
      assert.equal(html.includes('https://www.smartpeindia.app'), false, `${extraSlug}/index.html contains https://www.smartpeindia.app`);
      for (const m of html.matchAll(/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
        assert.doesNotThrow(() => JSON.parse(m[1]), `Invalid JSON-LD in ${extraSlug}/index.html`);
      }
    }

    for (const removedSlug of ['ai-pe-lesson-planner', 'khelo-india-fitness-assessment']) {
      assert.equal(
        fs.existsSync(path.join(distDir, removedSlug, 'index.html')),
        false,
        `Redirected route dist/${removedSlug}/index.html should not be prerendered`
      );
    }
  });

  it('verifies Calculator H1, Record File Theory & Viva Extra SSR, anchor links on Quick Tools, and removal of unproven/sample data', () => {
    const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');
    const dashboardCode = fs.readFileSync(path.join(ROOT, 'components/Dashboard.tsx'), 'utf-8');
    const guidesDataCode = fs.readFileSync(path.join(ROOT, 'components/seo/pageGuidesData.ts'), 'utf-8');
    const principalCode = fs.readFileSync(path.join(ROOT, 'components/PrincipalDashboard.tsx'), 'utf-8');

    // Calculator H1 exact check
    assert.equal(
      SEO_TOOL_PAGES_BY_SLUG['khelo-india-fitness-test-calculator'].h1,
      'Khelo India Fitness Test Calculator for Classes 1 to 12'
    );
    const calcHtml = renderSsrPageHtml(indexHtml, '/khelo-india-fitness-test-calculator');
    assert.ok(calcHtml.includes('<h1>Khelo India Fitness Test Calculator for Classes 1 to 12</h1>'));

    // Record File Theory and Viva Extra SSR check
    const recordHtml = renderSsrPageHtml(indexHtml, '/cbse-pe-record-file');
    for (const expectedText of [
      'Theory and Viva Extra',
      'Not compulsory in Record File. For Class 12 Theory Unit 6 and viva.',
      'My school asks extra practicals',
      'Rikli and Jones Senior Citizen Fitness Test',
      'Harvard Step Test',
      'Rockport Test',
      'Revised Harris-Benedict',
      'Mifflin-St Jeor',
      'Johnson-Metheny Test'
    ]) {
      assert.ok(recordHtml.includes(expectedText), `SSR /cbse-pe-record-file missing: ${expectedText}`);
    }

    // Home SSR Quick Tools uses <a href="..."> on both title and button
    const homeHtml = renderSsrPageHtml(indexHtml, '/');
    assert.equal(homeHtml.includes('Trusted by CBSE PE Educators Across India'), false);
    assert.equal(dashboardCode.includes('Trusted by CBSE PE Educators Across India'), false);
    for (const p of EXPECTED_PATHS) {
      assert.ok(
        homeHtml.includes(`<a href="${p}" class="ssr-card-title-link">`),
        `Home Quick Tools card title missing <a href="${p}">`
      );
      assert.ok(
        homeHtml.includes(`<a href="${p}" class="ssr-btn-navy">`),
        `Home Quick Tools card button missing <a href="${p}">`
      );
    }

    // Trust & Sample Data cleanup on Pricing, Contact, and Principal Dashboard
    const pricingHtml = renderSsrPageHtml(indexHtml, '/pricing');
    const contactHtml = renderSsrPageHtml(indexHtml, '/contact');
    const principalHtml = renderSsrPageHtml(indexHtml, '/principal-dashboard');

    assert.equal(pricingHtml.includes('SAMPLE DATA'), false, '/pricing SSR still contains SAMPLE DATA');
    assert.equal(contactHtml.includes('SAMPLE DATA'), false, '/contact SSR still contains SAMPLE DATA');
    assert.equal(principalHtml.includes('SAMPLE DATA'), false, '/principal-dashboard SSR still contains SAMPLE DATA');
    for (const fakeStat of ['94%', '1,128', '26.4 / 30', '+11.4%', '+2.3 cm']) {
      assert.equal(principalHtml.includes(fakeStat), false, `/principal-dashboard SSR still contains ${fakeStat}`);
      assert.equal(guidesDataCode.includes(fakeStat), false, `pageGuidesData.ts still contains ${fakeStat}`);
    }
    assert.equal(principalCode.includes('4 Staff Members (SAMPLE DATA)'), false);
  });
});
