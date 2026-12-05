import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { createRequire } from "node:module";
import { PassThrough } from "node:stream";
import firebaseConfig from "../firebase-applet-config.json" with { type: "json" };
import app, {
  AcademyHttpError,
  academyProgramStore,
  type AcademyProgramStore
} from "../api/index.ts";
import { redactFreeTextPII, sanitizeTelemetryDetails } from "../utils/privacyRedaction.ts";

const require = createRequire(import.meta.url);
const cjsHttps = require("node:https") as {
  request: (...args: any[]) => any;
};

const PROJECT_ID = firebaseConfig.projectId;
const EXPECTED_ISSUER = `https://securetoken.google.com/${PROJECT_ID}`;
const GOOGLE_CERTS_HOST = "www.googleapis.com";
const GOOGLE_CERTS_PATH = "/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
const TEST_KID = "test-smartpe-step3a3-kid-1";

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
} = {}): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT", kid: TEST_KID };
  const uid = opts.sub ?? "coach-uid-1";
  const payload = {
    iss: EXPECTED_ISSUER,
    aud: PROJECT_ID,
    auth_time: nowSec - 60,
    user_id: uid,
    sub: uid,
    iat: nowSec - 10,
    exp: nowSec + 3600,
    email: opts.email ?? "coach1@academy.edu.in",
    email_verified: opts.emailVerified ?? true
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

function createInMemoryAcademyStore(initialDocs: Record<string, Record<string, any>>): AcademyProgramStore {
  const docs = new Map<string, Record<string, any>>(
    Object.entries(initialDocs).map(([id, data]) => [id, structuredClone(data)])
  );

  return {
    async findByInviteCode(code: string) {
      for (const [id, data] of docs.entries()) {
        if (String(data.inviteCode || "").trim().toUpperCase() === code) {
          return { id, data: structuredClone(data) };
        }
      }
      return null;
    },
    async getById(programId: string) {
      const data = docs.get(programId);
      return data ? { id: programId, data: structuredClone(data) } : null;
    },
    async runJoinTransaction(programId, updater) {
      const current = docs.get(programId);
      if (!current) {
        throw new AcademyHttpError(404, "Academy program not found.");
      }
      const outcome = updater(structuredClone(current));
      if (outcome.updatedFields) {
        docs.set(programId, { ...current, ...structuredClone(outcome.updatedFields) });
      }
      return {
        resultData: outcome.resultData,
        alreadyMember: outcome.alreadyMember
      };
    },
    async runManageTransaction(programId, updater) {
      const current = docs.get(programId);
      if (!current) {
        throw new AcademyHttpError(404, "Academy program not found.");
      }
      const outcome = updater(structuredClone(current));
      docs.set(programId, { ...current, ...structuredClone(outcome.updatedFields) });
      return outcome.response;
    }
  };
}

describe("SmartPE Step 3A.3 & 3A.5 Academy Access, Lifecycle & Privacy Security Suite", () => {
  let server: http.Server;
  let baseUrl: string;
  let restoreHttpsRequest: (() => void) | null = null;

  before(async () => {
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

    server = await new Promise<http.Server>((resolve) => {
      const s = app.listen(0, "127.0.0.1", () => resolve(s));
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    restoreHttpsRequest?.();
  });

  it("TC-01: unauthenticated requests to /api/academy/join and /api/academy/invite/manage are rejected with 401", async () => {
    const joinRes = await fetch(`${baseUrl}/api/academy/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inviteCode: "CP-7K9M2P4Q", coachName: "Coach" })
    });
    assert.equal(joinRes.status, 401);

    const manageRes = await fetch(`${baseUrl}/api/academy/invite/manage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ programId: "prog_1", action: "revoke" })
    });
    assert.equal(manageRes.status, 401);
  });

  it("TC-03 & TC-04: unverified email users are blocked from joining or managing academy invitations with 403", async () => {
    const unverifiedToken = signTestToken({
      sub: "unverified-coach-1",
      email: "unverified@academy.edu.in",
      emailVerified: false
    });

    const joinRes = await fetch(`${baseUrl}/api/academy/join`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${unverifiedToken}`
      },
      body: JSON.stringify({ inviteCode: "CP-7K9M2P4Q", coachName: "Coach" })
    });
    assert.equal(joinRes.status, 403);

    const manageRes = await fetch(`${baseUrl}/api/academy/invite/manage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${unverifiedToken}`
      },
      body: JSON.stringify({ programId: "prog_1", action: "regenerate" })
    });
    assert.equal(manageRes.status, 403);
  });

  it("TC-05: non-existent invite code returns 404 without echoing the guessed code", async () => {
    const originalStore = academyProgramStore.current;
    academyProgramStore.current = createInMemoryAcademyStore({});

    try {
      const token = signTestToken({ sub: "coach-lookup-1", email: "lookup@academy.edu.in", emailVerified: true });
      const guessedCode = "CP-GUESS999";
      const res = await fetch(`${baseUrl}/api/academy/join`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ inviteCode: guessedCode, coachName: "Coach Lookup" })
      });
      assert.equal(res.status, 404);
      const body = await res.json();
      assert.equal(body.success, false);
      assert.equal(String(body.error).includes(guessedCode), false);
    } finally {
      academyProgramStore.current = originalStore;
    }
  });

  it("TC-06: expired and revoked invitation codes are rejected server-side with 403", async () => {
    const originalStore = academyProgramStore.current;
    const pastIso = new Date(Date.now() - 3600_000).toISOString();
    const futureIso = new Date(Date.now() + 3600_000 * 24).toISOString();

    academyProgramStore.current = createInMemoryAcademyStore({
      prog_expired: {
        id: "prog_expired",
        programName: "Expired Academy",
        headCoachId: "head_1",
        coachUids: ["head_1"],
        coachEmails: ["head1@academy.edu.in"],
        coachNames: ["Head One"],
        inviteCode: "CP-EXPIRED1",
        inviteStatus: "active",
        inviteExpiresAt: pastIso,
        trialExpiresAt: futureIso
      },
      prog_legacy_expired: {
        id: "prog_legacy_expired",
        programName: "Legacy Expired Academy",
        headCoachId: "head_2",
        coachUids: ["head_2"],
        coachEmails: ["head2@academy.edu.in"],
        coachNames: ["Head Two"],
        inviteCode: "CP-LEGEXP1",
        trialExpiresAt: pastIso
      },
      prog_revoked: {
        id: "prog_revoked",
        programName: "Revoked Academy",
        headCoachId: "head_3",
        coachUids: ["head_3"],
        coachEmails: ["head3@academy.edu.in"],
        coachNames: ["Head Three"],
        inviteCode: "CP-REVOKED1",
        inviteStatus: "revoked",
        inviteExpiresAt: futureIso,
        trialExpiresAt: futureIso
      }
    });

    try {
      const token = signTestToken({ sub: "coach-joiner-1", email: "joiner1@academy.edu.in", emailVerified: true });

      for (const code of ["CP-EXPIRED1", "CP-LEGEXP1", "CP-REVOKED1"]) {
        const res = await fetch(`${baseUrl}/api/academy/join`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ inviteCode: code, coachName: "Coach Joiner" })
        });
        assert.equal(res.status, 403, `Expected 403 for ${code}`);
      }
    } finally {
      academyProgramStore.current = originalStore;
    }
  });

  it("TC-07: valid verified join succeeds with minimized response and links pre-invited coach emails without double counting", async () => {
    const originalStore = academyProgramStore.current;
    const futureIso = new Date(Date.now() + 3600_000 * 48).toISOString();

    academyProgramStore.current = createInMemoryAcademyStore({
      prog_valid: {
        id: "prog_valid",
        programName: "Apex Football Academy",
        programType: "after_school_academy",
        sport: "football",
        headCoachId: "head_coach_uid",
        headCoachName: "Coach Vikram",
        coachUids: ["head_coach_uid"],
        coachEmails: ["head@apex.edu.in", "co2@apex.edu.in", "preinvited@apex.edu.in"],
        coachNames: ["Coach Vikram", "Coach Priya"],
        inviteCode: "CP-VALID888",
        inviteStatus: "active",
        inviteExpiresAt: futureIso,
        trialExpiresAt: futureIso
      }
    });

    try {
      // Pre-invited 3rd coach email joins cleanly even though 3 emails are already listed
      const preInvitedToken = signTestToken({
        sub: "preinvited_uid",
        email: "preinvited@apex.edu.in",
        emailVerified: true
      });
      const res = await fetch(`${baseUrl}/api/academy/join`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${preInvitedToken}`
        },
        body: JSON.stringify({ inviteCode: "CP-VALID888", coachName: "Coach PreInvited" })
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.success, true);
      assert.equal(body.alreadyMember, false);
      assert.equal(body.program.id, "prog_valid");
      assert.equal(body.program.isHeadCoach, false);

      // Minimized response: must not leak coach emails, UIDs, headCoachId, or inviteCode
      assert.equal(body.program.headCoachId, undefined);
      assert.equal(body.program.coachUids, undefined);
      assert.equal(body.program.coachEmails, undefined);
      assert.equal(body.program.inviteCode, undefined);

      // Unknown 4th coach is rejected with clean 409 capacity error (not 500)
      const fourthToken = signTestToken({
        sub: "fourth_uid",
        email: "fourth@apex.edu.in",
        emailVerified: true
      });
      const capRes = await fetch(`${baseUrl}/api/academy/join`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${fourthToken}`
        },
        body: JSON.stringify({ inviteCode: "CP-VALID888", coachName: "Coach Fourth" })
      });
      assert.equal(capRes.status, 409);
    } finally {
      academyProgramStore.current = originalStore;
    }
  });

  it("TC-08: head coach can regenerate and revoke invitation codes while non-head coaches are denied (403)", async () => {
    const originalStore = academyProgramStore.current;
    const futureIso = new Date(Date.now() + 3600_000 * 48).toISOString();

    academyProgramStore.current = createInMemoryAcademyStore({
      prog_lifecycle: {
        id: "prog_lifecycle",
        programName: "Athletics High Performance",
        headCoachId: "head_uid_lifecycle",
        coachUids: ["head_uid_lifecycle", "assistant_uid"],
        coachEmails: ["head@athletics.edu.in", "assistant@athletics.edu.in"],
        coachNames: ["Head", "Assistant"],
        inviteCode: "CP-OLD12345",
        inviteStatus: "active",
        inviteExpiresAt: futureIso,
        trialExpiresAt: futureIso
      }
    });

    try {
      const assistantToken = signTestToken({
        sub: "assistant_uid",
        email: "assistant@athletics.edu.in",
        emailVerified: true
      });
      const deniedRes = await fetch(`${baseUrl}/api/academy/invite/manage`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${assistantToken}`
        },
        body: JSON.stringify({ programId: "prog_lifecycle", action: "regenerate" })
      });
      assert.equal(deniedRes.status, 403);

      const headToken = signTestToken({
        sub: "head_uid_lifecycle",
        email: "head@athletics.edu.in",
        emailVerified: true
      });
      const regenRes = await fetch(`${baseUrl}/api/academy/invite/manage`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${headToken}`
        },
        body: JSON.stringify({ programId: "prog_lifecycle", action: "regenerate", expiresInDays: 7 })
      });
      assert.equal(regenRes.status, 200);
      const regenBody = await regenRes.json();
      assert.equal(regenBody.success, true);
      assert.equal(regenBody.inviteStatus, "active");
      assert.match(regenBody.inviteCode, /^CP-[A-Z0-9]{8}$/);
      assert.notEqual(regenBody.inviteCode, "CP-OLD12345");

      // Old invite code is now rejected
      const newJoinerToken = signTestToken({
        sub: "new_joiner_uid",
        email: "newjoiner@athletics.edu.in",
        emailVerified: true
      });
      const oldJoinRes = await fetch(`${baseUrl}/api/academy/join`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${newJoinerToken}`
        },
        body: JSON.stringify({ inviteCode: "CP-OLD12345", coachName: "New Joiner" })
      });
      assert.equal(oldJoinRes.status, 404);

      // Head coach revokes the regenerated code
      const revokeRes = await fetch(`${baseUrl}/api/academy/invite/manage`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${headToken}`
        },
        body: JSON.stringify({ programId: "prog_lifecycle", action: "revoke" })
      });
      assert.equal(revokeRes.status, 200);
      const revokeBody = await revokeRes.json();
      assert.equal(revokeBody.inviteStatus, "revoked");
      assert.equal(revokeBody.inviteCode, "");

      // Regenerated code no longer works after revocation
      const afterRevokeJoin = await fetch(`${baseUrl}/api/academy/join`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${newJoinerToken}`
        },
        body: JSON.stringify({ inviteCode: regenBody.inviteCode, coachName: "New Joiner" })
      });
      assert.equal(afterRevokeJoin.status, 404);
    } finally {
      academyProgramStore.current = originalStore;
    }
  });

  it("TC-11: unverified school invitation claim fails closed with 403", async () => {
    const unverifiedToken = signTestToken({
      sub: "unverified-admin-1",
      email: "admin@school.edu.in",
      emailVerified: false
    });

    const res = await fetch(`${baseUrl}/api/email/invite`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${unverifiedToken}`
      },
      body: JSON.stringify({ schoolId: "school_123", toEmail: "teacher@school.edu.in" })
    });
    assert.equal(res.status, 403);
  });

  it("TC-12: redaction utility scrubs CP-* invite codes from telemetry and free-text logs", () => {
    const scrubbedText = redactFreeTextPII("Join failed for CP-7K9M2P4Q on server");
    assert.equal(scrubbedText.includes("CP-7K9M2P4Q"), false);
    assert.ok(scrubbedText.includes("[REDACTED_INVITE_CODE]"));

    const scrubbedObj = sanitizeTelemetryDetails({
      action: "invite",
      inviteCode: "CP-7K9M2P4Q",
      note: "Tried code CP-ZXCV5678",
      nested: { invite_code: "CP-ABCD1234" }
    }) as Record<string, any>;
    assert.equal(scrubbedObj.inviteCode, undefined);
    assert.equal(String(scrubbedObj.note).includes("CP-ZXCV5678"), false);
    assert.equal(scrubbedObj.nested, undefined);
  });
});
