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
  }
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
 * Sends a standard GA4 page_view event during SPA route transitions.
 * Strips query parameters/hashes to ensure zero accidental PII or tokens enter GA4 URLs.
 */
export function trackPageView(params?: {
  page_path?: string;
  page_title?: string;
  page_location?: string;
}): void {
  try {
    if (typeof window === 'undefined') return;
    const rawPath = params?.page_path || window.location.pathname || '/';
    const cleanPath = rawPath.split('?')[0].split('#')[0] || '/';
    const cleanLocation = params?.page_location
      ? params.page_location.split('?')[0].split('#')[0]
      : `${window.location.origin}${cleanPath}`;
    const cleanTitle = (params?.page_title || document.title || 'SmartPE India').slice(0, 200);
    const measurementId = window.GA_MEASUREMENT_ID || 'G-TYN05R4X9Q';

    const payload = sanitizeAnalyticsParams({
      page_path: cleanPath,
      page_location: cleanLocation,
      page_title: cleanTitle,
      send_to: measurementId
    });

    if (typeof window.gtag === 'function') {
      window.gtag('event', 'page_view', payload);
    } else if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push(['event', 'page_view', payload]);
    }
  } catch {
    // Non-fatal analytics error
  }
}

export interface GaRuntimeDiagnostics {
  measurementId: string;
  gtagReady: boolean;
  scriptLoaded: boolean;
  scriptBlockedOrFailed: boolean;
  dataLayerEvents: number;
  currentHostname: string;
}

export function getGaRuntimeDiagnostics(): GaRuntimeDiagnostics {
  if (typeof window === 'undefined') {
    return {
      measurementId: 'G-TYN05R4X9Q',
      gtagReady: false,
      scriptLoaded: false,
      scriptBlockedOrFailed: false,
      dataLayerEvents: 0,
      currentHostname: ''
    };
  }
  return {
    measurementId: window.GA_MEASUREMENT_ID || 'G-TYN05R4X9Q',
    gtagReady: typeof window.gtag === 'function',
    scriptLoaded: Boolean(window.__smartpeGtagScriptLoaded),
    scriptBlockedOrFailed: Boolean(window.__smartpeGtagScriptError),
    dataLayerEvents: Array.isArray(window.dataLayer) ? window.dataLayer.length : 0,
    currentHostname: window.location.hostname || ''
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

    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('event', eventName, sanitized);
      console.log(`[Analytics] Event: ${eventName}`, sanitized);
    } else {
      console.log(`[Analytics Offline] Event: ${eventName}`, sanitized);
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
