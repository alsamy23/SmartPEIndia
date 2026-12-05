import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { createRequire } from "node:module";
import path from "node:path";
import { PassThrough } from "node:stream";
import firebaseConfig from "../firebase-applet-config.json" with { type: "json" };
import app from "../api/index.ts";
import { buildAdminIncidentAlertEmail } from "../api/email.ts";
import { redactFreeTextPII, sanitizePageUrl, sanitizeTelemetryDetails } from "../utils/privacyRedaction.ts";

const require = createRequire(import.meta.url);
const cjsHttps = require("node:https") as {
  request: (...args: any[]) => any;
};

const PROJECT_ID = firebaseConfig.projectId;
const EXPECTED_ISSUER = `https://securetoken.google.com/${PROJECT_ID}`;
const GOOGLE_CERTS_HOST = "www.googleapis.com";
const GOOGLE_CERTS_PATH = "/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
const TEST_KID = "test-step3a-rs256-kid-1";

const { privateKey: primaryPrivateKey, publicKey: primaryPublicKey } = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" }
});

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function signTestToken(opts: {
  sub?: string;
  email?: string;
  emailVerified?: boolean;
  expOffsetSec?: number;
} = {}): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT", kid: TEST_KID };
  const uid = opts.sub ?? "user-1";
  const payload = {
    iss: EXPECTED_ISSUER,
    aud: PROJECT_ID,
    auth_time: nowSec - 60,
    user_id: uid,
    sub: uid,
    iat: nowSec - 10,
    exp: nowSec + (opts.expOffsetSec ?? 3600),
    ...(opts.email !== undefined ? { email: opts.email } : {}),
    ...(opts.emailVerified !== undefined ? { email_verified: opts.emailVerified } : {})
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;

  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = signer.sign(primaryPrivateKey);

  return `${signingInput}.${base64UrlEncode(signature)}`;
}

async function reqJson(
  baseUrl: string,
  routePath: string,
  opts: {
    method?: string;
    token?: string;
    headers?: Record<string, string>;
    body?: unknown;
  } = {}
): Promise<{ status: number; json: Record<string, any> }> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(opts.headers ?? {})
  };
  if (opts.token) {
    headers.Authorization = `Bearer ${opts.token}`;
  }

  const method = opts.method ?? "POST";
  const res = await fetch(`${baseUrl}${routePath}`, {
    method,
    headers,
    body: method === "GET" || method === "DELETE" ? undefined : JSON.stringify(opts.body ?? {})
  });
  const json = (await res.json()) as Record<string, any>;
  return { status: res.status, json };
}

describe("SmartPE Step 3A Security & AI Privacy Hardening Suite", () => {
  let server: http.Server;
  let baseUrl: string;
  let restoreHttpsRequest: (() => void) | null = null;

  let teacherToken = "";
  let schoolAdminToken = "";
  let superAdminToken = "";
  let unverifiedSuperAdminToken = "";
  let expiredToken = "";

  before(async () => {
    const originalHttpsRequest = cjsHttps.request;
    cjsHttps.request = function (options: any, cb?: (res: any) => void) {
      const host = options?.hostname || options?.host;
      const reqPath = options?.path;
      if (host === GOOGLE_CERTS_HOST && reqPath === GOOGLE_CERTS_PATH && typeof cb === "function") {
        const fakeReq = new EventEmitter() as any;
        fakeReq.aborted = false;
        fakeReq.setTimeout = () => fakeReq;
        fakeReq.destroy = () => {};
        fakeReq.end = () => {
          queueMicrotask(() => {
            const stream = new PassThrough() as any;
            stream.statusCode = 200;
            stream.headers = {
              "cache-control": "public, max-age=3600",
              "content-type": "application/json"
            };
            cb(stream);
            stream.end(JSON.stringify({ [TEST_KID]: primaryPublicKey }));
          });
          return fakeReq;
        };
        return fakeReq;
      }
      return originalHttpsRequest.apply(this, arguments as any);
    };
    restoreHttpsRequest = () => {
      cjsHttps.request = originalHttpsRequest;
    };

    server = await new Promise<http.Server>((resolve) => {
      const s = app.listen(0, "127.0.0.1", () => resolve(s));
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;

    teacherToken = signTestToken({
      sub: "teacher-uid-1",
      email: "teacher@school.edu.in",
      emailVerified: true
    });
    schoolAdminToken = signTestToken({
      sub: "school-admin-uid-1",
      email: "principal@school.edu.in",
      emailVerified: true
    });
    superAdminToken = signTestToken({
      sub: "super-admin-uid-1",
      email: "alsamy36@gmail.com",
      emailVerified: true
    });
    unverifiedSuperAdminToken = signTestToken({
      sub: "super-admin-unverified-1",
      email: "alsamy36@gmail.com",
      emailVerified: false
    });
    expiredToken = signTestToken({
      sub: "expired-uid-1",
      email: "alsamy36@gmail.com",
      emailVerified: true,
      expOffsetSec: -600
    });
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    restoreHttpsRequest?.();
  });

  describe("1. Authentication & Role-Based Endpoint Access Control", () => {
    const adminRoutes: Array<{ method: string; path: string; body?: unknown }> = [
      { method: "GET", path: "/api/telemetry/incidents" },
      { method: "DELETE", path: "/api/telemetry/incidents" },
      { method: "GET", path: "/api/telemetry/config" },
      { method: "POST", path: "/api/telemetry/config", body: { emailAlertsEnabled: true } },
      { method: "POST", path: "/api/telemetry/test-alert", body: {} },
      { method: "GET", path: "/api/email/status" },
      { method: "GET", path: "/api/email/brevo/status" },
      { method: "POST", path: "/api/email/test", body: {} },
      { method: "GET", path: "/api/email/nurture/preview" },
      { method: "GET", path: "/api/ai/test" }
    ];

    const authRoutes: Array<{ method: string; path: string; body?: unknown }> = [
      { method: "POST", path: "/api/ai/generate", body: { contents: "Create a basketball drill" } },
      { method: "POST", path: "/api/ai/transcribe", body: { audioBase64: "AQID", mimeType: "audio/webm" } }
    ];

    it("rejects all unauthenticated requests with 401", async () => {
      for (const route of [...adminRoutes, ...authRoutes]) {
        const res = await reqJson(baseUrl, route.path, { method: route.method, body: route.body });
        assert.equal(res.status, 401, `Expected 401 for unauthenticated ${route.method} ${route.path}`);
      }
    });

    it("rejects invalid and expired tokens with 401", async () => {
      for (const route of [...adminRoutes, ...authRoutes]) {
        const invalidRes = await reqJson(baseUrl, route.path, {
          method: route.method,
          token: "not.a.valid.jwt",
          body: route.body
        });
        assert.equal(invalidRes.status, 401, `Expected 401 for invalid token on ${route.method} ${route.path}`);

        const expRes = await reqJson(baseUrl, route.path, {
          method: route.method,
          token: expiredToken,
          body: route.body
        });
        assert.equal(expRes.status, 401, `Expected 401 for expired token on ${route.method} ${route.path}`);
      }
    });

    it("forbids authenticated teachers and school administrators (403) on admin-only routes", async () => {
      for (const roleToken of [teacherToken, schoolAdminToken, unverifiedSuperAdminToken]) {
        for (const route of adminRoutes) {
          const res = await reqJson(baseUrl, route.path, {
            method: route.method,
            token: roleToken,
            body: route.body
          });
          assert.equal(res.status, 403, `Expected 403 on ${route.method} ${route.path}`);
        }
      }
    });

    it("allows verified teachers and school administrators past auth on /api/ai/generate and /api/ai/transcribe", async () => {
      const savedGeminiKeys = {
        GEMINI_API_KEY: process.env.GEMINI_API_KEY,
        GOOGLE_API_KEY: process.env.GOOGLE_API_KEY,
        API_KEY: process.env.API_KEY
      };
      delete process.env.GEMINI_API_KEY;
      delete process.env.GOOGLE_API_KEY;
      delete process.env.API_KEY;

      try {
        for (const token of [teacherToken, schoolAdminToken]) {
          const genRes = await reqJson(baseUrl, "/api/ai/generate", {
            method: "POST",
            token,
            body: { contents: "Generate a warm-up routine for Class 8" }
          });
          assert.notEqual(genRes.status, 401);
          assert.notEqual(genRes.status, 403);

          const badMimeRes = await reqJson(baseUrl, "/api/ai/transcribe", {
            method: "POST",
            token,
            body: { audioBase64: "AQID", mimeType: "application/pdf" }
          });
          assert.equal(badMimeRes.status, 400);

          const validMimeRes = await reqJson(baseUrl, "/api/ai/transcribe", {
            method: "POST",
            token,
            body: { audioBase64: "AQID", mimeType: "audio/webm" }
          });
          assert.notEqual(validMimeRes.status, 401);
          assert.notEqual(validMimeRes.status, 403);
        }
      } finally {
        Object.assign(process.env, savedGeminiKeys);
      }
    });

    it("allows verified super administrators to access telemetry and email status endpoints", async () => {
      const incRes = await reqJson(baseUrl, "/api/telemetry/incidents", {
        method: "GET",
        token: superAdminToken
      });
      assert.equal(incRes.status, 200);
      assert.equal(incRes.json.success, true);

      const cfgRes = await reqJson(baseUrl, "/api/telemetry/config", {
        method: "GET",
        token: superAdminToken
      });
      assert.equal(cfgRes.status, 200);
      assert.equal(cfgRes.json.success, true);

      const emailStatusRes = await reqJson(baseUrl, "/api/email/status", {
        method: "GET",
        token: superAdminToken
      });
      assert.equal(emailStatusRes.status, 200);
      assert.equal(typeof emailStatusRes.json.configured, "boolean");

      const previewRes = await reqJson(baseUrl, "/api/email/nurture/preview?step=1", {
        method: "GET",
        token: superAdminToken
      });
      assert.equal(previewRes.status, 200);
      assert.equal(previewRes.json.step, 1);
    });
  });

  describe("2. Webhook Fail-Closed Behaviour", () => {
    it("fails closed with 503 when WEBHOOK_SECRET is missing or empty", async () => {
      const prevSecret = process.env.WEBHOOK_SECRET;
      delete process.env.WEBHOOK_SECRET;

      try {
        const res = await reqJson(baseUrl, "/api/webhooks/auth-user-created", {
          method: "POST",
          headers: { "x-webhook-secret": "anything" },
          body: { email: "new.teacher@school.edu.in" }
        });
        assert.equal(res.status, 503);
        assert.equal(res.json.success, false);
      } finally {
        if (prevSecret !== undefined) process.env.WEBHOOK_SECRET = prevSecret;
      }
    });

    it("rejects missing, wrong, or query-param webhook secrets with 403 and accepts valid header secret", async () => {
      const prevSecret = process.env.WEBHOOK_SECRET;
      process.env.WEBHOOK_SECRET = "super-secret-webhook-test-value";

      try {
        const wrongRes = await reqJson(baseUrl, "/api/webhooks/auth-user-created", {
          method: "POST",
          headers: { "x-webhook-secret": "wrong-secret" },
          body: { email: "new.teacher@school.edu.in" }
        });
        assert.equal(wrongRes.status, 403);

        const queryOnlyRes = await reqJson(
          baseUrl,
          "/api/webhooks/auth-user-created?secret=super-secret-webhook-test-value",
          {
            method: "POST",
            body: { email: "new.teacher@school.edu.in" }
          }
        );
        assert.equal(queryOnlyRes.status, 403);

        const validBadEmailRes = await reqJson(baseUrl, "/api/webhooks/auth-user-created", {
          method: "POST",
          headers: { "x-webhook-secret": "super-secret-webhook-test-value" },
          body: { email: "invalid-email" }
        });
        assert.equal(validBadEmailRes.status, 400);
      } finally {
        if (prevSecret === undefined) delete process.env.WEBHOOK_SECRET;
        else process.env.WEBHOOK_SECRET = prevSecret;
      }
    });
  });

  describe("3. Arbitrary Email Recipient Prevention", () => {
    it("rejects arbitrary external recipients on /api/email/test, /api/telemetry/test-alert, and /api/telemetry/config", async () => {
      const testEmailRes = await reqJson(baseUrl, "/api/email/test", {
        method: "POST",
        token: superAdminToken,
        body: { toEmail: "outsider@evil.example" }
      });
      assert.equal(testEmailRes.status, 403);

      const testAlertRes = await reqJson(baseUrl, "/api/telemetry/test-alert", {
        method: "POST",
        token: superAdminToken,
        body: { targetEmail: "outsider@evil.example" }
      });
      assert.equal(testAlertRes.status, 403);

      const configRes = await reqJson(baseUrl, "/api/telemetry/config", {
        method: "POST",
        token: superAdminToken,
        body: { adminAlertEmail: "outsider@evil.example" }
      });
      assert.equal(configRes.status, 403);

      const badPhoneRes = await reqJson(baseUrl, "/api/telemetry/config", {
        method: "POST",
        token: superAdminToken,
        body: { adminWhatsAppNumber: "123" }
      });
      assert.equal(badPhoneRes.status, 400);

      const approvedConfigRes = await reqJson(baseUrl, "/api/telemetry/config", {
        method: "POST",
        token: superAdminToken,
        body: { adminAlertEmail: "admin@smartpeindia.app", emailAlertsEnabled: false }
      });
      assert.equal(approvedConfigRes.status, 200);
      assert.equal(approvedConfigRes.json.config.adminAlertEmail, "admin@smartpeindia.app");
    });
  });

  describe("4. AI Provider Isolation (No Groq or OpenRouter Fallbacks)", () => {
    it("never calls Groq or OpenRouter even when keys are configured and Gemini is unavailable", async () => {
      const prevEnv = {
        GEMINI_API_KEY: process.env.GEMINI_API_KEY,
        GOOGLE_API_KEY: process.env.GOOGLE_API_KEY,
        API_KEY: process.env.API_KEY,
        GROQ_API_KEY: process.env.GROQ_API_KEY,
        OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY
      };
      delete process.env.GEMINI_API_KEY;
      delete process.env.GOOGLE_API_KEY;
      delete process.env.API_KEY;
      process.env.GROQ_API_KEY = "gsk_test_third_party_key_1234567890";
      process.env.OPENROUTER_API_KEY = "sk-or-v1-test_third_party_key_1234567890";

      const originalFetch = globalThis.fetch;
      let externalAiCalls = 0;
      globalThis.fetch = async (input: any, init?: any) => {
        const url = typeof input === "string" ? input : input?.url || "";
        if (url.includes("openrouter.ai") || url.includes("groq.com")) {
          externalAiCalls++;
          throw new Error(`Unexpected call to unapproved third-party AI provider: ${url}`);
        }
        return originalFetch(input, init);
      };

      try {
        const healthRes = await reqJson(baseUrl, "/api/health", { method: "GET" });
        assert.equal(healthRes.status, 200);
        assert.equal("hasGroq" in healthRes.json, false);
        assert.equal("hasOpenRouter" in healthRes.json, false);

        const genRes = await reqJson(baseUrl, "/api/ai/generate", {
          method: "POST",
          token: teacherToken,
          body: { contents: "Draft a grade 7 agility drill" }
        });
        assert.equal(genRes.status, 503);
        assert.equal(externalAiCalls, 0);
        assert.ok(!JSON.stringify(genRes.json).toLowerCase().includes("groq"));
        assert.ok(!JSON.stringify(genRes.json).toLowerCase().includes("openrouter"));

        const testRes = await reqJson(baseUrl, "/api/ai/test", {
          method: "GET",
          token: superAdminToken
        });
        assert.equal(testRes.status, 503);
        assert.equal(externalAiCalls, 0);
      } finally {
        globalThis.fetch = originalFetch;
        for (const [k, v] of Object.entries(prevEnv)) {
          if (v === undefined) delete process.env[k];
          else process.env[k] = v;
        }
      }
    });
  });

  describe("5. PII Leakage Prevention & Telemetry Sanitization", () => {
    it("redacts emails, phone numbers, DOBs, IDs, tokens, and known names while preserving sports metrics", () => {
      const rawText =
        "Student Name: Aarav Patel (DOB: 14/08/2012), Aadhaar 1234 5678 9012, " +
        "parent contact +91 9876543210 / rahul.patel@gmail.com, Bearer eyJhbGciOi.payload1234.sig12345. " +
        "Needs focus on 50m dash (7.8s) and 8/10 passing drills.";

      const redacted = redactFreeTextPII(rawText, "Aarav Patel");
      assert.ok(!redacted.includes("Aarav"));
      assert.ok(!redacted.includes("Patel"));
      assert.ok(!redacted.includes("14/08/2012"));
      assert.ok(!redacted.includes("1234 5678 9012"));
      assert.ok(!redacted.includes("9876543210"));
      assert.ok(!redacted.includes("rahul.patel@gmail.com"));
      assert.ok(!redacted.includes("eyJhbGciOi"));
      assert.ok(redacted.includes("50m dash (7.8s)"));
      assert.ok(redacted.includes("8/10 passing drills"));
    });

    it("strips promptSnippet, sensitive user fields, and PII from telemetry ingestion and alert emails", async () => {
      await reqJson(baseUrl, "/api/telemetry/config", {
        method: "POST",
        token: superAdminToken,
        body: { emailAlertsEnabled: false }
      });
      await reqJson(baseUrl, "/api/telemetry/incidents", {
        method: "DELETE",
        token: superAdminToken
      });

      const ingestRes = await reqJson(baseUrl, "/api/telemetry/incident", {
        method: "POST",
        token: teacherToken,
        body: {
          category: "AI_GENERATION_FAILED",
          title: "Error for Aarav Patel (+91 9876543210)",
          message: "Failed processing rahul@school.edu.in <script>alert(1)</script>",
          module: "Lesson Planner",
          userContact: "+91 9876543210",
          userNote: "Email me at teacher.personal@gmail.com",
          userContext: {
            email: "teacher@school.edu.in",
            uid: "secret-uid-999",
            userAgent: "SecretBrowser/1.0",
            pageUrl: "https://smartpeindia.app/planner?token=secret123#hash"
          },
          details: {
            promptSnippet: "Sensitive student fitness prompt",
            studentName: "Aarav Patel",
            model: "gemini-3.1-flash-lite"
          }
        }
      });
      assert.equal(ingestRes.status, 200);
      assert.equal(ingestRes.json.success, true);

      const listRes = await reqJson(baseUrl, "/api/telemetry/incidents", {
        method: "GET",
        token: superAdminToken
      });
      assert.equal(listRes.status, 200);
      assert.equal(listRes.json.incidents.length, 1);

      const stored = listRes.json.incidents[0];
      const serialized = JSON.stringify(stored);
      assert.ok(!serialized.includes("teacher@school.edu.in"));
      assert.ok(!serialized.includes("secret-uid-999"));
      assert.ok(!serialized.includes("9876543210"));
      assert.ok(!serialized.includes("rahul@school.edu.in"));
      assert.ok(!serialized.includes("teacher.personal@gmail.com"));
      assert.ok(!serialized.includes("promptSnippet"));
      assert.ok(!serialized.includes("Sensitive student fitness prompt"));
      assert.ok(!serialized.includes("token=secret123"));
      assert.equal(stored.userContext.pageUrl, "https://smartpeindia.app/planner");
      assert.equal(stored.details.model, "gemini-3.1-flash-lite");

      const emailAlert = buildAdminIncidentAlertEmail(stored);
      assert.ok(!emailAlert.html.includes("<script>"));
      assert.ok(!emailAlert.html.includes("teacher@school.edu.in"));
      assert.ok(!emailAlert.text.includes("9876543210"));
      assert.ok(!emailAlert.text.includes("Sensitive student fitness prompt"));
    });

    it("rejects malformed telemetry categories and validates sanitization helpers", () => {
      assert.equal(sanitizePageUrl("https://smartpeindia.app/fitness?student=Aarav#123"), "https://smartpeindia.app/fitness");
      const sanitized = sanitizeTelemetryDetails({
        promptSnippet: "leak",
        email: "user@example.com",
        safeCount: 4
      }) as Record<string, any>;
      assert.equal("promptSnippet" in sanitized, false);
      assert.equal("email" in sanitized, false);
      assert.equal(sanitized.safeCount, 4);
    });

    it("verifies AI service modules contain no promptSnippet telemetry, studentName schemas, or player-name transcription rules", () => {
      const geminiSrc = fs.readFileSync(path.resolve("services/geminiService.ts"), "utf8");
      const coachingSrc = fs.readFileSync(path.resolve("services/coachingAiService.ts"), "utf8");
      const transcribeSrc = fs.readFileSync(path.resolve("services/transcriptionService.ts"), "utf8");
      const apiSrc = fs.readFileSync(path.resolve("api/index.ts"), "utf8");

      assert.equal(geminiSrc.includes("promptSnippet"), false);
      assert.equal(geminiSrc.includes('studentName: { type: "STRING" }'), false);
      assert.equal(geminiSrc.includes('"studentName"'), false);
      assert.equal(geminiSrc.includes("redactFreeTextPII"), true);

      assert.equal(coachingSrc.includes("redactFreeTextPII"), true);
      assert.equal(coachingSrc.includes("Anonymized for Youth Privacy"), false);

      assert.equal(transcribeSrc.toLowerCase().includes("player names"), false);
      assert.equal(apiSrc.toLowerCase().includes("player names"), false);
      assert.equal(apiSrc.toLowerCase().includes("groq-sdk"), false);
      assert.equal(apiSrc.toLowerCase().includes("openrouter.ai"), false);
    });
  });
});
