import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildGroqLessonPlanRequest,
  callGroqLessonPlan,
  cleanGroqKey,
  resolveGroqModel,
  validateLessonPlanJson,
  DEFAULT_GROQ_MODEL,
  GROQ_CHAT_COMPLETIONS_URL,
} from "../utils/groqLessonPlan.ts";
import { trialDiagnostics } from "../utils/aiPipeline.ts";
import { buildLessonPlanSupportCode } from "../utils/lessonPlanSource.ts";

const validPlan = {
  objectives: { know: "k", understand: "u", beAbleTo: "b" },
  starter: { time: "7 min", title: "Warm-up", description: "Jog and stretch." },
  mainActivity: {
    time: "25 min",
    activities: [
      { title: "Drill 1", description: "Volley in pairs.", coachingPoints: ["Firm wrist"] },
    ],
  },
  plenary: { time: "5 min", title: "Cool-down", description: "Stretch and reflect." },
};

const baseArgs = {
  apiKey: "gsk_testkey_testkey_testkey",
  model: DEFAULT_GROQ_MODEL,
  systemInstruction: "You are a PE curriculum designer. Be concise.",
  contents: "Detailed PE Lesson Plan. Board: CBSE, Grade: 11, Sport: Tennis, Topic: Volley.",
  timeoutMs: 25000,
};

describe("validateLessonPlanJson", () => {
  it("accepts a core-complete plan and fills optional fields", () => {
    const out = validateLessonPlanJson(JSON.stringify(validPlan));
    assert.ok(out);
    const parsed = JSON.parse(out!);
    assert.equal(parsed.objectives.know, "k");
    assert.deepEqual(parsed.equipment, []);
    assert.ok(parsed.warmupDiagramPrompt);
    assert.ok(parsed.explanationDiagramPrompt);
  });

  it("accepts fenced JSON", () => {
    assert.ok(validateLessonPlanJson("```json\n" + JSON.stringify(validPlan) + "\n```"));
  });

  it("rejects non-JSON, missing core fields, and empty activities", () => {
    assert.equal(validateLessonPlanJson("not json"), null);
    assert.equal(validateLessonPlanJson(""), null);
    assert.equal(validateLessonPlanJson(null), null);
    const noObjectives = { ...validPlan, objectives: { know: "k" } };
    assert.equal(validateLessonPlanJson(JSON.stringify(noObjectives)), null);
    const noActivities = { ...validPlan, mainActivity: { time: "25 min", activities: [] } };
    assert.equal(validateLessonPlanJson(JSON.stringify(noActivities)), null);
    const blankStarter = { ...validPlan, starter: { title: "", description: "x" } };
    assert.equal(validateLessonPlanJson(JSON.stringify(blankStarter)), null);
  });
});

describe("Groq request building / env", () => {
  it("builds OpenAI-compatible json_object request with schema instructions", () => {
    const body: any = buildGroqLessonPlanRequest(baseArgs);
    assert.equal(body.model, DEFAULT_GROQ_MODEL);
    assert.deepEqual(body.response_format, { type: "json_object" });
    assert.equal(body.messages[0].role, "system");
    assert.match(body.messages[0].content, /ONLY a single JSON object/);
    assert.match(body.messages[0].content, /mainActivity/);
    assert.equal(body.messages[1].content, baseArgs.contents);
    assert.ok(!JSON.stringify(body).includes(baseArgs.apiKey));
  });

  it("resolves model from env with sanitization and default", () => {
    assert.equal(resolveGroqModel({}), DEFAULT_GROQ_MODEL);
    assert.equal(resolveGroqModel({ GROQ_MODEL: "llama-3.1-8b-instant" }), "llama-3.1-8b-instant");
    assert.equal(resolveGroqModel({ GROQ_MODEL: "bad model; rm -rf" }), DEFAULT_GROQ_MODEL);
    assert.equal(cleanGroqKey('  "gsk_abcabcabcabcabcabc" '), "gsk_abcabcabcabcabcabc");
    assert.equal(cleanGroqKey("short"), "");
    assert.equal(cleanGroqKey(undefined), "");
  });
});

describe("callGroqLessonPlan (mock fetch)", () => {
  it("succeeds on valid JSON and sends bearer auth to Groq endpoint", async () => {
    let seenUrl = "";
    let seenInit: any = null;
    const fetchImpl = async (url: string, init: any) => {
      seenUrl = url;
      seenInit = init;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [{ message: { content: JSON.stringify(validPlan) } }],
        }),
      };
    };
    const result = await callGroqLessonPlan({ ...baseArgs, fetchImpl });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.provider, "groq");
      assert.equal(JSON.parse(result.text).starter.title, "Warm-up");
    }
    assert.equal(seenUrl, GROQ_CHAT_COMPLETIONS_URL);
    assert.equal(seenInit.headers.Authorization, `Bearer ${baseArgs.apiKey}`);
    assert.equal(JSON.parse(seenInit.body).response_format.type, "json_object");
  });

  it("invalid JSON from Groq is a failure, not a broken AI plan", async () => {
    const fetchImpl = async () => ({
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: "{\"hello\":1}" } }] }),
    });
    const result = await callGroqLessonPlan({ ...baseArgs, fetchImpl });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.info.kind, "empty");
  });

  it("classifies 429 quota and 401 key without leaking body", async () => {
    const quota = await callGroqLessonPlan({
      ...baseArgs,
      fetchImpl: async () => ({
        ok: false,
        status: 429,
        json: async () => ({ error: { code: "rate_limit_exceeded", message: "secret detail" } }),
      }),
    });
    assert.equal(quota.ok, false);
    if (!quota.ok) {
      assert.equal(quota.info.kind, "quota");
      assert.equal(quota.info.status, 429);
      assert.ok(!JSON.stringify(quota).includes("secret detail"));
    }
    const key = await callGroqLessonPlan({
      ...baseArgs,
      fetchImpl: async () => ({
        ok: false,
        status: 401,
        json: async () => ({ error: { code: "invalid_api_key" } }),
      }),
    });
    assert.equal(key.ok, false);
    if (!key.ok) assert.equal(key.info.kind, "key");
  });

  it("aborts at the timeout cap and classifies as timeout", async () => {
    const fetchImpl = (_url: string, init: any) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener("abort", () =>
          reject(Object.assign(new Error("aborted"), { name: "AbortError" }))
        );
      });
    const result = await callGroqLessonPlan({ ...baseArgs, timeoutMs: 1000, fetchImpl });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.info.kind, "timeout");
  });
});

describe("provider diagnostics + support code", () => {
  it("diagnostics carry allowlisted providersTried/provider/model", () => {
    const diag = trialDiagnostics({
      info: { kind: "timeout", code: "PIPELINE_TIMEOUT" },
      model: "llama-3.3-70b-versatile",
      keysConfigured: 1,
      noKeys: false,
      attempts: 2,
      elapsedMs: 45123,
      providersTried: ["gemini", "groq", "evil"],
      provider: "groq",
    });
    assert.deepEqual(diag.providersTried, ["gemini", "groq"]);
    assert.equal(diag.provider, "groq");
    assert.equal(diag.model, "llama-3.3-70b-versatile");
  });

  it("support code shows GEMINI>GROQ when fallback ran", () => {
    const code = buildLessonPlanSupportCode({
      code: "TRIAL_TIMEOUT",
      status: 503,
      diagnostics: { upstreamKind: "timeout", providersTried: ["gemini", "groq"] },
    });
    assert.match(code || "", /GEMINI>GROQ/);
    const geminiOnly = buildLessonPlanSupportCode({
      code: "TRIAL_TIMEOUT",
      diagnostics: { providersTried: ["gemini"] },
    });
    assert.match(geminiOnly || "", /GEMINI/);
    assert.ok(!(geminiOnly || "").includes("GROQ"));
  });
});
