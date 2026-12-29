/**
 * Single source of truth for routes that are NOT prerendered static pages.
 *
 * Routing model (Vercel):
 * - Prerendered pages (dist/<slug>/index.html) and static files (assets,
 *   downloads, sitemap.xml, ...) are served from the filesystem.
 * - The SPA-only paths below are rewritten to /index.html in vercel.json
 *   (keep that list in sync with SPA_ONLY_PATHS here).
 * - Alias/mistype paths are permanent redirects in vercel.json
 *   (keep in sync with ALIAS_REDIRECTS here).
 * - Anything else falls through to dist/404.html, which Vercel serves
 *   with a real HTTP 404 status. There is deliberately NO catch-all
 *   rewrite to /index.html — that was the soft-404 bug.
 *
 * server.ts (non-Vercel production) uses the same lists so behaviour
 * matches Vercel.
 */

/** Canonical client-only app routes served by the SPA shell. */
export const SPA_ONLY_PATHS: string[] = [
  '/login',
  '/super-admin',
  '/welcome',
  '/yearly-planner',
  '/weekly-planner',
  '/workload-planner',
  '/skill-progressions',
  '/theory',
  '/physical-development',
  '/fitness-tests',
  '/ai-camera-fitness',
  '/testpaper',
  '/skill-analysis',
  '/rules',
  '/department-office',
  '/parent-letters',
  '/widgets',
  '/tools',
  '/school-fitness-database',
  '/students',
  '/school-results',
  '/fitness-reports',
  '/teams',
  '/school-admin',
  '/logs'
];

/** Live tournament viewer: /live/<id> */
export const LIVE_TOURNAMENT_PATH_PATTERN = /^\/live\/[a-zA-Z0-9_-]+\/?$/;

/** Parent QR fitness report: /parent-report/<token> (public, noindex) */
export const PARENT_REPORT_PATH_PATTERN = /^\/parent-report\/[a-zA-Z0-9_-]+\/?$/;

/** Public academy profile: /academy/<slug> (indexable only when published) */
export const ACADEMY_PROFILE_PATH_PATTERN = /^\/academy\/[a-z0-9]+(?:-[a-z0-9]+)*\/?$/;

/**
 * Permanent redirects for legacy aliases and likely mistypes.
 * Mirrored in vercel.json "redirects" (plus the www host redirect).
 */
export const ALIAS_REDIRECTS: Record<string, string> = {
  '/home': '/',
  '/index': '/',
  '/dashboard': '/',
  '/lesson-planner': '/cbse-pe-lesson-planner',
  '/planner': '/cbse-pe-lesson-planner',
  '/ai-pe-lesson-planner': '/cbse-pe-lesson-planner',
  '/khelo': '/khelo-india-fitness-test-calculator',
  '/khelo-india': '/khelo-india-fitness-test-calculator',
  '/khelo-india-fitness-assessment': '/khelo-india-fitness-test-calculator',
  '/cbse-practical': '/cbse-class-12-pe-practical',
  '/cbse-practical-alt': '/cbse-class-12-pe-practical',
  '/practical': '/cbse-class-12-pe-practical',
  '/record-file': '/cbse-pe-record-file',
  '/viva': '/resources/cbse-class-12-pe-viva-questions',
  '/tournament': '/school-tournament-fixture-generator',
  '/fixtures': '/school-tournament-fixture-generator',
  '/tournament-fixtures': '/school-tournament-fixture-generator',
  '/coaching-assessment': '/coaching-academy',
  '/hpe-sewa': '/compliance',
  '/privacy-policy': '/privacy',
  '/fitness': '/fitness-tests',
  '/skillmastery': '/skill-progressions',
  '/curriculum': '/yearly-planner',
  '/development-profile': '/physical-development',
  '/parentletters': '/parent-letters',
  '/school-overview': '/school-fitness-database',
  '/school-students': '/students',
  '/school-teams': '/teams',
  '/super-admin-dashboard': '/super-admin',
  '/brand-welcome': '/welcome',
  '/downloads': '/resources',
  '/free-downloads': '/resources',
  '/instagram': 'https://www.instagram.com/smartpeindia_official/',
  '/youtube': 'https://www.youtube.com/@smartpeindiaapp'
};

const normalizePath = (rawPath: string): string => {
  const withoutQuery = (rawPath || '/').split('?')[0].split('#')[0];
  const lower = withoutQuery.toLowerCase().replace(/\/+$/, '');
  return lower || '/';
};

/** True for SPA-only routes, /live/<id>, /parent-report/<token>, /academy/<slug>. */
export function isSpaOnlyPath(rawPath: string): boolean {
  const normalized = normalizePath(rawPath);
  return SPA_ONLY_PATHS.includes(normalized)
    || LIVE_TOURNAMENT_PATH_PATTERN.test(normalized)
    || PARENT_REPORT_PATH_PATTERN.test(normalized)
    || ACADEMY_PROFILE_PATH_PATTERN.test(normalized);
}
