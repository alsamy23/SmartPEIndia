/**
 * Soft-login gate for the lesson planner (see login-free-access-strategy.md).
 *
 * Trust-first formula: no login on entry, 5 free lesson-plan generations
 * on this device, a gentle save prompt after the 1st plan, and a friendly
 * Google-login gate only at the 6th generation or when saving.
 * The counter is deliberately device-based and resettable — teachers share
 * school computers, and we would rather trust them than fingerprint them.
 */

export const FREE_LESSON_PLAN_LIMIT = 5;
export const FREE_PLANS_STORAGE_KEY = 'smartpe_free_lesson_plans_used';
export const SOFT_PROMPT_STORAGE_KEY = 'smartpe_soft_prompt_last_shown';

export interface GateStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

let memoryFallbackCount = 0;
let memoryFallbackPromptDay: string | null = null;

function defaultStorage(): GateStorage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function readRaw(key: string, storage?: GateStorage | null): string | null {
  try {
    const store = storage === undefined ? defaultStorage() : storage;
    return store ? store.getItem(key) : null;
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: string, storage?: GateStorage | null): boolean {
  try {
    const store = storage === undefined ? defaultStorage() : storage;
    if (!store) return false;
    store.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** Free generations already used on this device. Never throws. */
export function getFreePlansUsed(storage?: GateStorage | null): number {
  const raw = readRaw(FREE_PLANS_STORAGE_KEY, storage);
  if (raw === null) return memoryFallbackCount;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 0) return memoryFallbackCount;
  return Math.max(parsed, memoryFallbackCount);
}

/**
 * Count one successful generation. Returns the new total.
 * Storage failure (private mode etc.) falls back to an in-memory count for
 * this session — it never blocks the teacher with an error.
 */
export function recordFreePlanGenerated(storage?: GateStorage | null): number {
  const next = getFreePlansUsed(storage) + 1;
  memoryFallbackCount = next;
  writeRaw(FREE_PLANS_STORAGE_KEY, String(next), storage);
  return next;
}

export function freePlansRemaining(used: number): number {
  return Math.max(0, FREE_LESSON_PLAN_LIMIT - used);
}

/** True when the next generation needs login: logged out and 5 already used. */
export function shouldGateGeneration(isLoggedIn: boolean, used: number): boolean {
  if (isLoggedIn) return false;
  return used >= FREE_LESSON_PLAN_LIMIT;
}

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Soft save prompt: only after the 1st successful plan, at most once a day,
 * never for logged-in teachers.
 */
export function shouldShowSoftPrompt(
  isLoggedIn: boolean,
  usedAfterGeneration: number,
  now: Date = new Date(),
  storage?: GateStorage | null
): boolean {
  if (isLoggedIn) return false;
  if (usedAfterGeneration !== 1) return false;
  const today = dayKey(now);
  const lastShown = readRaw(SOFT_PROMPT_STORAGE_KEY, storage) ?? memoryFallbackPromptDay;
  return lastShown !== today;
}

export function markSoftPromptShown(now: Date = new Date(), storage?: GateStorage | null): void {
  memoryFallbackPromptDay = dayKey(now);
  writeRaw(SOFT_PROMPT_STORAGE_KEY, dayKey(now), storage);
}

/* ------------------------------------------------------------------ */
/* Founding Educator Pass: free for 1 year from first login.          */
/* Example: login 10 Jan 2027 -> free until 9 Jan 2028.              */
/* ------------------------------------------------------------------ */

export interface FoundingPassFields {
  plan: 'founding';
  planStartedAt: string;
  planExpiresAt: string;
}

export function foundingPassExpiry(start: Date): Date {
  const expiry = new Date(start.getTime());
  const month = expiry.getMonth();
  expiry.setFullYear(expiry.getFullYear() + 1);
  // Clamp 29 Feb -> 28 Feb in a non-leap year instead of rolling to 1 Mar.
  if (expiry.getMonth() !== month) expiry.setDate(0);
  expiry.setDate(expiry.getDate() - 1);
  return expiry;
}

export function foundingPassFields(start: Date): FoundingPassFields {
  return {
    plan: 'founding',
    planStartedAt: start.toISOString(),
    planExpiresAt: foundingPassExpiry(start).toISOString()
  };
}

/**
 * Fields to merge into a user profile, or null when a pass already exists.
 * Existing start dates are never overwritten. For older accounts without
 * pass fields, the clock starts at their original registration date when
 * known, otherwise today.
 */
export function resolveFoundingPassFields(
  existing: Record<string, unknown> | null | undefined,
  now: Date = new Date()
): FoundingPassFields | null {
  if (existing?.planStartedAt && existing?.planExpiresAt) return null;
  if (existing?.planStartedAt) {
    const start = new Date(String(existing.planStartedAt));
    if (!Number.isNaN(start.getTime())) {
      return {
        plan: 'founding',
        planStartedAt: start.toISOString(),
        planExpiresAt: foundingPassExpiry(start).toISOString()
      };
    }
  }
  const knownStart = existing?.createdAt || existing?.registrationDate;
  if (knownStart) {
    const start = new Date(String(knownStart));
    if (!Number.isNaN(start.getTime())) return foundingPassFields(start);
  }
  return foundingPassFields(now);
}

export function formatPassDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
