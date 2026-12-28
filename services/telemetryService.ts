import { auth, db } from './firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { redactFreeTextPII, sanitizePageUrl, sanitizeTelemetryDetails } from '../utils/privacyRedaction';

export type IncidentCategory = 
  | 'AI_GENERATION_FAILED' 
  | 'AUTH_LOGIN_FAILED' 
  | 'FITNESS_TEST_FAILED' 
  | 'TOURNAMENT_CHECKIN_FAILED' 
  | 'CRITICAL_RUNTIME_ERROR' 
  | 'USER_FEEDBACK';

export interface IncidentReport {
  id?: string;
  category: IncidentCategory;
  title: string;
  message: string;
  module: string;
  details?: any;
  userContact?: string;
  userNote?: string;
  timestamp?: string;
  userContext?: {
    email?: string;
    uid?: string;
    role?: string;
    isGuest?: boolean;
    pageUrl?: string;
    userAgent?: string;
  };
}

const LOCAL_STORAGE_KEY = 'smartpe_incident_logs';
const MAX_LOCAL_LOGS = 50;

/**
 * Reads locally persisted incidents from localStorage
 */
export const getLocalIncidents = (): IncidentReport[] => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
};

/**
 * Saves an incident to localStorage
 */
const saveLocalIncident = (incident: IncidentReport) => {
  try {
    const list = getLocalIncidents();
    list.unshift(incident);
    if (list.length > MAX_LOCAL_LOGS) {
      list.length = MAX_LOCAL_LOGS;
    }
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
  } catch (e) {
    // Ignore storage quota errors
  }
};

/**
 * Helper to check if an error is normal development/browser noise
 * (e.g., Vite HMR WebSocket disconnects in iframe/proxy environments, AbortController cancellations, ResizeObserver loops)
 */
export const isBenignError = (msg?: string, stackOrDetails?: any): boolean => {
  if (!msg && !stackOrDetails) return false;
  const combined = `${msg || ''} ${typeof stackOrDetails === 'object' ? JSON.stringify(stackOrDetails) : String(stackOrDetails || '')}`.toLowerCase();

  const benignPatterns = [
    'websocket',
    '@vite/client',
    'vite',
    'hmr',
    'hot-update',
    'resizeobserver',
    'aborterror',
    'abort',
    'canceled',
    'cancelled',
    'networkerror',
    'failed to fetch',
    'load failed',
    'script error',
    'chrome-extension',
    'moz-extension',
    'safari-extension',
    'auth/popup-closed-by-user',
    'auth/cancelled-popup-request',
    'auth/user-cancelled'
  ];

  return benignPatterns.some(pattern => combined.includes(pattern));
};

/**
 * Universal incident and failure reporting pipeline
 */
export const reportIncident = async (payload: IncidentReport): Promise<{ success: boolean; incidentId?: string }> => {
  // Ignore harmless browser noise, Vite HMR WebSocket closures, and fetch aborts
  if (isBenignError(payload.message, payload.details) || isBenignError(payload.title, payload.details)) {
    return { success: true };
  }

  const currentUser = auth.currentUser;
  const isGuest = !currentUser;

  const sanitizedTitle = redactFreeTextPII(payload.title || 'Unexpected Error').slice(0, 140);
  const sanitizedMessage = redactFreeTextPII(payload.message || 'No message provided').slice(0, 500);
  const sanitizedModule = redactFreeTextPII(payload.module || 'General').slice(0, 80);
  const sanitizedNote = payload.userNote ? redactFreeTextPII(payload.userNote).slice(0, 500) : undefined;
  const sanitizedDetails = sanitizeTelemetryDetails(payload.details);
  const sanitizedUrl = sanitizePageUrl(payload.userContext?.pageUrl || (typeof window !== 'undefined' ? window.location.href : undefined));

  // Exclude sensitive user identifiers (email, uid, userAgent, userContact) from telemetry reports
  const enriched: IncidentReport = {
    id: payload.id || 'inc_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    category: payload.category,
    title: sanitizedTitle,
    message: sanitizedMessage,
    module: sanitizedModule,
    details: sanitizedDetails,
    userNote: sanitizedNote,
    timestamp: payload.timestamp || new Date().toISOString(),
    userContext: {
      role: isGuest ? 'Guest Visitor' : 'Authenticated User',
      isGuest,
      pageUrl: sanitizedUrl
    }
  };

  // 1. Always save in localStorage so diagnostics are never lost
  saveLocalIncident(enriched);

  // 2. Dispatch a local browser event so Admin tools can react
  try {
    window.dispatchEvent(new CustomEvent('smartpe:incident_reported', { detail: enriched }));
  } catch (e) {
    // Ignore
  }

  // 3. Try Firestore if user is authenticated (system_logs collection) without userEmail
  if (currentUser) {
    try {
      addDoc(collection(db, 'system_logs'), {
        category: enriched.category,
        title: enriched.title,
        message: enriched.message,
        module: enriched.module,
        details: enriched.details ? JSON.stringify(enriched.details).slice(0, 2000) : null,
        url: enriched.userContext?.pageUrl || null,
        userId: currentUser.uid,
        timestamp: serverTimestamp()
      }).catch(() => {
        // Non-blocking firestore write
      });
    } catch (e) {
      // Non-blocking
    }
  }

  // 4. Send to Server Telemetry endpoint (Dispatches private admin notifications without exposing admin phone numbers)
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (currentUser) {
      try {
        const idToken = await currentUser.getIdToken();
        headers['Authorization'] = `Bearer ${idToken}`;
      } catch {
        // Continue with sanitized unauthenticated telemetry
      }
    }

    const res = await fetch('/api/telemetry/incident', {
      method: 'POST',
      headers,
      body: JSON.stringify(enriched)
    });

    if (res.ok) {
      const data = await res.json();
      return {
        success: true,
        incidentId: data.incidentId || enriched.id
      };
    }
  } catch (err) {
    console.warn('[Telemetry] Server report could not be dispatched (offline/network):', err);
  }

  return { success: true, incidentId: enriched.id };
};

/**
 * Private Support & WhatsApp Message Relay (Never exposes admin phone numbers in browser)
 */
export interface PrivateSupportPayload {
  message: string;
  senderContact?: string;
  senderName?: string;
  schoolName?: string;
  topic?: string;
  channel?: 'whatsapp' | 'report' | 'contact';
  recentIncident?: IncidentReport | null;
}

export const sendPrivateSupportMessage = async (
  payload: PrivateSupportPayload
): Promise<{ success: boolean; incidentId?: string; message?: string }> => {
  const currentUser = auth.currentUser;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (currentUser) {
    try {
      const idToken = await currentUser.getIdToken();
      headers['Authorization'] = `Bearer ${idToken}`;
    } catch {
      // Optional auth
    }
  }

  const pageUrl = sanitizePageUrl(typeof window !== 'undefined' ? window.location.href : undefined);
  const res = await fetch('/api/support/message', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      message: payload.message.trim(),
      senderContact: payload.senderContact?.trim() || '',
      senderName: payload.senderName?.trim() || '',
      schoolName: payload.schoolName?.trim() || '',
      topic: payload.topic?.trim() || 'Support',
      channel: payload.channel || 'whatsapp',
      pageUrl,
      recentIncident: payload.recentIncident
        ? {
            category: payload.recentIncident.category,
            title: payload.recentIncident.title,
            message: payload.recentIncident.message,
            module: payload.recentIncident.module
          }
        : undefined
    })
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.success === false) {
    throw new Error(
      data?.error ||
        'We could not deliver your message right now. Please tap WhatsApp Us to chat with us directly, or email contact@smartpeindia.app.'
    );
  }
  return {
    success: true,
    incidentId: data.incidentId,
    message: data.message
  };
};

/**
 * Specialized Reporter: AI Generation / Quota Failure
 */
export const reportAIFailure = async (error: any, moduleName: string, promptInfo?: any) => {
  const errMsg = redactFreeTextPII(error?.message || String(error));
  const isQuota = errMsg.toLowerCase().includes('quota') || errMsg.toLowerCase().includes('rate limit') || errMsg.toLowerCase().includes('429');
  const isTimeout = errMsg.toLowerCase().includes('timeout') || errMsg.toLowerCase().includes('aborted');

  const title = isQuota 
    ? `AI Limit Reached (${moduleName})` 
    : (isTimeout ? `AI Timeout (${moduleName})` : `AI Notice (${moduleName})`);

  return reportIncident({
    category: 'AI_GENERATION_FAILED',
    title,
    message: errMsg.slice(0, 140),
    module: moduleName,
    details: {
      isQuota,
      isTimeout,
      metadata: sanitizeTelemetryDetails(promptInfo)
    }
  });
};

/**
 * Specialized Reporter: Auth / Login Failure
 */
export const reportAuthFailure = async (error: any, screenName: string, context?: any) => {
  const errMsg = redactFreeTextPII(error?.message || String(error));
  return reportIncident({
    category: 'AUTH_LOGIN_FAILED',
    title: `Login Notice (${screenName})`,
    message: errMsg.slice(0, 140),
    module: screenName,
    details: sanitizeTelemetryDetails(context)
  });
};

/**
 * Specialized Reporter: Fitness Test / Student Access Failure
 */
export const reportFitnessTestFailure = async (error: any, actionName: string, context?: any) => {
  const errMsg = redactFreeTextPII(error?.message || String(error));
  return reportIncident({
    category: 'FITNESS_TEST_FAILED',
    title: `Fitness Notice: ${actionName}`,
    message: errMsg.slice(0, 140),
    module: 'Fitness Assessment',
    details: sanitizeTelemetryDetails(context)
  });
};

/**
 * Specialized Reporter: Tournament Check-in / Bracket Failure
 */
export const reportTournamentFailure = async (error: any, actionName: string, context?: any) => {
  const errMsg = redactFreeTextPII(error?.message || String(error));
  return reportIncident({
    category: 'TOURNAMENT_CHECKIN_FAILED',
    title: `Tournament Notice: ${actionName}`,
    message: errMsg.slice(0, 140),
    module: 'Tournament Studio',
    details: sanitizeTelemetryDetails(context)
  });
};

/**
 * Specialized Reporter: User Feedback / Problem Report
 */
export const reportUserFeedback = async (userNote: string, _userContact: string, context?: any) => {
  const safeNote = redactFreeTextPII(userNote);
  return reportIncident({
    category: 'USER_FEEDBACK',
    title: `Issue Report: "${safeNote.slice(0, 50)}"`,
    message: safeNote,
    module: context?.module || 'Help & Support',
    userNote: safeNote,
    details: sanitizeTelemetryDetails(context)
  });
};

/**
 * Admin-only helper to build pre-formatted WhatsApp Click-to-Chat URL (phone comes strictly from AdminLogs server config)
 */
export const buildWhatsAppSupportUrl = (phone: string, incident?: IncidentReport, userMessage?: string) => {
  const cleanPhone = String(phone || '').replace(/[^0-9]/g, '');
  if (!cleanPhone) return '';
  let text = `Hello SmartPE India Support,\n\n`;
  if (userMessage) {
    text += `${redactFreeTextPII(userMessage)}\n\n`;
  }
  if (incident) {
    const cleanRoute = sanitizePageUrl(typeof window !== 'undefined' ? window.location.pathname : undefined) || '/';
    text += `*Details:*\n- Module: ${redactFreeTextPII(incident.module)}\n- Issue: ${redactFreeTextPII(incident.title)}\n- Error: ${redactFreeTextPII(incident.message)?.slice(0, 100)}\n- Page: ${cleanRoute}\n\n`;
  }
  text += `Please help resolve this.`;
  return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(text)}`;
};

/**
 * Formats an incident into a sanitized prompt ready for AI Studio
 */
export const formatAIStudioPrompt = (incident: IncidentReport): string => {
  const cleanDetails = sanitizeTelemetryDetails(incident.details);
  return `Fix the following issue in SmartPE India:
- Module: ${redactFreeTextPII(incident.module)}
- Category: ${incident.category}
- Summary: ${redactFreeTextPII(incident.title)}
- Error: ${redactFreeTextPII(incident.message)}
- Page Route: ${sanitizePageUrl(incident.userContext?.pageUrl) || 'SmartPE India App'}
- Sanitized Technical Details:
${cleanDetails ? (typeof cleanDetails === 'object' ? JSON.stringify(cleanDetails, null, 2) : String(cleanDetails)) : 'None'}

Please inspect the code and implement the necessary fix.`;
};

/**
 * Auto-capture unhandled errors & unhandled promise rejections
 */
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    if (!reason) return;
    const msg = reason instanceof Error ? reason.message : String(reason);
    const stack = reason instanceof Error ? reason.stack : undefined;

    // Filter out common dev/browser noise like Vite HMR WebSocket disconnects, AbortError, etc.
    if (isBenignError(msg, stack || reason)) {
      return;
    }

    reportIncident({
      category: 'CRITICAL_RUNTIME_ERROR',
      title: 'Unhandled Promise Rejection',
      message: msg,
      module: 'Client Runtime',
      details: { stack }
    }).catch(() => {});
  });
}
