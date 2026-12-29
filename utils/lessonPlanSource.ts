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
}

/** Classify an AI failure by its true cause. Order matters: quota and
 *  invalid-key responses can also carry 401/429 statuses, so they are
 *  checked before the generic auth branch. */
export function classifyLessonPlanError(err: any): LessonPlanFallbackReason {
  const message = String(err?.message || '');
  if (
    err?.status === 429 ||
    /quota|resource_exhausted|rate.?limit|too many requests/i.test(message)
  ) {
    return 'quota';
  }
  if (/api_key_invalid|api key not valid|upstream ai service credentials/i.test(message)) {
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
