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

/**
 * True when Groq (or our validator) rejected the model's JSON output:
 * Groq's own json_object mode returns HTTP 400 `json_validate_failed`
 * when generation does not produce valid JSON (live 2026-12-29
 * Badminton Service: TRIAL_UNAVAILABLE · JSON_VALIDATE_FAILED ·
 * GEMINI>GROQ, chain stopped), and our lenient validator returns
 * JSON_VALIDATE_FAILED when even repaired output has no core lesson
 * content. Either way another model may well produce usable JSON, so
 * the chain must move to the next candidate within budget instead of
 * giving up to the template plan.
 */
export function isGroqInvalidJson(info: GeminiErrorInfo): boolean {
  const code = info.code || '';
  return (
    code === 'JSON_VALIDATE_FAILED' ||
    code === 'JSON_VALIDATION_FAILED' ||
    code === 'EMPTY_RESPONSE' ||
    info.kind === 'empty'
  );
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

type AnyRecord = Record<string, any>;

function asRecord(value: unknown): AnyRecord | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as AnyRecord)
    : null;
}

function cleanString(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  const rec = asRecord(value);
  if (rec) {
    return (
      cleanString(rec.description) ||
      cleanString(rec.title) ||
      cleanString(rec.name) ||
      cleanString(rec.text)
    );
  }
  return '';
}

/** First non-empty string among alias keys of a record. */
function pickString(rec: AnyRecord | null, keys: string[]): string {
  if (!rec) return '';
  for (const key of keys) {
    const value = cleanString(rec[key]);
    if (value) return value;
  }
  return '';
}

/** Coerce strings / comma lists / arrays of objects into string[]. */
function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => cleanString(item)).filter(Boolean);
  }
  if (typeof value === 'string' && value.trim()) {
    return value
      .split(/\r?\n|;/)
      .map((part) => part.replace(/^[-*•\d.)\s]+/, '').trim())
      .filter(Boolean);
  }
  const rec = asRecord(value);
  if (rec) return Object.values(rec).map((v) => cleanString(v)).filter(Boolean);
  return [];
}

function pickArray(rec: AnyRecord, keys: string[]): string[] {
  for (const key of keys) {
    const arr = toStringArray(rec[key]);
    if (arr.length > 0) return arr;
  }
  return [];
}

/**
 * Lenient JSON extraction/repair for model output. Models (especially
 * smaller Groq candidates) wrap JSON in fences or commentary, add
 * trailing commas, or truncate after the closing brace. Repair steps:
 * strip fences, extract the outermost {...}, drop trailing commas,
 * remove stray control characters. Returns the parsed object or null.
 */
export function parseLessonPlanJsonLenient(text: unknown): AnyRecord | null {
  if (typeof text !== 'string' || !text.trim()) return null;
  let candidate = text.replace(/^\uFEFF/, '').trim();
  // Strip markdown fences wherever they appear.
  candidate = candidate.replace(/```(?:json)?/gi, '').trim();
  const first = candidate.indexOf('{');
  const last = candidate.lastIndexOf('}');
  if (first === -1 || last <= first) return null;
  candidate = candidate.slice(first, last + 1);

  const attempts = [
    candidate,
    // Trailing commas before } or ] (very common model slip).
    candidate.replace(/,\s*([}\]])/g, '$1'),
    // Trailing commas + raw control characters inside the payload.
    candidate
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' '),
  ];
  for (const attempt of attempts) {
    try {
      const parsed = JSON.parse(attempt);
      const rec = asRecord(parsed);
      if (rec) return rec;
    } catch {
      // try the next repair
    }
  }
  return null;
}

/** Normalize a starter/plenary-like section from object or string. */
function normalizeSection(
  raw: unknown,
  defaults: { time: string; title: string; description: string }
): { time: string; title: string; description: string } {
  const rec = asRecord(raw);
  const asText = typeof raw === 'string' ? raw.trim() : '';
  return {
    time: pickString(rec, ['time', 'duration', 'minutes']) || defaults.time,
    title: pickString(rec, ['title', 'name', 'heading']) || defaults.title,
    description:
      pickString(rec, ['description', 'details', 'instructions', 'activity', 'text']) ||
      asText ||
      defaults.description,
  };
}

/** Normalize activities from array / object-map / string shapes. */
function normalizeActivities(raw: unknown): { title: string; description: string; coachingPoints: string[] }[] {
  const fromItem = (item: unknown, idx: number) => {
    const rec = asRecord(item);
    const description =
      pickString(rec, ['description', 'details', 'instructions', 'activity', 'text']) ||
      (typeof item === 'string' ? item.trim() : '');
    if (!description && !pickString(rec, ['title', 'name', 'heading'])) return null;
    const coaching = rec
      ? pickArray(rec, ['coachingPoints', 'coaching_points', 'teachingPoints', 'cues', 'tips', 'keyPoints'])
      : [];
    return {
      title: pickString(rec, ['title', 'name', 'heading']) || `Activity ${idx + 1}`,
      description: description || pickString(rec, ['title', 'name', 'heading']),
      coachingPoints: coaching.length > 0 ? coaching : ['Focus on correct technique and safe spacing'],
    };
  };

  if (Array.isArray(raw)) {
    return raw.map(fromItem).filter(Boolean) as { title: string; description: string; coachingPoints: string[] }[];
  }
  const rec = asRecord(raw);
  if (rec) {
    // mainActivity object: { time, activities: [...] } or a map of drills.
    if (Array.isArray(rec.activities)) return normalizeActivities(rec.activities);
    if (Array.isArray(rec.drills)) return normalizeActivities(rec.drills);
    const values = Object.values(rec).filter(
      (v) => typeof v === 'string' || asRecord(v)
    );
    const mapped = values.map(fromItem).filter(Boolean) as { title: string; description: string; coachingPoints: string[] }[];
    // A single section-like object ({title, description}) is one activity.
    if (mapped.length === 0 && (cleanString(rec.title) || cleanString(rec.description))) {
      const single = fromItem(rec, 0);
      return single ? [single] : [];
    }
    return mapped;
  }
  if (typeof raw === 'string' && raw.trim()) {
    const single = fromItem(raw, 0);
    return single ? [single] : [];
  }
  return [];
}

/**
 * Validate + normalize lesson-plan JSON text, leniently. Real model
 * output (live Badminton Service failure) often uses alternate field
 * names (learningObjectives, warmUp, coolDown, activities at top
 * level), string sections, or omits optional sections entirely — the
 * old strict validator rejected all of that and the teacher got a
 * template plan. Now: repair the JSON, map aliases onto the canonical
 * schema, and fill missing optional sections (safety, vocabulary,
 * SEN, success criteria, homework...) with sensible defaults derived
 * from the topic/objectives/activities that ARE present. The only
 * hard requirement is some core content — objectives text or activity
 * text — so empty/garbage output still fails (and the Groq chain then
 * tries the next model) instead of rendering a hollow "AI plan".
 */
export function validateLessonPlanJson(text: unknown): string | null {
  let parsed = parseLessonPlanJsonLenient(text);
  if (!parsed) return null;

  // Unwrap common wrappers: { lessonPlan: {...} }, { plan: {...} }, ...
  for (const key of ['lessonPlan', 'lesson_plan', 'plan', 'data', 'result', 'output']) {
    const inner = asRecord(parsed[key]);
    if (inner && Object.keys(inner).length > 0) {
      parsed = { ...inner, ...parsed };
      delete parsed[key];
      break;
    }
  }

  const topic =
    pickString(parsed, ['topic', 'title', 'lessonTitle', 'skill']) || 'Physical Education';
  const sport = pickString(parsed, ['sport', 'game']);

  // --- Objectives (object, alternate keys, or array of strings) ---
  const objectivesRaw =
    parsed.objectives ?? parsed.learningObjectives ?? parsed.learning_objectives ??
    parsed.lessonObjectives ?? parsed.goals;
  const objectivesRec = asRecord(objectivesRaw);
  const objectivesList = toStringArray(objectivesRaw);
  const objectives = {
    know:
      pickString(objectivesRec, ['know', 'knowledge', 'willKnow', 'learn', 'cognitive']) ||
      objectivesList[0] || '',
    understand:
      pickString(objectivesRec, ['understand', 'understanding', 'willUnderstand', 'comprehend']) ||
      objectivesList[1] || '',
    beAbleTo:
      pickString(objectivesRec, ['beAbleTo', 'be_able_to', 'skills', 'skill', 'apply', 'willBeAbleTo', 'psychomotor', 'do']) ||
      objectivesList[2] || '',
  };
  const hasObjectives = Boolean(objectives.know || objectives.understand || objectives.beAbleTo);

  // --- Activities (mainActivity, top-level activities, drills...) ---
  const mainRaw =
    parsed.mainActivity ?? parsed.main_activity ?? parsed.mainActivities ??
    parsed.coreActivity ?? parsed.activities ?? parsed.drills ?? parsed.mainPart;
  const activities = normalizeActivities(mainRaw);
  const hasActivities = activities.some((a) => a.description.trim().length > 0);

  // Core-content gate: without objectives or activities there is no plan.
  if (!hasObjectives && !hasActivities) return null;

  const focus = sport ? `${sport} — ${topic}` : topic;
  if (!objectives.know) {
    objectives.know = hasActivities
      ? `Identify the key technique points for ${focus}: ${activities.map((a) => a.title).join(', ')}.`
      : `Identify the key concepts and rules for ${focus}.`;
  }
  if (!objectives.understand) {
    objectives.understand = `Explain why correct technique, spacing and safety matter in ${focus}.`;
  }
  if (!objectives.beAbleTo) {
    objectives.beAbleTo = `Perform the ${topic} skills in structured drills and a small-sided game.`;
  }

  const starter = normalizeSection(
    parsed.starter ?? parsed.warmUp ?? parsed.warmup ?? parsed.warm_up ??
      parsed.introduction ?? parsed.starterActivity,
    {
      time: '8 min',
      title: 'Warm-up & Movement Prep',
      description: `Pulse-raising warm-up and mobility work preparing students for ${focus}.`,
    }
  );
  const plenary = normalizeSection(
    parsed.plenary ?? parsed.coolDown ?? parsed.cooldown ?? parsed.coolingDown ??
      parsed.closure ?? parsed.conclusion ?? parsed.plenaryActivity,
    {
      time: '5 min',
      title: 'Plenary & Cool-down',
      description: `Cool-down stretches and review questions on ${topic}: what worked, what to improve next lesson.`,
    }
  );

  const mainActivities = hasActivities
    ? activities
    : [
        {
          title: `${topic} Skill Practice`,
          description: `Guided practice progressing towards: ${objectives.beAbleTo}`,
          coachingPoints: ['Focus on correct technique and safe spacing'],
        },
      ];
  const mainTime =
    pickString(asRecord(mainRaw), ['time', 'duration']) ||
    pickString(parsed, ['mainActivityTime']) ||
    '25 min';

  // --- Optional sections: keep model's, else derive sensible defaults ---
  const equipment = pickArray(parsed, ['equipment', 'equipmentNeeded', 'equipmentList', 'materials', 'resources']);
  const teachingAids = pickArray(parsed, ['teachingAids', 'teaching_aids', 'aids']);
  const safety = pickArray(parsed, ['safety', 'safetyConsiderations', 'safetyNotes', 'safetyGuidelines', 'riskAssessment']);
  const keyVocabulary = pickArray(parsed, ['keyVocabulary', 'key_vocabulary', 'vocabulary', 'keywords']);

  const scRec = asRecord(parsed.successCriteria ?? parsed.success_criteria ?? parsed.assessmentCriteria);
  const scList = toStringArray(parsed.successCriteria ?? parsed.assessmentCriteria);
  const successCriteria = {
    all: pickString(scRec, ['all', 'everyone', 'basic']) || scList[0] ||
      `Participate safely and attempt the basic ${topic} technique.`,
    most: pickString(scRec, ['most', 'expected']) || scList[1] ||
      objectives.beAbleTo,
    some: pickString(scRec, ['some', 'advanced', 'challenge']) || scList[2] ||
      `Apply ${topic} skills confidently in game situations and support peers.`,
  };

  const senRec = asRecord(parsed.sen ?? parsed.SEN ?? parsed.senSupport ?? parsed.inclusion ?? parsed.send);
  const sen = {
    wave1: pickString(senRec, ['wave1', 'wave_1', 'universal']) ||
      'Clear demonstrations, visual cues and frequent rest/water breaks for all students.',
    wave2: pickString(senRec, ['wave2', 'wave_2', 'targeted']) ||
      'Pair with a supportive peer and adjust distance, target size or equipment for students who need it.',
    wave3: pickString(senRec, ['wave3', 'wave_3', 'individual']) ||
      'Individual target task with 1-to-1 guidance for students with specific needs.',
  };

  const normalized: AnyRecord = {
    ...parsed,
    topic,
    objectives,
    successCriteria,
    sen,
    starter,
    mainActivity: { time: mainTime, activities: mainActivities },
    plenary,
    equipment,
    teachingAids: teachingAids.length > 0 ? teachingAids : ['Whistle', 'Cones / markers'],
    safety: safety.length > 0 ? safety : [
      'Check the playing area is clear of obstacles and the surface is safe',
      'Students warm up properly and take water breaks',
      'Stop play immediately on the whistle',
    ],
    keyVocabulary: keyVocabulary.length > 0 ? keyVocabulary : [topic, 'Technique', 'Teamwork', 'Safety'],
    homework: pickString(parsed, ['homework', 'homeWork', 'assignment']) ||
      `Practise the ${topic} movement pattern for 10 minutes at home and note one thing that improved.`,
    collaboration: pickString(parsed, ['collaboration']) ||
      'Pair and small-group work with peer feedback during drills.',
    differentiation: pickString(parsed, ['differentiation']) ||
      'Adjust distance, target size and challenge level to student confidence.',
    criticalThinking: pickString(parsed, ['criticalThinking', 'critical_thinking']) ||
      `Ask students to analyse which technique choices worked best in ${topic} and why.`,
    warmupDiagramPrompt: pickString(parsed, ['warmupDiagramPrompt']) || 'Warm-up drill grid layout',
    explanationDiagramPrompt: pickString(parsed, ['explanationDiagramPrompt']) || 'Skill drill technical demonstration',
    gameDiagramPrompt: pickString(parsed, ['gameDiagramPrompt']) || 'Small-sided game pitch layout',
  };
  return JSON.stringify(normalized);
}

/** OpenAI-compatible Groq request body from the server-built prompt. */
export function buildGroqLessonPlanRequest(args: {
  model: string;
  systemInstruction: string;
  contents: string;
  maxOutputTokens?: number;
}): Record<string, unknown> {
  const exactKeys = Object.keys(LESSON_PLAN_RESPONSE_SCHEMA.properties);
  const system =
    `${args.systemInstruction}\n\n` +
    'Return ONLY a single JSON object. No markdown, no code fences, no ' +
    'commentary, no wrapper object, no trailing commas. Use EXACTLY ' +
    `these top-level keys (no renamed, extra or missing keys): ${exactKeys.join(', ')}. ` +
    'Nested keys must be exactly: objectives{know,understand,beAbleTo}, ' +
    'successCriteria{all,most,some}, sen{wave1,wave2,wave3}, ' +
    'starter{time,title,description}, ' +
    'mainActivity{time,activities[{title,description,coachingPoints}]}, ' +
    'plenary{time,title,description}. ' +
    'equipment, teachingAids, safety, keyVocabulary and coachingPoints ' +
    'are arrays of strings; every other value is a string. Every field ' +
    'must be present and non-empty, matching this JSON schema:\n' +
    JSON.stringify(LESSON_PLAN_RESPONSE_SCHEMA);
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
      // Groq json_object mode rejects its own generation with
      // 400 json_validate_failed — an invalid-JSON failure, not a
      // generic upstream outage; next model may succeed.
      if (code === 'JSON_VALIDATE_FAILED' || code === 'JSON_VALIDATION_FAILED') {
        return fail({ kind: 'empty', status, code });
      }
      return fail({ kind: 'upstream', status, code });
    }

    const content = body?.choices?.[0]?.message?.content;
    const validated = validateLessonPlanJson(content);
    if (!validated) {
      // Same code Groq itself uses, so diagnostics/support codes read
      // JSON_VALIDATE_FAILED whichever side rejected the output, and
      // the fallback chain tries the next model (isGroqInvalidJson).
      return fail({ kind: 'empty', status, code: 'JSON_VALIDATE_FAILED' });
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
 * (timeoutMs, 25s in production). Model-unavailable errors
 * (404/model_not_found, 400 model_decommissioned) AND invalid-JSON
 * failures (Groq 400 json_validate_failed, or output our lenient
 * validator still cannot use) move to the next candidate — a
 * different model often produces valid JSON where the first did not
 * (live Badminton Service chain stopped on JSON_VALIDATE_FAILED).
 * Quota/key/timeout still stop here, since another model would not
 * fix them and would burn the budget. Each attempt is bounded by
 * the remaining budget; these errors return fast, so fallbacks keep
 * nearly the full window. The result model is always the last model
 * tried, and modelFailures records every failed attempt in order
 * (diagnostics).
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
    if (!isGroqModelUnavailable(last.info) && !isGroqInvalidJson(last.info)) break;
    // Model unavailable/decommissioned or invalid JSON: next candidate.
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
