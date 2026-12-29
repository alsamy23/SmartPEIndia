/**
 * Pure helpers for the server Gemini pipeline (unit-testable, no I/O).
 *
 * Root-cause note (2026-12-29 live trial failure): the anonymous trial was
 * the only caller capping maxOutputTokens (6144). Thinking tokens count
 * toward that cap, and the lesson-plan schema is large — the model could
 * exhaust the cap on thinking and return finishReason=MAX_TOKENS with no
 * visible text, which the trial route reported as generic 503
 * TRIAL_UNAVAILABLE. The authenticated route sets no cap, so it did not hit
 * this. Fixes: generous cap on the trial, bounded thinking on every model
 * family, and empty/truncated responses treated as retryable failures
 * (next model) instead of success.
 */

/**
 * Anonymous trial generation budget (2026-12-29 latency incident): with a
 * valid key the trial hit Vercel FUNCTION_INVOCATION_TIMEOUT because the
 * pipeline iterated every configured key (old keys reject slowly) × 4
 * models × 2 attempts at 30s each. The trial now uses ONLY the first
 * configured key (GEMINI_API_KEY), hydrogen then 3.8-flash, one attempt
 * per model, LOW thinking, and a hard overall deadline well under
 * the 60s function limit, then an honest 503 TRIAL_TIMEOUT instead of
 * a platform 504.
 *
 * Retune (2026-12-29 Tennis Volley live timeout, attempts=2,
 * elapsedMs=25783; a Tennis trial success took 37s): generation
 * regularly exceeds 25s, so a 25s cap aborted healthy generations and
 * the second model wasted the remaining deadline. Hydrogen now gets
 * one 45s attempt inside a 52s deadline; 3.8-flash is tried ONLY when
 * hydrogen fails fast (<10s, non-timeout error). Output is trimmed
 * (6144 tokens + concise prompt; LOW thinking stays bounded, unlike
 * the unbounded-thinking empty-response incident at this cap).
 */
/**
 * Authenticated generation budget (2026-12-29 logged-in template incident):
 * the anonymous trial worked (hydrogen, LOW, first key, 25s/model, 50s
 * deadline) while logged-in lesson plans fell back to template because
 * /ai/generate swept every key x 4 models (hydrogen LAST, default
 * 3.1-flash-lite first) x 2 attempts at 18s with no deadline — blowing
 * the 60s function limit, then the client retried the whole sweep.
 * Authenticated lesson plans now use the exact proven trial settings
 * (including the 45s single-model budget + fast-fail-only fallback
 * retune above); other authenticated tools keep their resolved model
 * first but share the same first-key / 1-attempt / deadline bounds so
 * they return an honest error instead of a platform 504.
 */
export const AUTHENTICATED_GENERATION = {
  // Lesson plans: Gemini hydrogen ONCE (20s cap), then Groq fallback
  // (25s cap) — never a second Gemini model (Tennis Volley
  // TRIAL_TIMEOUT attempts=2 elapsedMs=51700 burned the budget).
  lessonPlanModels: ['gemini-4-hydrogen'],
  thinkingLevel: 'LOW',
  maxOutputTokens: 6144,
  /** Lesson-plan Gemini cap before Groq fallback. */
  lessonPlanGeminiTimeoutMs: 20000,
  groqTimeoutMs: 25000,
  /** Non-lesson tools keep a longer single-model attempt. */
  perAttemptTimeoutMs: 45000,
  deadlineMs: 52000,
  fastFailFallbackMs: 10000,
  maxAttemptsPerModel: 1,
  firstKeyOnly: true,
} as const;

/** Models for an authenticated request: lesson plans use the proven
 *  trial order; other tools keep their resolved model, then proven
 *  fallbacks (never the slow 2.5/3.1-lite sweep that timed out). */
export function authenticatedModels(resolvedModel: string, isLessonPlan: boolean): string[] {
  const models = isLessonPlan
    ? [...AUTHENTICATED_GENERATION.lessonPlanModels]
    : [resolvedModel, 'gemini-4-hydrogen'];
  return [...new Set(models.filter(Boolean))];
}

/** Detect a lesson-plan generation request from prompt/schema shape. */
export function isLessonPlanRequest(promptText: string, config: Record<string, any> | undefined): boolean {
  if (/detailed pe lesson plan/i.test(promptText || '')) return true;
  const props = config?.responseSchema?.properties;
  return Boolean(props?.objectives && props?.starter && props?.mainActivity);
}

export const TRIAL_GENERATION = {
  // Gemini hydrogen once (20s), then Groq (25s). No second Gemini
  // model: slow Gemini + second model = guaranteed timeout.
  models: ['gemini-4-hydrogen'],
  thinkingLevel: 'LOW',
  maxOutputTokens: 6144,
  perAttemptTimeoutMs: 20000,
  groqTimeoutMs: 25000,
  deadlineMs: 52000,
  fastFailFallbackMs: 10000,
  maxAttemptsPerModel: 1,
  firstKeyOnly: true,
} as const;

/**
 * Fallback-model gate for lesson plans: the second model is worth
 * trying only when the first failed FAST (e.g. an immediate upstream
 * error) with most of the deadline left. A timeout — or any failure
 * after a long generation — means the fallback would just burn the
 * remaining budget and still miss the function limit, so stop and
 * return the honest timeout/unavailable error instead.
 */
export function shouldTryFallbackModel(args: {
  modelElapsedMs: number;
  errorKind: GeminiErrorKind | undefined;
  fastFailFallbackMs: number;
}): boolean {
  if (args.errorKind === 'timeout') return false;
  return args.modelElapsedMs < args.fastFailFallbackMs;
}

export type GeminiErrorKind =
  | 'quota'
  | 'key'
  | 'permission'
  | 'referrer'
  | 'thinking'
  | 'timeout'
  | 'empty'
  | 'blocked'
  | 'upstream';

export interface GeminiErrorInfo {
  kind: GeminiErrorKind;
  /** HTTP status from the SDK error, when present. Safe to log. */
  status?: number;
  /** Machine code (e.g. API_KEY_INVALID, EMPTY_RESPONSE). Safe to log. */
  code?: string;
}

/** Extract visible text: SDK `response.text` first, then candidate parts
 *  (skipping thought parts). Returns '' when the model produced no text. */
export function extractGeminiText(response: any): string {
  if (typeof response?.text === 'string' && response.text.trim()) {
    return response.text;
  }
  const parts = response?.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    const joined = parts
      .filter((p: any) => typeof p?.text === 'string' && p.thought !== true)
      .map((p: any) => p.text)
      .join('');
    if (joined.trim()) return joined;
  }
  return typeof response?.text === 'string' ? response.text : '';
}

export function geminiFinishReason(response: any): string | undefined {
  const reason = response?.candidates?.[0]?.finishReason;
  return typeof reason === 'string' ? reason : undefined;
}

/**
 * Bounded thinking for every model family. Gemini 3/4 take thinkingLevel;
 * Gemini 2.5 takes thinkingBudget (previously the pipeline stripped the
 * config for 2.5, leaving dynamic thinking free to eat the output cap).
 */
export function resolveThinkingConfig(
  model: string,
  requested: Record<string, any> | undefined,
  stripThinking: boolean
): Record<string, any> | undefined {
  if (stripThinking) return undefined;
  const m = model.toLowerCase();
  if (m.includes('gemini-3') || m.includes('gemini-4')) {
    if (requested?.thinkingLevel) {
      // MINIMAL is rejected upstream (400 INVALID_ARGUMENT, verified live
      // 2026-12-29); LOW is the proven minimum. Never pass MINIMAL through.
      const level = String(requested.thinkingLevel).toUpperCase();
      return { thinkingLevel: level === 'MINIMAL' ? 'LOW' : level };
    }
    return requested?.thinkingBudget !== undefined
      ? requested
      : { thinkingLevel: 'LOW' };
  }
  if (m.includes('gemini-2.5')) {
    if (typeof requested?.thinkingBudget === 'number') {
      return { thinkingBudget: requested.thinkingBudget };
    }
    // Only bound thinking when the caller asked for low thinking; callers
    // that never set thinkingConfig keep model defaults.
    return requested ? { thinkingBudget: 1024 } : undefined;
  }
  return undefined;
}

const CODE_PATTERN =
  /(API_KEY_[A-Z_]+|CONSUMER_SUSPENDED|RESOURCE_EXHAUSTED|PERMISSION_DENIED|EMPTY_RESPONSE|MAX_TOKENS)/;

/**
 * Sanitize an upstream machine code for safe exposure in diagnostics.
 * Only enum-like values (PERMISSION_DENIED, API_KEY_INVALID, ...) pass;
 * anything else (free text, key material, URLs) is omitted.
 */
export function sanitizeUpstreamCode(value: unknown): string | undefined {
  return typeof value === 'string' && /^[A-Z][A-Z_]{2,39}$/.test(value)
    ? value
    : undefined;
}

/**
 * Extract the Google error enum from an SDK error: details[].reason
 * (e.g. API_KEY_INVALID) is more specific than error.status
 * (e.g. PERMISSION_DENIED), so prefer reason, then status enum, then
 * known codes embedded in the message. Raw message is never returned.
 */
export function extractUpstreamCode(error: any): string | undefined {
  const fromField =
    sanitizeUpstreamCode(error?.code) ||
    sanitizeUpstreamCode(error?.error?.status) ||
    sanitizeUpstreamCode(error?.status);
  const message = String(error?.message || '');
  const reasonMatch = message.match(/"reason"\s*:\s*"([A-Z][A-Z_]{2,39})"/);
  if (reasonMatch) return reasonMatch[1];
  if (fromField) return fromField;
  const statusMatch = message.match(/"status"\s*:\s*"([A-Z][A-Z_]{2,39})"/);
  if (statusMatch) return statusMatch[1];
  return message.match(CODE_PATTERN)?.[1];
}

/** HTTP status from SDK error shapes (status prop or embedded error.code). */
export function extractUpstreamStatus(error: any): number | undefined {
  if (typeof error?.status === 'number') return error.status;
  if (typeof error?.code === 'number') return error.code;
  if (typeof error?.error?.code === 'number') return error.error.code;
  const match = String(error?.message || '').match(/"code"\s*:\s*(\d{3})\b/);
  return match ? Number(match[1]) : undefined;
}

/**
 * Is this env value plausibly a Gemini API key? Legacy keys start with
 * "AIza"; newer AI Studio keys use different prefixes (e.g. "AQ."), so a
 * hard AIza-only filter silently discards a valid new key and the server
 * reports "not configured". Accept plausible key-shaped values while
 * rejecting known non-Google provider prefixes (Groq gsk_, OpenAI sk-, ...).
 */
export function cleanGeminiKey(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, '').replace(/^["']+|["']+$/g, '');
}

export function isLikelyGeminiKey(value: unknown): boolean {
  const clean = cleanGeminiKey(value);
  if (clean.length < 20 || clean.length > 200) return false;
  if (/^(sk-|sk_|gsk_|xkeysib-|re_|ghp_|github_pat_)/.test(clean)) return false;
  if (clean === 'undefined' || clean === 'null') return false;
  return /^[A-Za-z0-9._-]+$/.test(clean);
}

/** Safe diagnostic fields for trial error JSON (no key/prompt/raw message). */
export function trialDiagnostics(args: {
  info: GeminiErrorInfo | null;
  model?: string;
  keysConfigured: number;
  noKeys: boolean;
  attempts?: number;
  elapsedMs?: number;
  /** Providers actually tried, e.g. ['gemini', 'groq']. Allowlisted. */
  providersTried?: string[];
  provider?: string;
  /** Per-model Groq failures, "model:CODE" entries (sanitized here). */
  modelFailures?: string[];
}): Record<string, string | number | boolean | string[]> {
  const diag: Record<string, string | number | boolean | string[]> = {
    keysConfigured: args.keysConfigured,
    noKeys: args.noKeys,
  };
  const providers = (args.providersTried || []).filter(
    (p) => p === 'gemini' || p === 'groq'
  );
  if (providers.length > 0) diag.providersTried = [...new Set(providers)];
  if (args.provider === 'gemini' || args.provider === 'groq') {
    diag.provider = args.provider;
  }
  if (typeof args.attempts === 'number' && Number.isFinite(args.attempts)) {
    diag.attempts = Math.max(0, Math.floor(args.attempts));
  }
  if (typeof args.elapsedMs === 'number' && Number.isFinite(args.elapsedMs)) {
    diag.elapsedMs = Math.max(0, Math.round(args.elapsedMs));
  }
  if (typeof args.info?.status === 'number') diag.upstreamStatus = args.info.status;
  const code = sanitizeUpstreamCode(args.info?.code);
  if (code) diag.upstreamCode = code;
  if (args.info?.kind) diag.upstreamKind = args.info.kind;
  // Model names may be namespaced (openai/gpt-oss-120b).
  if (args.model && /^[A-Za-z0-9][A-Za-z0-9._-]*(\/[A-Za-z0-9][A-Za-z0-9._-]*)?$/.test(args.model) && args.model.length <= 80) diag.model = args.model;
  const failures = (args.modelFailures || [])
    .filter(
      (f) =>
        typeof f === 'string' &&
        /^[A-Za-z0-9][A-Za-z0-9._-]*(\/[A-Za-z0-9][A-Za-z0-9._-]*)?:[A-Z][A-Z0-9_]{2,39}$/.test(f) &&
        f.length <= 121
    )
    .slice(0, 10);
  if (failures.length > 0) diag.modelFailures = failures;
  return diag;
}

/** Classify an SDK error without ever exposing prompt/key material. */
export function classifyGeminiError(error: any): GeminiErrorInfo {
  const message = String(error?.message || '');
  const lower = message.toLowerCase();
  const status = extractUpstreamStatus(error);
  const code = extractUpstreamCode(error);

  if (status === 429 || /quota|resource_exhausted|too many requests/.test(lower)) {
    return { kind: 'quota', status, code };
  }
  if (
    /api_key_invalid|api key not valid|api_key_service_blocked|consumer_suspended|api key expired/.test(lower)
  ) {
    return { kind: 'key', status, code };
  }
  if (/api_key_http_referrer_blocked/.test(lower) || lower.includes('referer') || lower.includes('referrer')) {
    return { kind: 'referrer', status, code };
  }
  if (/permission_denied|permission denied/.test(lower)) {
    return { kind: 'permission', status, code };
  }
  if (lower.includes('empty_response') || lower.includes('max_tokens')) {
    return { kind: 'empty', status, code };
  }
  if (error?.name === 'AbortError' || /abort|timed out|timeout/.test(lower)) {
    return { kind: 'timeout', status, code };
  }
  if (/safety|blocked/.test(lower)) {
    return { kind: 'blocked', status, code };
  }
  if (lower.includes('thinking')) {
    return { kind: 'thinking', status, code };
  }
  return { kind: 'upstream', status, code };
}

/** Distinct, generic client codes for the anonymous trial route. */
export function trialErrorCode(info: GeminiErrorInfo | null, noKeys: boolean): string {
  if (noKeys) return 'TRIAL_UPSTREAM_CONFIG';
  switch (info?.kind) {
    case 'quota':
      return 'TRIAL_QUOTA';
    case 'empty':
      return 'TRIAL_EMPTY_RESPONSE';
    case 'timeout':
      return 'TRIAL_TIMEOUT';
    case 'key':
    case 'permission':
    case 'referrer':
      return 'TRIAL_UPSTREAM_CONFIG';
    default:
      return 'TRIAL_UNAVAILABLE';
  }
}
