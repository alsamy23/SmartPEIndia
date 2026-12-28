import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { createRequire } from "node:module";
import path from "node:path";
import { PassThrough } from "node:stream";
import express from "express";
import firebaseConfig from "../firebase-applet-config.json" with { type: "json" };
import app, {
  MAX_ANNOUNCEMENT_RECIPIENTS,
  MAX_RATE_LIMIT_BUCKETS,
  MAX_RECENT_ALERT_ENTRIES,
  checkRateLimit,
  getClientIp,
  rateLimits,
  recentAlertTimestamps,
  sanitizeGenerateConfig,
  shouldThrottleAlert,
  workspaceInviteVerifier
} from "../api/index.ts";
import {
  buildAdminIncidentAlertEmail,
  buildBillingInvoiceRequestEmail,
  buildCorporateFeatureEmail,
  buildCorporateWelcomeEmail,
  buildTeacherInviteEmail,
  dispatchEmail,
  escapeHtml,
  getNurtureEmailTemplate,
  isSafeHttpsUrl,
  isValidEmailAddress,
  sanitizeEmailSubject
} from "../api/email.ts";
import { generateWelcomeEmailHtml } from "../services/emailService.ts";
import {
  evaluateFitnessTests,
  evaluateKheloIndiaScores,
  generateAIToolContent,
  generateLessonDiagram,
  generateWeeklyAcademicPlan
} from "../services/geminiService.ts";
import { generatePhysicalDevelopmentInsights } from "../services/physicalDevelopmentAiService.ts";
import { voiceAgentService } from "../services/voiceAgentService.ts";
import { redactPromptContents, sanitizePromptParams } from "../utils/privacyRedaction.ts";

const require = createRequire(import.meta.url);
const cjsHttps = require("node:https") as {
  request: (...args: any[]) => any;
};

const PROJECT_ID = firebaseConfig.projectId;
const EXPECTED_ISSUER = `https://securetoken.google.com/${PROJECT_ID}`;
const GOOGLE_CERTS_HOST = "www.googleapis.com";
const GOOGLE_CERTS_PATH = "/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
const TEST_KID = "test-step3a1-rs256-kid-1";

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
): Promise<{ status: number; headers: Headers; json: Record<string, any> }> {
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
  return { status: res.status, headers: res.headers, json };
}

describe("SmartPE Step 3A.1 Targeted Security & AI Privacy Suite", () => {
  let server: http.Server;
  let baseUrl: string;
  let restoreHttpsRequest: (() => void) | null = null;
  const originalVerify = workspaceInviteVerifier.verify;

  let teacherToken = "";
  let unverifiedTeacherToken = "";
  let schoolAdminToken = "";
  let academyCoachToken = "";
  let superAdminToken = "";
  let unverifiedSuperAdminToken = "";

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

    teacherToken = signTestToken({
      sub: "teacher-uid-3a1",
      email: "teacher@school.edu.in",
      emailVerified: true
    });
    unverifiedTeacherToken = signTestToken({
      sub: "unverified-teacher-3a1",
      email: "unverified@school.edu.in",
      emailVerified: false
    });
    schoolAdminToken = signTestToken({
      sub: "school-admin-uid-3a1",
      email: "principal@school.edu.in",
      emailVerified: true
    });
    academyCoachToken = signTestToken({
      sub: "academy-coach-uid-3a1",
      email: "headcoach@academy.edu.in",
      emailVerified: true
    });
    superAdminToken = signTestToken({
      sub: "super-admin-uid-3a1",
      email: "admin@smartpeindia.app",
      emailVerified: true
    });
    unverifiedSuperAdminToken = signTestToken({
      sub: "unverified-super-admin-3a1",
      email: "admin@smartpeindia.app",
      emailVerified: false
    });

    await new Promise<void>((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  beforeEach(() => {
    rateLimits.clear();
    recentAlertTimestamps.clear();
    workspaceInviteVerifier.verify = originalVerify;
  });

  after(async () => {
    workspaceInviteVerifier.verify = originalVerify;
    restoreHttpsRequest?.();
    await new Promise<void>((resolve) => {
      if (server) server.close(() => resolve());
      else resolve();
    });
  });

  describe("1. Priority 1 — Sibling Email Relay Prevention & Workspace Verification", () => {
    it("rejects arbitrary external relay by teachers on /api/email/welcome, /api/email/invite, /api/email/nurture/trigger, and /api/email/nurture/evaluate", async () => {
      const welcomeRes = await reqJson(baseUrl, "/api/email/welcome", {
        token: teacherToken,
        body: { toEmail: "outsider@evil.example", recipientName: "Target" }
      });
      assert.equal(welcomeRes.status, 403);

      const inviteRes = await reqJson(baseUrl, "/api/email/invite", {
        token: teacherToken,
        body: { toEmail: "outsider@evil.example", schoolName: "Fake School" }
      });
      assert.equal(inviteRes.status, 403);

      const nurtureTriggerRes = await reqJson(baseUrl, "/api/email/nurture/trigger", {
        token: teacherToken,
        body: { toEmail: "outsider@evil.example", step: 1 }
      });
      assert.equal(nurtureTriggerRes.status, 403);

      const nurtureEvalRes = await reqJson(baseUrl, "/api/email/nurture/evaluate", {
        token: teacherToken,
        body: { toEmail: "outsider@evil.example" }
      });
      assert.equal(nurtureEvalRes.status, 403);
    });

    it("allows teacher self-welcome, cron-authenticated nurture evaluation, and workspace-verified school/academy invitations", async () => {
      const prevEmailEnv = {
        BREVO_API_KEY: process.env.BREVO_API_KEY,
        RESEND_API_KEY: process.env.RESEND_API_KEY,
        SMTP_HOST: process.env.SMTP_HOST,
        EMAIL_PROVIDER: process.env.EMAIL_PROVIDER,
        CRON_SECRET: process.env.CRON_SECRET
      };
      delete process.env.BREVO_API_KEY;
      delete process.env.RESEND_API_KEY;
      delete process.env.SMTP_HOST;
      delete process.env.EMAIL_PROVIDER;
      process.env.CRON_SECRET = "test-cron-secret-step3a1";

      try {
        // Teacher triggering welcome for their own verified email succeeds
        const selfWelcomeRes = await reqJson(baseUrl, "/api/email/welcome", {
          token: teacherToken,
          body: { toEmail: "teacher@school.edu.in", recipientName: "PE Teacher" }
        });
        assert.equal(selfWelcomeRes.status, 200);

        // Authorized school admin invite (mocking Firestore workspace membership check)
        let lastParams: any = null;
        workspaceInviteVerifier.verify = async (params) => {
          lastParams = params;
          if (params.user.uid === "school-admin-uid-3a1" && params.schoolId === "school_123") {
            return { authorized: true };
          }
          if (params.user.uid === "academy-coach-uid-3a1" && params.programId === "prog_456") {
            return { authorized: true };
          }
          return { authorized: false, status: 403, error: "Forbidden" };
        };

        const schoolInviteRes = await reqJson(baseUrl, "/api/email/invite", {
          token: schoolAdminToken,
          body: {
            toEmail: "faculty.member@school.edu.in",
            recipientName: "Coach Rahul",
            schoolName: "Apex Public School",
            schoolId: "school_123",
            inviteDocId: "pending_abc123"
          }
        });
        assert.equal(schoolInviteRes.status, 200);
        assert.equal(lastParams.schoolId, "school_123");
        assert.equal(lastParams.inviteDocId, "pending_abc123");

        const academyInviteRes = await reqJson(baseUrl, "/api/email/invite", {
          token: academyCoachToken,
          body: {
            toEmail: "assistant@academy.edu.in",
            recipientName: "Assistant Coach",
            schoolName: "Apex Sports Academy",
            programId: "prog_456"
          }
        });
        assert.equal(academyInviteRes.status, 200);

        // Unauthorized school member rejected
        const wrongSchoolRes = await reqJson(baseUrl, "/api/email/invite", {
          token: teacherToken,
          body: {
            toEmail: "faculty.member@school.edu.in",
            schoolId: "school_123"
          }
        });
        assert.equal(wrongSchoolRes.status, 403);

        // Fail closed 503 when Firestore verification is unavailable
        workspaceInviteVerifier.verify = async () => ({
          authorized: false,
          status: 503,
          error: "Unable to verify workspace right now."
        });
        const unavailableInviteRes = await reqJson(baseUrl, "/api/email/invite", {
          token: schoolAdminToken,
          body: {
            toEmail: "faculty.member@school.edu.in",
            schoolId: "school_123"
          }
        });
        assert.equal(unavailableInviteRes.status, 503);

        // Cron secret evaluation
        const cronEvalOk = await reqJson(baseUrl, "/api/email/nurture/evaluate", {
          headers: { "x-cron-secret": "test-cron-secret-step3a1" },
          body: { toEmail: "teacher@school.edu.in", createdAt: new Date().toISOString() }
        });
        assert.equal(cronEvalOk.status, 200);
        assert.equal(cronEvalOk.json.dispatchedStep, 1);
        assert.equal(cronEvalOk.json.actionTaken, "delivery_failed");

        const cronEvalBad = await reqJson(baseUrl, "/api/email/nurture/evaluate", {
          headers: { "x-cron-secret": "wrong-cron-secret" },
          body: { toEmail: "teacher@school.edu.in" }
        });
        assert.equal(cronEvalBad.status, 403);

        delete process.env.CRON_SECRET;
        const cronEvalUnconfigured = await reqJson(baseUrl, "/api/email/nurture/evaluate", {
          headers: { "x-cron-secret": "anything" },
          body: { toEmail: "teacher@school.edu.in" }
        });
        assert.equal(cronEvalUnconfigured.status, 503);
      } finally {
        for (const [k, v] of Object.entries(prevEmailEnv)) {
          if (v === undefined) delete process.env[k];
          else process.env[k] = v;
        }
      }
    });

    it("rejects unverified email accounts on invite, trigger, and nurture evaluation", async () => {
      const inviteUnverified = await reqJson(baseUrl, "/api/email/invite", {
        token: unverifiedTeacherToken,
        body: { toEmail: "peer@school.edu.in", schoolId: "school_123" }
      });
      assert.equal(inviteUnverified.status, 403);

      const triggerUnverified = await reqJson(baseUrl, "/api/email/nurture/trigger", {
        token: unverifiedSuperAdminToken,
        body: { toEmail: "peer@school.edu.in", step: 1 }
      });
      assert.equal(triggerUnverified.status, 403);

      const evalUnverified = await reqJson(baseUrl, "/api/email/nurture/evaluate", {
        token: unverifiedTeacherToken,
        body: { toEmail: "unverified@school.edu.in" }
      });
      assert.equal(evalUnverified.status, 403);
    });
  });

  describe("2. Priority 2 — HTML Injection Prevention, URL Sanitization & Announcement Caps", () => {
    it("escapes HTML and rejects unsafe action URLs across all email builders", () => {
      const xssName = `<script>alert("xss")</script>\r\nInjected-Header: evil`;
      const xssSchool = `<img src=x onerror=alert(1)> Academy`;
      const badUrl = `javascript:alert(document.cookie)`;

      const welcome = buildCorporateWelcomeEmail(xssName, xssSchool);
      assert.ok(!welcome.subject.includes("\r") && !welcome.subject.includes("\n"));
      assert.ok(!welcome.html.includes("<script>"));
      assert.ok(!welcome.html.includes("<img src=x"));
      assert.ok(welcome.html.includes("&lt;script&gt;"));

      const clientWelcome = generateWelcomeEmailHtml(xssName, xssSchool);
      assert.ok(!clientWelcome.html.includes("<script>"));
      assert.ok(!clientWelcome.html.includes("<img src=x"));
      assert.ok(clientWelcome.html.includes("&lt;script&gt;"));

      const invite = buildTeacherInviteEmail(xssName, xssSchool, `<b onclick="x()">Admin</b>`, `<svg onload=alert(1)>`);
      assert.ok(!invite.html.includes("<script>"));
      assert.ok(!invite.html.includes("<svg onload"));
      assert.ok(!invite.html.includes("<b onclick"));

      const feature = buildCorporateFeatureEmail(`<script>x</script>`, `<iframe src="x">`, badUrl);
      assert.ok(!feature.html.includes("<script>"));
      assert.ok(!feature.html.includes("<iframe"));
      assert.ok(!feature.html.includes("javascript:alert"));
      assert.ok(feature.html.includes("https://smartpeindia.app"));

      const nurture2 = getNurtureEmailTemplate(2, xssName, xssSchool);
      assert.ok(!nurture2.html.includes("<script>"));
      const nurture3 = getNurtureEmailTemplate(3, xssName, xssSchool);
      assert.ok(!nurture3.html.includes("<script>"));

      const invoice = buildBillingInvoiceRequestEmail({
        planName: `<script>plan</script>`,
        billingCycle: `<b>annual</b>`,
        schoolName: xssSchool,
        phone: `<script>123</script>`,
        contactEmail: `admin@school.edu.in`
      });
      assert.ok(!invoice.html.includes("<script>"));
      assert.ok(!invoice.html.includes("<b>annual</b>"));

      const alertTpl = buildAdminIncidentAlertEmail({
        incidentId: "inc_test_1",
        category: "SYSTEM_INCIDENT",
        title: `<img src=x onerror=1>`,
        message: `<script>alert(1)</script>`,
        module: `<div>mod</div>`,
        timestamp: new Date().toISOString()
      });
      assert.ok(!alertTpl.html.includes("<script>"));
      assert.ok(!alertTpl.html.includes("<img src=x"));

      assert.equal(isValidEmailAddress("valid.user@school.edu.in"), true);
      assert.equal(isValidEmailAddress("bad\r\nheader@school.edu.in"), false);
      assert.equal(isValidEmailAddress("bad <user@school.edu.in>"), false);
      assert.equal(isSafeHttpsUrl("https://smartpeindia.app/planner"), true);
      assert.equal(isSafeHttpsUrl("javascript:alert(1)"), false);
      assert.equal(isSafeHttpsUrl("data:text/html,<script>1</script>"), false);
      assert.equal(escapeHtml(`<a>"b" & 'c'</a>`), "&lt;a&gt;&quot;b&quot; &amp; &#39;c&#39;&lt;/a&gt;");
      assert.equal(sanitizeEmailSubject("Line1\r\nLine2"), "Line1 Line2");
    });

    it("enforces recipient count cap (100), strict email & URL validation on /api/email/announcement, and avoids logging raw emails/subjects", async () => {
      const tooMany = Array.from({ length: MAX_ANNOUNCEMENT_RECIPIENTS + 1 }, (_, i) => `user${i}@school.edu.in`);
      const capRes = await reqJson(baseUrl, "/api/email/announcement", {
        token: superAdminToken,
        body: {
          toEmails: tooMany,
          featureTitle: "New Release",
          featureDescription: "Details"
        }
      });
      assert.equal(capRes.status, 400);

      const badUrlRes = await reqJson(baseUrl, "/api/email/announcement", {
        token: superAdminToken,
        body: {
          toEmails: ["teacher@school.edu.in"],
          featureTitle: "Feature",
          featureDescription: "Safe description",
          actionUrl: "javascript:alert(1)"
        }
      });
      assert.equal(badUrlRes.status, 400);

      const badEmailRes = await reqJson(baseUrl, "/api/email/announcement", {
        token: superAdminToken,
        body: {
          toEmails: ["not-an-email"],
          featureTitle: "Feature",
          featureDescription: "Safe description"
        }
      });
      assert.equal(badEmailRes.status, 400);

      // Verify dispatchEmail logs do not expose raw recipient email or subject
      const logs: string[] = [];
      const origLog = console.log;
      console.log = (...args: any[]) => {
        logs.push(args.map((a) => String(a)).join(" "));
      };
      try {
        const res = await dispatchEmail(
          "sensitive.person@school.edu.in",
          "Private Athlete Report Subject",
          "<p>Body</p>",
          "Body"
        );
        assert.equal(res.success, false);
        const joinedLogs = logs.join("\n");
        assert.ok(!joinedLogs.includes("sensitive.person@school.edu.in"));
        assert.ok(!joinedLogs.includes("Private Athlete Report Subject"));
      } finally {
        console.log = origLog;
      }
    });
  });

  describe("3. Priority 3 — Log Privacy & Verified Super Admin UI Gating", () => {
    it("verifies logService, fitnessService, AdminLogs, and App enforce verified Super Admin gating and omit email/UA/query PII", () => {
      const logSrc = fs.readFileSync(path.resolve("services/logService.ts"), "utf8");
      const fitnessSrc = fs.readFileSync(path.resolve("services/fitnessService.ts"), "utf8");
      const adminLogsSrc = fs.readFileSync(path.resolve("components/AdminLogs.tsx"), "utf8");
      const appSrc = fs.readFileSync(path.resolve("App.tsx"), "utf8");

      assert.equal(logSrc.includes("userEmail"), false);
      assert.equal(logSrc.includes("navigator.userAgent"), false);
      assert.equal(logSrc.includes("sanitizePageUrl"), true);
      assert.equal(logSrc.includes("redactFreeTextPII"), true);

      assert.equal(fitnessSrc.includes("email: auth.currentUser?.email"), false);
      assert.equal(fitnessSrc.includes("email: provider.email"), false);

      assert.equal(adminLogsSrc.includes("emailVerified === true"), true);
      assert.equal(adminLogsSrc.includes("fs.userEmail"), false);
      assert.equal(adminLogsSrc.includes("incident.userContext?.email"), false);
      assert.equal(adminLogsSrc.includes("incident.userContact"), false);

      assert.equal(appSrc.includes("isVerifiedSuperAdminUser"), true);
      assert.equal(appSrc.includes("u.emailVerified === true && isBrandSuperAdmin(u.email)"), true);
      assert.equal(appSrc.includes("id: 'logs', name: 'System Logs', icon: Terminal, protected: true, superAdminOnly: true"), true);
    });
  });

  describe("4. Priority 4 — AI Privacy Hardening, Data Minimization & Local SVG Diagrams", () => {
    it("redacts PII and strips identifier keys in generateAIToolContent, voiceAgentService.resolveWithAI, sanitizePromptParams, and redactPromptContents", async () => {
      const sanitized = sanitizePromptParams(
        {
          studentName: "Aarav Kumar",
          parentEmail: "parent@example.com",
          sport: "Basketball",
          notes: "Coach Rahul (+91 9876543210) noted Student Name: Aarav Kumar improved layups."
        },
        "Aarav Kumar"
      ) as Record<string, any>;

      assert.equal("studentName" in sanitized, false);
      assert.equal("parentEmail" in sanitized, false);
      assert.equal(sanitized.sport, "Basketball");
      assert.ok(!JSON.stringify(sanitized).includes("Aarav"));
      assert.ok(!JSON.stringify(sanitized).includes("9876543210"));

      const capturedPayloads: string[] = [];
      const originalFetch = globalThis.fetch;
      globalThis.fetch = async (input: any, init?: any) => {
        const url = typeof input === "string" ? input : input?.url || "";
        if (url.startsWith("/api/ai/generate")) {
          capturedPayloads.push(String(init?.body || ""));
          return new Response(
            JSON.stringify({
              text: JSON.stringify({
                title: "Basketball Report",
                content: "Good progress",
                items: ["Pass", "Dribble"],
                summary: "Keep practicing"
              })
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        return originalFetch(input, init);
      };

      try {
        await generateAIToolContent("report-writer", {
          studentName: "Aarav Kumar",
          email: "aarav@example.com",
          goal: "Student Name: Aarav Kumar phone 9876543210 DOB 12/05/2014 improve agility"
        });
        assert.equal(capturedPayloads.length, 1);
        assert.ok(!capturedPayloads[0].includes("Aarav Kumar"));
        assert.ok(!capturedPayloads[0].includes("aarav@example.com"));
        assert.ok(!capturedPayloads[0].includes("9876543210"));
        assert.ok(!capturedPayloads[0].includes("12/05/2014"));

        // voiceAgentService AI fallback query redaction
        const origGenerate = capturedPayloads.length;
        globalThis.fetch = async (input: any, init?: any) => {
          const url = typeof input === "string" ? input : input?.url || "";
          if (url.startsWith("/api/ai/generate")) {
            capturedPayloads.push(String(init?.body || ""));
            return new Response(
              JSON.stringify({
                text: JSON.stringify({
                  understoodIntent: "Help query",
                  matchedTabId: null,
                  directAnswer: "Here is guidance",
                  spokenAudioText: "Here is guidance"
                })
              }),
              { status: 200, headers: { "Content-Type": "application/json" } }
            );
          }
          return originalFetch(input, init);
        };

        await voiceAgentService.resolveWithAI(
          "How should we manage hydration breaks in humid weather for user@school.org phone 9876543210"
        );
        assert.equal(capturedPayloads.length, origGenerate + 1);
        assert.ok(!capturedPayloads[origGenerate].includes("user@school.org"));
        assert.ok(!capturedPayloads[origGenerate].includes("9876543210"));
      } finally {
        globalThis.fetch = originalFetch;
      }

      const redactedContents = redactPromptContents([
        {
          role: "user",
          parts: [
            { text: "Email me at coach@example.com Aadhaar 1234 5678 9012" },
            { inlineData: { mimeType: "audio/webm", data: "AAAA" } }
          ]
        }
      ]) as any[];
      assert.ok(!redactedContents[0].parts[0].text.includes("coach@example.com"));
      assert.ok(!redactedContents[0].parts[0].text.includes("1234 5678 9012"));
      assert.equal(redactedContents[0].parts[1].inlineData.data, "AAAA");
    });

    it("enforces server-side recursive PII redaction, strict config allowlist on /api/ai/generate, and output redaction on /api/ai/transcribe", async () => {
      // Allowlist checks
      const badTemp = sanitizeGenerateConfig({ temperature: 9 });
      assert.equal(badTemp.ok, false);
      const badMime = sanitizeGenerateConfig({ responseMimeType: "text/html" });
      assert.equal(badMime.ok, false);
      const badType = sanitizeGenerateConfig({ maxOutputTokens: "1000" });
      assert.equal(badType.ok, false);

      const stripped = sanitizeGenerateConfig({
        temperature: 0.4,
        responseMimeType: "application/json",
        systemInstruction: "Assist coach@example.com with plan",
        tools: [{ functionDeclarations: [] }],
        safetySettings: [{ category: "HARM_CATEGORY_HATE_SPEECH" }],
        abortSignal: { fake: true }
      });
      assert.equal(stripped.ok, true);
      if (stripped.ok) {
        assert.equal("tools" in stripped.config, false);
        assert.equal("safetySettings" in stripped.config, false);
        assert.equal("abortSignal" in stripped.config, false);
        assert.equal(stripped.config.temperature, 0.4);
        assert.ok(!stripped.config.systemInstruction.includes("coach@example.com"));
      }

      const prevGeminiKey = process.env.GEMINI_API_KEY;
      process.env.GEMINI_API_KEY = "AIzaSyTestFakeGeminiKey123456789012345";
      const capturedGoogleRequests: any[] = [];
      const originalFetch = globalThis.fetch;

      globalThis.fetch = async (input: any, init?: any) => {
        const url = typeof input === "string" ? input : input?.url || "";
        if (url.includes("generativelanguage.googleapis.com")) {
          const parsedBody = JSON.parse(String(init?.body || "{}"));
          capturedGoogleRequests.push(parsedBody);
          if (url.includes("gemini-3.5-transcribe") || JSON.stringify(parsedBody).includes("inlineData")) {
            return new Response(
              JSON.stringify({
                candidates: [
                  {
                    content: {
                      parts: [
                        { text: "Coach note for coach@example.com and phone 9876543210 on passing drill" }
                      ]
                    }
                  }
                ]
              }),
              { status: 200, headers: { "Content-Type": "application/json" } }
            );
          }
          return new Response(
            JSON.stringify({
              candidates: [{ content: { parts: [{ text: "Clean AI response" }] } }]
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        return originalFetch(input, init);
      };

      try {
        const genRes = await reqJson(baseUrl, "/api/ai/generate", {
          token: teacherToken,
          body: {
            model: "gemini-3.1-flash-lite",
            contents: [{ role: "user", parts: [{ text: "Student Name: Aarav Kumar, phone 9876543210, sprint 7.8s" }] }],
            config: {
              temperature: 0.3,
              systemInstruction: "Email teacher@school.edu.in for follow up",
              tools: [{ googleSearch: {} }],
              safetySettings: []
            }
          }
        });
        assert.equal(genRes.status, 200);
        assert.equal(capturedGoogleRequests.length, 1);
        const sentToGemini = JSON.stringify(capturedGoogleRequests[0]);
        assert.ok(!sentToGemini.includes("Aarav Kumar"));
        assert.ok(!sentToGemini.includes("9876543210"));
        assert.ok(!sentToGemini.includes("teacher@school.edu.in"));
        assert.ok(!sentToGemini.includes("googleSearch"));
        assert.ok(!sentToGemini.includes("safetySettings"));
        assert.ok(sentToGemini.includes("7.8s"));

        // Invalid config field type rejected 400
        const badConfigRes = await reqJson(baseUrl, "/api/ai/generate", {
          token: teacherToken,
          body: {
            contents: "Valid prompt",
            config: { temperature: "hot" }
          }
        });
        assert.equal(badConfigRes.status, 400);

        // /api/ai/transcribe redacts PII in returned transcript
        const transcribeRes = await reqJson(baseUrl, "/api/ai/transcribe", {
          token: teacherToken,
          body: {
            audioBase64: Buffer.from("fake audio bytes").toString("base64"),
            mimeType: "audio/webm",
            prompt: "Transcribe for coach@example.com"
          }
        });
        assert.equal(transcribeRes.status, 200);
        assert.ok(!transcribeRes.json.text.includes("coach@example.com"));
        assert.ok(!transcribeRes.json.text.includes("9876543210"));
        assert.ok(transcribeRes.json.text.includes("passing drill"));
      } finally {
        globalThis.fetch = originalFetch;
        if (prevGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
        else process.env.GEMINI_API_KEY = prevGeminiKey;
      }
    });

    it("minimizes quasi-identifiers (weight, height, BMI, exact age, section) in physical development and fitness AI prompts", async () => {
      const sentBodies: string[] = [];
      const originalFetch = globalThis.fetch;
      globalThis.fetch = async (input: any, init?: any) => {
        const url = typeof input === "string" ? input : input?.url || "";
        if (url.startsWith("/api/ai/generate")) {
          const bodyStr = String(init?.body || "");
          sentBodies.push(bodyStr);
          if (bodyStr.includes("Physical Development Profile")) {
            return new Response(
              JSON.stringify({
                text: JSON.stringify({
                  whatIsGoingWell: ["Active participation"],
                  progressThisTerm: ["Steady gains"],
                  developmentFocus: "Agility",
                  currentGoal: "Improve balance",
                  howFamilyCanSupport: ["Outdoor play"],
                  teacherNotes: "Great effort"
                })
              }),
              { status: 200, headers: { "Content-Type": "application/json" } }
            );
          }
          if (bodyStr.includes("Weekly Academic Planner")) {
            return new Response(
              JSON.stringify({
                text: JSON.stringify({
                  classLabel: "Grade 7",
                  section: "",
                  weekNo: "4",
                  weekOf: "Jun 1 - Jun 5",
                  rows: []
                })
              }),
              { status: 200, headers: { "Content-Type": "application/json" } }
            );
          }
          return new Response(
            JSON.stringify({
              text: JSON.stringify({
                age: 13,
                gender: "Male",
                overallSummary: "Good fitness",
                tests: [
                  {
                    testName: "50m Dash",
                    score: "7.8s",
                    percentile: "75th",
                    rating: "Good",
                    recommendation: "Keep sprinting"
                  }
                ]
              })
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        return originalFetch(input, init);
      };

      try {
        await generatePhysicalDevelopmentInsights({
          studentId: "stu_1",
          grade: "7",
          section: "Lotus-C",
          gender: "Boy",
          age: 13,
          currentTerm: "Term 1",
          overallScore: 82,
          overallLevel: "Proficient",
          currentBMI: {
            bmi: 21.4,
            weightKg: 48,
            heightCm: 150,
            statusLabel: "Normal Weight"
          },
          domains: {
            speed: {
              domainKey: "speed",
              domainName: "Speed & Agility",
              scorePercent: 84,
              level: "Good",
              testsCount: 2,
              latestTrend: "+5%",
              evidenceTests: []
            }
          } as any,
          developmentFocus: {
            domainName: "Agility",
            component: "Balance",
            suggestedGoal: "Contact parent@example.com for extra drills"
          }
        } as any);

        const pdPrompt = sentBodies[0];
        assert.ok(!pdPrompt.includes("Lotus-C"));
        assert.ok(!pdPrompt.includes("21.4"));
        assert.ok(!pdPrompt.includes("48kg"));
        assert.ok(!pdPrompt.includes("150cm"));
        assert.ok(!pdPrompt.includes("parent@example.com"));
        assert.ok(pdPrompt.includes("Middle (Grades 6-8)"));
        assert.ok(pdPrompt.includes("12-14 years"));
        assert.ok(pdPrompt.includes("Normal Weight"));

        // Fitness scoring is deterministic local norm-table code: no AI
        // prompt is sent at all, so no student data leaves the device.
        const bodiesBeforeFitness = sentBodies.length;
        const fitRes = await evaluateFitnessTests("13", "Boy", "Middle", "BMI (Height & Weight)", "48/150");
        assert.equal(sentBodies.length, bodiesBeforeFitness);
        assert.equal(fitRes.age, 13);

        const kiftRes = await evaluateKheloIndiaScores("13", "Boy", [
          { name: "BMI", value: "48/150" },
          { name: "50m Dash", value: "7.8s" },
          { name: "600m Run/Walk", value: "" }
        ]);
        assert.equal(sentBodies.length, bodiesBeforeFitness);
        assert.equal(kiftRes.age, 13);
        assert.equal(kiftRes.tests[2].rating, "Not Tested");

        const weeklyRes = await generateWeeklyAcademicPlan("Grade 7", "Emerald-B", "4", "Jun 1", "Basketball");
        const weeklyPrompt = sentBodies[bodiesBeforeFitness];
        assert.ok(!weeklyPrompt.includes("Emerald-B"));
        assert.equal(weeklyRes.section, "Emerald-B");
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    it("generates zero-network escaped SVG diagrams in generateLessonDiagram without Pollinations URLs", async () => {
      let networkCalls = 0;
      const originalFetch = globalThis.fetch;
      globalThis.fetch = async () => {
        networkCalls++;
        throw new Error("generateLessonDiagram must never perform outbound HTTP requests");
      };

      try {
        const uri = await generateLessonDiagram(
          `Cone dribbling <script>alert(1)</script> drill for coach@example.com`,
          `warmup <tag>`
        );
        assert.equal(networkCalls, 0);
        assert.ok(typeof uri === "string" && uri.startsWith("data:image/svg+xml;charset=utf-8,"));
        assert.ok(!uri.includes("pollinations.ai"));
        const decodedSvg = decodeURIComponent(uri.replace("data:image/svg+xml;charset=utf-8,", ""));
        assert.ok(decodedSvg.includes("<svg"));
        assert.ok(!decodedSvg.includes("<script>"));
        assert.ok(!decodedSvg.includes("coach@example.com"));
        assert.ok(decodedSvg.includes("&lt;script&gt;"));
      } finally {
        globalThis.fetch = originalFetch;
      }
    });
  });

  describe("5. Priority 5 — Rate Limit Bounds, Trusted IP Extraction & Replay Protection", () => {
    it("bounds rateLimits and recentAlertTimestamps maps and extracts req.ip without trusting leftmost X-Forwarded-For", () => {
      rateLimits.clear();
      const now = Date.now();
      for (let i = 0; i < MAX_RATE_LIMIT_BUCKETS + 50; i++) {
        checkRateLimit(`bucket_${i}`, 5, 60_000, now);
      }
      assert.equal(rateLimits.size, MAX_RATE_LIMIT_BUCKETS);

      recentAlertTimestamps.clear();
      for (let i = 0; i < MAX_RECENT_ALERT_ENTRIES + 25; i++) {
        shouldThrottleAlert(`alert_${i}`, now);
      }
      assert.equal(recentAlertTimestamps.size, MAX_RECENT_ALERT_ENTRIES);

      const spoofedReq = {
        ip: "203.0.113.50",
        headers: { "x-forwarded-for": "1.2.3.4, 203.0.113.50" },
        socket: { remoteAddress: "::ffff:127.0.0.1" }
      } as unknown as express.Request;
      assert.equal(getClientIp(spoofedReq), "203.0.113.50");
    });

    it("enforces rate limits with Retry-After header and rejects malformed payloads", async () => {
      let lastRes: { status: number; headers: Headers; json: Record<string, any> } | null = null;
      for (let i = 0; i < 6; i++) {
        lastRes = await reqJson(baseUrl, "/api/email/welcome", {
          token: teacherToken,
          body: { toEmail: "teacher@school.edu.in" }
        });
      }
      assert.ok(lastRes);
      assert.equal(lastRes.status, 429);
      assert.ok(Number(lastRes.headers.get("retry-after")) >= 1);

      const invalidBodyRes = await reqJson(baseUrl, "/api/email/invite", {
        token: schoolAdminToken,
        body: ["not-an-object"]
      });
      assert.equal(invalidBodyRes.status, 400);

      const badTelCategory = await reqJson(baseUrl, "/api/telemetry/incident", {
        body: { category: "UNKNOWN_CATEGORY", title: "Bad", message: "Test" }
      });
      assert.equal(badTelCategory.status, 400);
    });
  });
});
