export const LEAD_STATUSES = ['new', 'contacted', 'pilot_started', 'won', 'lost'] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export function isLeadStatus(v: unknown): v is LeadStatus {
  return typeof v === 'string' && (LEAD_STATUSES as readonly string[]).includes(v);
}

export function leadStatusLabel(s: string): string {
  return ({ new: 'New', contacted: 'Contacted', pilot_started: 'Pilot started', won: 'Won', lost: 'Lost' } as Record<string, string>)[s] || 'New';
}

/** Plan label from stored profile fields; never invent a paid plan. */
export function planLabel(p: Record<string, any> | undefined, now = new Date()): string {
  if (!p) return 'No SmartPE profile';
  if (p.role === 'super_admin') return 'Founder / Super Admin';
  const explicit = typeof p.plan === 'string' ? p.plan.trim() : '';
  if (explicit && !/founding/i.test(explicit)) return explicit;
  const expiry = p.planExpiresAt || p.foundingPassExpiresAt;
  if (expiry) {
    const t = new Date(expiry).getTime();
    if (Number.isFinite(t)) return t >= now.getTime() ? 'Founding Pass (free 1 year)' : 'Founding Pass expired';
  }
  if (p.planStartedAt) return 'Founding Pass (free 1 year)';
  return 'Registered (plan not recorded)';
}

export function toIso(v: any): string | undefined {
  if (!v) return undefined;
  if (typeof v === 'string') return v;
  if (typeof v?.toDate === 'function') { try { return v.toDate().toISOString(); } catch { return undefined; } }
  if (typeof v?.seconds === 'number') return new Date(v.seconds * 1000).toISOString();
  return undefined;
}

export function matchesSearch(query: string, fields: Array<string | undefined>): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return fields.some((f) => (f || '').toLowerCase().includes(q));
}
