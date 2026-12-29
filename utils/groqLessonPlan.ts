/**
 * Groq lesson-plan fallback provider (server-side only).
 *
 * Reliability design (2026-12-29 Tennis Volley TRIAL_TIMEOUT,
 * attempts=2, elapsedMs=51700): Gemini generation time is highly
 * variable (9s success, 37s success, >45s timeout). Giving Gemini a
 * second model burned the whole 60s function budget. Lesson plans now
 * try Gemini hydrogen ONCE with a 20s cap, then Groq (fast Llama
 * inference) with a 25s cap — worst case ~45s + overhead, inside the
 * 52s deadline. Same server-built prompt/schema instructions; the
 * response must parse as JSON with the required lesson-plan fields
 * before it counts as success. No key material ever leaves the server.
 */
import { LESSON_PLAN_RESPONSE_SCHEMA } from './lessonPlanTrial.js';
import type { GeminiErrorInfo } from './aiPipeline.js';
import { sanitizeUpstreamCode } from './aiPipeline.js';

export const GROQ_CHAT_COMPLETIONS_URL =
  'https://api.groq.com/openai/v1/chat/completions';
export const DEFAULT_GROQ_MODEL = 'llama-3.1-8b-instant';

/**
 * Model candidates, tried in this order when a model is unavailable
 * to the account, within the shared Groq budget. Live history:
 * 2026-12-29 llama-3.3-70b-versatile returned 404 MODEL_NOT_FOUND
 * with a valid key, and llama-3.3-70b-specdec then returned 400
 * MODEL_DECOMMISSIONED and stopped the chain (attempts=4,
 * elapsed 20.2s). specdec/mixtral/gemma2 are removed as likely
 * decommissioned; versatile is kept last as a final fallback.
 */
export const GROQ_FALLBACK_MODELS = [
  'llama-3.1-8b-instant',
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'qwen/qwen3-32b',
  'moonshotai/kimi-k2-instruct',
  'llama-3.3-70b-versatile',
] as const;

/** Groq model names may be namespaced (openai/gpt-oss-120b). */
export function isValidGroqModelName(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[A-Za-z0-9][A-Za-z0-9._-]*(\/[A-Za-z0-9][A-Za-z0-9._-]*)?$/.test(value) &&
    value.length >= 3 &&
    value.length <= 80
  );
}

/** Env GROQ_MODEL override, sanitized; anything odd falls back. */
export function resolveGroqModel(env: Record<string, string | undefined>): string {
  const raw = String(env.GROQ_MODEL || '').trim();
  return isValidGroqModelName(raw) ? raw : DEFAULT_GROQ_MODEL;
}

/**
 * Ordered Groq model candidates: a valid env GROQ_MODEL first when
 * set, then the candidate list above, de-duplicated. With no env
 * override the list order is used as-is (8b-instant first,
 * versatile last — NOT promoted to the front).
 */
export function resolveGroqModels(env: Record<string, string | undefined>): string[] {
  const raw = String(env.GROQ_MODEL || '').trim();
  const envModel = isValidGroqModelName(raw) ? [raw] : [];
  return [...new Set([...envModel, ...GROQ_FALLBACK_MODELS])];
}

/**
 * True when Groq says the model itself is unavailable, so the next
 * candidate is worth trying: 404 / MODEL_NOT_FOUND, and also 400
 * with a model code (live: MODEL_DECOMMISSIONED) — a decommissioned
 * model must not stop the chain. Quota/key/timeout/empty errors are
 * NOT model-unavailable; another model would not fix them.
 */
export function isGroqModelUnavailable(info: GeminiErrorInfo): boolean {
  if (info.status === 404) return true;
  const code = info.code || '';
  if (code === 'MODEL_NOT_FOUND' || code === 'MODEL_DECOMMISSIONED') return true;
  return info.status === 400 && code.includes('MODEL');
}

/** Back-compat alias (older name for the same check). */
export function isGroqModelNotFound(info: GeminiErrorInfo): boolean {
  return isGroqModelUnavailable(info);
}

/** One failed Groq model attempt, sanitized for diagnostics. */
export interface GroqModelFailure {
  model: string;
  kind: GeminiErrorInfo['kind'];
  status?: number;
  code?: string;
}

/**
 * Per-model failure summary for diagnostics, e.g.
 * ["llama-3.1-8b-instant:MODEL_NOT_FOUND",
 *  "openai/gpt-oss-120b:EMPTY_RESPONSE"].
 * Only validated model names + enum-like codes pass; anything else
 * degrades to the error kind. No raw provider text ever included.
 */
export function groqModelFailureSummary(
  failures: GroqModelFailure[] | undefined
): string[] {
  if (!Array.isArray(failures)) return [];
  const out: string[] = [];
  for (const f of failures.slice(0, 10)) {
    if (!isValidGroqModelName(f?.model)) continue;
    const code =
      sanitizeUpstreamCode(f.code) ||
      (typeof f.status === 'number' ? `HTTP_${f.status}` : undefined) ||
      sanitizeUpstreamCode(String(f.kind || '').toUpperCase());
    if (code) out.push(`${f.model}:${code}`);
  }
  return out;
}

/** Clean a Groq key from env (whitespace/quotes from copy-paste). */
export function cleanGroqKey(value: unknown): string {
  if (typeof value !== 'string') return '';
  const clean = value.replace(/\s+/g, '').replace(/^["']+|["']+$/g, '');
  return clean.length >= 20 && clean.length <= 300 ? clean : '';
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Validate lesson-plan JSON text: must parse and carry the core fields
 * the planner renders. Returns normalized JSON text (missing optional
 * arrays/diagram prompts filled) or null when invalid/incomplete, so a
 * malformed provider response is a failure, never a broken "AI plan".
 */
export function validateLessonPlanJson(text: unknown): string | null {
  if (typeof text !== 'string' || !text.trim()) return null;
  let parsed: any;
  try {
    parsed = JSON.parse(
      text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
    );
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;

  const objectives = parsed.objectives;
  if (
    !objectives ||
    !isNonEmptyString(objectives.know) ||
    !isNonEmptyString(objectives.understand) ||
    !isNonEmptyString(objectives.beAbleTo)
  ) {
    return null;
  }
  if (!isNonEmptyString(parsed.starter?.title) || !isNonEmptyString(parsed.starter?.description)) {
    return null;
  }
  const activities = parsed.mainActivity?.activities;
  if (
    !Array.isArray(activities) ||
    activities.length === 0 ||
    activities.some(
      (a: any) => !isNonEmptyString(a?.title) || !isNonEmptyString(a?.description)
    )
  ) {
    return null;
  }
  if (!isNonEmptyString(parsed.plenary?.title) || !isNonEmptyString(parsed.plenary?.description)) {
    return null;
  }

  // Fill optional fields the UI expects so a core-complete plan renders
  // fully; never invent core content.
  for (const key of ['equipment', 'teachingAids', 'safety', 'keyVocabulary'] as const) {
    if (!Array.isArray(parsed[key])) parsed[key] = [];
  }
  if (!isNonEmptyString(parsed.warmupDiagramPrompt)) {
    parsed.warmupDiagramPrompt = 'Warm-up drill grid layout';
  }
  if (!isNonEmptyString(parsed.explanationDiagramPrompt)) {
    parsed.explanationDiagramPrompt = 'Skill drill technical demonstration';
  }
  if (!isNonEmptyString(parsed.gameDiagramPrompt)) {
    parsed.gameDiagramPrompt = 'Small-sided game pitch layout';
  }
  return JSON.stringify(parsed);
}

/** OpenAI-compatible Groq request body from the server-built prompt. */
export function buildGroqLessonPlanRequest(args: {
  model: string;
  systemInstruction: string;
  contents: string;
  maxOutputTokens?: number;
}): Record<string, unknown> {
  const system =
    `${args.systemInstruction}\n\n` +
    'Return ONLY a single JSON object (no markdown, no commentary) matching ' +
    'this JSON schema exactly. Every required field must be present and ' +
    `non-empty:\n${JSON.stringify(LESSON_PLAN_RESPONSE_SCHEMA)}`;
  return {
    model: args.model,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: args.contents },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.4,
    max_tokens: args.maxOutputTokens ?? 6144,
  };
}

export type GroqLessonPlanResult =
  | {
      ok: true;
      text: string;
      model: string;
      provider: 'groq';
      elapsedMs: number;
      /** Models attempted (1 for a single call, more after fallbacks). */
      attempts: number;
      /** Earlier model-unavailable failures before this success. */
      modelFailures: GroqModelFailure[];
    }
  | {
      ok: false;
      provider: 'groq';
      /** Last model tried (for diagnostics). */
      model: string;
      info: GeminiErrorInfo;
      elapsedMs: number;
      attempts: number;
      /** Every failed model attempt, in order (diagnostics). */
      modelFailures: GroqModelFailure[];
    };

type FetchImpl = (url: string, init: Record<string, any>) => Promise<any>;

/**
 * One Groq attempt with a hard abort cap. fetchImpl is injectable for
 * tests. Errors are classified to the shared kind/status/code shape;
 * raw provider bodies/messages are never propagated.
 */
export async function callGroqLessonPlan(args: {
  apiKey: string;
  model: string;
  systemInstruction: string;
  contents: string;
  timeoutMs: number;
  maxOutputTokens?: number;
  fetchImpl?: FetchImpl;
}): Promise<GroqLessonPlanResult> {
  const startedAt = Date.now();
  const elapsed = () => Date.now() - startedAt;
  const fail = (info: GeminiErrorInfo): GroqLessonPlanResult => ({
    ok: false,
    provider: 'groq',
    model: args.model,
    info,
    elapsedMs: elapsed(),
    attempts: 1,
    modelFailures: [
      { model: args.model, kind: info.kind, status: info.status, code: info.code },
    ],
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(1000, args.timeoutMs));
  try {
    const doFetch = args.fetchImpl ?? (globalThis.fetch as FetchImpl);
    const response = await doFetch(GROQ_CHAT_COMPLETIONS_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${args.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(
        buildGroqLessonPlanRequest({
          model: args.model,
          systemInstruction: args.systemInstruction,
          contents: args.contents,
          maxOutputTokens: args.maxOutputTokens,
        })
      ),
      signal: controller.signal,
    });

    const status = typeof response?.status === 'number' ? response.status : undefined;
    let body: any = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }

    if (!response?.ok) {
      const rawCode =
        body?.error?.code || body?.error?.type || body?.code || undefined;
      const code =
        sanitizeUpstreamCode(
          typeof rawCode === 'string' ? rawCode.toUpperCase().replace(/[^A-Z_]/g, '_') : undefined
        ) || undefined;
      if (status === 429) return fail({ kind: 'quota', status, code });
      if (status === 401 || status === 403) return fail({ kind: 'key', status, code });
      return fail({ kind: 'upstream', status, code });
    }

    const content = body?.choices?.[0]?.message?.content;
    const validated = validateLessonPlanJson(content);
    if (!validated) {
      return fail({ kind: 'empty', status, code: 'EMPTY_RESPONSE' });
    }
    return {
      ok: true,
      text: validated,
      model: args.model,
      provider: 'groq',
      elapsedMs: elapsed(),
      attempts: 1,
      modelFailures: [],
    };
  } catch (error: any) {
    if (controller.signal.aborted || error?.name === 'AbortError') {
      return fail({ kind: 'timeout', code: 'PIPELINE_TIMEOUT' });
    }
    return fail({ kind: 'upstream' });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Groq attempt across model candidates within ONE shared budget
 * (timeoutMs, 25s in production). Only model-unavailable errors
 * (404/model_not_found, 400 model_decommissioned) move to the next
 * candidate — quota/key/timeout/invalid-JSON stop here, since
 * another model would not fix them and would burn the budget.
 * Each attempt is bounded by the remaining budget; model errors
 * return fast, so fallbacks keep nearly the full window. The
 * result model is always the last model tried, and modelFailures
 * records every failed attempt in order (diagnostics).
 */
export async function callGroqLessonPlanWithFallback(args: {
  apiKey: string;
  models: string[];
  systemInstruction: string;
  contents: string;
  /** Total Groq budget across all model attempts. */
  timeoutMs: number;
  maxOutputTokens?: number;
  fetchImpl?: FetchImpl;
}): Promise<GroqLessonPlanResult> {
  const startedAt = Date.now();
  const models = [...new Set(args.models.filter((m) => typeof m === 'string' && m.trim()))];
  let last: GroqLessonPlanResult | null = null;
  let attempts = 0;
  const modelFailures: GroqModelFailure[] = [];

  for (const model of models) {
    const remainingMs = args.timeoutMs - (Date.now() - startedAt);
    if (attempts > 0 && remainingMs < 1000) break;
    attempts += 1;
    last = await callGroqLessonPlan({
      apiKey: args.apiKey,
      model,
      systemInstruction: args.systemInstruction,
      contents: args.contents,
      timeoutMs: Math.max(1000, remainingMs),
      maxOutputTokens: args.maxOutputTokens,
      fetchImpl: args.fetchImpl,
    });
    if (last.ok) {
      return { ...last, elapsedMs: Date.now() - startedAt, attempts, modelFailures };
    }
    modelFailures.push(...last.modelFailures);
    if (!isGroqModelUnavailable(last.info)) break;
    // Model unavailable/decommissioned: try the next candidate.
  }

  if (!last) {
    return {
      ok: false,
      provider: 'groq',
      model: DEFAULT_GROQ_MODEL,
      info: { kind: 'upstream', code: 'MODEL_NOT_FOUND' },
      elapsedMs: Date.now() - startedAt,
      attempts: 0,
      modelFailures,
    };
  }
  return { ...last, elapsedMs: Date.now() - startedAt, attempts, modelFailures };
}
