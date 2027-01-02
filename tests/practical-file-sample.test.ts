import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { RESOURCE_PAGES_BY_SLUG } from '../components/seo/resourcesData.ts';
import { SEO_TOOL_PAGES_BY_SLUG } from '../components/seo/seoToolPagesData.ts';
import { FREE_DOWNLOADS } from '../utils/freeDownloads.ts';

const page = RESOURCE_PAGES_BY_SLUG['cbse-class-12-pe-practical-file-format'];
assert.ok(page.title.includes('Sample Pages'));
assert.ok(page.title.includes('2026-27'));
assert.ok(page.h1.includes('Sample Pages'));
const headings = page.sections.map((s) => s.heading).join(' | ');
assert.ok(headings.includes('Complete File Order'));
assert.ok(headings.includes('Viva Questions Come From This File'));
assert.ok(page.downloadIds.includes('record-file-sample'));

assert.ok(SEO_TOOL_PAGES_BY_SLUG['cbse-pe-record-file'].title.includes('Sample Pages'));
assert.ok(SEO_TOOL_PAGES_BY_SLUG['cbse-class-12-pe-practical'].title.includes('2026-27'));

const download = FREE_DOWNLOADS.find((d) => d.id === 'record-file-sample');
assert.ok(download && download.meta.includes('6 pages'));
const pdfPath = new URL('../public/downloads/smartpe-class12-pe-record-file-sample.pdf', import.meta.url);
assert.ok(existsSync(pdfPath) && statSync(pdfPath).size > 100_000);

const gallery = readFileSync(
  new URL('../components/seo/PracticalFileSampleGallery.tsx', import.meta.url),
  'utf8',
);
for (const label of ['Practical 1', 'Practical 2', 'Practical 3', 'Sample layout', 'own words']) {
  assert.ok(gallery.includes(label), `gallery missing ${label}`);
}
const generator = readFileSync(
  new URL('../scripts/generateFreeDownloads.mjs', import.meta.url),
  'utf8',
);
assert.ok(generator.includes('Sample Page - Practical 1'));
assert.ok(generator.includes('Viva Preparation + Final Checklist'));
assert.ok(generator.includes('Honest sample'));

console.log('practical-file-sample ok');
