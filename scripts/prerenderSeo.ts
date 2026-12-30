/**
 * Post-build static prerenderer for the homepage and all public SEO pages.
 * Generates dist/<slug>/index.html so Vercel, Firebase Hosting, and any static CDN
 * serve full readable server HTML (title, description, canonical, og:image, JSON-LD,
 * H1, content, FAQs, and internal links) on HTTP 200 before JS runs.
 */
import fs from 'node:fs';
import path from 'node:path';
import { SEO_TOOL_PAGES } from '../components/seo/seoToolPagesData.ts';
import { RESOURCE_PAGES } from '../components/seo/resourcesData.ts';
import { renderNotFoundHtml, renderSsrPageHtml } from '../api/ssrPages.ts';
import { buildRobotsTxt, buildSitemapXml } from '../utils/sitemap.ts';

const distDir = path.resolve(process.cwd(), 'dist');
const templatePath = path.join(distDir, 'index.html');

if (!fs.existsSync(templatePath)) {
  console.error('[prerenderSeo] dist/index.html not found. Run vite build first.');
  process.exit(1);
}

const rawTemplate = fs.readFileSync(templatePath, 'utf-8');

const EXTRA_PUBLIC_SLUGS = [
  'pricing',
  'about',
  'contact',
  'compliance',
  'principal-dashboard',
  'cbse-physical-education',
  'physical-education-assessment',
  'privacy',
  'terms'
];

const REDIRECTED_LEGACY_SLUGS = [
  'khelo-india-fitness-assessment',
  'ai-pe-lesson-planner'
];

for (const legacySlug of REDIRECTED_LEGACY_SLUGS) {
  const legacyDir = path.join(distDir, legacySlug);
  if (fs.existsSync(legacyDir)) {
    fs.rmSync(legacyDir, { recursive: true, force: true });
  }
}

const ALL_SLUGS = [
  ...SEO_TOOL_PAGES.map((p) => p.slug),
  ...EXTRA_PUBLIC_SLUGS,
  'resources',
  'events',
  'events/inter-school-football-tournament-2026',
  ...RESOURCE_PAGES.map((p) => `resources/${p.slug}`)
];

for (const slug of ALL_SLUGS) {
  const outDir = path.join(distDir, slug);
  fs.mkdirSync(outDir, { recursive: true });
  const rendered = renderSsrPageHtml(rawTemplate, `/${slug}`);
  fs.writeFileSync(path.join(outDir, 'index.html'), rendered, 'utf-8');
  console.log(`[prerenderSeo] Wrote dist/${slug}/index.html`);
}

// Keep dist/index.html prerendered with homepage HTML using idempotent SSR markers
// so static hosts serving "/" directly also return readable server content.
// Branded 404: Vercel serves dist/404.html with HTTP 404 for any path that
// matches no static file, redirect, or rewrite (no catch-all rewrite).
fs.writeFileSync(path.join(distDir, '404.html'), renderNotFoundHtml(rawTemplate), 'utf-8');
console.log('[prerenderSeo] Wrote dist/404.html');

// Sitemap + robots generated at build: lastmod = build date, all public pages,
// private/noindex routes excluded (see utils/sitemap.ts).
const buildDate = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), buildSitemapXml(['/', ...ALL_SLUGS.map((s) => `/${s}`)], buildDate), 'utf-8');
fs.writeFileSync(path.join(distDir, 'robots.txt'), buildRobotsTxt(), 'utf-8');
console.log(`[prerenderSeo] Wrote dist/sitemap.xml (${ALL_SLUGS.length + 1} urls, lastmod ${buildDate}) and dist/robots.txt`);

const homeRendered = renderSsrPageHtml(rawTemplate, '/');
fs.writeFileSync(templatePath, homeRendered, 'utf-8');
console.log('[prerenderSeo] Updated dist/index.html with homepage SSR markup');
