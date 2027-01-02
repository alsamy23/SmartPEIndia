import { redactFreeTextPII } from './privacyRedaction.ts';
import { normalizeAnalyticsPath } from '../services/analytics.ts';

export type ErrorReportType = 'react_error' | 'error' | 'promise_rejection' | 'manual' | 'chunk_load';
export interface ErrorReportPayload {
  version: 1; type: ErrorReportType; message: string; page: string;
  browser: string; device: string; appVersion: string; chunk: string;
  userNote: string; signedIn: boolean;
}
export function normalizeReportPage(raw?: string | null): string {
  return normalizeAnalyticsPath(raw || '/').slice(0, 160);
}
export function sanitizeReportText(raw: unknown, max = 500): string {
  const s = raw instanceof Error ? raw.message : String(raw ?? '');
  return redactFreeTextPII(s)
    .replace(/\/parent-report\/[A-Za-z0-9_-]+/g, '/parent-report')
    .replace(/\/academy\/[A-Za-z0-9_-]+/g, '/academy')
    .replace(/[A-Za-z0-9_-]{32,}/g, '[REDACTED_TOKEN]')
    .slice(0, max);
}
export function browserDevice(ua = ''): { browser: string; device: string } {
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Other';
  const device = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Mobile/i.test(ua) ? 'Mobile' : 'Desktop';
  return { browser, device };
}
export function chunkFromMessage(msg: string): string {
  const m = msg.match(/assets\/([A-Za-z0-9_.-]+\.js)/);
  return m ? m[1].slice(0, 120) : '';
}
export function buildErrorReport(input: {
  type: ErrorReportType; error?: unknown; message?: string; page?: string;
  userAgent?: string; userNote?: string; signedIn?: boolean; appVersion?: string;
}): ErrorReportPayload {
  const rawMsg = input.message ?? (input.error instanceof Error ? input.error.message : String(input.error ?? 'Unknown error'));
  const stack = input.error instanceof Error ? String(input.error.stack || '') : '';
  const message = sanitizeReportText(rawMsg, 500) || 'Unknown error';
  const { browser, device } = browserDevice(input.userAgent || '');
  return {
    version: 1, type: input.type, message,
    page: normalizeReportPage(input.page),
    browser, device,
    appVersion: sanitizeReportText(input.appVersion || 'web', 60),
    chunk: chunkFromMessage(rawMsg) || chunkFromMessage(stack),
    userNote: sanitizeReportText(input.userNote || '', 300),
    signedIn: Boolean(input.signedIn),
  };
}
/** Client dedupe: same type+page+message once per 5 min, max 5/hour. */
export function shouldSendReport(key: string, now: number, store: Map<string, number>, sentAt: number[]): boolean {
  const recent = sentAt.filter(t => now - t < 3600000);
  if (recent.length >= 5) return false;
  const last = store.get(key);
  if (last && now - last < 300000) return false;
  store.set(key, now); sentAt.push(now);
  return true;
}
export function errorCodeFor(message: string): string {
  let h = 5381; const m = String(message||'');
  for (let i=0;i<m.length;i++) h = ((h<<5)+h+m.charCodeAt(i))>>>0;
  return 'SP-' + h.toString(36).toUpperCase().padStart(6,'0').slice(-6);
}
export function parseSentryDsn(dsn?: string | null): { envelopeUrl: string; publicKey: string } | null {
  if (!dsn) return null;
  try {
    const u = new URL(dsn);
    const projectId = u.pathname.replace(/\//g, '');
    if (!u.username || !projectId) return null;
    return { publicKey: u.username, envelopeUrl: `${u.protocol}//${u.host}/api/${projectId}/envelope/` };
  } catch { return null; }
}

/** Safe, non-sensitive category shown to the user for diagnosis. */
export function errorCategory(message: string): string {
  const m = String(message || '').toLowerCase();
  if (/dynamically imported module|chunk|loading css|before initialization/.test(m)) return 'app update (stale file)';
  if (/cannot read propert|undefined|null/.test(m)) return 'missing data field';
  if (/is not a function/.test(m)) return 'data format';
  if (/invalid date|invalid time/.test(m)) return 'invalid date';
  if (/maximum update depth|too many re-renders/.test(m)) return 'render loop';
  if (/hooks|rendered (more|fewer) hooks/.test(m)) return 'component state';
  if (/network|fetch|offline/.test(m)) return 'network';
  return 'unexpected error';
}
