/**
 * Privacy redaction and telemetry sanitization utilities.
 *
 * NOTE: Regex- and pattern-based redaction reduces the risk of direct personal
 * identifiers (emails, phone numbers, dates of birth, IDs, labeled names, and
 * tokens) being forwarded in AI prompts or telemetry payloads. It does NOT
 * guarantee formal anonymisation or complete de-identification of arbitrary
 * free text.
 */

const SENSITIVE_TELEMETRY_KEYS = new Set([
  'promptsnippet',
  'prompt',
  'contents',
  'systeminstruction',
  'audiobase64',
  'transcript',
  'email',
  'useremail',
  'recipientemail',
  'targetemail',
  'uid',
  'userid',
  'phone',
  'usercontact',
  'contact',
  'authorization',
  'token',
  'idtoken',
  'secret',
  'password',
  'apikey',
  'studentname',
  'playername',
  'athletename',
  'parentname',
  'guardianname',
  'dob',
  'dateofbirth',
  'aadhaar',
  'address',
  'invitecode',
  'invite_code',
  'stack',
  'useragent'
]);

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Redacts common PII patterns, direct identifiers, and secrets from free text
 * before AI prompt interpolation or telemetry logging.
 */
export function redactFreeTextPII(input: string | undefined | null, knownPersonName?: string): string {
  if (!input || typeof input !== 'string') return '';
  let text = input;

  // 1. Redact explicit known name if provided (case-insensitive whole-word / phrase match)
  if (knownPersonName && typeof knownPersonName === 'string') {
    const cleanName = knownPersonName.trim();
    if (cleanName.length >= 2) {
      text = text.replace(new RegExp(`\\b${escapeRegExp(cleanName)}\\b`, 'gi'), '[REDACTED_NAME]');
      const parts = cleanName.split(/\s+/).filter(p => p.length >= 3);
      for (const part of parts) {
        text = text.replace(new RegExp(`\\b${escapeRegExp(part)}\\b`, 'gi'), '[REDACTED_NAME]');
      }
    }
  }

  // 2. Redact credentials, Bearer tokens, JWTs, API keys, and academy invite codes
  text = text
    .replace(/\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED_TOKEN]')
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[REDACTED_JWT]')
    .replace(/\bAIza[A-Za-z0-9_-]{20,}\b/g, '[REDACTED_KEY]')
    .replace(/\b(?:sk-|sk_|gsk_|xkeysib-|re_)[A-Za-z0-9_-]{10,}\b/g, '[REDACTED_KEY]')
    .replace(/\bCP-[A-Z0-9]{4,16}\b/gi, '[REDACTED_INVITE_CODE]');

  // 3. Redact email addresses
  text = text.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[REDACTED_EMAIL]');

  // 4. Redact labeled personal identifiers (Student/Player/Parent Name, Roll No, Admission No, Address)
  text = text.replace(
    /\b(?:Student\s*Name|Player\s*Name|Athlete\s*Name|Child\s*Name|Parent\s*Name|Guardian\s*Name|Father(?:'s)?\s*Name|Mother(?:'s)?\s*Name|Student\s*ID|Admission\s*No\.?|Adm\.?\s*No\.?|Roll\s*No\.?|Roll\s*Number|Reg(?:istration)?\s*No\.?|Home\s*Address|Address)\s*[:\-]\s*[^\n,;]{1,80}/gi,
    '[REDACTED_IDENTIFIER]'
  );

  // 5. Redact DOB expressions and calendar dates (preserve sports metrics like 50m, 8.5s, 8/10)
  text = text
    .replace(/\b(?:DOB|D\.O\.B\.?|Date\s*of\s*Birth|Born\s*on)\s*[:\-]?\s*[A-Za-z0-9/\-\s,]{4,24}/gi, '[REDACTED_DOB]')
    .replace(/\b\d{1,2}[/-]\d{1,2}[/-](?:19|20)\d{2}\b/g, '[REDACTED_DATE]')
    .replace(/\b(?:19|20)\d{2}[/-]\d{1,2}[/-]\d{1,2}\b/g, '[REDACTED_DATE]');

  // 6. Redact 12-digit Aadhaar-like numbers and 10+ digit phone numbers
  text = text
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED_ID]')
    .replace(/(?:\+91[\s.-]?|0)?[6-9]\d{4}[\s.-]?\d{5}\b/g, '[REDACTED_PHONE]')
    .replace(/(?:\+\d{1,3}[\s.-]?)?\(?\d{3,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{4}\b/g, '[REDACTED_PHONE]');

  // 7. Redact titled personal names (e.g. Mr. Rahul Sharma, Master Aarav)
  text = text.replace(
    /\b(?:Mr|Mrs|Ms|Miss|Master|Sri|Smt|Dr)\.?\s+[A-Z][a-z]{1,25}(?:\s+[A-Z][a-z]{1,25}){0,2}\b/g,
    '[REDACTED_NAME]'
  );

  return text;
}

/**
 * Strips query parameters and hash fragments from URLs to avoid telemetry leakage.
 */
export function sanitizePageUrl(rawUrl?: unknown): string | undefined {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return undefined;
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed, 'https://smartpeindia.app');
    const safePath = parsed.pathname.replace(/^\/live\/[^/]+(?:\/.*)?$/i, '/live/tournament').replace(/^\/parent-report(?:\/.*)?$/i, '/parent-report').replace(/^\/academy(?:\/.*)?$/i, '/academy');
    return `${parsed.origin}${safePath}`.slice(0, 200);
  } catch {
    const base = trimmed.split(/[?#]/)[0].replace(/\/live\/[^/]+(?:\/.*)?$/i, '/live/tournament');
    return base.slice(0, 200) || undefined;
  }
}

/**
 * Recursively strips sensitive keys and redacts free-text PII from telemetry detail payloads.
 */
export function sanitizeTelemetryDetails(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return undefined;
  if (depth > 3) return '[TRUNCATED]';

  if (typeof value === 'string') {
    return redactFreeTextPII(value).slice(0, 400);
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 15).map((item) => sanitizeTelemetryDetails(item, depth + 1));
  }
  if (typeof value === 'object') {
    const result: Record<string, unknown> = {};
    const entries = Object.entries(value as Record<string, unknown>).slice(0, 20);
    for (const [key, val] of entries) {
      const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (SENSITIVE_TELEMETRY_KEYS.has(normalizedKey)) {
        continue;
      }
      if (normalizedKey === 'pageurl' || normalizedKey === 'url') {
        const cleanUrl = sanitizePageUrl(val);
        if (cleanUrl) result[key] = cleanUrl;
        continue;
      }
      const sanitizedVal = sanitizeTelemetryDetails(val, depth + 1);
      if (sanitizedVal !== undefined) {
        result[key] = sanitizedVal;
      }
    }
    return Object.keys(result).length > 0 ? result : undefined;
  }

  return undefined;
}

const AI_PARAM_IDENTIFIER_KEYS = new Set([
  'studentname',
  'playername',
  'athletename',
  'childname',
  'parentname',
  'guardianname',
  'email',
  'useremail',
  'parentemail',
  'phone',
  'usercontact',
  'contact',
  'dob',
  'dateofbirth',
  'aadhaar',
  'address',
  'rollno',
  'rollnumber',
  'admissionno',
  'uid',
  'userid'
]);

/**
 * Recursively strips direct personal identifier keys and applies free-text PII
 * redaction to structured AI tool input parameters before prompt construction.
 */
export function sanitizePromptParams(value: unknown, knownPersonName?: string, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (depth > 6) return '[TRUNCATED]';

  if (typeof value === 'string') {
    return redactFreeTextPII(value, knownPersonName);
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizePromptParams(item, knownPersonName, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (AI_PARAM_IDENTIFIER_KEYS.has(normalized)) {
        continue;
      }
      out[key] = sanitizePromptParams(val, knownPersonName, depth + 1);
    }
    return out;
  }
  return value;
}

/**
 * Recursively applies PII redaction across Gemini `contents` structures
 * (strings, message objects, part arrays) while preserving structure.
 */
export function redactPromptContents(value: unknown, knownPersonName?: string, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (depth > 8) return value;

  if (typeof value === 'string') {
    return redactFreeTextPII(value, knownPersonName);
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactPromptContents(item, knownPersonName, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        continue;
      }
      if (key === 'inlineData') {
        out[key] = val;
        continue;
      }
      out[key] = redactPromptContents(val, knownPersonName, depth + 1);
    }
    return out;
  }
  return value;
}

