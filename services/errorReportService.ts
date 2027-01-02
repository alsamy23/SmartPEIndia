import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase.ts';
import { buildErrorReport, errorCodeFor, parseSentryDsn, shouldSendReport, type ErrorReportType } from '../utils/errorReport.ts';

const seen = new Map<string, number>();
const sentAt: number[] = [];

async function sendToSentry(payload: ReturnType<typeof buildErrorReport>) {
  const dsn = (import.meta as any).env?.VITE_SENTRY_DSN as string | undefined;
  const parsed = parseSentryDsn(dsn);
  if (!parsed) return;
  const eventId = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  const event = {
    event_id: eventId, timestamp: Date.now() / 1000, platform: 'javascript', level: 'error',
    logger: 'smartpe-web', environment: 'production', release: payload.appVersion,
    message: { formatted: payload.message },
    tags: { type: payload.type, page: payload.page, browser: payload.browser, device: payload.device, chunk: payload.chunk || 'none' },
    // No user, no URL query, no student data — privacy-scrubbed payload only.
  };
  const body = `${JSON.stringify({ event_id: eventId, sent_at: new Date().toISOString() })}\n${JSON.stringify({ type: 'event' })}\n${JSON.stringify(event)}`;
  await fetch(parsed.envelopeUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-sentry-envelope', 'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${parsed.publicKey}` },
    body, keepalive: true,
  }).catch(() => {});
}

/** Privacy-safe error report. Never throws. No names/emails/tokens sent. */
export async function reportError(input: { type: ErrorReportType; error?: unknown; message?: string; userNote?: string }): Promise<{ok:boolean;code:string;deduped?:boolean}> {
  try {
    const payload = buildErrorReport({
      ...input,
      page: typeof window !== 'undefined' ? window.location.pathname : '/',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      signedIn: Boolean(auth.currentUser),
      appVersion: (() => { try { const src = document.querySelector('script[src*="/assets/index-"]')?.getAttribute('src') || ''; return src.split('/').pop() || 'smartpe-web'; } catch { return 'smartpe-web'; } })(),
    });
    const key = `${payload.type}|${payload.page}|${payload.message}`;
    const code = errorCodeFor(payload.message);
    if (!shouldSendReport(key, Date.now(), seen, sentAt)) return { ok:true, code, deduped:true };
    void sendToSentry(payload);
    await addDoc(collection(db, 'errorReports'), { ...payload, createdAt: serverTimestamp() });
    return { ok:true, code };
  } catch { return { ok:false, code: errorCodeFor(String(input.message || (input.error instanceof Error ? input.error.message : input.error || 'error'))) }; }
}
