import { after, before, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { createRequire } from "node:module";
import { PassThrough } from "node:stream";
import express from "express";
import firebaseConfig from "../firebase-applet-config.json" with { type: "json" };
import app, {
  firebaseAdminAuth,
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthenticatedRequest
} from "../api/index.ts";

const require = createRequire(import.meta.url);
const cjsHttps = require("node:https") as {
  request: (...args: any[]) => any;
};

const PROJECT_ID = firebaseConfig.projectId;
const EXPECTED_ISSUER = `https://securetoken.google.com/${PROJECT_ID}`;
const GOOGLE_CERTS_HOST = "www.googleapis.com";
const GOOGLE_CERTS_PATH = "/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
const TEST_KID = "test-smartpe-rs256-kid-1";

// Generate ephemeral test-only RSA keypairs (no secrets or production keys)
const { privateKey: primaryPrivateKey, publicKey: primaryPublicKey } = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" }
});

const { privateKey: attackerPrivateKey } = crypto.generateKeyPairSync("rsa", {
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

interface SignJwtOptions {
  privateKey?: string;
  kid?: string;
  alg?: string;
  aud?: string;
  iss?: string;
  sub?: string;
  email?: string;
  emailVerified?: boolean;
  iatOffsetSec?: number;
  expOffsetSec?: number;
}

function signTestFirebaseIdToken(opts: SignJwtOptions = {}): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = {
    alg: opts.alg ?? "RS256",
    typ: "JWT",
    ...(opts.kid !== undefined ? { kid: opts.kid } : { kid: TEST_KID })
  };

  const uid = opts.sub ?? "teacher-uid-123";
  const payload = {
    iss: opts.iss ?? EXPECTED_ISSUER,
    aud: opts.aud ?? PROJECT_ID,
    auth_time: nowSec - 60,
    user_id: uid,
    sub: uid,
    iat: nowSec + (opts.iatOffsetSec ?? -10),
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
  const signature = signer.sign(opts.privateKey ?? primaryPrivateKey);

  return `${signingInput}.${base64UrlEncode(signature)}`;
}

// Lightweight Express harness mounting the exact exported production middleware
// alongside a reference to the real production `app` for end-to-end checks.
function createTestHarness() {
  const harness = express();
  harness.use(express.json());

  harness.all("/probe/auth", requireAuth, (req: AuthenticatedRequest, res) => {
    res.status(200).json({ ok: true, user: req.user });
  });

  harness.all("/probe/admin", requireAdmin, (req: AuthenticatedRequest, res) => {
    res.status(200).json({ ok: true, user: req.user });
  });

  harness.get("/probe/optional", optionalAuth, (req: AuthenticatedRequest, res) => {
    res.status(200).json({ ok: true, user: req.user ?? null });
  });

  return harness;
}

async function startServer(expressApp: express.Express): Promise<{ server: http.Server; baseUrl: string }> {
  return await new Promise((resolve) => {
    const server = expressApp.listen(0, "127.0.0.1", () => {
      const addr = server.address() as AddressInfo;
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function stopServer(server: http.Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
}

async function requestJson(
  baseUrl: string,
  path: string,
  options: { method?: string; token?: string; rawAuthHeader?: string; body?: unknown } = {}
): Promise<{ status: number; json: Record<string, any> }> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json"
  };

  if (options.rawAuthHeader !== undefined) {
    headers.Authorization = options.rawAuthHeader;
  } else if (options.token !== undefined) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? "POST",
    headers,
    body: options.method === "GET" ? undefined : JSON.stringify(options.body ?? {})
  });

  const json = (await res.json()) as Record<string, any>;
  return { status: res.status, json };
}

describe("SmartPE Step 2 Auth Security Suite (Option A - Firebase Admin SDK)", () => {
  let probeServer: http.Server;
  let probeBaseUrl: string;
  let realAppServer: http.Server;
  let realAppBaseUrl: string;
  let restoreHttpsRequest: (() => void) | null = null;

  before(async () => {
    // Intercept ONLY the outbound Google public-key HTTPS fetch used by firebase-admin's
    // UrlKeyFetcher so firebaseAdminAuth.verifyIdToken() executes real RS256
    // signature and claim verification deterministically offline.
    const originalHttpsRequest = cjsHttps.request;
    cjsHttps.request = function (options: any, cb?: (res: any) => void) {
      const host = options?.hostname || options?.host;
      const reqPath = options?.path;
      if (host === GOOGLE_CERTS_HOST && reqPath === GOOGLE_CERTS_PATH && typeof cb === "function") {
        const fakeReq = new EventEmitter() as EventEmitter & {
          aborted: boolean;
          setTimeout: () => unknown;
          destroy: () => void;
          end: () => unknown;
        };
        fakeReq.aborted = false;
        fakeReq.setTimeout = () => fakeReq;
        fakeReq.destroy = () => {};
        fakeReq.end = () => {
          queueMicrotask(() => {
            const stream = new PassThrough() as PassThrough & {
              statusCode: number;
              headers: Record<string, string>;
            };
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

    const probe = await startServer(createTestHarness());
    probeServer = probe.server;
    probeBaseUrl = probe.baseUrl;

    const realApp = await startServer(app);
    realAppServer = realApp.server;
    realAppBaseUrl = realApp.baseUrl;
  });

  after(async () => {
    await stopServer(probeServer);
    await stopServer(realAppServer);
    restoreHttpsRequest?.();
  });

  // =========================================================================
  // PART 1: REAL CRYPTOGRAPHIC VERIFICATION TESTS (firebaseAdminAuth.verifyIdToken unmocked)
  // =========================================================================
  describe("Part 1: Real Cryptographic JWT Verification (RS256 via firebase-admin)", () => {
    it("Case A: rejects missing Authorization token with 401 on requireAuth, requireAdmin, and real API routes", async () => {
      const authProbe = await requestJson(probeBaseUrl, "/probe/auth");
      assert.equal(authProbe.status, 401);
      assert.equal(authProbe.json.error, "Authentication required");

      const adminProbe = await requestJson(probeBaseUrl, "/probe/admin");
      assert.equal(adminProbe.status, 401);
      assert.equal(adminProbe.json.error, "Authentication required");

      const realAuthRoute = await requestJson(realAppBaseUrl, "/api/email/nurture/evaluate", {
        body: { email: "teacher@school.edu.in" }
      });
      assert.equal(realAuthRoute.status, 401);

      const realAdminRoute = await requestJson(realAppBaseUrl, "/api/email/announcement", {
        body: { toEmails: ["teacher@school.edu.in"], featureTitle: "T", featureDescription: "D" }
      });
      assert.equal(realAdminRoute.status, 401);
    });

    it("Case B: rejects malformed tokens and malformed Authorization headers with 401", async () => {
      const malformedHeaders = [
        "Bearer not-a-jwt",
        "Bearer part1.part2",
        "Bearer invalid$chars.part2.part3",
        "Bearer ",
        "Basic dXNlcjpwYXNz"
      ];

      for (const rawAuthHeader of malformedHeaders) {
        const authRes = await requestJson(probeBaseUrl, "/probe/auth", { rawAuthHeader });
        assert.equal(authRes.status, 401, `Expected 401 for header "${rawAuthHeader}" on requireAuth`);

        const adminRes = await requestJson(probeBaseUrl, "/probe/admin", { rawAuthHeader });
        assert.equal(adminRes.status, 401, `Expected 401 for header "${rawAuthHeader}" on requireAdmin`);
      }
    });

    it("Case C: rejects tokens with invalid cryptographic signature (tampered payload or wrong private key) with 401", async () => {
      const validToken = signTestFirebaseIdToken({
        sub: "teacher-1",
        email: "teacher1@school.edu.in",
        emailVerified: true
      });
      const [h, p, s] = validToken.split(".");
      const tamperedPayload = base64UrlEncode(
        JSON.stringify({
          iss: EXPECTED_ISSUER,
          aud: PROJECT_ID,
          sub: "alsamy-hijack",
          email: "alsamy36@gmail.com",
          email_verified: true,
          iat: Math.floor(Date.now() / 1000) - 10,
          exp: Math.floor(Date.now() / 1000) + 3600
        })
      );
      const tamperedToken = `${h}.${tamperedPayload}.${s}`;

      const tamperedRes = await requestJson(probeBaseUrl, "/probe/auth", { token: tamperedToken });
      assert.equal(tamperedRes.status, 401);

      const tamperedAdminRes = await requestJson(probeBaseUrl, "/probe/admin", { token: tamperedToken });
      assert.equal(tamperedAdminRes.status, 401);

      // Signed with a different private key that does not match the project's public key
      const forgedWithWrongKey = signTestFirebaseIdToken({
        privateKey: attackerPrivateKey,
        sub: "forged-admin",
        email: "alsamy36@gmail.com",
        emailVerified: true
      });

      const forgedRes = await requestJson(probeBaseUrl, "/probe/admin", { token: forgedWithWrongKey });
      assert.equal(forgedRes.status, 401);

      // Unchanged original token parts sanity check
      assert.ok(p.length > 0);
    });

    it("Case D: rejects expired token with 401", async () => {
      const expiredToken = signTestFirebaseIdToken({
        sub: "expired-teacher",
        email: "alsamy36@gmail.com",
        emailVerified: true,
        iatOffsetSec: -7200,
        expOffsetSec: -600
      });

      const authRes = await requestJson(probeBaseUrl, "/probe/auth", { token: expiredToken });
      assert.equal(authRes.status, 401);

      const adminRes = await requestJson(probeBaseUrl, "/probe/admin", { token: expiredToken });
      assert.equal(adminRes.status, 401);
    });

    it("Case E: rejects token issued for wrong Firebase project audience (aud) with 401", async () => {
      const wrongAudToken = signTestFirebaseIdToken({
        aud: "other-firebase-project-999",
        iss: EXPECTED_ISSUER,
        sub: "teacher-wrong-aud",
        email: "alsamy36@gmail.com",
        emailVerified: true
      });

      const authRes = await requestJson(probeBaseUrl, "/probe/auth", { token: wrongAudToken });
      assert.equal(authRes.status, 401);

      const adminRes = await requestJson(probeBaseUrl, "/probe/admin", { token: wrongAudToken });
      assert.equal(adminRes.status, 401);
    });

    it("Case F: rejects token with wrong issuer (iss) with 401", async () => {
      const wrongIssToken = signTestFirebaseIdToken({
        aud: PROJECT_ID,
        iss: "https://securetoken.google.com/other-firebase-project-999",
        sub: "teacher-wrong-iss",
        email: "alsamy36@gmail.com",
        emailVerified: true
      });

      const authRes = await requestJson(probeBaseUrl, "/probe/auth", { token: wrongIssToken });
      assert.equal(authRes.status, 401);

      const adminRes = await requestJson(probeBaseUrl, "/probe/admin", { token: wrongIssToken });
      assert.equal(adminRes.status, 401);
    });

    it("Case G: accepts valid verified teacher token on requireAuth (200) and rejects it on requireAdmin (403)", async () => {
      const teacherToken = signTestFirebaseIdToken({
        sub: "teacher-uid-42",
        email: "Teacher.India@School.edu.in",
        emailVerified: true
      });

      const authRes = await requestJson(probeBaseUrl, "/probe/auth", {
        token: teacherToken,
        body: {
          uid: "spoofed-uid",
          email: "alsamy36@gmail.com",
          isAdmin: true,
          role: "admin"
        }
      });
      assert.equal(authRes.status, 200);
      assert.equal(authRes.json.ok, true);
      assert.deepEqual(authRes.json.user, {
        uid: "teacher-uid-42",
        email: "teacher.india@school.edu.in",
        emailVerified: true
      });

      // Same valid teacher token must be forbidden from admin routes
      const adminRes = await requestJson(probeBaseUrl, "/probe/admin", { token: teacherToken });
      assert.equal(adminRes.status, 403);
      assert.equal(adminRes.json.error, "Forbidden");
    });

    it("Case H: handles unverified email tokens safely (teacher requireAuth allowed, requireAdmin rejected 403 even if email is in allowlist)", async () => {
      const unverifiedTeacherToken = signTestFirebaseIdToken({
        sub: "teacher-unverified-1",
        email: "newteacher@school.edu.in",
        emailVerified: false
      });

      const teacherAuthRes = await requestJson(probeBaseUrl, "/probe/auth", { token: unverifiedTeacherToken });
      assert.equal(teacherAuthRes.status, 200);
      assert.equal(teacherAuthRes.json.user.emailVerified, false);

      const teacherAdminRes = await requestJson(probeBaseUrl, "/probe/admin", { token: unverifiedTeacherToken });
      assert.equal(teacherAdminRes.status, 403);

      // Critical: even if email matches SUPER_ADMIN_EMAILS, email_verified=false MUST be rejected with 403
      const unverifiedAllowlistedAdminToken = signTestFirebaseIdToken({
        sub: "unverified-admin-uid",
        email: "alsamy36@gmail.com",
        emailVerified: false
      });

      const unverifiedAdminRes = await requestJson(probeBaseUrl, "/probe/admin", {
        token: unverifiedAllowlistedAdminToken
      });
      assert.equal(unverifiedAdminRes.status, 403);
      assert.equal(unverifiedAdminRes.json.error, "Forbidden");
    });

    it("Case I: allows valid verified authorised administrator token on requireAdmin (200) and real admin endpoint", async () => {
      const adminToken = signTestFirebaseIdToken({
        sub: "super-admin-uid-1",
        email: "Admin@SmartPEIndia.app",
        emailVerified: true
      });

      // Even if body sends isAdmin: false, middleware relies solely on verified claims + allowlist
      const adminRes = await requestJson(probeBaseUrl, "/probe/admin", {
        token: adminToken,
        body: { isAdmin: false, role: "teacher" }
      });
      assert.equal(adminRes.status, 200);
      assert.deepEqual(adminRes.json.user, {
        uid: "super-admin-uid-1",
        email: "admin@smartpeindia.app",
        emailVerified: true
      });

      // Exercise actual /api/email/announcement route on production `app` with empty payload ->
      // confirms requireAdmin passes and hits route validation (400), without sending any email
      const realAnnouncementRes = await requestJson(realAppBaseUrl, "/api/email/announcement", {
        token: adminToken,
        body: {}
      });
      assert.equal(realAnnouncementRes.status, 400);
      assert.equal(realAnnouncementRes.json.error, "Recipient emails list is required");
    });

    it("Case J: rejects valid verified non-admin token spoofing admin flags in body with 403", async () => {
      const ordinaryUserToken = signTestFirebaseIdToken({
        sub: "ordinary-user-99",
        email: "coach.user@gmail.com",
        emailVerified: true
      });

      const spoofBody = {
        uid: "super-admin-uid-1",
        email: "alsamy36@gmail.com",
        isAdmin: true,
        admin: true,
        superAdmin: true,
        role: "super_admin",
        toEmails: ["victim@school.edu.in"],
        featureTitle: "Spoof",
        featureDescription: "Attempt"
      };

      const adminProbe = await requestJson(probeBaseUrl, "/probe/admin", {
        token: ordinaryUserToken,
        body: spoofBody
      });
      assert.equal(adminProbe.status, 403);
      assert.equal(adminProbe.json.error, "Forbidden");

      const realAdminRoute = await requestJson(realAppBaseUrl, "/api/email/announcement", {
        token: ordinaryUserToken,
        body: spoofBody
      });
      assert.equal(realAdminRoute.status, 403);
      assert.equal(realAdminRoute.json.error, "Forbidden");
    });

    it("Regression checks: /api/health, /api/email/nurture/evaluate (with teacher token), and optionalAuth behave cleanly", async () => {
      const healthRes = await requestJson(realAppBaseUrl, "/api/health", { method: "GET" });
      assert.equal(healthRes.status, 200);
      assert.equal(healthRes.json.status, "ok");
      // Minimal public health (audit 2026-12-30): no config fingerprinting.
      assert.equal(healthRes.json.emailConfigured, undefined);
      assert.equal(healthRes.json.hasGemini, undefined);

      const teacherToken = signTestFirebaseIdToken({
        sub: "teacher-nurture-1",
        email: "pe.teacher@school.edu.in",
        emailVerified: true
      });

      const nurtureRes = await requestJson(realAppBaseUrl, "/api/email/nurture/evaluate", {
        token: teacherToken,
        body: { emailOptOut: true }
      });
      assert.equal(nurtureRes.status, 200);
      assert.equal(nurtureRes.json.actionTaken, "opted_out");

      const optAnon = await requestJson(probeBaseUrl, "/probe/optional", { method: "GET" });
      assert.equal(optAnon.status, 200);
      assert.equal(optAnon.json.user, null);

      const optInvalid = await requestJson(probeBaseUrl, "/probe/optional", {
        method: "GET",
        token: "invalid.token.value"
      });
      assert.equal(optInvalid.status, 200);
      assert.equal(optInvalid.json.user, null);

      const optValid = await requestJson(probeBaseUrl, "/probe/optional", {
        method: "GET",
        token: teacherToken
      });
      assert.equal(optValid.status, 200);
      assert.equal(optValid.json.user.uid, "teacher-nurture-1");
    });
  });

  // =========================================================================
  // PART 2: MOCKED ADMIN SDK UNIT TESTS (Failure Modes & Non-Leakage)
  // =========================================================================
  describe("Part 2: Mocked Admin SDK Error Classification & Safe Failure Handling", () => {
    it("Mocked: maps auth/id-token-revoked and auth/user-disabled errors to 401 without leaking details", async () => {
      const sampleToken = signTestFirebaseIdToken({
        sub: "revoked-uid",
        email: "revoked@school.edu.in",
        emailVerified: true
      });

      const revokedErr = Object.assign(new Error("Firebase ID token has been revoked."), {
        code: "auth/id-token-revoked"
      });
      const verifyMock = mock.method(firebaseAdminAuth, "verifyIdToken", async () => {
        throw revokedErr;
      });

      try {
        const res = await requestJson(probeBaseUrl, "/probe/auth", { token: sampleToken });
        assert.equal(res.status, 401);
        assert.equal(res.json.error, "Invalid or expired session");
        assert.ok(!JSON.stringify(res.json).includes(sampleToken));
      } finally {
        verifyMock.mock.restore();
      }
    });

    it("Mocked: maps certificate-fetch infrastructure errors (auth/argument-error wrapping cert fetch) and internal errors to 503 with zero leakage", async () => {
      const sampleToken = signTestFirebaseIdToken({
        sub: "infra-uid",
        email: "teacher@school.edu.in",
        emailVerified: true
      });

      const certFetchErr = Object.assign(
        new Error(
          "Error fetching public keys for Google certs: Server responded with status 500. internal-secret-token=xyz"
        ),
        { code: "auth/argument-error" }
      );
      const verifyMock = mock.method(firebaseAdminAuth, "verifyIdToken", async () => {
        throw certFetchErr;
      });

      try {
        const res = await requestJson(probeBaseUrl, "/probe/auth", { token: sampleToken });
        assert.equal(res.status, 503);
        assert.equal(res.json.error, "Authentication service unavailable");
        const serialized = JSON.stringify(res.json);
        assert.ok(!serialized.includes(sampleToken));
        assert.ok(!serialized.includes("internal-secret-token"));
        assert.ok(!serialized.includes("500"));
        assert.ok(!serialized.includes("stack"));
      } finally {
        verifyMock.mock.restore();
      }

      const networkErr = Object.assign(new Error("ECONNRESET to internal-auth-proxy.local"), {
        code: "auth/internal-error"
      });
      const internalMock = mock.method(firebaseAdminAuth, "verifyIdToken", async () => {
        throw networkErr;
      });

      try {
        const res = await requestJson(probeBaseUrl, "/probe/admin", { token: sampleToken });
        assert.equal(res.status, 503);
        assert.equal(res.json.error, "Authentication service unavailable");
        const serialized = JSON.stringify(res.json);
        assert.ok(!serialized.includes("ECONNRESET"));
        assert.ok(!serialized.includes("internal-auth-proxy"));
        assert.ok(!serialized.includes(sampleToken));
      } finally {
        internalMock.mock.restore();
      }
    });
  });
});
