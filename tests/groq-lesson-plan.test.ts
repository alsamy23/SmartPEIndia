import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildGroqLessonPlanRequest,
  callGroqLessonPlan,
  callGroqLessonPlanWithFallback,
  cleanGroqKey,
  groqModelFailureSummary,
  isGroqModelNotFound,
  isGroqModelUnavailable,
  resolveGroqModel,
  resolveGroqModels,
  validateLessonPlanJson,
  DEFAULT_GROQ_MODEL,
  GROQ_CHAT_COMPLETIONS_URL,
  GROQ_FALLBACK_MODELS,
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
    assert.equal(resolveGroqModel({ GROQ_MODEL: "openai/gpt-oss-120b" }), "openai/gpt-oss-120b");
    assert.equal(resolveGroqModel({ GROQ_MODEL: "a/b/c" }), DEFAULT_GROQ_MODEL);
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

describe("Groq model fallback on 404/model_not_found", () => {
  const fallbackArgs = {
    apiKey: baseArgs.apiKey,
    systemInstruction: baseArgs.systemInstruction,
    contents: baseArgs.contents,
    timeoutMs: 25000,
  };
  const modelNotFound = {
    ok: false,
    status: 404,
    json: async () => ({
      error: { code: "model_not_found", message: "model does not exist" },
    }),
  };
  const success = {
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content: JSON.stringify(validPlan) } }],
    }),
  };

  it("orders candidates: env first when set, else list as-is, deduped", () => {
    const expected = [
      "llama-3.1-8b-instant",
      "openai/gpt-oss-120b",
      "openai/gpt-oss-20b",
      "qwen/qwen3-32b",
      "moonshotai/kimi-k2-instruct",
      "llama-3.3-70b-versatile",
    ];
    assert.deepEqual(resolveGroqModels({}), expected);
    assert.deepEqual([...GROQ_FALLBACK_MODELS], expected);
    assert.equal(DEFAULT_GROQ_MODEL, "llama-3.1-8b-instant");
    // Decommissioned candidates are gone.
    for (const gone of ["llama-3.3-70b-specdec", "mixtral-8x7b-32768", "gemma2-9b-it"]) {
      assert.ok(!expected.includes(gone));
    }
    // Env model first; if it is also a candidate it is not repeated.
    assert.equal(resolveGroqModels({ GROQ_MODEL: "custom-model-1" })[0], "custom-model-1");
    assert.equal(resolveGroqModels({ GROQ_MODEL: "openai/gpt-oss-20b" })[0], "openai/gpt-oss-20b");
    const deduped = resolveGroqModels({ GROQ_MODEL: "llama-3.1-8b-instant" });
    assert.equal(deduped[0], "llama-3.1-8b-instant");
    assert.equal(deduped.filter((m) => m === "llama-3.1-8b-instant").length, 1);
    assert.equal(deduped.length, expected.length);
    // Model-unavailable detection: 404, decommissioned, 400+model code.
    assert.equal(isGroqModelUnavailable({ kind: "upstream", status: 404 }), true);
    assert.equal(isGroqModelUnavailable({ kind: "upstream", code: "MODEL_NOT_FOUND" }), true);
    assert.equal(
      isGroqModelUnavailable({ kind: "upstream", status: 400, code: "MODEL_DECOMMISSIONED" }),
      true
    );
    assert.equal(
      isGroqModelUnavailable({ kind: "upstream", status: 400, code: "INVALID_MODEL" }),
      true
    );
    assert.equal(isGroqModelNotFound({ kind: "upstream", status: 400, code: "MODEL_DECOMMISSIONED" }), true);
    // Not model-unavailable: quota/key/timeout/generic 400.
    assert.equal(isGroqModelUnavailable({ kind: "quota", status: 429 }), false);
    assert.equal(isGroqModelUnavailable({ kind: "key", status: 401 }), false);
    assert.equal(isGroqModelUnavailable({ kind: "timeout", code: "PIPELINE_TIMEOUT" }), false);
    assert.equal(
      isGroqModelUnavailable({ kind: "upstream", status: 400, code: "INVALID_ARGUMENT" }),
      false
    );
  });

  it("404 on 8b-instant falls through to gpt-oss-120b and succeeds", async () => {
    const tried: string[] = [];
    const fetchImpl = async (_url: string, init: any) => {
      const model = JSON.parse(init.body).model;
      tried.push(model);
      return model === DEFAULT_GROQ_MODEL ? modelNotFound : success;
    };
    const result = await callGroqLessonPlanWithFallback({
      ...fallbackArgs,
      models: resolveGroqModels({}),
      fetchImpl,
    });
    assert.deepEqual(tried, ["llama-3.1-8b-instant", "openai/gpt-oss-120b"]);
    assert.equal(result.ok, true);
    assert.equal(result.model, "openai/gpt-oss-120b");
    assert.equal(result.attempts, 2);
    assert.deepEqual(groqModelFailureSummary(result.modelFailures), [
      "llama-3.1-8b-instant:MODEL_NOT_FOUND",
    ]);
    if (result.ok) assert.equal(JSON.parse(result.text).starter.title, "Warm-up");
  });

  it("walks the whole candidate list; diagnostics model is last tried", async () => {
    const tried: string[] = [];
    const fetchImpl = async (_url: string, init: any) => {
      tried.push(JSON.parse(init.body).model);
      return modelNotFound;
    };
    const result = await callGroqLessonPlanWithFallback({
      ...fallbackArgs,
      models: resolveGroqModels({}),
      fetchImpl,
    });
    assert.deepEqual(tried, resolveGroqModels({}));
    assert.equal(result.ok, false);
    assert.equal(result.model, "llama-3.3-70b-versatile");
    assert.equal(result.attempts, 6);
    assert.deepEqual(
      groqModelFailureSummary(result.modelFailures),
      resolveGroqModels({}).map((m) => `${m}:MODEL_NOT_FOUND`)
    );
    if (!result.ok) {
      assert.equal(result.info.status, 404);
      assert.equal(result.info.code, "MODEL_NOT_FOUND");
    }
  });

  it("400 MODEL_DECOMMISSIONED falls through to next candidate (live chain)", async () => {
    // Live 2026-12-29: chain stopped at specdec 400 decommissioned.
    const decommissioned = {
      ok: false,
      status: 400,
      json: async () => ({
        error: { code: "model_decommissioned", message: "model decommissioned, secret detail" },
      }),
    };
    const tried: string[] = [];
    const result = await callGroqLessonPlanWithFallback({
      ...fallbackArgs,
      models: resolveGroqModels({}),
      fetchImpl: async (_url: string, init: any) => {
        const model = JSON.parse(init.body).model;
        tried.push(model);
        if (model === "llama-3.1-8b-instant") return modelNotFound;
        if (model === "openai/gpt-oss-120b") return decommissioned;
        return success;
      },
    });
    assert.deepEqual(tried, [
      "llama-3.1-8b-instant",
      "openai/gpt-oss-120b",
      "openai/gpt-oss-20b",
    ]);
    assert.equal(result.ok, true);
    assert.equal(result.model, "openai/gpt-oss-20b");
    assert.deepEqual(groqModelFailureSummary(result.modelFailures), [
      "llama-3.1-8b-instant:MODEL_NOT_FOUND",
      "openai/gpt-oss-120b:MODEL_DECOMMISSIONED",
    ]);
    assert.ok(!JSON.stringify(result).includes("secret detail"));
  });

  it("does not fall back on quota/key errors", async () => {
    for (const status of [429, 401]) {
      let calls = 0;
      const result = await callGroqLessonPlanWithFallback({
        ...fallbackArgs,
        models: resolveGroqModels({}),
        fetchImpl: async () => {
          calls += 1;
          return { ok: false, status, json: async () => ({ error: { code: "x" } }) };
        },
      });
      assert.equal(calls, 1);
      assert.equal(result.ok, false);
      assert.equal(result.model, DEFAULT_GROQ_MODEL);
      assert.equal(result.attempts, 1);
    }
  });

  it("shares one budget: slow 404s cannot exceed total timeout", async () => {
    const started = Date.now();
    const result = await callGroqLessonPlanWithFallback({
      ...fallbackArgs,
      timeoutMs: 2200,
      models: resolveGroqModels({}),
      fetchImpl: async () => {
        await new Promise((r) => setTimeout(r, 500));
        return modelNotFound;
      },
    });
    assert.equal(result.ok, false);
    assert.ok(result.attempts >= 2 && result.attempts < 6, `attempts=${result.attempts}`);
    assert.ok(Date.now() - started < 2500, "bounded by shared budget + slack");
  });
});

describe("provider diagnostics + support code", () => {
  it("diagnostics carry allowlisted providersTried/provider/model", () => {
    const diag = trialDiagnostics({
      info: { kind: "timeout", code: "PIPELINE_TIMEOUT" },
      model: "openai/gpt-oss-120b",
      modelFailures: [
        "llama-3.1-8b-instant:MODEL_NOT_FOUND",
        "openai/gpt-oss-120b:MODEL_DECOMMISSIONED",
        "evil; rm -rf:MODEL_NOT_FOUND",
        "llama-3.1-8b-instant:lowercase",
        "no-colon-entry",
      ],
      keysConfigured: 1,
      noKeys: false,
      attempts: 2,
      elapsedMs: 45123,
      providersTried: ["gemini", "groq", "evil"],
      provider: "groq",
    });
    assert.deepEqual(diag.providersTried, ["gemini", "groq"]);
    assert.equal(diag.provider, "groq");
    assert.equal(diag.model, "openai/gpt-oss-120b");
    assert.deepEqual(diag.modelFailures, [
      "llama-3.1-8b-instant:MODEL_NOT_FOUND",
      "openai/gpt-oss-120b:MODEL_DECOMMISSIONED",
    ]);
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
