// Honest source labelling for lesson plans: a template fallback must never
// be presented as AI, and the reason AI was unavailable must be the true
// cause (quota / network / sign-in / service), never a guessed one.

export type LessonPlanSource = 'ai' | 'template';
export type LessonPlanFallbackReason =
  | 'auth'
  | 'quota'
  | 'network'
  | 'key'
  | 'blocked'
  | 'generic';

export interface LessonPlanSourceInfo {
  source?: LessonPlanSource;
  fallbackReason?: LessonPlanFallbackReason;
  requestedLanguage?: string;
  planLanguage?: string;
  /** Small sanitized support code shown in the banner so an owner
   *  screenshot identifies the true failure (code/status/kind only). */
  fallbackSupportCode?: string;
}

function supportToken(value: unknown): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const token = String(value).trim().toUpperCase();
  return /^[A-Z0-9][A-Z0-9_.-]{1,47}$/.test(token) ? token : null;
}

/**
 * Build a screenshot-safe support code from an AI error, e.g.
 * "TRIAL_UNAVAILABLE · 503 · UPSTREAM" or "AUTH_REQUIRED · 401".
 * Only enum-like code/status/kind tokens survive — never raw messages,
 * prompts, or key material.
 */
export function buildLessonPlanSupportCode(err: any): string | undefined {
  const parts: string[] = [];
  const code = supportToken(err?.code);
  if (code) parts.push(code);
  const status = supportToken(err?.status);
  if (status && status !== code) parts.push(status);
  const kind =
    supportToken(err?.diagnostics?.upstreamKind) || supportToken(err?.diagnostics?.kind);
  if (kind && !parts.includes(kind)) parts.push(kind);
  const upstream = supportToken(err?.diagnostics?.upstreamCode);
  if (upstream && !parts.includes(upstream)) parts.push(upstream);
  // Providers tried (allowlisted server-side), e.g. GEMINI>GROQ, so a
  // screenshot shows whether the Groq fallback actually ran.
  const providers = Array.isArray(err?.diagnostics?.providersTried)
    ? err.diagnostics.providersTried
        .map((p: unknown) => supportToken(p))
        .filter((p: string | null) => p === 'GEMINI' || p === 'GROQ')
    : [];
  if (providers.length > 0) parts.push(providers.join('>'));
  if (parts.length === 0) {
    if (err?.isNetworkError) return 'NETWORK';
    if (/timeout|timed out|abort/i.test(String(err?.message || ''))) return 'TIMEOUT';
    return undefined;
  }
  return parts.join(' · ').slice(0, 96);
}

/** Sanitize a support code arriving from saved/stashed plan data. */
export function sanitizeLessonPlanSupportCode(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  // Keep only the provider-chain arrow (GEMINI>GROQ); strip all other
  // angle brackets so saved data can never smuggle markup.
  const clean = value
    .replace(/GEMINI>GROQ/gi, 'GEMINI\u0001GROQ')
    .replace(/[^A-Z0-9_.\-·\u0001 ]/gi, '')
    .replace(/\u0001/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 96);
  return clean || undefined;
}

/** Classify an AI failure by its true cause. Order matters: quota and
 *  invalid-key responses can also carry 401/429 statuses, so they are
 *  checked before the generic auth branch. */
export function classifyLessonPlanError(err: any): LessonPlanFallbackReason {
  const message = String(err?.message || '');
  const code = String(err?.code || '').toUpperCase();
  if (
    err?.status === 429 ||
    code.includes('QUOTA') ||
    /quota|resource_exhausted|rate.?limit|too many requests/i.test(message)
  ) {
    return 'quota';
  }
  if (
    code.includes('UPSTREAM_CONFIG') ||
    /api_key_invalid|api key not valid|upstream ai service credentials/i.test(message)
  ) {
    return 'key';
  }
  if (
    err?.isNetworkError ||
    err?.name === 'AbortError' ||
    /unable to reach the ai service|failed to fetch|network|internet|timeout|timed out/i.test(message)
  ) {
    return 'network';
  }
  if (err?.code === 'AUTH_REQUIRED' || err?.status === 401 || /authentication required|please sign in/i.test(message)) {
    return 'auth';
  }
  if (/blocked|safety/i.test(message)) {
    return 'blocked';
  }
  return 'generic';
}

export const FALLBACK_REASON_COPY: Record<
  LessonPlanFallbackReason,
  { heading: string; detail: string }
> = {
  auth: {
    heading: 'Template plan — AI custom plan ke liye login chahiye',
    detail:
      'Ye ready template plan hai, AI-generated nahi. Google se free login karne par AI aapke class, sport aur language ke hisaab se custom plan banayega.',
  },
  quota: {
    heading: 'Template plan — AI abhi busy hai',
    detail:
      'AI planner abhi busy hai (zyada teachers use kar rahe hain), isliye ye ready template plan diya hai — AI-generated nahi. Ek minute baad dobara Generate try karein.',
  },
  network: {
    heading: 'Template plan — connection problem',
    detail:
      'AI service se connect nahi ho paya, isliye ye ready template plan diya hai — AI-generated nahi. Internet check karke dobara Generate try karein.',
  },
  key: {
    heading: 'Template plan — AI service abhi unavailable hai',
    detail:
      'AI service mein abhi kuch problem hai, isliye ye ready template plan diya hai — AI-generated nahi. Thodi der baad dobara Generate try karein.',
  },
  blocked: {
    heading: 'Template plan — topic change karke try karein',
    detail:
      'AI ne is topic par plan nahi banaya, isliye ye ready template plan diya hai. Standard school sport ya PE topic likhkar dobara try karein.',
  },
  generic: {
    heading: 'Template plan — AI abhi available nahi hai',
    detail:
      'AI abhi plan nahi bana paya, isliye ye ready template plan diya hai — AI-generated nahi. Dobara Generate try karein.',
  },
};

/** Short label that travels with the plan into save/print/Word headers. */
export function lessonPlanSourceLabel(info: LessonPlanSourceInfo | undefined): string {
  if (info?.source === 'ai') return 'AI-generated plan';
  if (info?.source === 'template') return 'Template plan (offline/sample) — AI unavailable right now';
  return 'Lesson plan';
}

/** Language honesty note, or null when plan language matches the request. */
export function lessonPlanLanguageNote(info: LessonPlanSourceInfo | undefined): string | null {
  const requested = (info?.requestedLanguage || '').trim();
  const actual = (info?.planLanguage || '').trim();
  if (!requested || !actual) return null;
  if (requested.toLowerCase() === actual.toLowerCase()) return null;
  return `Note: Aapne ${requested} select kiya tha, lekin ye template plan ${actual} mein hai. AI wapas aane par ${requested} plan milega.`;
}

/** Only a successful AI generation may burn one of the free plans. */
export function shouldCountFreePlan(info: LessonPlanSourceInfo | undefined): boolean {
  return info?.source === 'ai';
}
