import express from "express";
import crypto from "crypto";
import { GoogleGenAI } from "@google/genai";
import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
import { initializeApp, getApps, getApp, cert } from "firebase-admin/app";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const require = createRequire(import.meta.url);
const firebaseConfig = require("../firebase-applet-config.json") as {
  projectId: string;
  firestoreDatabaseId?: string;
};
import { 
  getEmailConfig, 
  checkBrevoStatus,
  buildCorporateWelcomeEmail, 
  buildCorporateFeatureEmail,
  buildNewYear2027Email, 
  getNurtureEmailTemplate,
  dispatchEmail,
  buildAdminIncidentAlertEmail,
  buildTeacherInviteEmail,
  buildBillingInvoiceRequestEmail,
  isValidEmailAddress,
  escapeHtml,
  isSafeHttpsUrl,
  type IncidentEmailData
} from "./email.js";
import { selectRecipients, optOutDocId, unsubscribeToken, verifyUnsubscribeToken, isNewYearSendWindow } from "../utils/newYearCampaign.js";
import { isLeadStatus, planLabel, toIso } from "../utils/founderCrm.js";
import { sanitizeActivityEvent, aggregateActivity } from "../utils/crmActivity.js";
import { redactFreeTextPII, redactPromptContents, sanitizePageUrl, sanitizeTelemetryDetails } from "../utils/privacyRedaction.js";
import {
  LESSON_PLAN_RESPONSE_SCHEMA,
  TRIAL_MAX_BODY_CHARS,
  buildLessonPlanTrialPrompt,
  isSameOriginRequest,
  msUntilUtcMidnight,
  resolveTrialLimits,
  utcDayKey,
  validateLessonPlanTrialRequest
} from "../utils/lessonPlanTrial.js";
import {
  AUTHENTICATED_GENERATION,
  TRIAL_GENERATION,
  authenticatedModels,
  isLessonPlanRequest,
  classifyGeminiError,
  cleanGeminiKey,
  extractGeminiText,
  geminiFinishReason,
  isLikelyGeminiKey,
  resolveThinkingConfig,
  shouldTryFallbackModel,
  trialDiagnostics,
  trialErrorCode
} from "../utils/aiPipeline.js";
import {
  callGroqLessonPlanWithFallback,
  cleanGroqKey,
  groqModelFailureSummary,
  resolveGroqModels,
  validateLessonPlanJson
} from "../utils/groqLessonPlan.js";
import {
  GROQ_TRANSCRIBE_URL,
  GROQ_TRANSCRIBE_MODEL,
  GEMINI_TRANSCRIBE_MODEL,
  GROQ_TRANSCRIBE_TIMEOUT_MS,
  GEMINI_TRANSCRIBE_TIMEOUT_MS,
  resolveTranscribeLanguage,
  audioFileExtension,
  buildWhisperPrompt,
  validateTranscribeRequest,
  classifyTranscribeError
} from "../utils/transcription.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable("x-powered-by");
const PORT = 3000;

// Respect X-Forwarded-For from Vercel / Cloud Run reverse proxies for accurate per-IP rate limiting
app.set("trust proxy", 1);

// Global lightweight security headers (non-framing so dev AI Studio iframe continues working; framing blocked on /api/* and production hosting configs)
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(self), microphone=(self), geolocation=()");
  if (req.path.startsWith("/api/")) {
    res.setHeader("X-Frame-Options", "DENY");
  }
  if (process.env.NODE_ENV === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  }
  next();
});

// Controlled Request Limits (Anti-DOS):
// General JSON body: 2MB max
// Raw/Audio transcribe body: 15MB max (applied directly on /api/ai/transcribe)
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

// Security Note: Never trust raw client-supplied leftmost X-Forwarded-For headers.
// With app.set("trust proxy", 1), Express populates req.ip from the trusted reverse proxy hop
// (Vercel / Cloud Run single proxy edge), falling back safely to socket.remoteAddress.
export function getClientIp(req: express.Request): string {
  const rawIp = req.ip || req.socket?.remoteAddress || "unknown";
  return String(rawIp || "unknown").trim().replace(/^::ffff:/, "");
}

// In-Memory Per-Instance Rate Limiting & Dedup Storage
// Limitation: In multi-instance serverless environments (e.g., Vercel), limits apply per warm
// instance rather than globally across instances. Explicit caps + expiry pruning prevent
// unbounded memory growth.
export const MAX_RATE_LIMIT_BUCKETS = 5000;
export const MAX_RECENT_ALERT_ENTRIES = 1000;
const ALERT_DEDUP_WINDOW_MS = 2 * 60 * 1000;

interface RateLimitBucket {
  count: number;
  resetAt: number;
}
export const rateLimits = new Map<string, RateLimitBucket>();

const rateLimitCleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of rateLimits.entries()) {
    if (bucket.resetAt <= now) {
      rateLimits.delete(key);
    }
  }
}, 5 * 60 * 1000);
rateLimitCleanupTimer.unref?.();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  now = Date.now()
): { allowed: boolean; retryAfter?: number } {
  const existing = rateLimits.get(key);
  if (existing && existing.resetAt > now) {
    existing.count++;
    // Refresh insertion position to keep active keys out of FIFO eviction
    rateLimits.delete(key);
    rateLimits.set(key, existing);
    if (existing.count > maxRequests) {
      const retryAfter = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      return { allowed: false, retryAfter };
    }
    return { allowed: true };
  }

  if (existing) {
    rateLimits.delete(key);
  }

  if (rateLimits.size >= MAX_RATE_LIMIT_BUCKETS) {
    for (const [k, b] of rateLimits.entries()) {
      if (b.resetAt <= now) {
        rateLimits.delete(k);
      }
    }
    while (rateLimits.size >= MAX_RATE_LIMIT_BUCKETS) {
      const oldestKey = rateLimits.keys().next().value;
      if (oldestKey === undefined) break;
      rateLimits.delete(oldestKey);
    }
  }

  rateLimits.set(key, { count: 1, resetAt: now + windowMs });
  return { allowed: true };
}

function applyRateLimit(
  res: express.Response,
  key: string,
  maxRequests: number,
  windowMs: number,
  errorMessage: string
): boolean {
  const rl = checkRateLimit(key, maxRequests, windowMs);
  if (!rl.allowed) {
    res.setHeader("Retry-After", String(rl.retryAfter || Math.ceil(windowMs / 1000)));
    res.status(429).json({
      success: false,
      error: errorMessage,
      retryAfter: rl.retryAfter
    });
    return false;
  }
  return true;
}

// =========================================================================
// Firebase Admin SDK Initialisation & Cryptographic ID Token Verification
// =========================================================================
// NOTE (Option A): Uses cryptographic signature/claims verification via
// getAuth().verifyIdToken(idToken) WITHOUT checkRevoked=true, because the
// Express/Vercel runtime does not carry GCP IAM credentials
// (roles/firebaseauth.viewer). Live token revocation / disabled-user checks
// are therefore not enabled in this step.
if (!firebaseConfig?.projectId) {
  throw new Error("Missing Firebase projectId in firebase-applet-config.json");
}

const firebaseAdminApp = getApps().length
  ? getApp()
  : initializeApp({
      projectId: firebaseConfig.projectId
    });

const firebaseAdminAuth = getAuth(firebaseAdminApp);

export interface VerifiedTokenPayload {
  uid: string;
  email?: string;
  emailVerified: boolean;
}

type TokenVerificationResult =
  | { ok: true; payload: VerifiedTokenPayload }
  | { ok: false; status: 401 | 503; error: string; message: string };

const EXPECTED_ISSUER = `https://securetoken.google.com/${firebaseConfig.projectId}`;

function isValidJwtStructure(token: string): boolean {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  return parts.length === 3 && parts.every((part) => part.length > 0 && /^[A-Za-z0-9_-]+$/.test(part));
}

function classifyVerificationError(err: any): { status: 401 | 503; error: string; message: string } {
  const code = typeof err?.code === "string" ? err.code : "";
  const rawMsg = typeof err?.message === "string" ? err.message : "";
  const lowerMsg = rawMsg.toLowerCase();

  // Check infrastructure / Google public certificate fetch failures FIRST,
  // because firebase-admin wraps cert-fetch callback errors as auth/argument-error.
  if (
    code === "auth/internal-error" ||
    code === "auth/invalid-credential" ||
    lowerMsg.includes("error fetching public keys") ||
    lowerMsg.includes("error fetching json web keys") ||
    lowerMsg.includes("econnreset") ||
    lowerMsg.includes("etimedout") ||
    lowerMsg.includes("enotfound") ||
    lowerMsg.includes("econnrefused") ||
    lowerMsg.includes("socket hang up") ||
    lowerMsg.includes("network error")
  ) {
    console.error("Firebase ID token verification infrastructure error:", code || "unknown_error");
    return {
      status: 503,
      error: "Authentication service unavailable",
      message: "Unable to verify authentication session right now. Please try again shortly."
    };
  }

  if (code === "auth/id-token-expired" || lowerMsg.includes("expired")) {
    return {
      status: 401,
      error: "Invalid or expired session",
      message: "Your session has expired. Please sign in again."
    };
  }

  if (code === "auth/id-token-revoked" || code === "auth/user-disabled") {
    return {
      status: 401,
      error: "Invalid or expired session",
      message: "Your session is no longer valid. Please sign in again."
    };
  }

  if (
    code === "auth/argument-error" ||
    code === "auth/invalid-id-token" ||
    lowerMsg.includes("signature") ||
    lowerMsg.includes("audience") ||
    lowerMsg.includes("aud") ||
    lowerMsg.includes("issuer") ||
    lowerMsg.includes("iss") ||
    lowerMsg.includes("malformed") ||
    lowerMsg.includes("decoding") ||
    lowerMsg.includes("firebase id token")
  ) {
    return {
      status: 401,
      error: "Invalid or expired session",
      message: "Invalid authentication token. Please sign in again."
    };
  }

  // Fallback: treat unknown non-token verification errors as verification infrastructure failure
  console.error("Firebase ID token verification infrastructure error:", code || "unknown_error");
  return {
    status: 503,
    error: "Authentication service unavailable",
    message: "Unable to verify authentication session right now. Please try again shortly."
  };
}

async function verifyFirebaseIdToken(token: string): Promise<TokenVerificationResult> {
  if (!isValidJwtStructure(token)) {
    return {
      ok: false,
      status: 401,
      error: "Invalid or expired session",
      message: "Malformed authentication token. Please sign in again."
    };
  }

  try {
    const decoded: DecodedIdToken = await firebaseAdminAuth.verifyIdToken(token);

    if (
      !decoded ||
      typeof decoded.uid !== "string" ||
      decoded.uid.length === 0 ||
      decoded.aud !== firebaseConfig.projectId ||
      decoded.iss !== EXPECTED_ISSUER
    ) {
      return {
        ok: false,
        status: 401,
        error: "Invalid or expired session",
        message: "Invalid authentication token claims. Please sign in again."
      };
    }

    const normalizedEmail =
      typeof decoded.email === "string" && decoded.email.trim().length > 0
        ? decoded.email.trim().toLowerCase()
        : undefined;

    return {
      ok: true,
      payload: {
        uid: decoded.uid,
        email: normalizedEmail,
        emailVerified: decoded.email_verified === true
      }
    };
  } catch (err: any) {
    return {
      ok: false,
      ...classifyVerificationError(err)
    };
  }
}

function extractBearerToken(authHeader: unknown): { present: boolean; token?: string } {
  if (typeof authHeader !== "string" || authHeader.trim().length === 0) {
    return { present: false };
  }
  const match = /^Bearer\s+(\S+)$/.exec(authHeader.trim());
  if (!match) {
    return { present: true, token: "" };
  }
  return { present: true, token: match[1] };
}

// Authentication Middleware
export interface AuthenticatedRequest extends express.Request {
  user?: VerifiedTokenPayload;
  authToken?: string;
}

const optionalAuth = async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) => {
  const { present, token } = extractBearerToken(req.headers.authorization);
  if (present && token) {
    try {
      const result = await verifyFirebaseIdToken(token);
      if (result.ok) {
        req.user = result.payload;
        req.authToken = token;
      }
    } catch {
      // Non-blocking for optional auth routes
    }
  }
  next();
};

const requireAuth = async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) => {
  const { present, token } = extractBearerToken(req.headers.authorization);
  if (!present) {
    return res.status(401).json({
      error: "Authentication required",
      message: "Please sign in to access this SmartPE service."
    });
  }

  if (!token) {
    return res.status(401).json({
      error: "Invalid or expired session",
      message: "Malformed Authorization header. Please sign in again."
    });
  }

  const result = await verifyFirebaseIdToken(token);
  if (!result.ok) {
    return res.status(result.status).json({
      error: result.error,
      message: result.message
    });
  }

  req.user = result.payload;
  req.authToken = token;
  next();
};

// Super-admin allowlist (security audit 2026-12-30): owner Google account +
// admin mailbox only. contact@/info@ are public-facing mailboxes and must
// never grant admin. TODO: migrate to Firebase custom claim superAdmin:true.
const SUPER_ADMIN_EMAILS = new Set([
  "alsamy36@gmail.com",
  "admin@smartpeindia.app"
]);

function isVerifiedSuperAdminUser(user?: VerifiedTokenPayload): boolean {
  if (!user || user.emailVerified !== true || !user.email) return false;
  return SUPER_ADMIN_EMAILS.has(user.email.trim().toLowerCase());
}

const requireAdmin = async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) => {
  const { present, token } = extractBearerToken(req.headers.authorization);
  if (!present) {
    return res.status(401).json({
      error: "Authentication required",
      message: "Please sign in to access this SmartPE service."
    });
  }

  if (!token) {
    return res.status(401).json({
      error: "Invalid or expired session",
      message: "Malformed Authorization header. Please sign in again."
    });
  }

  const result = await verifyFirebaseIdToken(token);
  if (!result.ok) {
    return res.status(result.status).json({
      error: result.error,
      message: result.message
    });
  }

  req.user = result.payload;
  req.authToken = token;

  if (req.user.emailVerified !== true) {
    return res.status(403).json({
      error: "Forbidden",
      message: "A verified email address is required for administrator privileges."
    });
  }

  const normalizedEmail = req.user.email ? req.user.email.trim().toLowerCase() : "";
  if (!normalizedEmail || !SUPER_ADMIN_EMAILS.has(normalizedEmail)) {
    return res.status(403).json({
      error: "Forbidden",
      message: "You do not have administrative privileges to execute this operation."
    });
  }

  next();
};

// Secure AI Secret Lookup (Strict Server-Side Only; Never use VITE_* fallbacks)
// NOTE: do not hard-filter to legacy "AIza" prefix — newer AI Studio keys
// use different prefixes and were silently discarded, making a freshly
// updated Vercel key look "not configured" (2026-12-29 live incident).
const getGeminiKeys = (): string[] => {
  const keys: string[] = [];
  const names = ["GEMINI_API_KEY", "GOOGLE_API_KEY", "API_KEY"];
  for (let i = 1; i <= 20; i++) names.push(`GEMINI_KEY_${i}`);
  for (const name of names) {
    const clean = cleanGeminiKey(process.env[name]);
    if (isLikelyGeminiKey(clean) && !keys.includes(clean)) keys.push(clean);
  }
  return keys;
};

function isApprovedAdminAlertEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  // Alert recipient only (not admin access): public contact mailbox.
  if (normalized === "contact@smartpeindia.app") return true;
  if (SUPER_ADMIN_EMAILS.has(normalized)) return true;
  const envAlert = (process.env.ADMIN_ALERT_EMAIL || "").trim().toLowerCase();
  return Boolean(envAlert && normalized === envAlert);
}

function timingSafeSecretMatch(provided: unknown, expected: string): boolean {
  if (typeof provided !== "string" || !provided || !expected) return false;
  const a = Buffer.from(provided.trim(), "utf8");
  const b = Buffer.from(expected.trim(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

const VALID_DOC_ID_REGEX = /^[A-Za-z0-9_-]{1,160}$/;

function decodeFirestoreValue(val: any): any {
  if (!val || typeof val !== "object") return undefined;
  if ("stringValue" in val) return val.stringValue;
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("nullValue" in val) return null;
  if ("arrayValue" in val) {
    const values = Array.isArray(val.arrayValue?.values) ? val.arrayValue.values : [];
    return values.map((v: any) => decodeFirestoreValue(v));
  }
  if ("mapValue" in val) {
    const fields = val.mapValue?.fields || {};
    const obj: Record<string, any> = {};
    for (const [k, v] of Object.entries(fields)) {
      obj[k] = decodeFirestoreValue(v);
    }
    return obj;
  }
  return undefined;
}

function decodeFirestoreDocument(doc: any): Record<string, any> | null {
  if (!doc || typeof doc !== "object" || !doc.fields || typeof doc.fields !== "object") {
    return null;
  }
  const decoded: Record<string, any> = {};
  for (const [key, value] of Object.entries(doc.fields)) {
    decoded[key] = decodeFirestoreValue(value);
  }
  return decoded;
}

const FIRESTORE_DOCUMENTS_BASE =
  `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId || "(default)"}/documents`;

async function fetchFirestoreDocWithToken(
  docPath: string,
  idToken: string
): Promise<{ status: "ok"; data: Record<string, any> } | { status: "not_found" } | { status: "forbidden" } | { status: "unavailable" }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${FIRESTORE_DOCUMENTS_BASE}/${docPath}`, {
      method: "GET",
      headers: { Authorization: `Bearer ${idToken}` },
      signal: controller.signal
    });
    if (res.status === 404) return { status: "not_found" };
    if (res.status === 401 || res.status === 403) return { status: "forbidden" };
    if (!res.ok) return { status: "unavailable" };
    const body = await res.json().catch(() => null);
    const decoded = decodeFirestoreDocument(body);
    return decoded ? { status: "ok", data: decoded } : { status: "not_found" };
  } catch {
    return { status: "unavailable" };
  } finally {
    clearTimeout(timer);
  }
}

async function queryPendingSchoolMemberWithToken(
  schoolId: string,
  normalizedEmail: string,
  idToken: string
): Promise<{ status: "found"; role?: string } | { status: "not_found" } | { status: "forbidden" } | { status: "unavailable" }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${FIRESTORE_DOCUMENTS_BASE}:runQuery`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${idToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "schoolMembers" }],
          where: {
            compositeFilter: {
              op: "AND",
              filters: [
                {
                  fieldFilter: {
                    field: { fieldPath: "schoolId" },
                    op: "EQUAL",
                    value: { stringValue: schoolId }
                  }
                },
                {
                  fieldFilter: {
                    field: { fieldPath: "email" },
                    op: "EQUAL",
                    value: { stringValue: normalizedEmail }
                  }
                }
              ]
            }
          },
          limit: 5
        }
      }),
      signal: controller.signal
    });
    if (res.status === 401 || res.status === 403) return { status: "forbidden" };
    if (!res.ok) return { status: "unavailable" };
    const rows = await res.json().catch(() => null);
    if (!Array.isArray(rows)) return { status: "not_found" };
    for (const row of rows) {
      const doc = decodeFirestoreDocument(row?.document);
      if (
        doc &&
        doc.schoolId === schoolId &&
        typeof doc.email === "string" &&
        doc.email.trim().toLowerCase() === normalizedEmail
      ) {
        return { status: "found", role: typeof doc.role === "string" ? doc.role : undefined };
      }
    }
    return { status: "not_found" };
  } catch {
    return { status: "unavailable" };
  } finally {
    clearTimeout(timer);
  }
}

export interface WorkspaceInviteCheckParams {
  user: VerifiedTokenPayload;
  idToken?: string;
  targetEmail: string;
  schoolId?: string;
  programId?: string;
  inviteDocId?: string;
}

export type WorkspaceInviteCheckResult =
  | { authorized: true }
  | { authorized: false; status: 400 | 403 | 503; error: string };

async function defaultVerifyWorkspaceInviteAuthorization(
  params: WorkspaceInviteCheckParams
): Promise<WorkspaceInviteCheckResult> {
  const { user, idToken, targetEmail, schoolId, programId, inviteDocId } = params;
  const normalizedTarget = targetEmail.trim().toLowerCase();

  if (user.emailVerified !== true) {
    return {
      authorized: false,
      status: 403,
      error: "A verified email address is required to send workspace invitations."
    };
  }

  if (isVerifiedSuperAdminUser(user)) {
    return { authorized: true };
  }

  const cleanSchoolId = typeof schoolId === "string" ? schoolId.trim() : "";
  const cleanProgramId = typeof programId === "string" ? programId.trim() : "";
  const cleanInviteDocId = typeof inviteDocId === "string" ? inviteDocId.trim() : "";

  if (!cleanSchoolId && !cleanProgramId) {
    return {
      authorized: false,
      status: 403,
      error: "Workspace membership verification (schoolId or programId) is required to send invitations."
    };
  }

  if (!idToken) {
    return {
      authorized: false,
      status: 403,
      error: "Missing session token for workspace verification."
    };
  }

  if (cleanSchoolId) {
    if (!VALID_DOC_ID_REGEX.test(cleanSchoolId) || cleanSchoolId.startsWith("personal_")) {
      return {
        authorized: false,
        status: 403,
        error: "Invalid or unauthorized school workspace for multi-teacher invitations."
      };
    }

    const schoolRes = await fetchFirestoreDocWithToken(`schools/${encodeURIComponent(cleanSchoolId)}`, idToken);
    if (schoolRes.status === "unavailable") {
      return {
        authorized: false,
        status: 503,
        error: "Unable to verify school workspace authorization right now."
      };
    }

    let isSchoolAdminCaller = schoolRes.status === "ok" && schoolRes.data.adminId === user.uid;
    if (!isSchoolAdminCaller) {
      const callerMemberRes = await fetchFirestoreDocWithToken(`schoolMembers/${encodeURIComponent(user.uid)}`, idToken);
      if (callerMemberRes.status === "unavailable") {
        return {
          authorized: false,
          status: 503,
          error: "Unable to verify school administrator role right now."
        };
      }
      if (
        callerMemberRes.status === "ok" &&
        callerMemberRes.data.schoolId === cleanSchoolId &&
        callerMemberRes.data.role === "admin"
      ) {
        isSchoolAdminCaller = true;
      }
    }

    if (!isSchoolAdminCaller) {
      return {
        authorized: false,
        status: 403,
        error: "Only school administrators may send faculty invitations for this school."
      };
    }

    // Verify the recipient was legitimately added to the school's schoolMembers roster
    if (cleanInviteDocId) {
      if (!VALID_DOC_ID_REGEX.test(cleanInviteDocId)) {
        return { authorized: false, status: 400, error: "Invalid invite document identifier." };
      }
      const inviteDocRes = await fetchFirestoreDocWithToken(
        `schoolMembers/${encodeURIComponent(cleanInviteDocId)}`,
        idToken
      );
      if (inviteDocRes.status === "unavailable") {
        return { authorized: false, status: 503, error: "Unable to verify school faculty roster right now." };
      }
      if (
        inviteDocRes.status === "ok" &&
        inviteDocRes.data.schoolId === cleanSchoolId &&
        typeof inviteDocRes.data.email === "string" &&
        inviteDocRes.data.email.trim().toLowerCase() === normalizedTarget
      ) {
        return { authorized: true };
      }
    }

    const rosterQuery = await queryPendingSchoolMemberWithToken(cleanSchoolId, normalizedTarget, idToken);
    if (rosterQuery.status === "unavailable") {
      return { authorized: false, status: 503, error: "Unable to verify school faculty roster right now." };
    }
    if (rosterQuery.status === "found") {
      return { authorized: true };
    }

    return {
      authorized: false,
      status: 403,
      error: "Recipient must be added to your school's faculty roster before sending an email invitation."
    };
  }

  // Coaching Academy workspace invite verification
  if (!VALID_DOC_ID_REGEX.test(cleanProgramId)) {
    return { authorized: false, status: 403, error: "Invalid coaching program identifier." };
  }

  const progRes = await fetchFirestoreDocWithToken(`academic_programs/${encodeURIComponent(cleanProgramId)}`, idToken);
  if (progRes.status === "unavailable") {
    return { authorized: false, status: 503, error: "Unable to verify coaching academy authorization right now." };
  }
  if (progRes.status !== "ok") {
    return { authorized: false, status: 403, error: "You do not have permission to invite coaches for this academy." };
  }

  const prog = progRes.data;
  const coachUids = Array.isArray(prog.coachUids) ? prog.coachUids : [];
  const isAuthorizedCoach = prog.headCoachId === user.uid || coachUids.includes(user.uid);
  if (!isAuthorizedCoach) {
    return { authorized: false, status: 403, error: "Only academy head coaches or roster coaches may invite colleagues." };
  }

  const coachEmails = Array.isArray(prog.coachEmails)
    ? prog.coachEmails.map((e: unknown) => String(e || "").trim().toLowerCase())
    : [];
  const teachersList = Array.isArray(prog.teachersList) ? prog.teachersList : [];
  const targetInRoster =
    coachEmails.includes(normalizedTarget) ||
    teachersList.some((t: any) => String(t?.email || "").trim().toLowerCase() === normalizedTarget);

  if (!targetInRoster) {
    return {
      authorized: false,
      status: 403,
      error: "Recipient must be added to the academy coach roster before dispatching an invitation."
    };
  }

  return { authorized: true };
}

export const workspaceInviteVerifier = {
  verify: defaultVerifyWorkspaceInviteAuthorization
};

const getAI = () => {
  const geminiKeys = getGeminiKeys();

  return {
    hasGemini: geminiKeys.length > 0,
    geminiCount: geminiKeys.length
  };
};

// API Router
const apiRouter = express.Router();

// Enforce strict security headers on all API endpoints
apiRouter.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  res.setHeader("Cache-Control", "no-store");
  next();
});

apiRouter.get("/health", (req, res) => {
  // Minimal public health: no config fingerprinting (audit 2026-12-30).
  // Detailed AI/email status is admin-only (/email/status, /ai/test).
  res.json({ status: "ok" });
});

// Check transactional email service configuration (Admin Only)
apiRouter.get("/email/status", requireAdmin, (req: AuthenticatedRequest, res) => {
  if (!applyRateLimit(res, `email_status_${req.user!.uid}`, 60, 60 * 1000, "Too many status requests.")) {
    return;
  }
  try {
    const config = getEmailConfig();
    res.json(config);
  } catch (err: any) {
    console.error("Email status error:", err);
    res.status(500).json({ configured: false, error: "Failed to read email status" });
  }
});

// Check Brevo specific live account & sender verification status (Admin Only)
apiRouter.get("/email/brevo/status", requireAdmin, async (req: AuthenticatedRequest, res) => {
  if (!applyRateLimit(res, `email_brevo_status_${req.user!.uid}`, 30, 60 * 1000, "Too many Brevo status requests.")) {
    return;
  }
  try {
    const status = await checkBrevoStatus();
    res.json(status);
  } catch (err: any) {
    console.warn("Brevo status inspection warning:", err?.message || "unknown");
    res.status(500).json({ 
      configured: false, 
      connected: false, 
      apiKeyFound: false, 
      fromEmail: "admin@smartpeindia.app",
      senderVerified: false, 
      error: "Failed to inspect Brevo status" 
    });
  }
});

// Send a test email via active provider (Admin Only, restricted recipient allowlist)
apiRouter.post("/email/test", requireAdmin, async (req: AuthenticatedRequest, res) => {
  if (!applyRateLimit(res, `email_test_${req.user!.uid}`, 10, 60 * 1000, "Too many test email requests.")) {
    return;
  }
  try {
    const { toEmail } = req.body || {};
    const defaultTarget = req.user?.email || process.env.ADMIN_ALERT_EMAIL || "contact@smartpeindia.app";
    const targetEmail = (toEmail !== undefined && toEmail !== null && String(toEmail).trim() !== "")
      ? String(toEmail).trim()
      : defaultTarget;

    if (!isValidEmailAddress(targetEmail)) {
      return res.status(400).json({ success: false, error: "Valid recipient email address is required" });
    }

    const normalizedTarget = targetEmail.toLowerCase();
    const isSelfAdmin = req.user?.email && normalizedTarget === req.user.email.toLowerCase();
    if (!isSelfAdmin && !isApprovedAdminAlertEmail(normalizedTarget)) {
      return res.status(403).json({
        success: false,
        error: "Test emails may only be sent to verified platform administrator addresses."
      });
    }

    const config = getEmailConfig();
    const testSubject = `SmartPE India - Brevo Email Configuration Test`;
    const sentAtUtc = new Date().toUTCString();
    const testHtml = `
      <!DOCTYPE html>
      <html>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8fafc; padding: 32px 16px; margin: 0;">
        <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          <div style="background-color: #0D2B52; padding: 28px; text-align: center; color: #ffffff;">
            <h1 style="margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; text-transform: uppercase;">SmartPE India</h1>
            <p style="margin: 4px 0 0 0; color: #D4A017; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px;">Email Service Verification</p>
          </div>
          <div style="padding: 28px 24px; color: #334155; line-height: 1.6;">
            <div style="display: inline-block; background-color: #dcfce7; color: #15803d; font-weight: 800; font-size: 12px; padding: 4px 12px; border-radius: 9999px; text-transform: uppercase; margin-bottom: 16px;">
              Brevo Connection Successful
            </div>
            <h2 style="color: #0D2B52; font-size: 18px; margin: 0 0 12px 0;">Your Brevo Transactional Email is Active!</h2>
            <p style="margin: 0 0 16px 0; font-size: 14px;">
              Your SmartPE India portal email integration is configured and verified.
            </p>
            <div style="background-color: #f1f5f9; border-radius: 10px; padding: 14px 16px; margin: 20px 0; font-size: 13px;">
              <p style="margin: 3px 0;"><strong>Active Provider:</strong> ${escapeHtml(config.provider.toUpperCase())}</p>
              <p style="margin: 3px 0;"><strong>Sender Address:</strong> ${escapeHtml(config.fromEmail)}</p>
              <p style="margin: 3px 0;"><strong>Delivered To:</strong> ${escapeHtml(targetEmail)}</p>
              <p style="margin: 3px 0;"><strong>Sent At:</strong> ${escapeHtml(sentAtUtc)}</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
    const testText = `SmartPE India - Email Configuration Test\n\nProvider: ${config.provider}\nSender: ${config.fromEmail}\nRecipient: ${targetEmail}\nTimestamp: ${new Date().toISOString()}`;

    const result = await dispatchEmail(targetEmail, testSubject, testHtml, testText);

    res.json({
      success: result.success,
      message: result.message,
      provider: result.provider,
      recipient: targetEmail,
      config: {
        configured: config.configured,
        provider: config.provider,
        fromEmail: config.fromEmail
      }
    });
  } catch (error: any) {
    console.warn("Test email dispatch warning:", error?.message || "unknown");
    res.status(500).json({ success: false, error: "Failed to dispatch test email" });
  }
});

// =========================================================================
// Real-time System Telemetry, Incident Logging & WhatsApp / Email Alerts
// =========================================================================
interface TelemetryConfig {
  adminAlertEmail: string;
  adminWhatsAppNumber: string;
  personalWhatsAppNumber: string;
  emailAlertsEnabled: boolean;
}

const telemetryConfig: TelemetryConfig = {
  adminAlertEmail: process.env.ADMIN_ALERT_EMAIL || "contact@smartpeindia.app",
  adminWhatsAppNumber: (process.env.ADMIN_WHATSAPP_NUMBER || "").replace(/[^0-9]/g, ""),
  personalWhatsAppNumber: (process.env.ADMIN_PERSONAL_WHATSAPP || "").replace(/[^0-9]/g, ""),
  emailAlertsEnabled: true
};

function normalizeWhatsAppDigits(raw: unknown): string {
  const digits = String(raw || "").replace(/[^0-9]/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return "";
}

function getAdminWhatsAppRecipients(): string[] {
  const candidates = [
    telemetryConfig.adminWhatsAppNumber,
    telemetryConfig.personalWhatsAppNumber,
    ...(String(process.env.ADMIN_WHATSAPP_NUMBERS || "").split(","))
  ];
  const unique = new Set<string>();
  for (const c of candidates) {
    const clean = normalizeWhatsAppDigits(c);
    if (clean) unique.add(clean);
  }
  return Array.from(unique);
}

function isSafeWebhookUrl(rawUrl: unknown): boolean {
  if (typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === "localhost" ||
      host === "::1" ||
      host.endsWith(".local") ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function dispatchWhatsAppToAdmins(
  messageText: string,
  metadata: { category: string; incidentId: string; senderContact?: string }
): Promise<{ sentCount: number; attempted: number; provider: "whatsapp_cloud" | "webhook" | "unconfigured" }> {
  const recipients = getAdminWhatsAppRecipients();
  if (recipients.length === 0) {
    return { sentCount: 0, attempted: 0, provider: "unconfigured" };
  }

  const cloudToken = process.env.WHATSAPP_CLOUD_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  let sentCount = 0;

  if (cloudToken && phoneNumberId && /^[0-9]{5,30}$/.test(phoneNumberId)) {
    const endpoint = `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`;
    for (const to of recipients) {
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${cloudToken}`
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to,
            type: "text",
            text: { preview_url: false, body: messageText.slice(0, 1500) }
          })
        });
        if (res.ok) sentCount++;
      } catch {
        // Non-blocking per-recipient WhatsApp push
      }
    }
    return { sentCount, attempted: recipients.length, provider: "whatsapp_cloud" };
  }

  const webhookUrl = process.env.WHATSAPP_WEBHOOK_URL?.trim();
  if (webhookUrl && isSafeWebhookUrl(webhookUrl)) {
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipients,
          message: messageText.slice(0, 1500),
          category: metadata.category,
          incidentId: metadata.incidentId,
          senderContact: metadata.senderContact || "",
          timestamp: new Date().toISOString()
        })
      });
      if (res.ok) {
        return { sentCount: recipients.length, attempted: recipients.length, provider: "webhook" };
      }
    } catch {
      // Non-blocking webhook push
    }
  }

  return { sentCount: 0, attempted: recipients.length, provider: "unconfigured" };
}

const ALLOWED_INCIDENT_CATEGORIES = new Set([
  "AI_GENERATION_FAILED",
  "AUTH_LOGIN_FAILED",
  "FITNESS_TEST_FAILED",
  "TOURNAMENT_CHECKIN_FAILED",
  "CRITICAL_RUNTIME_ERROR",
  "USER_FEEDBACK",
  "WHATSAPP_SUPPORT",
  "SYSTEM_INCIDENT"
]);

const storedIncidents: IncidentEmailData[] = [];
export const recentAlertTimestamps = new Map<string, number>();

export function shouldThrottleAlert(dedupKey: string, now = Date.now()): boolean {
  const lastAlertTime = recentAlertTimestamps.get(dedupKey) || 0;
  if (now - lastAlertTime <= ALERT_DEDUP_WINDOW_MS) {
    return true;
  }
  for (const [key, ts] of recentAlertTimestamps.entries()) {
    if (now - ts > ALERT_DEDUP_WINDOW_MS) {
      recentAlertTimestamps.delete(key);
    }
  }
  while (recentAlertTimestamps.size >= MAX_RECENT_ALERT_ENTRIES) {
    const oldestKey = recentAlertTimestamps.keys().next().value;
    if (oldestKey === undefined) break;
    recentAlertTimestamps.delete(oldestKey);
  }
  recentAlertTimestamps.delete(dedupKey);
  recentAlertTimestamps.set(dedupKey, now);
  return false;
}

// POST /api/support/message - Private support & WhatsApp relay (Never exposes admin numbers to callers)
apiRouter.post("/support/message", optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const clientIp = getClientIp(req);
    const rateKey = req.user?.uid ? `support_u_${req.user.uid}` : `support_ip_${clientIp}`;
    const maxPerMinute = req.user?.uid ? 20 : 10;
    const rl = checkRateLimit(rateKey, maxPerMinute, 60 * 1000);
    if (!rl.allowed) {
      res.setHeader("Retry-After", String(rl.retryAfter || 60));
      return res.status(429).json({ success: false, error: "Too many support messages. Please wait a minute." });
    }

    if (!isPlainObject(req.body)) {
      return res.status(400).json({ success: false, error: "Invalid request payload." });
    }

    const {
      message,
      senderContact = "",
      senderName = "",
      schoolName = "",
      topic = "Support",
      channel = "whatsapp",
      pageUrl,
      recentIncident
    } = req.body;

    if (typeof message !== "string" || !message.trim() || message.trim().length > 1500) {
      return res.status(400).json({ success: false, error: "Please enter a valid message (up to 1500 characters)." });
    }
    if (typeof senderContact !== "string" || senderContact.length > 160) {
      return res.status(400).json({ success: false, error: "Invalid contact detail." });
    }
    if (typeof senderName !== "string" || senderName.length > 120) {
      return res.status(400).json({ success: false, error: "Invalid sender name." });
    }
    if (typeof schoolName !== "string" || schoolName.length > 160) {
      return res.status(400).json({ success: false, error: "Invalid school name." });
    }

    const cleanMessage = message.trim();
    const cleanContact = senderContact.replace(/[\r\n\t]+/g, " ").trim().slice(0, 160);
    const cleanSenderName = senderName.replace(/[\r\n\t]+/g, " ").trim().slice(0, 100);
    const cleanSchool = schoolName.replace(/[\r\n\t]+/g, " ").trim().slice(0, 120);
    const cleanTopic = typeof topic === "string" ? topic.trim().slice(0, 60) : "Support";
    const isWhatsAppChannel = channel === "whatsapp" || channel === "contact";
    const incidentId = "sup_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const timestamp = new Date().toISOString();
    const cleanPageUrl = sanitizePageUrl(typeof pageUrl === "string" ? pageUrl : undefined);
    const sanitizedRecent = recentIncident && typeof recentIncident === "object"
      ? sanitizeTelemetryDetails(recentIncident)
      : undefined;

    const supportEntry: IncidentEmailData = {
      incidentId,
      category: isWhatsAppChannel ? "WHATSAPP_SUPPORT" : "USER_FEEDBACK",
      title: `${cleanTopic}: ${redactFreeTextPII(cleanMessage).slice(0, 80)}`,
      message: cleanMessage,
      module: isWhatsAppChannel ? "WhatsApp Support Desk" : "Issue Reporter",
      details: {
        channel,
        schoolName: cleanSchool || undefined,
        recentIncident: sanitizedRecent
      },
      userContext: {
        role: req.user?.uid ? "Authenticated User" : "Guest Visitor",
        isGuest: !req.user?.uid,
        pageUrl: cleanPageUrl
      },
      userContact: cleanContact || req.user?.email || "",
      senderName: cleanSenderName || undefined,
      userNote: cleanMessage,
      timestamp
    };

    storedIncidents.unshift(supportEntry);
    if (storedIncidents.length > 100) {
      storedIncidents.pop();
    }

    const waBody =
      `*SmartPE India ${isWhatsAppChannel ? "WhatsApp Support" : "Issue Report"}*\n` +
      (cleanSenderName ? `*From:* ${cleanSenderName}\n` : "") +
      (cleanSchool ? `*School:* ${cleanSchool}\n` : "") +
      (cleanContact ? `*Reply To:* ${cleanContact}\n` : "") +
      `*Topic:* ${cleanTopic}\n` +
      `*Message:* ${cleanMessage.slice(0, 800)}`;

    const waResult = await dispatchWhatsAppToAdmins(waBody, {
      category: supportEntry.category,
      incidentId,
      senderContact: cleanContact
    });

    let emailDispatched = false;
    if (telemetryConfig.emailAlertsEnabled && telemetryConfig.adminAlertEmail && isApprovedAdminAlertEmail(telemetryConfig.adminAlertEmail)) {
      try {
        const emailTpl = buildAdminIncidentAlertEmail(supportEntry);
        const dispatchRes = await dispatchEmail(
          telemetryConfig.adminAlertEmail,
          emailTpl.subject,
          emailTpl.html,
          emailTpl.text
        );
        emailDispatched = dispatchRes.success;
      } catch (emailErr: any) {
        console.warn("Support notification email warning:", emailErr?.message || "unknown");
      }
    }

    // Honest delivery: only claim success if something actually dispatched.
    // Incidents are in-memory only, so an undelivered message is NOT saved.
    if (!emailDispatched && waResult.sentCount === 0) {
      return res.status(502).json({
        success: false,
        incidentId,
        delivered: { email: false, whatsappCount: 0 },
        error:
          "We could not deliver your message right now. Please email contact@smartpeindia.app.",
        timestamp
      });
    }

    // Never return admin phone numbers or WhatsApp URLs to callers
    res.json({
      success: true,
      incidentId,
      delivered: {
        email: emailDispatched,
        whatsappCount: waResult.sentCount
      },
      message: "Your message has been delivered privately to SmartPE India Support.",
      timestamp
    });
  } catch (err: any) {
    console.error("Support message relay error:", err?.message || err);
    res.status(500).json({ success: false, error: "Failed to deliver support message." });
  }
});

// POST /api/telemetry/incident - Rate-limited, input-validated, PII-redacted incident ingestion
apiRouter.post("/telemetry/incident", optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const clientIp = getClientIp(req);
    const rateKey = req.user?.uid ? `telemetry_u_${req.user.uid}` : `telemetry_ip_${clientIp}`;
    const maxPerMinute = req.user?.uid ? 30 : 15;
    const rl = checkRateLimit(rateKey, maxPerMinute, 60 * 1000);
    if (!rl.allowed) {
      res.setHeader("Retry-After", String(rl.retryAfter || 60));
      return res.status(429).json({ error: "Rate limit exceeded for telemetry" });
    }

    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ success: false, error: "Invalid telemetry payload." });
    }

    const {
      category = "SYSTEM_INCIDENT",
      title = "Unexpected Error",
      message = "",
      module = "General",
      details,
      userContext = {},
      userNote
    } = req.body;

    if (typeof category !== "string" || !ALLOWED_INCIDENT_CATEGORIES.has(category)) {
      return res.status(400).json({ success: false, error: "Invalid incident category." });
    }
    if (typeof title !== "string" || typeof module !== "string") {
      return res.status(400).json({ success: false, error: "Invalid incident title or module." });
    }
    if (typeof message !== "string" || (!message.trim() && !title.trim())) {
      return res.status(400).json({ success: false, error: "Incident message is required." });
    }
    if (userNote !== undefined && typeof userNote !== "string") {
      return res.status(400).json({ success: false, error: "Invalid feedback note." });
    }

    const incidentId = "inc_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const timestamp = new Date().toISOString();

    // Filter out benign / transient dev environment noise
    const combinedErrorText = `${category} ${title} ${message} ${typeof details === 'object' ? JSON.stringify(details) : String(details || '')}`.toLowerCase();
    const isBenign = [
      'websocket',
      '@vite/client',
      'vite',
      'hmr',
      'resizeobserver',
      'aborterror',
      'canceled',
      'cancelled'
    ].some(pat => combinedErrorText.includes(pat));

    if (isBenign) {
      return res.json({
        success: true,
        ignored: true,
        incidentId,
        message: "Benign environment event ignored"
      });
    }

    const sanitizedTitle = redactFreeTextPII(title.trim()).slice(0, 140) || "Unexpected Error";
    const sanitizedMessage = redactFreeTextPII(message.trim()).slice(0, 500) || "No message provided";
    const sanitizedModule = redactFreeTextPII(module.trim()).slice(0, 80) || "General";
    const sanitizedNote = typeof userNote === "string" ? redactFreeTextPII(userNote.trim()).slice(0, 500) : undefined;
    const sanitizedDetails = sanitizeTelemetryDetails(details);
    const sanitizedPageUrl = sanitizePageUrl((userContext as any)?.pageUrl);

    // Strip all sensitive user context (email, uid, userAgent, contact)
    const incidentData: IncidentEmailData = {
      incidentId,
      category,
      title: sanitizedTitle,
      message: sanitizedMessage,
      module: sanitizedModule,
      details: sanitizedDetails,
      userContext: {
        role: req.user?.uid ? "Authenticated User" : "Guest Visitor",
        isGuest: !req.user?.uid,
        pageUrl: sanitizedPageUrl
      },
      userNote: sanitizedNote,
      timestamp
    };

    // Store in-memory (max 100)
    storedIncidents.unshift(incidentData);
    if (storedIncidents.length > 100) {
      storedIncidents.pop();
    }

    const waText = `*SmartPE Alert: ${category}*\n` +
      `*Module:* ${sanitizedModule}\n` +
      `*Issue:* ${sanitizedTitle}\n` +
      `*Details:* ${sanitizedMessage.slice(0, 140)}\n` +
      `*Session:* ${req.user?.uid ? "Authenticated User" : "Guest Visitor"}`;

    let emailDispatched = false;
    let emailMessage = "Email alerts disabled";

    const dedupKey = `${category}:${sanitizedModule}:${sanitizedMessage.slice(0, 60)}`;
    const now = Date.now();

    if (!shouldThrottleAlert(dedupKey, now)) {
      await dispatchWhatsAppToAdmins(waText, { category, incidentId }).catch(() => {});

      if (telemetryConfig.emailAlertsEnabled && telemetryConfig.adminAlertEmail && isApprovedAdminAlertEmail(telemetryConfig.adminAlertEmail)) {
        try {
          const emailTpl = buildAdminIncidentAlertEmail(incidentData);
          const dispatchRes = await dispatchEmail(
            telemetryConfig.adminAlertEmail,
            emailTpl.subject,
            emailTpl.html,
            emailTpl.text
          );
          emailDispatched = dispatchRes.success;
          emailMessage = dispatchRes.message;
        } catch (emailErr: any) {
          console.warn("Failed to dispatch incident email alert:", emailErr?.message || "unknown");
          emailMessage = "Alert delivery failed";
        }
      }
    } else {
      emailMessage = "Throttled (similar alert sent within last 2 minutes)";
    }

    // Never expose admin WhatsApp numbers or WhatsApp links in public telemetry responses
    res.json({
      success: true,
      incidentId,
      emailDispatched,
      emailMessage,
      timestamp
    });
  } catch (err: any) {
    console.error("Telemetry ingestion error:", err?.message || err);
    res.status(500).json({ success: false, error: "Failed to ingest telemetry" });
  }
});

// GET /api/telemetry/incidents - Retrieve captured incidents for System Health dashboard (Admin Only)
apiRouter.get("/telemetry/incidents", requireAdmin, (req: AuthenticatedRequest, res) => {
  if (!applyRateLimit(res, `telemetry_list_${req.user!.uid}`, 60, 60 * 1000, "Rate limit exceeded.")) {
    return;
  }
  try {
    const stats = {
      total: storedIncidents.length,
      aiQuota: storedIncidents.filter(i => i.category === 'AI_GENERATION_FAILED').length,
      auth: storedIncidents.filter(i => i.category === 'AUTH_LOGIN_FAILED').length,
      fitness: storedIncidents.filter(i => i.category === 'FITNESS_TEST_FAILED').length,
      tournament: storedIncidents.filter(i => i.category === 'TOURNAMENT_CHECKIN_FAILED').length,
      userReports: storedIncidents.filter(i => !!i.userNote || i.category === 'USER_FEEDBACK' || i.category === 'WHATSAPP_SUPPORT').length
    };
    res.json({ success: true, incidents: storedIncidents, stats });
  } catch (err: any) {
    res.status(500).json({ success: false, error: "Failed to retrieve incidents" });
  }
});

// DELETE /api/telemetry/incidents - Clear captured incident logs (Admin Only)
apiRouter.delete("/telemetry/incidents", requireAdmin, (req: AuthenticatedRequest, res) => {
  if (!applyRateLimit(res, `telemetry_clear_${req.user!.uid}`, 20, 60 * 1000, "Rate limit exceeded.")) {
    return;
  }
  try {
    storedIncidents.length = 0;
    res.json({ success: true, message: "Incident logs cleared" });
  } catch (err: any) {
    res.status(500).json({ success: false, error: "Failed to clear incidents" });
  }
});

// GET /api/telemetry/config - Read alert config (Admin Only)
apiRouter.get("/telemetry/config", requireAdmin, (req: AuthenticatedRequest, res) => {
  if (!applyRateLimit(res, `telemetry_cfg_get_${req.user!.uid}`, 60, 60 * 1000, "Rate limit exceeded.")) {
    return;
  }
  res.json({
    success: true,
    config: telemetryConfig
  });
});

// POST /api/telemetry/config - Update alert config (Admin Only + recipient allowlist)
apiRouter.post("/telemetry/config", requireAdmin, (req: AuthenticatedRequest, res) => {
  if (!applyRateLimit(res, `telemetry_cfg_post_${req.user!.uid}`, 20, 60 * 1000, "Rate limit exceeded.")) {
    return;
  }
  try {
    const { adminAlertEmail, adminWhatsAppNumber, personalWhatsAppNumber, emailAlertsEnabled } = req.body || {};
    if (adminAlertEmail !== undefined) {
      if (!isValidEmailAddress(adminAlertEmail)) {
        return res.status(400).json({ success: false, error: "Valid adminAlertEmail is required." });
      }
      if (!isApprovedAdminAlertEmail(adminAlertEmail)) {
        return res.status(403).json({
          success: false,
          error: "Alert email must be a verified platform administrator address."
        });
      }
      telemetryConfig.adminAlertEmail = adminAlertEmail.trim().toLowerCase();
    }
    if (adminWhatsAppNumber !== undefined) {
      if (typeof adminWhatsAppNumber !== 'string') {
        return res.status(400).json({ success: false, error: "Invalid WhatsApp number format." });
      }
      const digits = normalizeWhatsAppDigits(adminWhatsAppNumber);
      if (!digits) {
        return res.status(400).json({ success: false, error: "WhatsApp number must contain 10 to 15 digits." });
      }
      telemetryConfig.adminWhatsAppNumber = digits;
    }
    if (personalWhatsAppNumber !== undefined) {
      if (typeof personalWhatsAppNumber !== 'string') {
        return res.status(400).json({ success: false, error: "Invalid personal WhatsApp number format." });
      }
      if (personalWhatsAppNumber.trim() === "") {
        telemetryConfig.personalWhatsAppNumber = "";
      } else {
        const digits = normalizeWhatsAppDigits(personalWhatsAppNumber);
        if (!digits) {
          return res.status(400).json({ success: false, error: "Personal WhatsApp number must contain 10 to 15 digits." });
        }
        telemetryConfig.personalWhatsAppNumber = digits;
      }
    }
    if (emailAlertsEnabled !== undefined) {
      if (typeof emailAlertsEnabled !== 'boolean') {
        return res.status(400).json({ success: false, error: "emailAlertsEnabled must be a boolean." });
      }
      telemetryConfig.emailAlertsEnabled = emailAlertsEnabled;
    }
    res.json({ success: true, config: telemetryConfig });
  } catch (err: any) {
    res.status(500).json({ success: false, error: "Failed to update telemetry config" });
  }
});

// POST /api/telemetry/test-alert - Trigger verification test alert (Admin Only + recipient allowlist)
apiRouter.post("/telemetry/test-alert", requireAdmin, async (req: AuthenticatedRequest, res) => {
  if (!applyRateLimit(res, `telemetry_test_alert_${req.user!.uid}`, 10, 60 * 1000, "Too many test alert requests.")) {
    return;
  }
  try {
    const { targetEmail, targetPhone } = req.body || {};
    const emailToUse = (targetEmail !== undefined && targetEmail !== null && String(targetEmail).trim() !== "")
      ? String(targetEmail).trim()
      : telemetryConfig.adminAlertEmail;

    if (!isValidEmailAddress(emailToUse)) {
      return res.status(400).json({ success: false, error: "Valid targetEmail is required." });
    }

    const normalizedTarget = emailToUse.toLowerCase();
    const isSelfAdmin = req.user?.email && normalizedTarget === req.user.email.toLowerCase();
    if (!isSelfAdmin && !isApprovedAdminAlertEmail(normalizedTarget)) {
      return res.status(403).json({
        success: false,
        error: "Alert tests may only be sent to verified platform administrator addresses."
      });
    }

    let phoneToUse = telemetryConfig.personalWhatsAppNumber || telemetryConfig.adminWhatsAppNumber;
    if (targetPhone !== undefined && targetPhone !== null && String(targetPhone).trim() !== "") {
      const digits = normalizeWhatsAppDigits(targetPhone);
      if (!digits) {
        return res.status(400).json({ success: false, error: "targetPhone must contain 10 to 15 digits." });
      }
      phoneToUse = digits;
    }

    const testIncident: IncidentEmailData = {
      incidentId: "test_" + Date.now().toString(36),
      category: "WHATSAPP_SUPPORT",
      title: "Test Alert: Private Support & Telemetry Verification",
      message: "This is a simulated verification alert confirming your private Email & dual-WhatsApp notification channels.",
      module: "Admin Telemetry Hub",
      details: {
        testMode: true,
        testedBy: "Platform Administrator",
        serverTime: new Date().toISOString()
      },
      userContext: {
        role: "System Administrator",
        isGuest: false,
        pageUrl: "https://smartpeindia.app/#logs"
      },
      timestamp: new Date().toISOString()
    };

    const emailTpl = buildAdminIncidentAlertEmail(testIncident);
    const emailRes = await dispatchEmail(emailToUse, emailTpl.subject, emailTpl.html, emailTpl.text);

    const waText = `*SmartPE Test Alert: Notifications Working!*\n` +
      `*System Status:* Active & Private\n` +
      `*Time:* ${new Date().toLocaleTimeString()} IST`;
    const waPushRes = await dispatchWhatsAppToAdmins(waText, { category: "WHATSAPP_SUPPORT", incidentId: testIncident.incidentId });
    const whatsappAlertUrl = phoneToUse ? `https://api.whatsapp.com/send?phone=${phoneToUse}&text=${encodeURIComponent(waText)}` : undefined;

    res.json({
      success: true,
      emailResult: emailRes,
      whatsappPushResult: waPushRes,
      whatsappAlertUrl,
      recipientEmail: emailToUse,
      recipientPhones: getAdminWhatsAppRecipients()
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: "Failed to trigger test alert" });
  }
});

// Automated Corporate Welcome Email endpoint
// Security: Non-admin callers may only trigger welcome emails for their own Firebase Auth email address.
// Verified platform super admins may send via the internal Brand Welcome Hub.
apiRouter.post("/email/welcome", requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!applyRateLimit(res, `email_welcome_${req.user!.uid}`, 5, 60 * 1000, "Too many welcome email requests. Please try again in a minute.")) {
    return;
  }
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ success: false, error: "Invalid JSON request body." });
    }

    const { toEmail, email, recipientName, displayName, name, schoolName, uid } = req.body;
    const rawTarget = toEmail || email;
    const targetName = recipientName || displayName || name || "";

    if (!isValidEmailAddress(rawTarget)) {
      return res.status(400).json({ success: false, error: "Valid recipient email address is required" });
    }
    if (typeof targetName !== "string" || targetName.length > 120) {
      return res.status(400).json({ success: false, error: "Invalid recipientName parameter." });
    }
    if (schoolName !== undefined && (typeof schoolName !== "string" || schoolName.length > 160)) {
      return res.status(400).json({ success: false, error: "Invalid schoolName parameter." });
    }

    const targetEmail = rawTarget.trim();
    const normalizedTarget = targetEmail.toLowerCase();
    const callerEmail = (req.user?.email || "").trim().toLowerCase();
    const isSuperAdmin = isVerifiedSuperAdminUser(req.user);

    if (!isSuperAdmin && (!callerEmail || normalizedTarget !== callerEmail)) {
      return res.status(403).json({
        success: false,
        error: "You may only trigger a welcome email to your own registered email address."
      });
    }

    const { subject, html, text } = buildCorporateWelcomeEmail(targetName, typeof schoolName === "string" ? schoolName : undefined);
    const result = await dispatchEmail(targetEmail, subject, html, text);

    res.json({
      success: result.success,
      message: result.message,
      provider: result.provider,
      recipient: targetEmail,
      uid: typeof uid === "string" ? uid : null
    });
  } catch (error: any) {
    console.error("Welcome email error:", error?.message || "unknown");
    res.status(500).json({ success: false, error: "Failed to dispatch welcome email" });
  }
});

// Trigger a specific step of the 3-part nurture sequence (Step 1, 2, or 3) — Platform Super Admin Only
apiRouter.post("/email/nurture/trigger", requireAdmin, async (req: AuthenticatedRequest, res) => {
  if (!applyRateLimit(res, `email_nurture_${req.user!.uid}`, 15, 60 * 1000, "Rate limit exceeded. Please wait a moment.")) {
    return;
  }
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ success: false, error: "Invalid JSON request body." });
    }

    const { toEmail, email, step = 1, recipientName, displayName, name, schoolName } = req.body;
    const rawTarget = toEmail || email;
    const targetName = recipientName || displayName || name || "Physical Education Educator";
    const stepNum = Number(step) as (1 | 2 | 3);

    if (!isValidEmailAddress(rawTarget)) {
      return res.status(400).json({ success: false, error: "Valid recipient email address is required" });
    }
    if (![1, 2, 3].includes(stepNum)) {
      return res.status(400).json({ success: false, error: "Step must be 1 (Welcome), 2 (Lesson Planner), or 3 (Fitness Tests)" });
    }
    if (typeof targetName !== "string" || targetName.length > 120) {
      return res.status(400).json({ success: false, error: "Invalid recipientName parameter." });
    }
    if (schoolName !== undefined && (typeof schoolName !== "string" || schoolName.length > 160)) {
      return res.status(400).json({ success: false, error: "Invalid schoolName parameter." });
    }

    const targetEmail = rawTarget.trim();
    const template = getNurtureEmailTemplate(stepNum, targetName, typeof schoolName === "string" ? schoolName : undefined);
    const result = await dispatchEmail(targetEmail, template.subject, template.html, template.text);

    res.json({
      success: result.success,
      message: `Nurture Part ${stepNum} (${template.stepName}) sent: ${result.message}`,
      step: stepNum,
      stepName: template.stepName,
      triggerDay: template.triggerDay,
      provider: result.provider,
      recipient: targetEmail
    });
  } catch (error: any) {
    console.error("Nurture trigger error:", error?.message || "unknown");
    res.status(500).json({ success: false, error: "Failed to trigger nurture email" });
  }
});

// Automated Teacher / Coach Invite Email endpoint
// Security: Requires verified email + verified school-admin / academy-coach membership AND
// target presence in the corresponding Firestore schoolMembers or academic_programs roster.
apiRouter.post("/email/invite", requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!applyRateLimit(res, `email_invite_${req.user!.uid}`, 15, 60 * 1000, "Too many invite requests. Please wait a minute.")) {
    return;
  }
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ success: false, error: "Invalid JSON request body." });
    }

    const { toEmail, recipientName, schoolName, inviterName, role, schoolId, programId, inviteDocId } = req.body;
    if (!isValidEmailAddress(toEmail)) {
      return res.status(400).json({ success: false, error: "Valid teacher email address is required" });
    }
    if (recipientName !== undefined && (typeof recipientName !== "string" || recipientName.length > 120)) {
      return res.status(400).json({ success: false, error: "Invalid recipientName parameter." });
    }
    if (schoolName !== undefined && (typeof schoolName !== "string" || schoolName.length > 160)) {
      return res.status(400).json({ success: false, error: "Invalid schoolName parameter." });
    }
    if (inviterName !== undefined && (typeof inviterName !== "string" || inviterName.length > 120)) {
      return res.status(400).json({ success: false, error: "Invalid inviterName parameter." });
    }
    if (role !== undefined && (typeof role !== "string" || role.length > 40)) {
      return res.status(400).json({ success: false, error: "Invalid role parameter." });
    }

    const targetEmail = toEmail.trim();
    const authz = await workspaceInviteVerifier.verify({
      user: req.user!,
      idToken: req.authToken,
      targetEmail,
      schoolId: typeof schoolId === "string" ? schoolId : undefined,
      programId: typeof programId === "string" ? programId : undefined,
      inviteDocId: typeof inviteDocId === "string" ? inviteDocId : undefined
    });

    if (!authz.authorized) {
      return res.status(authz.status).json({
        success: false,
        error: authz.error
      });
    }

    const { subject, html, text } = buildTeacherInviteEmail(
      (typeof recipientName === "string" ? recipientName : "") || "Physical Education Educator",
      (typeof schoolName === "string" ? schoolName : "") || "SmartPE India Partner School",
      (typeof inviterName === "string" ? inviterName : "") || req.user?.email || "School Administrator",
      (typeof role === "string" ? role : "") || "teacher"
    );
    const result = await dispatchEmail(targetEmail, subject, html, text);

    res.json({
      success: result.success,
      message: result.message,
      provider: result.provider,
      recipient: targetEmail
    });
  } catch (error: any) {
    console.error("Teacher invite email error:", error?.message || "unknown");
    res.status(500).json({ success: false, error: "Failed to dispatch teacher invite email" });
  }
});

// School Plan & Invoice Request endpoint
apiRouter.post("/billing/invoice-request", optionalAuth, async (req: AuthenticatedRequest, res) => {
  const ipKey = req.user?.uid ? `u_${req.user.uid}` : `ip_${getClientIp(req)}`;
  if (!applyRateLimit(res, `billing_invoice_${ipKey}`, 10, 5 * 60 * 1000, "Too many invoice requests. Please try again shortly.")) {
    return;
  }
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ success: false, error: "Invalid JSON request body." });
    }

    const { planName, billingCycle, schoolName, phone, contactEmail } = req.body;
    if (
      typeof planName !== "string" || !planName.trim() || planName.length > 80 ||
      typeof schoolName !== "string" || !schoolName.trim() || schoolName.length > 160 ||
      typeof phone !== "string" || !phone.trim() || phone.length > 32
    ) {
      return res.status(400).json({ success: false, error: "Valid plan name, school name, and contact phone are required." });
    }
    if (billingCycle !== undefined && (typeof billingCycle !== "string" || billingCycle.length > 32)) {
      return res.status(400).json({ success: false, error: "Invalid billing cycle." });
    }
    const cleanContactEmail = contactEmail !== undefined && contactEmail !== null && String(contactEmail).trim() !== ""
      ? String(contactEmail).trim()
      : undefined;
    if (cleanContactEmail !== undefined && !isValidEmailAddress(cleanContactEmail)) {
      return res.status(400).json({ success: false, error: "Valid contactEmail address is required." });
    }

    const adminEmail = (process.env.ADMIN_ALERT_EMAIL || "contact@smartpeindia.app").trim().toLowerCase();
    if (!isValidEmailAddress(adminEmail) || !isApprovedAdminAlertEmail(adminEmail)) {
      return res.status(500).json({ success: false, error: "Billing notification recipient is not configured." });
    }

    const tpl = buildBillingInvoiceRequestEmail({
      planName: planName.trim(),
      billingCycle: (typeof billingCycle === "string" ? billingCycle : "annual").trim(),
      schoolName: schoolName.trim(),
      phone: phone.trim(),
      contactEmail: cleanContactEmail || req.user?.email
    });

    const result = await dispatchEmail(adminEmail, tpl.subject, tpl.html, tpl.text);
    res.json({
      success: result.success,
      message: result.success
        ? "Invoice & onboarding request received. Our team will reach out shortly."
        : result.message,
      provider: result.provider
    });
  } catch (error: any) {
    console.error("Invoice request error:", error?.message || "unknown");
    res.status(500).json({ success: false, error: "Failed to process invoice request." });
  }
});

// Automated Registration Date Evaluator (supports verified Firebase Bearer auth OR valid x-cron-secret)
apiRouter.post("/email/nurture/evaluate", async (req: AuthenticatedRequest, res, next) => {
  const cronSecret = (process.env.CRON_SECRET || "").trim();
  const rawHeaderSecret = req.headers["x-cron-secret"];
  if (rawHeaderSecret !== undefined) {
    const headerSecret = typeof rawHeaderSecret === "string" ? rawHeaderSecret.trim() : "";
    if (!cronSecret) {
      return res.status(503).json({ success: false, error: "Scheduled nurture service is not configured." });
    }
    if (!timingSafeSecretMatch(headerSecret, cronSecret)) {
      return res.status(403).json({ success: false, error: "Unauthorized scheduled request." });
    }
    (req as any).isCronAuthorized = true;
    return next();
  }
  return requireAuth(req, res, next);
}, async (req: AuthenticatedRequest, res) => {
  const isCron = Boolean((req as any).isCronAuthorized);
  const rlKey = isCron ? `email_nurture_eval_cron_${getClientIp(req)}` : `email_nurture_eval_${req.user!.uid}`;
  if (!applyRateLimit(res, rlKey, 20, 60 * 1000, "Too many nurture evaluation requests.")) {
    return;
  }

  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ success: false, error: "Invalid JSON request body." });
    }

    const { 
      toEmail, 
      email, 
      recipientName, 
      displayName, 
      name, 
      schoolName, 
      createdAt, 
      step1SentAt, 
      step2SentAt, 
      step3SentAt,
      emailOptOut
    } = req.body;

    if (emailOptOut === true) {
      return res.json({
        success: true,
        actionTaken: "opted_out",
        message: "Educator has opted out of onboarding sequence emails."
      });
    }

    const rawTarget = toEmail || email;
    const targetName = recipientName || displayName || name || "Physical Education Educator";

    if (!isValidEmailAddress(rawTarget)) {
      return res.status(400).json({ success: false, error: "Valid email address is required" });
    }
    if (typeof targetName !== "string" || targetName.length > 120) {
      return res.status(400).json({ success: false, error: "Invalid recipientName parameter." });
    }
    if (schoolName !== undefined && (typeof schoolName !== "string" || schoolName.length > 160)) {
      return res.status(400).json({ success: false, error: "Invalid schoolName parameter." });
    }

    const targetEmail = rawTarget.trim();
    const normalizedTarget = targetEmail.toLowerCase();

    if (!isCron) {
      const isSuperAdmin = isVerifiedSuperAdminUser(req.user);
      const callerEmail = (req.user?.email || "").trim().toLowerCase();
      if (!isSuperAdmin) {
        if (req.user?.emailVerified !== true || !callerEmail || normalizedTarget !== callerEmail) {
          return res.status(403).json({
            success: false,
            error: "Educators may only evaluate onboarding emails for their own verified email address."
          });
        }
      }
    }

    const now = new Date();
    const regDate = createdAt ? new Date(String(createdAt)) : new Date();
    if (Number.isNaN(regDate.getTime())) {
      return res.status(400).json({ success: false, error: "Invalid createdAt timestamp." });
    }
    const daysSinceRegistration = Math.max(0, Math.floor((now.getTime() - regDate.getTime()) / (1000 * 60 * 60 * 24)));

    let dueStep: 1 | 2 | 3 | null = null;

    if (!step1SentAt) {
      dueStep = 1;
    } else if (daysSinceRegistration >= 2 && !step2SentAt) {
      dueStep = 2;
    } else if (daysSinceRegistration >= 5 && !step3SentAt) {
      dueStep = 3;
    }

    if (!dueStep) {
      const isComplete = Boolean(step1SentAt && step2SentAt && step3SentAt);
      return res.json({
        success: true,
        actionTaken: "none_due",
        message: isComplete 
          ? "All 3 nurture sequence emails have been completed." 
          : `No pending nurture email due today (Days registered: ${daysSinceRegistration}).`,
        daysSinceRegistration,
        isComplete,
        currentStatus: {
          step1SentAt: step1SentAt || null,
          step2SentAt: step2SentAt || null,
          step3SentAt: step3SentAt || null
        }
      });
    }

    const template = getNurtureEmailTemplate(dueStep, targetName, typeof schoolName === "string" ? schoolName : undefined);
    const result = await dispatchEmail(targetEmail, template.subject, template.html, template.text);

    const nowIso = new Date().toISOString();
    const updatedStatus = {
      step1SentAt: dueStep === 1 ? nowIso : (step1SentAt || null),
      step2SentAt: dueStep === 2 ? nowIso : (step2SentAt || null),
      step3SentAt: dueStep === 3 ? nowIso : (step3SentAt || null),
      lastEvaluatedAt: nowIso
    };

    res.json({
      success: result.success,
      actionTaken: result.success ? `sent_step_${dueStep}` : "delivery_failed",
      dispatchedStep: dueStep,
      stepName: template.stepName,
      triggerDay: template.triggerDay,
      daysSinceRegistration,
      provider: result.provider,
      recipient: targetEmail,
      message: result.success
        ? `Triggered Part ${dueStep} (${template.stepName}) based on registration date.`
        : result.message,
      updatedStatus: result.success ? updatedStatus : undefined
    });
  } catch (error: any) {
    console.error("Nurture evaluation error:", error?.message || error);
    res.status(500).json({ success: false, error: "Failed to evaluate nurture sequence" });
  }
});

// Preview HTML for nurture steps (Admin Only)
apiRouter.get("/email/nurture/preview", requireAdmin, (req: AuthenticatedRequest, res) => {
  if (!applyRateLimit(res, `email_nurture_preview_${req.user!.uid}`, 60, 60 * 1000, "Rate limit exceeded.")) {
    return;
  }
  try {
    const step = Number(req.query.step || 1) as (1 | 2 | 3);
    const name = String(req.query.name || "Physical Education Educator").slice(0, 120);
    const school = String(req.query.school || "SmartPE India Partner School").slice(0, 160);

    const template = getNurtureEmailTemplate([1, 2, 3].includes(step) ? step : 1, name, school);
    res.json({
      step,
      stepName: template.stepName,
      triggerDay: template.triggerDay,
      subject: template.subject,
      html: template.html,
      text: template.text
    });
  } catch (err: any) {
    console.error("Nurture preview error:", err?.message || err);
    res.status(500).json({ error: "Failed to generate preview" });
  }
});

// Dedicated Auth User Created Webhook (Fails closed if WEBHOOK_SECRET is missing)
apiRouter.post("/webhooks/auth-user-created", async (req, res) => {
  try {
    const clientIp = getClientIp(req);
    const rl = checkRateLimit(`webhook_auth_${clientIp}`, 20, 60 * 1000);
    if (!rl.allowed) {
      res.setHeader("Retry-After", String(rl.retryAfter || 60));
      return res.status(429).json({ success: false, error: "Rate limit exceeded" });
    }

    const expectedSecret = (process.env.WEBHOOK_SECRET || "").trim();
    if (!expectedSecret) {
      return res.status(503).json({ success: false, error: "Webhook service is not configured." });
    }

    const headerSecret = typeof req.headers["x-webhook-secret"] === "string"
      ? req.headers["x-webhook-secret"]
      : "";
    if (!timingSafeSecretMatch(headerSecret, expectedSecret)) {
      return res.status(403).json({ success: false, error: "Unauthorized webhook request" });
    }

    const { email, toEmail, displayName, recipientName, uid, schoolName } = req.body || {};
    const targetEmail = email || toEmail;
    const targetName = displayName || recipientName || "";

    if (!isValidEmailAddress(targetEmail)) {
      return res.status(400).json({ success: false, error: "Valid user email is required" });
    }

    const { subject, html, text } = buildCorporateWelcomeEmail(targetName, schoolName);
    const result = await dispatchEmail(targetEmail.trim(), subject, html, text);

    res.json({
      success: result.success,
      message: `Auth user creation welcome email handled: ${result.message}`,
      provider: result.provider,
      uid: typeof uid === "string" ? uid : undefined
    });
  } catch (error: any) {
    console.error("Auth webhook error:", error?.message || error);
    res.status(500).json({ success: false, error: "Webhook processing failed" });
  }
});


// New Year 2027 registered-user campaign. Fail-closed: needs a Firebase
// service account in Vercel env (never in code/chat) to list Auth users and
// read/write opt-outs + idempotent send records in Firestore.
function getCampaignAdminApp() {
  const raw = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "").trim();
  const b64 = (process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 || "").trim();
  if (!raw && !b64) return null;
  try {
    const parsed = JSON.parse(raw || Buffer.from(b64, "base64").toString("utf8"));
    if (parsed.private_key) parsed.private_key = String(parsed.private_key).replace(/\\n/g, "\n");
    const existing = getApps().find((a:any)=>a.name==="campaign-admin");
    return existing || initializeApp({ credential: cert(parsed), projectId: firebaseConfig.projectId }, "campaign-admin");
  } catch { return null; }
}
function campaignSecret() { return (process.env.EMAIL_UNSUBSCRIBE_SECRET || process.env.CRON_SECRET || "").trim(); }
async function loadNewYearRecipients() {
  const appAdmin:any = getCampaignAdminApp();
  if (!appAdmin) return null;
  const authAdmin = getAuth(appAdmin);
  const dbId = firebaseConfig.firestoreDatabaseId;
  const db = dbId && dbId !== "(default)" ? getFirestore(appAdmin, dbId) : getFirestore(appAdmin);
  const users:any[] = []; let pageToken:string|undefined;
  do { const page:any = await authAdmin.listUsers(1000, pageToken); users.push(...page.users); pageToken = page.pageToken; } while (pageToken);
  const optSnap = await db.collection("emailOptOuts").get();
  const optEmails = new Set<string>(); const optUids = new Set<string>();
  optSnap.forEach((d:any)=>{ const x=d.data()||{}; if(typeof x.email==="string") optEmails.add(x.email.toLowerCase()); if(typeof x.uid==="string") optUids.add(x.uid); });
  const selected = selectRecipients(users, optEmails, optUids);
  return { db, totalAuthUsers: users.length, ...selected };
}
async function sendNewYearCampaign(dryRun:boolean) {
  const secret = campaignSecret();
  if (!secret) return { status:503, body:{success:false,error:"EMAIL_UNSUBSCRIBE_SECRET or CRON_SECRET is not configured."} };
  const loaded:any = await loadNewYearRecipients();
  if (!loaded) return { status:503, body:{success:false,error:"Firebase service account env is not configured; recipient list unavailable."} };
  const { db, recipients, excluded, totalAuthUsers } = loaded;
  if (dryRun) return { status:200, body:{success:true,dryRun:true,totalAuthUsers,recipientCount:recipients.length,excluded} };
  let sent=0, skippedAlreadySent=0, failed=0;
  for (const r of recipients.slice(0,250)) {
    const sendRef = db.collection("emailCampaignSends").doc(`new-year-2027_${r.uid}`);
    const prior = await sendRef.get();
    if (prior.exists) { skippedAlreadySent++; continue; }
    const token = unsubscribeToken(r.uid, r.email, secret);
    const unsub = `https://smartpeindia.app/api/email/unsubscribe?uid=${encodeURIComponent(r.uid)}&email=${encodeURIComponent(r.email)}&token=${encodeURIComponent(token)}`;
    const mail = buildNewYear2027Email(r.name, unsub);
    const result = await dispatchEmail(r.email, mail.subject, mail.html, mail.text);
    if (result.success) { sent++; await sendRef.set({campaign:"new-year-2027",uid:r.uid,emailHash:optOutDocId(r.email),sentAt:new Date().toISOString(),provider:result.provider}); }
    else failed++;
  }
  return { status:200, body:{success:failed===0,totalAuthUsers,recipientCount:recipients.length,excluded,sent,skippedAlreadySent,failed,remainingOverDailyCap:Math.max(0,recipients.length-250)} };
}
apiRouter.get("/email/new-year-2027/recipients", requireAdmin, async (_req,res)=>{
  try { const out:any = await sendNewYearCampaign(true); res.status(out.status).json(out.body); }
  catch(e:any){ console.error("New Year recipient count error:",e?.message||"unknown"); res.status(503).json({success:false,error:"Recipient count unavailable."}); }
});
apiRouter.post("/email/new-year-2027/send", requireAdmin, async (req,res)=>{
  const dryRun = req.body?.dryRun !== false;
  if (!dryRun && req.body?.confirm !== "SEND_NEW_YEAR_2027") return res.status(400).json({success:false,error:"confirm must be SEND_NEW_YEAR_2027"});
  try { const out:any = await sendNewYearCampaign(dryRun); res.status(out.status).json(out.body); }
  catch(e:any){ console.error("New Year send error:",e?.message||"unknown"); res.status(503).json({success:false,error:"Campaign send unavailable."}); }
});
apiRouter.all("/email/new-year-2027/cron", async (req,res)=>{
  const expected=(process.env.CRON_SECRET||"").trim();
  const provided=String(req.headers["x-cron-secret"]||String(req.headers.authorization||"").replace(/^Bearer\s+/i,"")).trim();
  if(!expected||!timingSafeSecretMatch(provided,expected)) return res.status(403).json({success:false,error:"Unauthorized scheduled request."});
  if(!isNewYearSendWindow()) return res.json({success:true,skipped:true,reason:"Outside 2027-01-01 08:00-20:00 IST send window."});
  try { const out:any=await sendNewYearCampaign(false); res.status(out.status).json(out.body); }
  catch(e:any){ console.error("New Year cron error:",e?.message||"unknown"); res.status(503).json({success:false,error:"Campaign send unavailable."}); }
});
apiRouter.all("/email/unsubscribe", async (req,res)=>{
  const uid=String(req.query.uid||req.body?.uid||""); const email=String(req.query.email||req.body?.email||"").trim().toLowerCase(); const token=String(req.query.token||req.body?.token||"");
  if(!verifyUnsubscribeToken(uid,email,token,campaignSecret())) return res.status(403).send("Invalid unsubscribe link.");
  const appAdmin:any=getCampaignAdminApp(); if(!appAdmin) return res.status(503).send("Unsubscribe temporarily unavailable. Email contact@smartpeindia.app.");
  const dbId=firebaseConfig.firestoreDatabaseId; const db=dbId&&dbId!=="(default)"?getFirestore(appAdmin,dbId):getFirestore(appAdmin);
  await db.collection("emailOptOuts").doc(optOutDocId(email)).set({uid,email,optedOutAt:new Date().toISOString(),source:"new-year-2027"},{merge:true});
  res.setHeader("Content-Type","text/html; charset=utf-8");
  res.send("<h1>Unsubscribed</h1><p>You will not receive SmartPE India update emails. Account and welcome emails may still be sent when needed.</p>");
});

// Founder CRM (super-admin only): registered users, leads, errors, email
// campaign counts and health. Never queries student/fitness collections.
function crmDb() {
  const appAdmin: any = getCampaignAdminApp();
  if (!appAdmin) return null;
  const dbId = firebaseConfig.firestoreDatabaseId;
  return { appAdmin, db: dbId && dbId !== "(default)" ? getFirestore(appAdmin, dbId) : getFirestore(appAdmin) };
}

// First-party CRM activity: teacher/visitor usage only. IDs hashed with a
// server secret, raw IP never stored, no student/child data accepted
// (allowlist sanitizer), parent-report/academy/live paths rejected.
function activityHash(value: string): string {
  const secret = (process.env.ACTIVITY_HASH_SECRET || process.env.CRON_SECRET || process.env.EMAIL_UNSUBSCRIBE_SECRET || "smartpe-activity").trim();
  return crypto.createHmac("sha256", secret).update(value).digest("hex").slice(0, 32);
}
apiRouter.post("/activity/event", async (req: AuthenticatedRequest, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!isSameOriginRequest(req.headers.origin as string | undefined, req.headers.host as string | undefined)) {
    return res.status(403).json({ success: false, error: "Cross-site activity rejected." });
  }
  const cleanEvent = sanitizeActivityEvent(req.body);
  if (!cleanEvent) return res.status(400).json({ success: false, error: "Invalid activity event." });
  const visitorId = typeof req.body?.visitorId === "string" ? req.body.visitorId.slice(0, 80) : "";
  const sessionId = typeof req.body?.sessionId === "string" ? req.body.sessionId.slice(0, 80) : "";
  const rateKey = activityHash(`${req.ip || "unknown"}:${visitorId}`);
  if (!applyRateLimit(res, `activity_${rateKey}`, 120, 60 * 1000, "Too many activity events.")) return;
  const ctx = crmDb();
  if (!ctx) return res.status(503).json({ success: false, error: "Activity storage unavailable." });
  let uidHash: string | undefined;
  const { present, token } = extractBearerToken(req.headers.authorization);
  if (present && token) {
    const verified = await verifyFirebaseIdToken(token);
    if (verified.ok && verified.payload?.uid) uidHash = activityHash(`uid:${verified.payload.uid}`);
  }
  try {
    await ctx.db.collection("activity_events").add({
      ...cleanEvent,
      ...(visitorId ? { visitorHash: activityHash(`visitor:${visitorId}`) } : {}),
      ...(sessionId ? { sessionHash: activityHash(`session:${sessionId}`) } : {}),
      ...(uidHash ? { uidHash } : {}),
      createdAt: new Date().toISOString(),
    });
    res.status(202).json({ success: true });
  } catch {
    res.status(503).json({ success: false, error: "Activity storage unavailable." });
  }
});
apiRouter.get("/admin/crm", requireAdmin, async (req: AuthenticatedRequest, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!applyRateLimit(res, `admin_crm_${req.user!.uid}`, 60, 60 * 1000, "Too many CRM requests.")) return;
  const ctx = crmDb();
  if (!ctx) return res.status(503).json({ success: false, error: "Firebase service account env is not configured; CRM data unavailable." });
  try {
    const { appAdmin, db } = ctx;
    const authAdmin = getAuth(appAdmin);
    const authUsers: any[] = []; let pageToken: string | undefined;
    do { const page: any = await authAdmin.listUsers(1000, pageToken); authUsers.push(...page.users); pageToken = page.pageToken; } while (pageToken);
    const [profilesSnap, schoolsSnap, programsSnap, leadsSnap, errorsSnap, sendsSnap, optSnap, activitySnap] = await Promise.all([
      db.collection("users").get(),
      db.collection("schools").get().catch(() => null),
      db.collection("academic_programs").get().catch(() => null),
      db.collection("leads").orderBy("createdAt", "desc").limit(100).get().catch(() => null),
      db.collection("errorReports").orderBy("createdAt", "desc").limit(50).get().catch(() => null),
      db.collection("emailCampaignSends").get().catch(() => null),
      db.collection("emailOptOuts").get().catch(() => null),
      db.collection("activity_events").orderBy("createdAt", "desc").limit(5000).get().catch(() => null),
    ]);
    const profiles = new Map<string, any>();
    profilesSnap.forEach((d: any) => profiles.set(d.id, d.data() || {}));
    const authByUid = new Map(authUsers.map((u: any) => [u.uid, u]));
    // SmartPE users = SmartPE Firestore profiles (Auth project is shared with
    // ScholarEarn, so Auth-only accounts are counted separately, not listed
    // as SmartPE teachers).
    const users = [...profiles.entries()].map(([uid, p]) => {
      const a: any = authByUid.get(uid);
      return {
        uid,
        name: String(p.displayName || a?.displayName || "").slice(0, 160),
        email: String(p.email || a?.email || "").slice(0, 200),
        emailVerified: Boolean(a?.emailVerified ?? p.emailVerified),
        disabled: Boolean(a?.disabled),
        role: String(p.role || "teacher").slice(0, 60),
        workspaceType: p.workspaceType === "academy" ? "academy" : "school",
        organisation: String(p.schoolName || p.academyName || "").slice(0, 200),
        plan: planLabel(p),
        planExpiresAt: toIso(p.planExpiresAt || p.foundingPassExpiresAt),
        signupAt: toIso(p.createdAt || p.registrationDate) || a?.metadata?.creationTime,
        lastLoginAt: toIso(p.lastLoginAt) || a?.metadata?.lastSignInTime,
        loginCount: typeof p.loginCount === "number" ? p.loginCount : undefined,
      };
    }).sort((x, y) => String(y.signupAt || "").localeCompare(String(x.signupAt || "")));
    const leads = leadsSnap ? leadsSnap.docs.map((d: any) => { const l = d.data() || {}; return {
      id: d.id, name: String(l.name || "").slice(0, 160), email: String(l.email || "").slice(0, 200),
      schoolName: String(l.schoolName || "").slice(0, 200), topic: String(l.topic || "contact").slice(0, 60),
      source: String(l.source || "").slice(0, 80), message: String(l.message || "").slice(0, 1000),
      status: isLeadStatus(l.status) ? l.status : "new",
      followUpNote: String(l.followUpNote || "").slice(0, 500),
      createdAt: toIso(l.createdAt), updatedAt: toIso(l.updatedAt),
    }; }) : [];
    const errors = errorsSnap ? errorsSnap.docs.map((d: any) => { const r = d.data() || {}; return {
      id: d.id, message: String(r.message || "").slice(0, 500), type: String(r.type || "").slice(0, 80),
      page: String(r.page || "").slice(0, 200), device: String(r.device || "").slice(0, 80),
      userNote: String(r.userNote || "").slice(0, 500), createdAt: toIso(r.createdAt),
    }; }) : [];
    const campaignCounts: Record<string, number> = {};
    if (sendsSnap) sendsSnap.forEach((d: any) => { const c = String(d.data()?.campaign || "unknown"); campaignCounts[c] = (campaignCounts[c] || 0) + 1; });
    const now = Date.now();
    const activityEvents = activitySnap ? activitySnap.docs.map((d: any) => d.data() || {}) : [];
    const activity = aggregateActivity(activityEvents, users, new Date(now), (uid: string) => activityHash(`uid:${uid}`));
    const followUpDue = leads.filter((l: any) => l.status === "new" || l.status === "contacted").length;
    res.json({
      success: true, generatedAt: new Date().toISOString(),
      counts: {
        smartpeUsers: users.length,
        verifiedUsers: users.filter((u) => u.emailVerified).length,
        authAccountsSharedProject: authUsers.length,
        authOnlyNoSmartpeProfile: authUsers.filter((u: any) => !profiles.has(u.uid)).length,
        schools: schoolsSnap ? schoolsSnap.size : null,
        academies: programsSnap ? programsSnap.size : null,
        leads: leads.length, newLeads: leads.filter((l: any) => l.status === "new").length,
        pilotLeads: leads.filter((l: any) => l.topic === "pilot").length,
        errors: errors.length,
        errorsLast24h: errors.filter((e: any) => e.createdAt && now - new Date(e.createdAt).getTime() < 86400000).length,
        emailCampaignSent: Object.values(campaignCounts).reduce((a, b) => a + b, 0),
        emailOptOuts: optSnap ? optSnap.size : null,
      },
      campaignCounts, activity, followUpDue, users: users.slice(0, 500), usersTruncated: users.length > 500,
      leads, errors,
      health: { api: "ok", emailConfigured: Boolean((process.env.BREVO_API_KEY || "").trim()), aiConfigured: getGeminiKeys().length > 0, serviceAccountConfigured: true },
      gaps: [
        "Firebase Auth is shared with ScholarEarn: Auth-only accounts without a SmartPE profile are counted separately and not shown as SmartPE teachers.",
        "Academy attendance/skill ratings are local-first on coach devices, so academy activity is not fully cloud-counted yet.",
        "Email sent counts are SmartPE campaign send records; delivered/bounced detail lives in Brevo.",
        "Activity tracking starts from CRM v2 launch; earlier visitor/tool activity is in GA4 only, not backfilled here.",
        "Activity is teacher/visitor usage with hashed device IDs; parent-report, academy-profile and live-tournament pages are excluded so children/parents are not tracked.",
      ],
    });
  } catch (e: any) {
    console.error("Founder CRM error:", e?.message || "unknown");
    res.status(503).json({ success: false, error: "CRM data unavailable right now." });
  }
});
apiRouter.post("/admin/crm/leads/:id/status", requireAdmin, async (req: AuthenticatedRequest, res) => {
  res.setHeader("Cache-Control", "no-store");
  const id = String(req.params.id || "");
  if (!VALID_DOC_ID_REGEX.test(id)) return res.status(400).json({ success: false, error: "Invalid lead id." });
  const status = req.body?.status;
  if (!isLeadStatus(status)) return res.status(400).json({ success: false, error: "Invalid lead status." });
  const followUpNote = typeof req.body?.followUpNote === "string" ? req.body.followUpNote.trim().slice(0, 500) : undefined;
  const ctx = crmDb();
  if (!ctx) return res.status(503).json({ success: false, error: "CRM update unavailable." });
  try {
    const ref = ctx.db.collection("leads").doc(id);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ success: false, error: "Lead not found." });
    await ref.set({ status, ...(followUpNote !== undefined ? { followUpNote } : {}), updatedAt: new Date().toISOString(), updatedBy: req.user!.email }, { merge: true });
    res.json({ success: true, id, status });
  } catch (e: any) {
    console.error("Founder CRM lead update error:", e?.message || "unknown");
    res.status(503).json({ success: false, error: "Could not update lead." });
  }
});

export const MAX_ANNOUNCEMENT_RECIPIENTS = 100;

// Corporate Feature Update & Announcement email endpoint (Admin Only)
apiRouter.post("/email/announcement", requireAdmin, async (req: AuthenticatedRequest, res) => {
  if (!applyRateLimit(res, `email_announcement_${req.user!.uid}`, 10, 15 * 60 * 1000, "Too many announcement dispatches. Please try again later.")) {
    return;
  }
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ success: false, error: "Invalid JSON request body." });
    }

    const { toEmails, featureTitle, featureDescription, actionUrl } = req.body;

    if (!Array.isArray(toEmails) || toEmails.length === 0) {
      return res.status(400).json({ success: false, error: "Recipient emails list is required" });
    }
    if (toEmails.length > MAX_ANNOUNCEMENT_RECIPIENTS) {
      return res.status(400).json({
        success: false,
        error: `Announcement batch cannot exceed ${MAX_ANNOUNCEMENT_RECIPIENTS} recipients per request.`
      });
    }

    const normalizedEmails: string[] = [];
    const seen = new Set<string>();
    for (const raw of toEmails) {
      if (!isValidEmailAddress(raw)) {
        return res.status(400).json({ success: false, error: "All recipient entries must be valid email addresses." });
      }
      const clean = raw.trim().toLowerCase();
      if (!seen.has(clean)) {
        seen.add(clean);
        normalizedEmails.push(clean);
      }
    }

    if (typeof featureTitle !== "string" || !featureTitle.trim() || featureTitle.length > 160) {
      return res.status(400).json({ success: false, error: "Valid feature title (under 160 characters) is required" });
    }
    if (typeof featureDescription !== "string" || !featureDescription.trim() || featureDescription.length > 4000) {
      return res.status(400).json({ success: false, error: "Valid feature description (under 6,000 characters) is required" });
    }
    if (actionUrl !== undefined && actionUrl !== null && String(actionUrl).trim() !== "" && !isSafeHttpsUrl(actionUrl)) {
      return res.status(400).json({ success: false, error: "Action URL must be a valid https:// URL." });
    }

    const safeActionUrl = actionUrl && String(actionUrl).trim() ? String(actionUrl).trim() : "https://smartpeindia.app";
    const { subject, html, text } = buildCorporateFeatureEmail(featureTitle.trim(), featureDescription.trim(), safeActionUrl);

    let sentCount = 0;
    for (const email of normalizedEmails) {
      const resSend = await dispatchEmail(email, subject, html, text);
      if (resSend.success) sentCount++;
    }

    res.json({
      success: true,
      sentCount,
      totalRequested: normalizedEmails.length,
      message: `Dispatched feature announcement to ${sentCount} recipient(s).`
    });
  } catch (error: any) {
    console.error("Announcement email error:", error?.message || "unknown");
    res.status(500).json({ success: false, error: "Failed to dispatch announcement" });
  }
});

function extractPromptText(contents: any): string {
  if (typeof contents === "string") return contents;
  if (Array.isArray(contents)) {
    return contents
      .map((c: any) => {
        if (typeof c === "string") return c;
        if (c?.text) return String(c.text);
        if (Array.isArray(c?.parts)) return c.parts.map((p: any) => p?.text || "").join("\n");
        return "";
      })
      .filter(Boolean)
      .join("\n\n");
  }
  if (contents?.parts && Array.isArray(contents.parts)) {
    return contents.parts.map((p: any) => p?.text || "").join("\n");
  }
  if (contents?.text) return String(contents.text);
  return "";
}

const ALLOWED_RESPONSE_MIME_TYPES = new Set(["text/plain", "application/json"]);
const ALLOWED_THINKING_LEVELS = new Set(["MINIMAL", "LOW", "MEDIUM", "HIGH"]);

export function sanitizeGenerateConfig(
  rawConfig: unknown
): { ok: true; config: Record<string, any> } | { ok: false; error: string } {
  if (rawConfig === undefined || rawConfig === null) {
    return { ok: true, config: {} };
  }
  if (!isPlainObject(rawConfig)) {
    return { ok: false, error: "Invalid AI configuration payload." };
  }

  const clean: Record<string, any> = {};

  if (rawConfig.systemInstruction !== undefined) {
    if (typeof rawConfig.systemInstruction !== "string" || rawConfig.systemInstruction.length > 6000) {
      return { ok: false, error: "System instruction must be a string under 6,000 characters." };
    }
    clean.systemInstruction = redactFreeTextPII(rawConfig.systemInstruction);
  }

  if (rawConfig.temperature !== undefined) {
    if (typeof rawConfig.temperature !== "number" || !Number.isFinite(rawConfig.temperature) || rawConfig.temperature < 0 || rawConfig.temperature > 2) {
      return { ok: false, error: "Invalid temperature value." };
    }
    clean.temperature = rawConfig.temperature;
  }

  if (rawConfig.topP !== undefined) {
    if (typeof rawConfig.topP !== "number" || !Number.isFinite(rawConfig.topP) || rawConfig.topP < 0 || rawConfig.topP > 1) {
      return { ok: false, error: "Invalid topP value." };
    }
    clean.topP = rawConfig.topP;
  }

  if (rawConfig.topK !== undefined) {
    if (typeof rawConfig.topK !== "number" || !Number.isInteger(rawConfig.topK) || rawConfig.topK < 1 || rawConfig.topK > 100) {
      return { ok: false, error: "Invalid topK value." };
    }
    clean.topK = rawConfig.topK;
  }

  if (rawConfig.maxOutputTokens !== undefined) {
    if (typeof rawConfig.maxOutputTokens !== "number" || !Number.isInteger(rawConfig.maxOutputTokens) || rawConfig.maxOutputTokens < 1) {
      return { ok: false, error: "Invalid maxOutputTokens value." };
    }
    // Server cap (audit 2026-12-30): clamp, never honour client escalation.
    clean.maxOutputTokens = Math.min(rawConfig.maxOutputTokens, 8192);
  }

  if (rawConfig.candidateCount !== undefined) {
    if (typeof rawConfig.candidateCount !== "number" || rawConfig.candidateCount !== 1) {
      return { ok: false, error: "Invalid candidateCount value." };
    }
    clean.candidateCount = 1;
  }

  if (rawConfig.stopSequences !== undefined) {
    if (
      !Array.isArray(rawConfig.stopSequences) ||
      rawConfig.stopSequences.length > 5 ||
      rawConfig.stopSequences.some((s: unknown) => typeof s !== "string" || s.length > 64)
    ) {
      return { ok: false, error: "Invalid stopSequences list." };
    }
    clean.stopSequences = [...rawConfig.stopSequences];
  }

  if (rawConfig.responseMimeType !== undefined) {
    if (typeof rawConfig.responseMimeType !== "string" || !ALLOWED_RESPONSE_MIME_TYPES.has(rawConfig.responseMimeType)) {
      return { ok: false, error: "Unsupported responseMimeType." };
    }
    clean.responseMimeType = rawConfig.responseMimeType;
  }

  if (rawConfig.responseSchema !== undefined) {
    if (!isPlainObject(rawConfig.responseSchema)) {
      return { ok: false, error: "Invalid responseSchema object." };
    }
    let schemaStr = "";
    try {
      schemaStr = JSON.stringify(rawConfig.responseSchema);
    } catch {
      return { ok: false, error: "Malformed responseSchema object." };
    }
    if (schemaStr.length > 16384) {
      return { ok: false, error: "responseSchema exceeds maximum allowed size." };
    }
    clean.responseSchema = rawConfig.responseSchema;
  }

  if (rawConfig.thinkingConfig !== undefined) {
    if (!isPlainObject(rawConfig.thinkingConfig)) {
      return { ok: false, error: "Invalid thinkingConfig object." };
    }
    const thinking: Record<string, any> = {};
    if (rawConfig.thinkingConfig.thinkingLevel !== undefined) {
      if (
        typeof rawConfig.thinkingConfig.thinkingLevel !== "string" ||
        !ALLOWED_THINKING_LEVELS.has(rawConfig.thinkingConfig.thinkingLevel)
      ) {
        return { ok: false, error: "Invalid thinkingLevel." };
      }
      // MINIMAL is rejected upstream (verified live); LOW is the floor.
      thinking.thinkingLevel =
        rawConfig.thinkingConfig.thinkingLevel === "MINIMAL"
          ? "LOW"
          : rawConfig.thinkingConfig.thinkingLevel;
    }
    if (rawConfig.thinkingConfig.thinkingBudget !== undefined) {
      if (
        typeof rawConfig.thinkingConfig.thinkingBudget !== "number" ||
        !Number.isInteger(rawConfig.thinkingConfig.thinkingBudget) ||
        rawConfig.thinkingConfig.thinkingBudget < 0 ||
        rawConfig.thinkingConfig.thinkingBudget > 24576
      ) {
        return { ok: false, error: "Invalid thinkingBudget." };
      }
      thinking.thinkingBudget = rawConfig.thinkingConfig.thinkingBudget;
    }
    if (Object.keys(thinking).length > 0) {
      clean.thinkingConfig = thinking;
    }
  }

  return { ok: true, config: clean };
}

// AI Diagnostic / Test Route (Admin Only, Approved Gemini Provider Only)
apiRouter.get("/ai/test", requireAdmin, async (req: AuthenticatedRequest, res) => {
  if (!applyRateLimit(res, `ai_test_${req.user!.uid}`, 15, 60 * 1000, "Too many AI diagnostic requests.")) {
    return;
  }
  try {
    const geminiKeys = getGeminiKeys();
    for (const key of geminiKeys) {
      const ai = new GoogleGenAI({
        apiKey: key,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } }
      });
      const testModels = ["gemini-2.5-flash", "gemini-3.1-flash-lite", "gemini-4-hydrogen"];
      for (const tModel of testModels) {
        try {
          const response = await ai.models.generateContent({
            model: tModel,
            contents: [{ role: "user", parts: [{ text: "Say 'Gemini Connection Successful'" }] }]
          });
          return res.json({ message: response.text, provider: "gemini", model: tModel });
        } catch (mErr: any) {
          const msg = String(mErr?.message || "");
          console.warn(`[AI Test] Gemini ${tModel} failed`);
          if (msg.includes("API_KEY_INVALID") || msg.toLowerCase().includes("api key not valid")) {
            break;
          }
          continue;
        }
      }
    }

    res.status(503).json({ error: "No working Gemini AI keys succeeded on the server." });
  } catch (error: any) {
    console.error("AI test error:", error?.message || "unknown");
    res.status(500).json({ error: "AI test diagnostics failed" });
  }
});

/**
 * Shared Gemini-only server pipeline (no undisclosed third-party fallbacks).
 * Tries each configured key against each model, with referrer-block retry
 * and thinking-config stripping. Used by the authenticated /ai/generate
 * endpoint and the anonymous lesson-plan trial.
 */
async function runGeminiPipeline(args: {
  req: express.Request;
  models: string[];
  contents: any;
  config: Record<string, any>;
  timeoutMs: number;
  /** Trial latency bounds; defaults preserve the authenticated sweep. */
  firstKeyOnly?: boolean;
  maxAttemptsPerModel?: number;
  deadlineMs?: number;
  /** Lesson plans: try the fallback model only if the first model
   *  fails within this many ms with a non-timeout error. A slow or
   *  timed-out first attempt stops the pipeline instead of burning
   *  the remaining deadline on a second full generation. */
  fastFailFallbackMs?: number;
}): Promise<{ ok: true; text: string; model: string; attempts: number; elapsedMs: number } | { ok: false; lastError: any; noKeys: boolean; lastModel?: string; keysConfigured: number; attempts: number; elapsedMs: number }> {
  const startedAt = Date.now();
  const allKeys = getGeminiKeys();
  // Trial: only GEMINI_API_KEY (first configured). Old extra keys reject
  // slowly and iterating them blew the function time limit.
  const geminiKeys = args.firstKeyOnly ? allKeys.slice(0, 1) : allKeys;
  if (geminiKeys.length === 0) {
    return { ok: false, lastError: null, noKeys: true, keysConfigured: 0, attempts: 0, elapsedMs: Date.now() - startedAt };
  }

  const maxAttempts = Math.max(1, args.maxAttemptsPerModel ?? 2);
  const deadlineAt = args.deadlineMs ? startedAt + args.deadlineMs : Number.POSITIVE_INFINITY;
  let attempts = 0;
  let deadlineExceeded = false;
  let stopPipeline = false;

  let lastError: any = null;
  let lastModel: string | undefined;
  const uniqueModels = [...new Set(args.models)];

  for (const key of geminiKeys) {
    if (deadlineExceeded || stopPipeline) break;
    let customHeaders: Record<string, string> = { "User-Agent": "aistudio-build" };

    for (let modelIndex = 0; modelIndex < uniqueModels.length; modelIndex++) {
      const currentModel = uniqueModels[modelIndex];
      if (deadlineExceeded || stopPipeline) break;
      lastModel = currentModel;
      const modelStartedAt = Date.now();
      let stripThinking = false;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const remainingMs = deadlineAt - Date.now();
        if (remainingMs <= 0) {
          // Overall budget spent: stop and report an honest timeout
          // instead of letting the platform kill the function (504).
          const timeoutErr: any = new Error("Gemini pipeline deadline exceeded (timeout)");
          timeoutErr.code = "PIPELINE_TIMEOUT";
          lastError = timeoutErr;
          deadlineExceeded = true;
          break;
        }
        attempts++;
        const perModelAbort = new AbortController();
        const timeoutTimer = setTimeout(
          () => perModelAbort.abort(),
          Math.min(args.timeoutMs, remainingMs)
        );
        try {
          const ai = new GoogleGenAI({
            apiKey: key,
            httpOptions: { headers: customHeaders }
          });

          const formattedContents = Array.isArray(args.contents)
            ? args.contents
            : (typeof args.contents === "string"
                ? [{ role: "user", parts: [{ text: args.contents }] }]
                : [args.contents]);

          const finalConfig: Record<string, any> = { ...args.config };
          // Bounded thinking on every family: 3/4 thinkingLevel, 2.5
          // thinkingBudget. Stripping it for 2.5 left dynamic thinking
          // free to exhaust a capped maxOutputTokens with no visible text.
          const thinking = resolveThinkingConfig(currentModel, finalConfig.thinkingConfig, stripThinking);
          if (thinking) {
            finalConfig.thinkingConfig = thinking;
          } else {
            delete finalConfig.thinkingConfig;
          }

          const response = await ai.models.generateContent({
            model: currentModel,
            contents: formattedContents,
            config: {
              ...finalConfig,
              abortSignal: perModelAbort.signal
            }
          });

          clearTimeout(timeoutTimer);
          const text = extractGeminiText(response);
          const finishReason = geminiFinishReason(response);
          // Empty or truncated (MAX_TOKENS) output is a failure, not a
          // success: fall through to the next model instead of returning
          // blank/partial JSON to the caller.
          if (!text.trim() || finishReason === "MAX_TOKENS") {
            const emptyErr: any = new Error(
              `EMPTY_RESPONSE finishReason=${finishReason || "unknown"}`
            );
            emptyErr.code = "EMPTY_RESPONSE";
            console.warn(
              `[AI Core] Gemini model=${currentModel} attempt=${attempt + 1} empty/truncated finishReason=${finishReason || "unknown"}`
            );
            lastError = emptyErr;
            break;
          }
          return { ok: true, text, model: currentModel, attempts, elapsedMs: Date.now() - startedAt };
        } catch (modelErr: any) {
          clearTimeout(timeoutTimer);
          if (perModelAbort.signal.aborted) {
            // Our per-attempt/deadline abort: normalize so callers map it
            // to TRIAL_TIMEOUT regardless of SDK abort error shape.
            const timeoutErr: any = new Error("Gemini request timed out (abort)");
            timeoutErr.name = "AbortError";
            timeoutErr.code = "PIPELINE_TIMEOUT";
            modelErr = timeoutErr;
          }
          const msg = String(modelErr?.message || "");
          const lowerMsg = msg.toLowerCase();
          const info = classifyGeminiError(modelErr);
          // Safe diagnostics only: model/attempt/status/code, never the
          // prompt, key, or raw provider message.
          console.warn(
            `[AI Core] Gemini model=${currentModel} attempt=${attempt + 1} failed kind=${info.kind} status=${info.status || "error"} code=${info.code || "none"}`
          );
          lastError = modelErr;

          const isReferrerBlocked =
            msg.includes("API_KEY_HTTP_REFERRER_BLOCKED") ||
            lowerMsg.includes("referer") ||
            lowerMsg.includes("referrer");
          if (isReferrerBlocked && !customHeaders["Referer"]) {
            const originHeader =
              (typeof args.req.headers.origin === "string" && args.req.headers.origin) ||
              (typeof args.req.headers.referer === "string" && args.req.headers.referer) ||
              "https://smartpeindia.app/";
            customHeaders = { ...customHeaders, Referer: originHeader };
            continue;
          }

          const isBadKey =
            msg.includes("API_KEY_INVALID") ||
            lowerMsg.includes("api key not valid") ||
            msg.includes("API_KEY_SERVICE_BLOCKED") ||
            msg.includes("CONSUMER_SUSPENDED") ||
            lowerMsg.includes("permission_denied") ||
            lowerMsg.includes("api key expired");
          if (isBadKey) {
            stripThinking = false;
            break;
          }

          if (!stripThinking && lowerMsg.includes("thinking")) {
            stripThinking = true;
            continue;
          }

          break;
        }
      }

      if (
        args.fastFailFallbackMs !== undefined &&
        modelIndex < uniqueModels.length - 1 &&
        lastError &&
        !shouldTryFallbackModel({
          modelElapsedMs: Date.now() - modelStartedAt,
          errorKind: classifyGeminiError(lastError).kind,
          fastFailFallbackMs: args.fastFailFallbackMs
        })
      ) {
        // Slow/timed-out first generation: a second model cannot
        // finish inside the deadline. Stop with the honest error
        // (diagnostics keep attempts/elapsed) instead of wasting it.
        stopPipeline = true;
        break;
      }

      const lastMsg = String(lastError?.message || "").toLowerCase();
      if (
        lastMsg.includes("api_key_invalid") ||
        lastMsg.includes("api key not valid") ||
        lastMsg.includes("api_key_service_blocked") ||
        lastMsg.includes("consumer_suspended") ||
        lastMsg.includes("api key expired") ||
        lastMsg.includes("permission_denied")
      ) {
        // Bad/restricted key: stop wasting models on it, try next key.
        break;
      }
    }
  }

  return {
    ok: false,
    lastError,
    noKeys: false,
    lastModel,
    keysConfigured: allKeys.length,
    attempts,
    elapsedMs: Date.now() - startedAt
  };
}


/**
 * Lesson-plan provider chain (reliability retune 2026-12-29):
 * Gemini hydrogen ONCE with a 20s cap, then Groq (25s cap) when
 * GROQ_API_KEY is configured. Never a second Gemini model — slow
 * Gemini + second model burned the full budget (Tennis Volley
 * TRIAL_TIMEOUT attempts=2 elapsedMs=51700). Both providers get the
 * same server-built prompt/schema instructions and must return
 * validated lesson-plan JSON. Overall deadline 52s < 60s limit.
 */
type LessonPlanProviderResult =
  | { ok: true; text: string; provider: "gemini" | "groq"; model: string; attempts: number; elapsedMs: number; providersTried: string[] }
  | { ok: false; lastError: any; info: ReturnType<typeof classifyGeminiError> | null; noKeys: boolean; keysConfigured: number; lastModel?: string; provider?: string; attempts: number; elapsedMs: number; providersTried: string[]; modelFailures?: string[] };

async function runLessonPlanProviders(args: {
  req: express.Request;
  contents: string;
  systemInstruction: string;
  geminiConfig: Record<string, any>;
}): Promise<LessonPlanProviderResult> {
  const startedAt = Date.now();
  const deadlineMs = TRIAL_GENERATION.deadlineMs;
  const providersTried: string[] = ["gemini"];
  let attempts = 0;

  const gemini = await runGeminiPipeline({
    req: args.req,
    models: [...TRIAL_GENERATION.models],
    contents: args.contents,
    config: args.geminiConfig,
    timeoutMs: TRIAL_GENERATION.perAttemptTimeoutMs,
    firstKeyOnly: true,
    maxAttemptsPerModel: 1,
    deadlineMs: TRIAL_GENERATION.perAttemptTimeoutMs + 2000,
    fastFailFallbackMs: TRIAL_GENERATION.fastFailFallbackMs
  });
  attempts += gemini.attempts;

  if (gemini.ok) {
    const validated = validateLessonPlanJson(gemini.text);
    if (validated) {
      return {
        ok: true,
        text: validated,
        provider: "gemini",
        model: gemini.model,
        attempts,
        elapsedMs: Date.now() - startedAt,
        providersTried
      };
    }
    // Invalid/incomplete JSON from Gemini: fall through to Groq.
    console.warn("[AI LessonPlan] Gemini returned invalid lesson-plan JSON, trying Groq fallback");
  }

  const geminiInfo = gemini.ok
    ? { kind: "empty" as const, code: "EMPTY_RESPONSE" }
    : classifyGeminiError(gemini.lastError);
  const keysConfigured = gemini.ok ? 1 : gemini.keysConfigured;
  const noGeminiKeys = !gemini.ok && gemini.noKeys;

  const groqKey = cleanGroqKey(process.env.GROQ_API_KEY);
  const remainingMs = deadlineMs - (Date.now() - startedAt);
  if (!groqKey || remainingMs < 5000) {
    return {
      ok: false,
      lastError: gemini.ok ? new Error("EMPTY_RESPONSE") : gemini.lastError,
      info: geminiInfo,
      noKeys: noGeminiKeys && !groqKey,
      keysConfigured,
      lastModel: gemini.ok ? gemini.model : gemini.lastModel,
      provider: "gemini",
      attempts,
      elapsedMs: Date.now() - startedAt,
      providersTried
    };
  }

  providersTried.push("groq");
  // Model candidates: env GROQ_MODEL first when set, then the
  // candidate list; model-unavailable errors (404 model_not_found,
  // 400 model_decommissioned) fall through inside the 25s budget.
  const groq = await callGroqLessonPlanWithFallback({
    apiKey: groqKey,
    models: resolveGroqModels(process.env),
    systemInstruction: args.systemInstruction,
    contents: args.contents,
    timeoutMs: Math.min(TRIAL_GENERATION.groqTimeoutMs, Math.max(1000, remainingMs - 1000)),
    maxOutputTokens: TRIAL_GENERATION.maxOutputTokens
  });
  attempts += groq.attempts;
  if (groq.ok) {
    return {
      ok: true,
      text: groq.text,
      provider: "groq",
      model: groq.model,
      attempts,
      elapsedMs: Date.now() - startedAt,
      providersTried
    };
  }
  const modelFailures = groqModelFailureSummary(groq.modelFailures);
  console.warn(
    `[AI LessonPlan] Groq fallback failed kind=${groq.info.kind} status=${groq.info.status || "error"} code=${groq.info.code || "none"} model=${groq.model} attempts=${groq.attempts} modelFailures=${modelFailures.join(",") || "none"}`
  );
  const groqErr: any = new Error(
    groq.info.kind === "timeout"
      ? "Groq request timed out (abort)"
      : groq.info.kind === "quota"
        ? "Groq quota resource_exhausted"
        : groq.info.kind === "key"
          ? "Groq api_key_invalid"
          : "Groq upstream unavailable"
  );
  if (groq.info.kind === "timeout") groqErr.name = "AbortError";
  return {
    ok: false,
    lastError: groqErr,
    info: groq.info,
    noKeys: false,
    keysConfigured,
    lastModel: groq.model,
    provider: "groq",
    attempts,
    elapsedMs: Date.now() - startedAt,
    providersTried,
    modelFailures
  };
}

// AI abuse caps (security audit 2026-12-30): verified email + per-user
// daily cap + server-picked model. Env-tunable, clamped sane.
export function resolveAiDailyCap(env: NodeJS.ProcessEnv, name: string, fallback: number, max: number): number {
  const raw = Number(env[name]);
  if (!Number.isFinite(raw) || raw < 1) return fallback;
  return Math.min(Math.floor(raw), max);
}
function requireVerifiedEmail(req: AuthenticatedRequest, res: express.Response): boolean {
  if (req.user?.emailVerified === true) return true;
  res.status(403).json({
    error: "Email verification required",
    code: "EMAIL_NOT_VERIFIED",
    message: "Please verify your email address (or sign in with Google) to use AI tools. Template plans remain available."
  });
  return false;
}

// AI Generation Endpoint (Verified Users Only, Per-User Rate + Daily Caps, Server-Picked Model)
apiRouter.post("/ai/generate", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!requireVerifiedEmail(req, res)) return;
    const userKey = `u:${req.user!.uid}`;
    const dailyCap = resolveAiDailyCap(process.env, "AI_GENERATE_PER_USER_DAILY", 50, 500);
    const daily = checkRateLimit(`ai_generate_day_${userKey}_${utcDayKey()}`, dailyCap, msUntilUtcMidnight());
    if (!daily.allowed) {
      res.setHeader("Retry-After", String(daily.retryAfter || 3600));
      return res.status(429).json({
        error: "Daily AI limit reached for your account. Please try again tomorrow; template plans remain available.",
        code: "AI_DAILY_LIMIT",
        retryAfter: daily.retryAfter
      });
    }
    const rl = checkRateLimit(`ai_generate_${userKey}`, 10, 60 * 1000);
    if (!rl.allowed) {
      res.setHeader("Retry-After", String(rl.retryAfter || 60));
      return res.status(429).json({
        error: "Rate limit exceeded. Please wait a moment before sending another AI request.",
        retryAfter: rl.retryAfter
      });
    }

    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: "Invalid JSON request body." });
    }

    const { model, contents, config } = req.body;

    // Input length & shape validation before dispatching upstream
    if (model !== undefined && (typeof model !== "string" || model.length > 120)) {
      return res.status(400).json({ error: "Invalid AI model identifier." });
    }
    const extractedPrompt = extractPromptText(contents).trim();
    if (!contents || (!extractedPrompt && !Array.isArray(contents))) {
      return res.status(400).json({ error: "Prompt contents are required." });
    }
    let serializedContentsLength = 0;
    try {
      serializedContentsLength = typeof contents === "string" ? contents.length : JSON.stringify(contents).length;
    } catch {
      return res.status(400).json({ error: "Malformed AI prompt payload." });
    }
    if (serializedContentsLength === 0 || serializedContentsLength > 20000) {
      return res.status(400).json({
        error: serializedContentsLength === 0
          ? "Prompt contents cannot be empty."
          : "Prompt exceeds maximum allowed length (20,000 characters)."
      });
    }

    const configValidation = sanitizeGenerateConfig(config);
    if (!configValidation.ok) {
      return res.status(400).json({ error: configValidation.error });
    }

    const redactedContents = redactPromptContents(contents);

    // Server-picked model only (audit 2026-12-30): client model names are
    // ignored entirely — no "pro" escalation, no arbitrary model probing.
    void model;
    const resolvedModel = "gemini-4-hydrogen";
    const lessonPlan = isLessonPlanRequest(extractedPrompt, configValidation.config);
    const generateConfig: Record<string, any> = { ...configValidation.config };
    if (lessonPlan) {
      // Exact proven trial settings for logged-in lesson plans.
      generateConfig.thinkingConfig = { thinkingLevel: AUTHENTICATED_GENERATION.thinkingLevel };
      if (!generateConfig.maxOutputTokens || generateConfig.maxOutputTokens > AUTHENTICATED_GENERATION.maxOutputTokens) {
        generateConfig.maxOutputTokens = AUTHENTICATED_GENERATION.maxOutputTokens;
      }
      // Gemini 4 rejects deprecated sampling params.
      delete generateConfig.temperature;
      delete generateConfig.topP;
      delete generateConfig.topK;
      delete generateConfig.candidateCount;
    }

    // Lesson plans: Gemini hydrogen once (20s) -> Groq fallback (25s).
    // Other tools: Gemini only, fast-fail gate so a slow/timed-out
    // first model never triggers a second full generation.
    const pipeline: LessonPlanProviderResult | Awaited<ReturnType<typeof runGeminiPipeline>> =
      lessonPlan
        ? await runLessonPlanProviders({
            req,
            contents: extractPromptText(redactedContents),
            systemInstruction:
              typeof generateConfig.systemInstruction === "string" && generateConfig.systemInstruction
                ? generateConfig.systemInstruction
                : "You are an expert Physical Education Curriculum Designer. Be concise and complete every schema field.",
            geminiConfig: {
              ...generateConfig,
              responseMimeType: "application/json",
              responseSchema: generateConfig.responseSchema || LESSON_PLAN_RESPONSE_SCHEMA
            }
          })
        : await runGeminiPipeline({
            req,
            models: authenticatedModels(resolvedModel, false),
            contents: redactedContents,
            config: generateConfig,
            timeoutMs:
              generateConfig.maxOutputTokens > AUTHENTICATED_GENERATION.maxOutputTokens
                ? 40000
                : AUTHENTICATED_GENERATION.perAttemptTimeoutMs,
            firstKeyOnly: AUTHENTICATED_GENERATION.firstKeyOnly,
            maxAttemptsPerModel: AUTHENTICATED_GENERATION.maxAttemptsPerModel,
            deadlineMs: AUTHENTICATED_GENERATION.deadlineMs,
            fastFailFallbackMs: AUTHENTICATED_GENERATION.fastFailFallbackMs
          });

    if (pipeline.ok) {
      return res.json({
        text: pipeline.text,
        provider: (pipeline as any).provider || "gemini",
        model: pipeline.model
      });
    }

    if (pipeline.noKeys) {
      return res.status(503).json({
        error: "AI service is temporarily unconfigured on this server.",
        message: "Gemini AI service is not configured on the server."
      });
    }

    const lastError = pipeline.lastError;

    const pipelineAny = pipeline as any;
    const info = pipelineAny.info || classifyGeminiError(lastError);
    const diagnostics = trialDiagnostics({
      info,
      model: pipeline.lastModel,
      keysConfigured: pipeline.keysConfigured,
      noKeys: pipeline.noKeys,
      attempts: pipeline.attempts,
      elapsedMs: pipeline.elapsedMs,
      providersTried: pipelineAny.providersTried || ["gemini"],
      provider: pipelineAny.provider || "gemini",
      modelFailures: pipelineAny.modelFailures
    });
    console.error(
      `[AI Core] Gemini pipeline exhausted for /api/ai/generate lessonPlan=${lessonPlan} kind=${info.kind} status=${info.status || "error"} upstreamCode=${info.code || "none"} attempts=${pipeline.attempts} elapsedMs=${pipeline.elapsedMs}`
    );

    // Sanitize error outputs (never leak prompts, student info, or credentials)
    let statusCode = 503;
    let errorMessage = "The AI service is temporarily unavailable on the server. Please try again shortly.";
    const errorStr = String(lastError?.message || "").toLowerCase();

    if (errorStr.includes("quota") || errorStr.includes("429") || errorStr.includes("resource_exhausted")) {
      statusCode = 429;
      errorMessage = "AI generation quota is temporarily saturated. Please try again in a few moments.";
    } else if (errorStr.includes("503") || errorStr.includes("high demand") || errorStr.includes("unavailable")) {
      statusCode = 503;
      errorMessage = "AI servers are experiencing temporary high demand. Please try again in a moment.";
    } else if (
      errorStr.includes("api_key_invalid") ||
      errorStr.includes("api key not valid") ||
      errorStr.includes("invalid_api_key") ||
      errorStr.includes("invalid api key")
    ) {
      statusCode = 503;
      errorMessage = "Upstream AI service credentials are temporarily unavailable. Please try again shortly.";
    }

    res.status(statusCode).json({
      error: errorMessage,
      message: errorMessage,
      code: trialErrorCode(info, pipeline.noKeys).replace(/^TRIAL_/, "AI_"),
      diagnostics
    });
  } catch (globalError: any) {
    console.error("Critical error in /ai/generate:", globalError?.message || "unknown");
    res.status(500).json({ error: "Internal server error during AI generation." });
  }
});

// Anonymous Lesson-Plan Trial (5 free AI plans before login gate).
// Scope is deliberately narrow: validated planner fields only, prompt built
// server-side, hashed-IP + global daily caps. Any cap/quota failure returns
// a quota error and the client serves its honestly-labelled template plan —
// never an error page, never arbitrary prompt access to the AI key.
// Rate-limit buckets are in-memory per warm serverless instance
// (best-effort across instances, same limitation as other limits here).
apiRouter.post("/ai/lesson-plan-trial", async (req, res) => {
  try {
    const contentType = String(req.headers["content-type"] || "").toLowerCase();
    if (!contentType.includes("application/json")) {
      return res.status(415).json({ error: "JSON request required." });
    }
    if (!isSameOriginRequest(
      typeof req.headers.origin === "string" ? req.headers.origin : undefined,
      typeof req.headers.host === "string" ? req.headers.host : undefined
    )) {
      return res.status(403).json({ error: "Cross-site trial requests are not allowed." });
    }
    if (!isPlainObject(req.body) || JSON.stringify(req.body).length > TRIAL_MAX_BODY_CHARS) {
      return res.status(400).json({ error: "Invalid trial request." });
    }

    const validation = validateLessonPlanTrialRequest(req.body);
    if (!validation.ok) {
      return res.status(400).json({ error: validation.error, code: "TRIAL_VALIDATION" });
    }

    const limits = resolveTrialLimits(process.env);
    // Hash the IP before it touches any bucket key: no raw IPs stored.
    const ipHash = crypto.createHash("sha256").update(getClientIp(req)).digest("hex").slice(0, 32);
    const quotaError = (retryAfter?: number) => {
      if (retryAfter) res.setHeader("Retry-After", String(retryAfter));
      return res.status(429).json({
        error: "Free AI trial quota is busy right now. Please try again in a few moments, or sign in free to continue.",
        code: "TRIAL_QUOTA",
        retryAfter
      });
    };

    const burst = checkRateLimit(`ai_trial_burst_${ipHash}`, limits.burstPerMinute, 60 * 1000);
    if (!burst.allowed) return quotaError(burst.retryAfter);
    const ipDaily = checkRateLimit(`ai_trial_ip_${ipHash}_${utcDayKey()}`, limits.perIpPerDay, msUntilUtcMidnight());
    if (!ipDaily.allowed) return quotaError(ipDaily.retryAfter);
    const globalDaily = checkRateLimit(`ai_trial_global_${utcDayKey()}`, limits.globalPerDay, msUntilUtcMidnight());
    if (!globalDaily.allowed) return quotaError(globalDaily.retryAfter);

    const { contents, systemInstruction } = buildLessonPlanTrialPrompt(validation.fields);
    // Provider chain: Gemini hydrogen once (20s cap) -> Groq fallback
    // (25s cap, GROQ_API_KEY). Never a second Gemini model. Overall
    // 52s deadline under the 60s function limit; worst case returns
    // honest 503 TRIAL_TIMEOUT, never a platform 504.
    const pipeline = await runLessonPlanProviders({
      req,
      contents,
      systemInstruction,
      geminiConfig: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: TRIAL_GENERATION.thinkingLevel },
        responseMimeType: "application/json",
        responseSchema: LESSON_PLAN_RESPONSE_SCHEMA,
        maxOutputTokens: TRIAL_GENERATION.maxOutputTokens
      }
    });

    if (pipeline.ok && pipeline.text.trim()) {
      // No provider/model internals in the anonymous success response.
      return res.json({ text: pipeline.text, source: "ai", trial: true });
    }

    const info = pipeline.ok ? null : pipeline.info;
    const code = trialErrorCode(info, !pipeline.ok && pipeline.noKeys);
    console.error(
      `[AI Trial] failed code=${code} kind=${info?.kind || "none"} status=${info?.status || "error"} upstreamCode=${info?.code || "none"} providers=${pipeline.providersTried.join(">")} attempts=${pipeline.attempts} elapsedMs=${pipeline.elapsedMs}`
    );
    if (code === "TRIAL_QUOTA") {
      return quotaError(60);
    }
    return res.status(503).json({
      error: "The AI service is temporarily unavailable. Please try again shortly.",
      code,
      // Safe diagnostics only: status/enum code/model/providers tried.
      // Never key material, prompt, or raw provider message.
      diagnostics: trialDiagnostics({
        info,
        model: pipeline.ok ? undefined : pipeline.lastModel,
        keysConfigured: pipeline.ok ? 0 : pipeline.keysConfigured,
        noKeys: !pipeline.ok && pipeline.noKeys,
        attempts: pipeline.attempts,
        elapsedMs: pipeline.elapsedMs,
        providersTried: pipeline.providersTried,
        provider: pipeline.ok ? pipeline.provider : pipeline.provider,
        modelFailures: pipeline.ok ? undefined : pipeline.modelFailures
      })
    });
  } catch (error: any) {
    console.error("Critical error in /ai/lesson-plan-trial:", error?.message || "unknown");
    return res.status(503).json({
      error: "The AI service is temporarily unavailable. Please try again shortly.",
      code: "TRIAL_UNAVAILABLE"
    });
  }
});

const ALLOWED_AUDIO_MIME_TYPES = new Set([
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/aac",
  "audio/flac"
]);

// Dedicated Audio Transcription Endpoint (Authenticated, verified email,
// per-user caps). Routing (2027-01-02): browser speech is client-first and
// free; recorded fallback goes Groq Whisper Turbo first (purpose-built,
// fast, multilingual), then ONE Gemini Flash-Lite attempt. The old chain
// tried 3 Gemini models x every key with no timeout and burned quota/time.
apiRouter.post("/ai/transcribe", express.json({ limit: "6mb" }), requireAuth, async (req: AuthenticatedRequest, res) => {
  const startedAt = Date.now();
  try {
    if (!requireVerifiedEmail(req, res)) return;
    const userKey = `u:${req.user!.uid}`;
    const dailyCap = resolveAiDailyCap(process.env, "AI_TRANSCRIBE_PER_USER_DAILY", 30, 300);
    const daily = checkRateLimit(`ai_transcribe_day_${userKey}_${utcDayKey()}`, dailyCap, msUntilUtcMidnight());
    if (!daily.allowed) {
      res.setHeader("Retry-After", String(daily.retryAfter || 3600));
      return res.status(429).json({
        error: "Daily voice limit reached for your account. Please use live voice or type, or try again tomorrow.",
        code: "AI_DAILY_LIMIT",
        retryAfter: daily.retryAfter
      });
    }
    const rl = checkRateLimit(`ai_transcribe_${userKey}`, 4, 60 * 1000);
    if (!rl.allowed) {
      res.setHeader("Retry-After", String(rl.retryAfter || 60));
      return res.status(429).json({
        error: "Too many voice requests. Please wait a moment before recording again.",
        code: "AI_RATE_LIMIT",
        retryAfter: rl.retryAfter
      });
    }
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ error: "Invalid request body." });
    }
    const defaultTranscribePrompt = "Transcribe this physical education coaching audio recording accurately. Focus on sports terminology, referee rules, drills, and tactical feedback. Omit personal student identifiers if spoken.";
    const { audioBase64, mimeType = "audio/webm", prompt = defaultTranscribePrompt, language, durationSec } = req.body;
    const validation = validateTranscribeRequest({ audioBase64, durationSec });
    if (!validation.ok) {
      return res.status(validation.status || 400).json({ error: validation.error, code: "VOICE_TOO_LONG" });
    }
    if (typeof mimeType !== "string") {
      return res.status(400).json({ error: "Invalid audio MIME type." });
    }
    const normalizedMime = mimeType.split(";")[0].trim().toLowerCase();
    if (!ALLOWED_AUDIO_MIME_TYPES.has(normalizedMime)) {
      return res.status(400).json({ error: "Unsupported audio format." });
    }
    if (typeof prompt !== "string" || prompt.length > 1000) {
      return res.status(400).json({ error: "Transcription prompt exceeds maximum length." });
    }
    const cleanBase64 = String(audioBase64).replace(/^data:[^;]+;base64,/, "").trim();
    if (!cleanBase64 || !/^[A-Za-z0-9+/=\r\n]+$/.test(cleanBase64)) {
      return res.status(400).json({ error: "Invalid audio base64 encoding." });
    }
    const sanitizedPrompt = redactFreeTextPII(prompt.trim()).slice(0, 1000) || defaultTranscribePrompt;
    const languageCode = resolveTranscribeLanguage(language);
    const failures: string[] = [];

    // 1) Groq Whisper Turbo — one attempt, hard timeout.
    const groqKey = cleanGroqKey(process.env.GROQ_API_KEY);
    if (groqKey) {
      try {
        const form = new FormData();
        const audioBytes = Buffer.from(cleanBase64, "base64");
        form.append("file", new Blob([audioBytes], { type: normalizedMime }), `voice.${audioFileExtension(normalizedMime)}`);
        form.append("model", GROQ_TRANSCRIBE_MODEL);
        form.append("prompt", buildWhisperPrompt(sanitizedPrompt));
        form.append("response_format", "json");
        form.append("temperature", "0");
        if (languageCode) form.append("language", languageCode);
        const groqRes = await fetch(GROQ_TRANSCRIBE_URL, {
          method: "POST",
          headers: { Authorization: `Bearer ${groqKey}` },
          body: form,
          signal: AbortSignal.timeout(GROQ_TRANSCRIBE_TIMEOUT_MS)
        });
        if (groqRes.ok) {
          const data: any = await groqRes.json().catch(() => ({}));
          // Empty text = no speech detected; do not burn a Gemini attempt.
          return res.json({
            text: redactFreeTextPII(String(data?.text || "").trim()),
            model: GROQ_TRANSCRIBE_MODEL,
            provider: "groq",
            attempts: 1,
            elapsedMs: Date.now() - startedAt,
            success: true
          });
        }
        const kind = classifyTranscribeError(groqRes.status);
        failures.push(`groq:${kind}:${groqRes.status}`);
        console.warn(`[Transcribe] Groq Whisper failed kind=${kind} status=${groqRes.status}`);
      } catch (err: any) {
        const kind = classifyTranscribeError(0, String(err?.name || err?.message || ""));
        failures.push(`groq:${kind}`);
        console.warn(`[Transcribe] Groq Whisper error kind=${kind}`);
      }
    } else {
      failures.push("groq:not-configured");
    }

    // 2) Gemini — exactly one model, one key, hard timeout.
    const geminiKeys = getGeminiKeys();
    if (geminiKeys.length > 0) {
      try {
        const ai = new GoogleGenAI({
          apiKey: geminiKeys[0],
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
        });
        const response: any = await ai.models.generateContent({
          model: GEMINI_TRANSCRIBE_MODEL,
          contents: [
            { inlineData: { mimeType: normalizedMime, data: cleanBase64 } },
            { text: `${sanitizedPrompt}${languageCode ? ` The spoken language code is ${languageCode}; transcribe in that language.` : " Transcribe in the spoken language."}` }
          ],
          config: {
            abortSignal: AbortSignal.timeout(GEMINI_TRANSCRIBE_TIMEOUT_MS),
            systemInstruction: "You are a Physical Education & Sports speech-to-text transcriber. Transcribe spoken coaching instructions, drills, referee rules, and sports concepts accurately without adding commentary or pleasantries. Do not extract or emphasize personal student identifiers. If no speech is detected, output nothing."
          } as any
        });
        return res.json({
          text: redactFreeTextPII(String(response.text || "").trim()),
          model: GEMINI_TRANSCRIBE_MODEL,
          provider: "gemini",
          attempts: failures.length + 1,
          elapsedMs: Date.now() - startedAt,
          success: true
        });
      } catch (err: any) {
        const status = Number(err?.status || err?.code) || 0;
        const kind = classifyTranscribeError(status, String(err?.message || ""));
        failures.push(`gemini:${kind}${status ? `:${status}` : ""}`);
        console.warn(`[Transcribe] Gemini fallback failed kind=${kind} status=${status || "none"}`);
      }
    } else {
      failures.push("gemini:not-configured");
    }

    const quota = failures.some((f) => f.includes(":quota"));
    return res.status(quota ? 429 : 503).json({
      error: "Audio transcription failed.",
      code: quota ? "VOICE_QUOTA" : "VOICE_UNAVAILABLE",
      message: "Could not transcribe audio at this time. Please use live voice, type the note, or try again.",
      attempts: failures.length,
      elapsedMs: Date.now() - startedAt
    });
  } catch (error: any) {
    console.error("Critical error in /ai/transcribe:", error?.message || "unknown");
    return res.status(500).json({
      error: "Audio transcription failed.",
      code: "VOICE_UNAVAILABLE",
      message: "Failed to process audio transcription."
    });
  }
});

const ACADEMY_INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateStrongInviteCode(): string {
  let code = "CP-";
  for (let i = 0; i < 12; i++) { // 12-char codes (audit 2026-12-30); old shorter codes still accepted on join
    code += ACADEMY_INVITE_ALPHABET.charAt(crypto.randomInt(0, ACADEMY_INVITE_ALPHABET.length));
  }
  return code;
}

export class AcademyHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getAdminFirestore() {
  const dbId = firebaseConfig.firestoreDatabaseId;
  return dbId && dbId !== "(default)"
    ? getFirestore(firebaseAdminApp, dbId)
    : getFirestore(firebaseAdminApp);
}

export interface AcademyProgramRecord {
  id: string;
  data: Record<string, any>;
}

export interface AcademyProgramStore {
  findByInviteCode(code: string): Promise<AcademyProgramRecord | null>;
  getById(programId: string): Promise<AcademyProgramRecord | null>;
  runJoinTransaction(
    programId: string,
    updater: (current: Record<string, any>) => {
      updatedFields?: Record<string, any>;
      resultData: Record<string, any>;
      alreadyMember: boolean;
    }
  ): Promise<{ resultData: Record<string, any>; alreadyMember: boolean }>;
  runManageTransaction(
    programId: string,
    updater: (current: Record<string, any>) => {
      updatedFields: Record<string, any>;
      response: Record<string, any>;
    }
  ): Promise<Record<string, any>>;
}

export const defaultAcademyProgramStore: AcademyProgramStore = {
  async findByInviteCode(code: string) {
    const db = getAdminFirestore();
    const snap = await db.collection("academic_programs").where("inviteCode", "==", code).limit(1).get();
    if (snap.empty) return null;
    const docSnap = snap.docs[0];
    return { id: docSnap.id, data: docSnap.data() || {} };
  },
  async getById(programId: string) {
    const db = getAdminFirestore();
    const docSnap = await db.collection("academic_programs").doc(programId).get();
    if (!docSnap.exists) return null;
    return { id: docSnap.id, data: docSnap.data() || {} };
  },
  async runJoinTransaction(programId, updater) {
    const db = getAdminFirestore();
    const docRef = db.collection("academic_programs").doc(programId);
    return await db.runTransaction(async (transaction) => {
      const freshDoc = await transaction.get(docRef);
      if (!freshDoc.exists) {
        throw new AcademyHttpError(404, "Academy program not found.");
      }
      const outcome = updater(freshDoc.data() || {});
      if (outcome.updatedFields) {
        transaction.update(docRef, outcome.updatedFields);
      }
      return {
        resultData: outcome.resultData,
        alreadyMember: outcome.alreadyMember
      };
    });
  },
  async runManageTransaction(programId, updater) {
    const db = getAdminFirestore();
    const docRef = db.collection("academic_programs").doc(programId);
    return await db.runTransaction(async (transaction) => {
      const freshDoc = await transaction.get(docRef);
      if (!freshDoc.exists) {
        throw new AcademyHttpError(404, "Academy program not found.");
      }
      const outcome = updater(freshDoc.data() || {});
      transaction.update(docRef, outcome.updatedFields);
      return outcome.response;
    });
  }
};

export const academyProgramStore = {
  current: defaultAcademyProgramStore
};

function assertAcademyInviteUsable(data: Record<string, any>, expectedCode: string): void {
  const storedCode = typeof data.inviteCode === "string" ? data.inviteCode.trim().toUpperCase() : "";
  if (data.inviteStatus === "revoked" || !storedCode || storedCode !== expectedCode) {
    throw new AcademyHttpError(403, "This invitation code has been revoked or is no longer active.");
  }

  const expiryRaw =
    typeof data.inviteExpiresAt === "string" && data.inviteExpiresAt.trim()
      ? data.inviteExpiresAt.trim()
      : (typeof data.trialExpiresAt === "string" ? data.trialExpiresAt.trim() : "");
  const expiryMs = expiryRaw ? Date.parse(expiryRaw) : NaN;

  if (!expiryRaw || Number.isNaN(expiryMs) || expiryMs <= Date.now()) {
    throw new AcademyHttpError(403, "This invitation code has expired. Please ask your lead coach to generate a new code.");
  }
}

function isFirestoreCredentialOrIamFailure(error: any): boolean {
  const code = String(error?.code || "");
  const msg = String(error?.message || "").toLowerCase();
  return (
    code === "7" ||
    code === "16" ||
    code === "permission-denied" ||
    code === "unauthenticated" ||
    msg.includes("permission_denied") ||
    msg.includes("could not load the default credentials") ||
    msg.includes("application default credentials") ||
    msg.includes("insufficient authentication")
  );
}

// Secure Academy Join Endpoint (Authenticated & Verified Email Users Only)
apiRouter.post("/academy/join", requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!applyRateLimit(res, `academy_join_${req.user!.uid}`, 10, 60 * 1000, "Too many academy join requests.")) {
    return;
  }
  if (!applyRateLimit(res, `academy_join_ip_${getClientIp(req)}`, 20, 60 * 1000, "Too many academy join requests from this network.")) {
    return;
  }
  try {
    if (req.user!.emailVerified !== true) {
      return res.status(403).json({ success: false, error: "Verified email address is required to join an academy program." });
    }

    if (!isPlainObject(req.body)) {
      return res.status(400).json({ success: false, error: "Invalid request body." });
    }

    const { inviteCode, coachName } = req.body;
    if (typeof inviteCode !== "string" || !inviteCode.trim() || inviteCode.trim().length > 32) {
      return res.status(400).json({ success: false, error: "Valid invitation code is required." });
    }

    const cleanCode = inviteCode.trim().toUpperCase();
    if (!/^[A-Z0-9-]{4,32}$/.test(cleanCode)) {
      return res.status(400).json({ success: false, error: "Invalid invitation code format." });
    }

    const cleanCoachName = (typeof coachName === "string" && coachName.trim()) ? coachName.trim().slice(0, 120) : "Co-Coach";
    const coachUid = req.user!.uid;
    const coachEmail = (req.user!.email || "").trim().toLowerCase();

    if (!coachEmail) {
      return res.status(400).json({ success: false, error: "User email is required." });
    }

    const programDoc = await academyProgramStore.current.findByInviteCode(cleanCode);
    if (!programDoc) {
      return res.status(404).json({ success: false, error: "Invalid or unrecognized invitation code. Please verify with your lead coach." });
    }

    assertAcademyInviteUsable(programDoc.data, cleanCode);

    const { resultData, alreadyMember } = await academyProgramStore.current.runJoinTransaction(
      programDoc.id,
      (freshData) => {
        assertAcademyInviteUsable(freshData, cleanCode);

        const freshUids = Array.isArray(freshData.coachUids) ? [...freshData.coachUids] : [];
        const freshNames = Array.isArray(freshData.coachNames) ? [...freshData.coachNames] : [];
        const freshEmails = Array.isArray(freshData.coachEmails)
          ? freshData.coachEmails.map((e: unknown) => String(e || "").trim().toLowerCase()).filter(Boolean)
          : [];

        if (freshUids.includes(coachUid)) {
          return { resultData: freshData, alreadyMember: true };
        }

        const isPreInvitedOrHead =
          freshData.headCoachId === coachUid || freshEmails.includes(coachEmail);

        if (isPreInvitedOrHead) {
          if (freshUids.length >= 3) {
            throw new AcademyHttpError(409, "This coaching group has reached its maximum cohort limit of 3 coaches for the 5-day academic pass.");
          }
          freshUids.push(coachUid);
          if (!freshNames.includes(cleanCoachName) && freshNames.length < 5) {
            freshNames.push(cleanCoachName);
          }
          const updatedData = {
            ...freshData,
            coachUids: freshUids,
            coachNames: freshNames
          };
          return {
            updatedFields: {
              coachUids: freshUids,
              coachNames: freshNames
            },
            resultData: updatedData,
            alreadyMember: false
          };
        }

        const occupiedSeats = Math.max(freshUids.length, new Set(freshEmails).size);
        if (occupiedSeats >= 3) {
          throw new AcademyHttpError(409, "This coaching group has reached its maximum cohort limit of 3 coaches for the 5-day academic pass.");
        }

        freshUids.push(coachUid);
        freshNames.push(cleanCoachName);
        freshEmails.push(coachEmail);

        const updatedData = {
          ...freshData,
          coachUids: freshUids,
          coachNames: freshNames,
          coachEmails: freshEmails
        };

        return {
          updatedFields: {
            coachUids: freshUids,
            coachNames: freshNames,
            coachEmails: freshEmails
          },
          resultData: updatedData,
          alreadyMember: false
        };
      }
    );

    res.json({
      success: true,
      alreadyMember,
      program: {
        id: programDoc.id,
        programName: resultData.programName,
        programType: resultData.programType || "after_school_academy",
        sport: resultData.sport,
        headCoachName: resultData.headCoachName || (Array.isArray(resultData.coachNames) ? resultData.coachNames[0] : "Head Coach"),
        coachNames: Array.isArray(resultData.coachNames) ? resultData.coachNames : [],
        trialExpiresAt: resultData.trialExpiresAt,
        isHeadCoach: resultData.headCoachId === coachUid,
        inviteStatus: resultData.inviteStatus === "revoked" ? "revoked" : "active"
      }
    });
  } catch (error: any) {
    if (error instanceof AcademyHttpError) {
      return res.status(error.status).json({ success: false, error: error.message });
    }
    const safeMsg = redactFreeTextPII(String(error?.code || error?.message || "unknown"));
    console.error("Academy join error:", safeMsg);
    if (isFirestoreCredentialOrIamFailure(error)) {
      return res.status(503).json({
        success: false,
        error: "Academy join service is temporarily unavailable."
      });
    }
    res.status(500).json({ success: false, error: "Failed to join academy program." });
  }
});

// Head Coach Invitation Lifecycle Management (Regenerate / Revoke)
apiRouter.post("/academy/invite/manage", requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!applyRateLimit(res, `academy_invite_manage_${req.user!.uid}`, 15, 60 * 1000, "Too many invitation management requests.")) {
    return;
  }
  try {
    if (req.user!.emailVerified !== true) {
      return res.status(403).json({ success: false, error: "Verified email address is required to manage academy invitations." });
    }

    if (!isPlainObject(req.body)) {
      return res.status(400).json({ success: false, error: "Invalid request body." });
    }

    const { programId, action, expiresInDays } = req.body;
    if (typeof programId !== "string" || !VALID_DOC_ID_REGEX.test(programId.trim())) {
      return res.status(400).json({ success: false, error: "Valid programId is required." });
    }
    if (action !== "regenerate" && action !== "revoke") {
      return res.status(400).json({ success: false, error: "Action must be 'regenerate' or 'revoke'." });
    }

    const cleanProgramId = programId.trim();
    const isSuperAdmin = isVerifiedSuperAdminUser(req.user);
    const nowIso = new Date().toISOString();

    let candidateCode = "";
    if (action === "regenerate") {
      for (let attempt = 0; attempt < 3; attempt++) {
        const next = generateStrongInviteCode();
        const existing = await academyProgramStore.current.findByInviteCode(next);
        if (!existing) {
          candidateCode = next;
          break;
        }
      }
      if (!candidateCode) {
        candidateCode = generateStrongInviteCode();
      }
    }

    const days =
      typeof expiresInDays === "number" && Number.isFinite(expiresInDays)
        ? Math.min(30, Math.max(1, Math.floor(expiresInDays)))
        : 5;
    const expiryIso = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

    const result = await academyProgramStore.current.runManageTransaction(cleanProgramId, (current) => {
      if (current.headCoachId !== req.user!.uid && !isSuperAdmin) {
        throw new AcademyHttpError(403, "Only the academy head coach can manage invitation codes.");
      }

      if (action === "revoke") {
        return {
          updatedFields: {
            inviteCode: "",
            inviteStatus: "revoked",
            inviteRevokedAt: nowIso,
            inviteUpdatedAt: nowIso
          },
          response: {
            success: true,
            action: "revoke",
            inviteCode: "",
            inviteStatus: "revoked",
            inviteRevokedAt: nowIso
          }
        };
      }

      return {
        updatedFields: {
          inviteCode: candidateCode,
          inviteStatus: "active",
          inviteExpiresAt: expiryIso,
          inviteRevokedAt: null,
          inviteUpdatedAt: nowIso
        },
        response: {
          success: true,
          action: "regenerate",
          inviteCode: candidateCode,
          inviteStatus: "active",
          inviteExpiresAt: expiryIso
        }
      };
    });

    res.json(result);
  } catch (error: any) {
    if (error instanceof AcademyHttpError) {
      return res.status(error.status).json({ success: false, error: error.message });
    }
    const safeMsg = redactFreeTextPII(String(error?.code || error?.message || "unknown"));
    console.error("Academy invite manage error:", safeMsg);
    if (isFirestoreCredentialOrIamFailure(error)) {
      return res.status(503).json({
        success: false,
        error: "Academy invitation management service is temporarily unavailable."
      });
    }
    res.status(500).json({ success: false, error: "Failed to update academy invitation." });
  }
});

// Mount API routes
app.use("/api", apiRouter);

// Fallback for unmatched API routes
app.use("/api", (req, res) => {
  res.status(404).json({ error: "API endpoint not found" });
});

export {
  firebaseAdminAuth,
  verifyFirebaseIdToken,
  optionalAuth,
  requireAuth,
  requireAdmin
};

export default app;


