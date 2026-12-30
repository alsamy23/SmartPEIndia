export const CONTACT_EMAIL = 'contact@smartpeindia.app';
export const PILOT_CONTACT_HREF = '/contact?intent=pilot';
export const CONTACT_INTENT_KEY = 'smartpe_contact_intent';

export type LeadTopic = 'pilot' | 'support' | 'bug' | 'feature' | 'school' | 'pricing';
export interface LeadInput { name: string; email: string; schoolName?: string; topic: string; message: string; source?: string; phone?: string }
export interface LeadPayload { version: 1; name: string; email: string; schoolName: string; topic: LeadTopic; message: string; source: string; status: 'new' }

const TOPICS: Record<string, LeadTopic> = {
  pilot: 'pilot', 'free school pilot': 'pilot', school: 'school', support: 'support',
  bug: 'bug', feature: 'feature', pricing: 'pricing',
};
const clean = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

export function normalizeLeadTopic(topic: string): LeadTopic {
  return TOPICS[clean(topic, 60).toLowerCase()] || 'support';
}
export function validateLead(input: LeadInput): { ok: true; payload: LeadPayload } | { ok: false; error: string } {
  const name = clean(input.name, 100);
  const email = clean(input.email, 160).toLowerCase();
  const message = clean(input.message, 1500);
  if (name.length < 2) return { ok: false, error: 'Please enter your name.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: 'Please enter a valid email address.' };
  if (message.length < 5) return { ok: false, error: 'Please write a short message.' };
  const phone = clean(input.phone, 20);
  return { ok: true, payload: {
    version: 1, name, email,
    schoolName: clean(input.schoolName, 160),
    topic: normalizeLeadTopic(input.topic),
    message: phone ? `${message} (Phone: ${phone})`.slice(0, 1500) : message,
    source: clean(input.source || 'contact_form', 60) || 'contact_form',
    status: 'new',
  }};
}
/** Remember pilot intent across in-app navigation (query is stripped by tab router). */
export function rememberPilotIntent() {
  try { sessionStorage.setItem(CONTACT_INTENT_KEY, 'pilot'); } catch { /* href query still works */ }
}
export function readContactIntent(): 'pilot' | null {
  try {
    const q = new URLSearchParams(window.location.search).get('intent');
    if (q === 'pilot') return 'pilot';
    return sessionStorage.getItem(CONTACT_INTENT_KEY) === 'pilot' ? 'pilot' : null;
  } catch { return null; }
}
export function clearContactIntent() {
  try { sessionStorage.removeItem(CONTACT_INTENT_KEY); } catch { /* ignore */ }
}
