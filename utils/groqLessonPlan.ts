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
export const DEFAULT_GROQ_MODEL = 'llama-3.3-70b-versatile';

/** Env GROQ_MODEL override, sanitized; anything odd falls back. */
export function resolveGroqModel(env: Record<string, string | undefined>): string {
  const raw = String(env.GROQ_MODEL || '').trim();
  return /^[A-Za-z0-9][A-Za-z0-9._-]{2,79}$/.test(raw) ? raw : DEFAULT_GROQ_MODEL;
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
  | { ok: true; text: string; model: string; provider: 'groq'; elapsedMs: number }
  | {
      ok: false;
      provider: 'groq';
      model: string;
      info: GeminiErrorInfo;
      elapsedMs: number;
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
