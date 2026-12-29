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
    return requested?.thinkingLevel || requested?.thinkingBudget !== undefined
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

/** Classify an SDK error without ever exposing prompt/key material. */
export function classifyGeminiError(error: any): GeminiErrorInfo {
  const message = String(error?.message || '');
  const lower = message.toLowerCase();
  const status = typeof error?.status === 'number' ? error.status : undefined;
  const codeMatch = message.match(CODE_PATTERN);
  const code =
    typeof error?.code === 'string' && /^[A-Z_]+$/.test(error.code)
      ? error.code
      : codeMatch?.[1];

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
