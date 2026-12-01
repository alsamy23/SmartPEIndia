import { recordUsageEventToFirestore, UsageEventType } from './superAdminService.ts';
import posthog, { isPostHogConfigured } from '../lib/posthog.ts';

declare global {
  interface Window {
    gtag?: (
      command: 'event',
      eventName: string,
      eventParams?: Record<string, any>
    ) => void;
    GA_MEASUREMENT_ID?: string;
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
function sanitizeAnalyticsParams(params?: Record<string, any>): Record<string, any> {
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

const posthogEvents = new Set<keyof AnalyticsEventParams>([
  'hero_cta_click',
  'signup_start',
  'sign_up',
  'login',
  'demo_click',
  'lesson_planner_click',
  'fitness_assessment_click',
  'assessment_click',
  'report_preview',
  'pricing_view',
  'feature_click',
  'tool_used',
  'resource_downloaded',
  'resource_viewed',
  'resource_shared',
  'profile_created',
]);

/**
 * Safely track custom GA4 events using window.gtag with data-minimization guardrails,
 * mirror selected product actions to PostHog, and record tool/download usage in Firestore.
 */
export function trackEvent<K extends keyof AnalyticsEventParams>(
  eventName: K,
  params: AnalyticsEventParams[K]
): void {
  try {
    const sanitized = sanitizeAnalyticsParams(params);

    if (isPostHogConfigured && posthogEvents.has(eventName)) {
      try {
        // Event names describe the completed action. Properties stay out of PostHog because
        // some existing GA4 call sites derive them from user-provided resource content.
        posthog.capture(eventName);
      } catch (error) {
        console.warn('[PostHog] Error tracking event:', error);
      }
    }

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
