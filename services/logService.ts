
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from './firebase';
import { reportIncident, isBenignError } from './telemetryService';
import { redactFreeTextPII, sanitizePageUrl, sanitizeTelemetryDetails } from '../utils/privacyRedaction';

export interface AppErrorLog {
  message: string;
  stack?: string;
  componentStack?: string;
  userId?: string;
  platform: string;
  url: string;
  timestamp: any;
  type: 'error' | 'promise_rejection' | 'react_error';
}

export const logError = async (error: any, type: AppErrorLog['type'] = 'error', extraInfo?: any) => {
  try {
    const rawMsg = error instanceof Error ? error.message : String(error);
    const rawStack = error instanceof Error ? error.stack : undefined;

    // Filter out common dev/environment noise (e.g. Vite HMR WebSocket closes, AbortController, ResizeObserver)
    if (isBenignError(rawMsg, rawStack || extraInfo)) {
      return;
    }

    const msg = redactFreeTextPII(rawMsg).slice(0, 500);
    const safeStack = rawStack ? redactFreeTextPII(rawStack).slice(0, 2000) : undefined;
    const safeComponentStack = typeof extraInfo?.componentStack === 'string'
      ? redactFreeTextPII(extraInfo.componentStack).slice(0, 1500)
      : undefined;
    const safeUrl = sanitizePageUrl(typeof window !== 'undefined' ? window.location.href : undefined) || '/';

    const user = auth.currentUser;
    const log: AppErrorLog = {
      message: msg,
      stack: safeStack,
      componentStack: safeComponentStack,
      userId: user?.uid,
      platform: 'web',
      url: safeUrl,
      timestamp: serverTimestamp(),
      type
    };

    // Log to console as well for dev visibility
    console.group(`🔴 Remote Log [${type}]`);
    console.error(msg);
    console.groupEnd();

    // Forward sanitized metadata to server telemetry (excludes raw emails/UA/query strings)
    reportIncident({
      category: 'CRITICAL_RUNTIME_ERROR',
      title: `Client Error [${type}]: ${msg.slice(0, 60)}`,
      message: msg,
      module: 'Client UI',
      details: sanitizeTelemetryDetails({ stack: safeStack, componentStack: safeComponentStack })
    }).catch(() => {});

    if (user) {
      await addDoc(collection(db, 'system_logs'), log);
    }
  } catch (err) {
    // Fail silently to avoid infinite loops if Firestore fails
    console.warn("Failed to send remote log:", err);
  }
};

