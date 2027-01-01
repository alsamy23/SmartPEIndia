import { recordUsageEventToFirestore, UsageEventType } from './superAdminService.ts';

declare global {
  interface Window {
    gtag?: (
      command: 'js' | 'config' | 'event' | 'set',
      eventNameOrTarget: any,
      eventParams?: Record<string, any>
    ) => void;
    dataLayer?: any[];
    GA_MEASUREMENT_ID?: string;
    __smartpeGtagScriptLoaded?: boolean;
    __smartpeGtagScriptError?: boolean;
    __smartpeGaEligible?: boolean;
    __smartpeGaSkipReason?: string | null;
    __smartpeIsSuperAdminSession?: boolean;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

export const PRODUCTION_ANALYTICS_HOSTS = new Set([
  'smartpeindia.app',
  'www.smartpeindia.app'
]);

export const CANONICAL_ANALYTICS_ORIGIN = 'https://smartpeindia.app';

const INTERNAL_ADMIN_PATH_PATTERN = /^\/(super-admin(?:-dashboard)?|logs|brand-welcome)(\/|$)/i;
const GA_SELF_EXCLUDE_STORAGE_KEY = 'smartpe_ga_ignore';
const GA_SUPER_ADMIN_STORAGE_KEY = 'smartpe_ga_superadmin';

const ANALYTICS_PATH_ALIASES: Record<string, string> = {
  '/home': '/',
  '/index': '/',
  '/index.html': '/',
  '/dashboard': '/',
  '/hpe-sewa': '/compliance',
  '/lesson-planner': '/cbse-pe-lesson-planner',
  '/ai-pe-lesson-planner': '/cbse-pe-lesson-planner',
  '/khelo-india': '/khelo-india-fitness-test-calculator',
  '/khelo-india-fitness-assessment': '/khelo-india-fitness-test-calculator',
  '/cbse-practical': '/cbse-class-12-pe-practical',
  '/cbse-practical-alt': '/cbse-class-12-pe-practical',
  '/tournament-fixtures': '/school-tournament-fixture-generator',
  '/privacy-policy': '/privacy'
};

/**
 * Normalizes route paths before sending to GA4 so dynamic IDs (such as
 * /live/trn_D7wvkKctYw), alias routes, trailing slashes, and query strings
 * never fragment reports or leak shareable record identifiers.
 */
export function normalizeAnalyticsPath(rawPath?: string | null, rawSearch?: string | null): string {
  const input = (rawPath || '/').trim();
  const [pathOnly, inlineQuery = ''] = input.split('#')[0].split('?');
  const combinedSearch = [rawSearch || '', inlineQuery ? `?${inlineQuery}` : ''].join('&');

  if (/(?:^|[?&])live=[^&]+/i.test(combinedSearch)) {
    return '/live/tournament';
  }

  let normalized = (pathOnly || '/')
    .replace(/\/{2,}/g, '/')
    .toLowerCase();

  if (!normalized.startsWith('/')) {
    normalized = `/${normalized}`;
  }
  if (normalized.length > 1) {
    normalized = normalized.replace(/\/+$/, '');
  }

  if (/^\/live(?:\/[^/]+)*$/i.test(normalized)) {
    return '/live/tournament';
  }

  // Parent-report token + academy slug must never reach GA4 (audit 2026-12-30).
  if (/^\/parent-report(?:\/[^/]+)*$/i.test(normalized)) {
    return '/parent-report';
  }
  if (/^\/academy(?:\/[^/]+)*$/i.test(normalized)) {
    return '/academy';
  }

  if (/^\/(?:merit-report|report)(?:\/|-|$)/i.test(normalized)) {
    return '/coaching-academy';
  }

  return ANALYTICS_PATH_ALIASES[normalized] || normalized || '/';
}

/**
 * Builds a canonical, query-free, ID-redacted page_location URL for GA4.
 * Unifies apex smartpeindia.app and www.smartpeindia.app onto the canonical origin.
 */
export function buildCanonicalAnalyticsLocation(
  rawPathOrUrl?: string | null,
  fallbackOrigin?: string | null
): string {
  const raw = (rawPathOrUrl || '/').trim();
  let pathname = raw;
  let search = '';
  let origin = (fallbackOrigin || '').trim().replace(/\/+$/, '');

  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      pathname = parsed.pathname;
      search = parsed.search;
      origin = parsed.origin;
    } catch {
      pathname = raw;
    }
  } else if (typeof window !== 'undefined' && !origin) {
    origin = window.location.origin;
  }

  const normalizedPath = normalizeAnalyticsPath(pathname, search);
  let resolvedOrigin = origin || CANONICAL_ANALYTICS_ORIGIN;
  try {
    const host = new URL(resolvedOrigin).hostname.toLowerCase();
    if (isProductionAnalyticsHost(host)) {
      resolvedOrigin = CANONICAL_ANALYTICS_ORIGIN;
    }
  } catch {
    resolvedOrigin = CANONICAL_ANALYTICS_ORIGIN;
  }

  return `${resolvedOrigin}${normalizedPath}`;
}

export function isProductionAnalyticsHost(hostname?: string | null): boolean {
  if (!hostname) return false;
  return PRODUCTION_ANALYTICS_HOSTS.has(hostname.trim().toLowerCase());
}

export interface AnalyticsEligibilityInput {
  hostname?: string | null;
  pathname?: string | null;
  search?: string | null;
  isAutomatedBrowser?: boolean;
  selfExcluded?: boolean;
  isSuperAdminSession?: boolean;
  debugOverride?: boolean;
}

export interface AnalyticsEligibilityResult {
  eligible: boolean;
  skipReason: string | null;
}

export function evaluateAnalyticsEligibility(input: AnalyticsEligibilityInput): AnalyticsEligibilityResult {
  const debugViaQuery = Boolean(input.search && /[?&]ga_debug=1(?:&|$)/i.test(input.search));
  const debugOverride = Boolean(input.debugOverride || debugViaQuery);

  if (input.isAutomatedBrowser && !debugOverride) {
    return { eligible: false, skipReason: 'automated_browser' };
  }
  if (input.selfExcluded && !debugOverride) {
    return { eligible: false, skipReason: 'admin_self_excluded' };
  }
  if (input.isSuperAdminSession && !debugOverride) {
    return { eligible: false, skipReason: 'super_admin_session' };
  }
  if (input.pathname && INTERNAL_ADMIN_PATH_PATTERN.test(input.pathname) && !debugOverride) {
    return { eligible: false, skipReason: 'internal_admin_route' };
  }
  if (!isProductionAnalyticsHost(input.hostname) && !debugOverride) {
    return { eligible: false, skipReason: 'non_production_host' };
  }

  return { eligible: true, skipReason: null };
}

export function isAnalyticsSelfExcluded(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(GA_SELF_EXCLUDE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setAnalyticsSelfExclude(excluded: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (excluded) {
      window.localStorage.setItem(GA_SELF_EXCLUDE_STORAGE_KEY, 'true');
    } else {
      window.localStorage.removeItem(GA_SELF_EXCLUDE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage restriction
  }
  syncGaDisableFlag();
}

function getRuntimeEligibility(pathOverride?: string): AnalyticsEligibilityResult {
  if (typeof window === 'undefined') {
    return { eligible: false, skipReason: 'ssr_environment' };
  }
  let debugStorage = false;
  let cachedSuperAdmin = false;
  try {
    debugStorage = window.localStorage.getItem('smartpe_ga_debug') === 'true';
    cachedSuperAdmin = window.localStorage.getItem(GA_SUPER_ADMIN_STORAGE_KEY) === 'true';
  } catch {
    debugStorage = false;
    cachedSuperAdmin = false;
  }

  return evaluateAnalyticsEligibility({
    hostname: window.location.hostname,
    pathname: pathOverride || window.location.pathname,
    search: window.location.search,
    isAutomatedBrowser: Boolean(window.navigator && window.navigator.webdriver),
    selfExcluded: isAnalyticsSelfExcluded(),
    isSuperAdminSession: Boolean(window.__smartpeIsSuperAdminSession || cachedSuperAdmin),
    debugOverride: debugStorage
  });
}

function syncGaDisableFlag(pathOverride?: string): AnalyticsEligibilityResult {
  const result = getRuntimeEligibility(pathOverride);
  if (typeof window !== 'undefined') {
    const measurementId = window.GA_MEASUREMENT_ID || 'G-TYN05R4X9Q';
    window.__smartpeGaEligible = result.eligible;
    window.__smartpeGaSkipReason = result.skipReason;
    (window as Record<string, any>)[`ga-disable-${measurementId}`] = !result.eligible;
  }
  return result;
}

export interface AnalyticsEventParams {
  hero_cta_click: {
    cta_name: string;
    page_location?: string;
    target_tab?: string;
    [key: string]: any;
  };
  signup_start: {
    entry_point?: string;
    role?: string;
    [key: string]: any;
  };
  signup_complete: {
    method?: string;
    user_role?: string;
    workspace?: string;
    [key: string]: any;
  };
  demo_click: {
    feature_name: string;
    page_location?: string;
    [key: string]: any;
  };
  lesson_planner_click: {
    source: string;
    grade_level?: string;
    [key: string]: any;
  };
  fitness_assessment_click: {
    source: string;
    assessment_type?: string;
    [key: string]: any;
  };
  assessment_click: {
    source: string;
    assessment_type?: string;
    [key: string]: any;
  };
  report_preview: {
    report_type: string;
    format?: string;
    [key: string]: any;
  };
  pricing_view: {
    source?: string;
    plan_highlighted?: string;
    [key: string]: any;
  };
  feature_click: {
    feature_name: string;
    category?: string;
    page_location?: string;
    [key: string]: any;
  };
  scroll_50: {
    page_location: string;
    page_title?: string;
    [key: string]: any;
  };
  scroll_90: {
    page_location: string;
    page_title?: string;
    [key: string]: any;
  };
  tool_used: {
    tool_name: string;
    category?: string;
    [key: string]: any;
  };
  resource_downloaded: {
    resource_name: string;
    resource_type?: string;
    format?: string;
    [key: string]: any;
  };
  resource_viewed: {
    resource_name: string;
    category?: string;
    [key: string]: any;
  };
  resource_shared: {
    resource_type: string;
    channel?: string;
    [key: string]: any;
  };
  sign_up: {
    method?: string;
    user_role?: string;
    workspace?: string;
    [key: string]: any;
  };
  login: {
    method?: string;
    user_role?: string;
    workspace?: string;
    [key: string]: any;
  };
  signup: {
    method?: string;
    user_role?: string;
    workspace?: string;
    [key: string]: any;
  };
  profile_created: {
    user_role?: string;
    school_board?: string;
    workspace?: string;
    [key: string]: any;
  };
  screen_view_custom: {
    screen_name: string;
    previous_screen?: string;
    [key: string]: any;
  };
  tool_start: {
    tool_name: string;
    route_path?: string;
    [key: string]: any;
  };
  tool_complete: {
    tool_name: string;
    route_path?: string;
    method?: string;
    [key: string]: any;
  };
  print_click: {
    tool_name: string;
    route_path?: string;
    [key: string]: any;
  };
  pdf_download: {
    tool_name: string;
    resource_name?: string;
    route_path?: string;
    [key: string]: any;
  };
  whatsapp_click: {
    source: string;
    tool_name?: string;
    route_path?: string;
    [key: string]: any;
  };
  contact_click: {
    source: string;
    route_path?: string;
    [key: string]: any;
  };
  login_success: {
    method: string;
    workspace?: string;
    user_role?: string;
    [key: string]: any;
  };
  pilot_enquiry: {
    source: string;
    plan_name?: string;
    topic?: string;
    [key: string]: any;
  };
  free_plan_generated: {
    tool_name: string;
    free_plans_used?: number;
    free_plans_remaining?: number;
    route_path?: string;
    [key: string]: any;
  };
  soft_prompt_shown: {
    tool_name: string;
    free_plans_used?: number;
    route_path?: string;
    [key: string]: any;
  };
  soft_prompt_clicked: {
    tool_name: string;
    route_path?: string;
    [key: string]: any;
  };
  login_gate_shown: {
    tool_name: string;
    reason?: string;
    free_plans_used?: number;
    route_path?: string;
    [key: string]: any;
  };
  lesson_plan_generated: {
    tool_name: string;
    topic?: string;
    grade?: string;
    method?: string;
    route_path?: string;
    [key: string]: any;
  };
  search: { query: string; resultCount?: number; [key: string]: any };
  search_no_results: { query: string; resultCount?: number; [key: string]: any };
  lead_click: { source: string; [key: string]: any };
}

/**
 * Strict Privacy & Child-Data Sanitizer:
 * Guarantees that no student names, student IDs, assessment scores,
 * medical notes, marks, or personal student identifiers are ever sent to analytics.
 */
export function sanitizeAnalyticsParams(params?: Record<string, any>): Record<string, any> {
  if (!params || typeof params !== 'object') return {};

  const forbiddenKeys = new Set([
    'studentname', 'student_name', 'studentnames', 'name', 'student', 'students',
    'studentid', 'student_id', 'rollnumber', 'roll_number', 'dob', 'dateofbirth',
    'score', 'scores', 'marks', 'result', 'results', 'assessmentscore', 'assessment_score',
    'progressreport', 'progress_report', 'report', 'phone', 'email', 'address', 'medical'
  ]);

  const clean: Record<string, any> = {};

  for (const [key, value] of Object.entries(params)) {
    const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (forbiddenKeys.has(normalizedKey)) {
      continue; // Strip forbidden student personal data & scores
    }

    if (normalizedKey === 'pagepath' && typeof value === 'string') {
      clean[key] = normalizeAnalyticsPath(value);
      continue;
    }

    if (normalizedKey === 'pagelocation' && typeof value === 'string') {
      clean[key] = /^https?:\/\//i.test(value.trim())
        ? buildCanonicalAnalyticsLocation(value)
        : normalizeAnalyticsPath(value);
      continue;
    }

    if (typeof value === 'object' && value !== null) {
      if (Array.isArray(value)) {
        clean[key] = value.length; // Convert raw arrays to item counts
      } else {
        clean[key] = sanitizeAnalyticsParams(value);
      }
    } else if (typeof value !== 'function') {
      clean[key] = value;
    }
  }

  return clean;
}

/**
 * Bind an opaque Firebase UID (never email/name) to GA4 for cross-device returning-user parity,
 * and mute GA4 completely when signed in as the platform Super Admin so admin testing
 * never creates artificial "Direct" spikes or drops in production GA4 reports.
 */
export function setAnalyticsUser(
  uid: string | null,
  options?: { isSuperAdmin?: boolean; workspace?: 'school' | 'academy' }
): void {
  try {
    if (typeof window === 'undefined') return;
    const isSuperAdmin = Boolean(options?.isSuperAdmin);
    window.__smartpeIsSuperAdminSession = isSuperAdmin;
    (window as any).__smartpeSignedIn = Boolean(uid);
    try {
      if (isSuperAdmin) {
        window.localStorage.setItem(GA_SUPER_ADMIN_STORAGE_KEY, 'true');
      } else {
        window.localStorage.removeItem(GA_SUPER_ADMIN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage restriction
    }
    const { eligible } = syncGaDisableFlag();
    if (!eligible || typeof window.gtag !== 'function') return;

    const measurementId = window.GA_MEASUREMENT_ID || 'G-TYN05R4X9Q';
    const cleanPath = normalizeAnalyticsPath(window.location.pathname, window.location.search);
    const cleanLocation = buildCanonicalAnalyticsLocation(cleanPath, window.location.origin);
    window.gtag('config', measurementId, {
      user_id: uid || undefined,
      send_page_view: false,
      page_path: cleanPath,
      page_location: cleanLocation,
      transport_type: 'beacon'
    });
    window.gtag('set', 'user_properties', {
      auth_status: uid ? 'signed_in' : 'guest',
      workspace_type: options?.workspace || 'school'
    });
  } catch {
    // Non-fatal analytics identity binding error
  }
}


// --- First-party CRM activity (privacy-safe) ---
// Random device/session IDs are hashed on the server; raw IDs, IPs, emails
// and student data are never stored. Parent-report/academy/live pages and
// super-admin sessions are excluded so children/parents are not tracked.
const CRM_ACTIVITY_EVENTS = new Set([
  'tool_used','tool_start','tool_complete','lesson_plan_generated','free_plan_generated',
  'resource_downloaded','pdf_download','resource_shared','whatsapp_click','search',
  'search_no_results','login_success','sign_up','pilot_enquiry','lead_click','print_click','contact_click'
]);
function activityId(storage: Storage, key: string): string {
  try {
    let id = storage.getItem(key);
    if (!id) { id = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`); storage.setItem(key, id); }
    return id;
  } catch { return 'unavailable'; }
}
export function recordCrmActivity(event: string, params: Record<string, any> = {}): void {
  try {
    if (typeof window === 'undefined') return;
    const path = normalizeAnalyticsPath(params.route_path || params.page_path || window.location.pathname, window.location.search);
    if (/^\/(parent-report|academy|live|super-admin|logs)(\/|$)/.test(path)) return;
    const { eligible } = syncGaDisableFlag(path);
    if (!eligible) return;
    const firstSeenKey = 'smartpe_activity_first_seen';
    let isNewVisitor = false;
    try {
      if (!window.localStorage.getItem(firstSeenKey)) { isNewVisitor = true; window.localStorage.setItem(firstSeenKey, new Date().toISOString()); }
    } catch { /* ignore */ }
    const payload = {
      event, path,
      tool: params.tool_name || params.resource_name || params.resource_type || params.feature_name,
      topic: params.topic, grade: params.grade, format: params.format,
      channel: params.channel, query: params.query, source: params.source,
      method: params.method, workspace: params.workspace, resultCount: params.resultCount,
      visitorId: activityId(window.localStorage, 'smartpe_activity_visitor'),
      sessionId: activityId(window.sessionStorage, 'smartpe_activity_session'),
      isNewVisitor,
      signedIn: Boolean((window as any).__smartpeSignedIn),
    };
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/activity/event', new Blob([body], { type: 'application/json' }));
    } else {
      void fetch('/api/activity/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
    }
  } catch { /* non-fatal */ }
}

/**
 * Sends a standard GA4 page_view event during SPA route transitions on eligible production hosts.
 * Strips query parameters/hashes and masks dynamic IDs (e.g. /live/trn_*) before reporting.
 */
export function trackPageView(params?: {
  page_path?: string;
  page_title?: string;
  page_location?: string;
}): void {
  try {
    if (typeof window === 'undefined') return;
    const cleanPath = normalizeAnalyticsPath(
      params?.page_path || window.location.pathname || '/',
      params?.page_path ? '' : window.location.search
    );
    const { eligible } = syncGaDisableFlag(cleanPath);
    if (!eligible) return;
    recordCrmActivity('page_view', { page_path: cleanPath });

    const cleanLocation = buildCanonicalAnalyticsLocation(
      params?.page_location || cleanPath,
      window.location.origin
    );
    const cleanTitle = (
      params?.page_title ||
      (cleanPath === '/live/tournament' ? 'Live Tournament Match Center | SmartPE India' : document.title) ||
      'SmartPE India'
    ).slice(0, 200);
    const measurementId = window.GA_MEASUREMENT_ID || 'G-TYN05R4X9Q';

    const payload = sanitizeAnalyticsParams({
      page_path: cleanPath,
      page_location: cleanLocation,
      page_title: cleanTitle,
      send_to: measurementId
    });

    if (typeof window.gtag === 'function') {
      window.gtag('set', {
        page_path: cleanPath,
        page_location: cleanLocation,
        page_title: cleanTitle
      });
      window.gtag('event', 'page_view', payload);
    } else if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push(['set', {
        page_path: cleanPath,
        page_location: cleanLocation,
        page_title: cleanTitle
      }]);
      window.dataLayer.push(['event', 'page_view', payload]);
    }
  } catch {
    // Non-fatal analytics error
  }
}

/**
 * Deduplicates SPA route transitions so each route emits at most one GA4 page_view per visit.
 */
export function trackRoutePageViewOnce(
  lastRouteKeyRef: { current: string | null },
  input: {
    rawPath: string;
    routeKey?: string;
    pageTitle?: string;
    origin?: string;
  }
): boolean {
  const normalizedPath = normalizeAnalyticsPath(input.rawPath);
  const routeKey = input.routeKey || normalizedPath;
  if (!normalizedPath || routeKey === lastRouteKeyRef.current) {
    return false;
  }

  lastRouteKeyRef.current = routeKey;
  const origin =
    input.origin || (typeof window !== 'undefined' ? window.location.origin : CANONICAL_ANALYTICS_ORIGIN);
  trackPageView({
    page_path: normalizedPath,
    page_title: input.pageTitle,
    page_location: buildCanonicalAnalyticsLocation(normalizedPath, origin)
  });
  return true;
}

export interface GaRuntimeDiagnostics {
  measurementId: string;
  gtagReady: boolean;
  scriptLoaded: boolean;
  scriptBlockedOrFailed: boolean;
  dataLayerEvents: number;
  currentHostname: string;
  collectionActive: boolean;
  skipReason: string | null;
  selfExcluded: boolean;
}

export function getGaRuntimeDiagnostics(): GaRuntimeDiagnostics {
  if (typeof window === 'undefined') {
    return {
      measurementId: 'G-TYN05R4X9Q',
      gtagReady: false,
      scriptLoaded: false,
      scriptBlockedOrFailed: false,
      dataLayerEvents: 0,
      currentHostname: '',
      collectionActive: false,
      skipReason: 'ssr_environment',
      selfExcluded: false
    };
  }

  const eligibility = syncGaDisableFlag();
  return {
    measurementId: window.GA_MEASUREMENT_ID || 'G-TYN05R4X9Q',
    gtagReady: typeof window.gtag === 'function',
    scriptLoaded: Boolean(window.__smartpeGtagScriptLoaded),
    scriptBlockedOrFailed: Boolean(window.__smartpeGtagScriptError),
    dataLayerEvents: Array.isArray(window.dataLayer) ? window.dataLayer.length : 0,
    currentHostname: window.location.hostname || '',
    collectionActive: eligibility.eligible && !window.__smartpeGtagScriptError,
    skipReason: eligibility.skipReason,
    selfExcluded: isAnalyticsSelfExcluded()
  };
}

/**
 * Safely track custom GA4 events using window.gtag with data-minimization guardrails,
 * and mirror sanitized tool/download usage into Firestore usage_events for Super Admin insights.
 */
export function trackEvent<K extends keyof AnalyticsEventParams>(
  eventName: K,
  params: AnalyticsEventParams[K]
): void {
  try {
    const sanitized = sanitizeAnalyticsParams(params);
    const { eligible } = syncGaDisableFlag();

    if (eligible && typeof window !== 'undefined' && typeof window.gtag === 'function') {
      const activePath = normalizeAnalyticsPath(window.location.pathname, window.location.search);
      const activeLocation = buildCanonicalAnalyticsLocation(activePath, window.location.origin);
      window.gtag('event', eventName, {
        page_path: activePath,
        page_location: activeLocation,
        ...sanitized
      });
    }

    if (CRM_ACTIVITY_EVENTS.has(String(eventName))) {
      recordCrmActivity(String(eventName), sanitized);
    }
    if (
      eventName === 'tool_used' ||
      eventName === 'resource_downloaded' ||
      eventName === 'resource_viewed' ||
      eventName === 'resource_shared'
    ) {
      const featureName =
        sanitized.tool_name ||
        sanitized.resource_name ||
        sanitized.resource_type ||
        sanitized.feature_name ||
        String(eventName);

      recordUsageEventToFirestore({
        eventType: eventName as UsageEventType,
        featureName: String(featureName),
        category: sanitized.category || sanitized.resource_type,
        format: sanitized.format || sanitized.channel
      }).catch(() => {});
    }
  } catch (error) {
    console.warn('[Analytics] Error tracking event:', error);
  }
}
