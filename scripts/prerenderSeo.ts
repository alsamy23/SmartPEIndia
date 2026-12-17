/**
 * Post-build static prerenderer for the homepage and 6 primary public SEO pages.
 * Generates dist/<slug>/index.html so Vercel, Firebase Hosting, and any static CDN
 * serve full readable server HTML (title, description, canonical, og:image, JSON-LD,
 * H1, intro copy, table/checklist, 5 FAQs, links, and disclaimer) on HTTP 200 before JS runs.
 */
import fs from 'node:fs';
import path from 'node:path';
import { SEO_TOOL_PAGES } from '../components/seo/seoToolPagesData.ts';
import { renderSsrPageHtml } from '../api/ssrPages.ts';

const distDir = path.resolve(process.cwd(), 'dist');
const templatePath = path.join(distDir, 'index.html');

if (!fs.existsSync(templatePath)) {
  console.error('[prerenderSeo] dist/index.html not found. Run vite build first.');
  process.exit(1);
}

const rawTemplate = fs.readFileSync(templatePath, 'utf-8');

for (const page of SEO_TOOL_PAGES) {
  const outDir = path.join(distDir, page.slug);
  fs.mkdirSync(outDir, { recursive: true });
  const rendered = renderSsrPageHtml(rawTemplate, page.path);
  fs.writeFileSync(path.join(outDir, 'index.html'), rendered, 'utf-8');
  console.log(`[prerenderSeo] Wrote dist/${page.slug}/index.html`);
}

// Keep dist/index.html prerendered with homepage HTML using idempotent SSR markers
// so static hosts serving "/" directly also return readable server content.
const homeRendered = renderSsrPageHtml(rawTemplate, '/');
fs.writeFileSync(templatePath, homeRendered, 'utf-8');
console.log('[prerenderSeo] Updated dist/index.html with homepage SSR markup');
