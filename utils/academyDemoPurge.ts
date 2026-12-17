/**
 * Pure utility for identifying and purging legacy demo/seed records from the
 * Coaching & Academy workspace across localStorage and synced payloads.
 *
 * Intentionally has zero Firebase or React imports so it can be reused safely
 * from lazy-loaded services, App.tsx auth hooks, and Node-based unit tests.
 */

export const ACADEMY_DEMO_PURGED_FLAG_KEY = 'smartpe_academy_demo_purged_v1';

export const ACADEMY_STORAGE_KEYS = {
  PLAYERS: 'smartpe_academy_athletes_v2',
  ASSESSMENTS: 'smartpe_academy_evaluations_v2',
  BATCHES: 'smartpe_academy_squads_v2',
  LEGACY_ASSESSMENTS_V1: 'smartpe_academy_assessments_v1',
  LEGACY_ACADEMIC_ATHLETES_V1: 'smartpe_academic_athletes_v1',
  LEGACY_ACADEMIC_ASSESSMENTS_V1: 'smartpe_academic_assessments_v1',
  CLOUD_CACHE_ATHLETES: 'smartpe_sports_academy_athletes',
  CLOUD_CACHE_ASSESSMENTS: 'smartpe_sports_academy_assessments',
  COACHING_ATHLETES: 'smartpe_coaching_athletes',
  COACHING_ASSESSMENTS: 'smartpe_coaching_assessments',
  COACH_PROFILE: 'smartpe_coach_profile',
} as const;

export const LEGACY_DEMO_PLAYER_IDS = new Set<string>([
  'player-fb-01',
  'player-fb-02',
  'player-bb-01',
  'player-ck-01',
  'player-cr-01',
  'player-ch-01',
  'player-bm-01',
  'player-bd-01',
  'ath_101',
  'ath_102',
  'ath_103',
  'ath_104',
  'fb-1',
  'fb-2',
  'fb-3',
  'fb-4',
  'fb-5',
  'fb-6',
  'fb-7',
  'fb-8',
]);

export const LEGACY_DEMO_PLAYER_PREFIXES = [
  'player-fb-',
  'player-bb-',
  'player-ck-',
  'player-cr-',
  'player-ch-',
  'player-bm-',
  'player-bd-',
  'athlete-fb-',
  'player-sample-',
  'sample-player-',
  'sample-athlete-',
  'demo-player-',
];

export const LEGACY_DEMO_ASSESSMENT_PREFIXES = [
  'assess-aarav-',
  'assess-diya-',
  'assess-rohan-',
  'assess-karan-',
  'assess-ananya-',
  'assess-sameer-',
  'assess-sample-',
  'sample-',
  'demo-assess-',
];

export const LEGACY_DEMO_BATCH_IDS = new Set<string>([
  'batch-u12-fb',
  'batch-u14-fb',
  'batch-u14-bb',
]);

export const LEGACY_DEMO_BATCH_NAMES = new Set<string>([
  'football development - u12 squad',
  'junior strikers - u14 batch',
  'hoops excellence - u14 squad',
]);

export const LEGACY_DEMO_PLAYER_NAMES = new Set<string>([
  'aarav sharma',
  'diya patel',
  'rohan deshmukh',
  'karan mehra',
  'ananya iyer',
  'sameer verma',
  'ananya reddy',
]);

export const LEGACY_DEMO_COACH_NAMES = new Set<string>([
  'coach vikram roy',
  'coach ananya sen',
  'coach suresh nair',
  'coach rajesh kumar',
  'coach viswanathan p.',
  'coach saina joseph',
]);

const LEGACY_DEMO_PARENT_NAMES = new Set<string>([
  'sunil sharma',
  'kavita patel',
  'prakash deshmukh',
  'anita mehra',
  'ramesh iyer',
  'deepak verma',
  'rajesh sharma',
  'meera patel',
  'venkatesh reddy',
  'sunil deshmukh',
]);

const LEGACY_DEMO_PHONES = new Set<string>([
  '+91 98765 43210',
  '+91 98123 45678',
  '+91 97654 32109',
  '+91 99887 76655',
  '+91 98450 12345',
  '+91 97110 54321',
  '+91 98111 22334',
  '9876543210',
  '9812345678',
  '9765432109',
  '9988776655',
  '9845012345',
  '9711054321',
  '9811122334',
]);

const LEGACY_DEMO_ACADEMIES = new Set<string>([
  'pinnacle sports coaching academy & after-school club',
  'pinnacle sports coaching academy',
]);

function norm(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function normPhone(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function hasAnyPrefix(value: string, prefixes: string[]): boolean {
  return prefixes.some((prefix) => value.startsWith(prefix));
}

export function isLegacyDemoPlayerId(id: unknown): boolean {
  const clean = norm(id);
  if (!clean) return false;
  return LEGACY_DEMO_PLAYER_IDS.has(clean) || hasAnyPrefix(clean, LEGACY_DEMO_PLAYER_PREFIXES);
}

export function isLegacyDemoAssessmentId(id: unknown): boolean {
  const clean = norm(id);
  if (!clean) return false;
  return hasAnyPrefix(clean, LEGACY_DEMO_ASSESSMENT_PREFIXES);
}

export function isLegacyDemoPlayer(record: unknown, includeNameOnly = false): boolean {
  if (!record || typeof record !== 'object') return false;
  const p = record as Record<string, unknown>;

  if (isLegacyDemoPlayerId(p.id) || isLegacyDemoPlayerId(p.playerId) || isLegacyDemoPlayerId(p.athleteId)) {
    return true;
  }

  const name = norm(p.fullName ?? p.name ?? p.studentName ?? p.athleteName);
  if (!name) return false;

  if (name.startsWith('cadet ') && name.endsWith(' exemplar')) {
    return true;
  }

  if (!LEGACY_DEMO_PLAYER_NAMES.has(name)) {
    return false;
  }

  if (includeNameOnly) {
    return true;
  }

  const coach = norm(p.coachName);
  const parent = norm(p.parentName ?? p.guardianName);
  const phone = normPhone(p.parentContact ?? p.parentPhone ?? p.contact ?? p.phone);
  const digits = phone.replace(/\D/g, '');
  const batch = norm(p.batchOrTeam ?? p.batchName ?? p.squad);
  const academy = norm(p.academyName);

  if (coach && LEGACY_DEMO_COACH_NAMES.has(coach)) return true;
  if (parent && LEGACY_DEMO_PARENT_NAMES.has(parent)) return true;
  if (phone && (LEGACY_DEMO_PHONES.has(phone) || LEGACY_DEMO_PHONES.has(digits) || LEGACY_DEMO_PHONES.has(digits.slice(-10)))) {
    return true;
  }
  if (batch && LEGACY_DEMO_BATCH_NAMES.has(batch)) return true;
  if (academy && LEGACY_DEMO_ACADEMIES.has(academy)) return true;
  if (p.isDemo === true || p.isSample === true) return true;

  return false;
}

export function isLegacyDemoAssessment(
  record: unknown,
  removedPlayerIds?: Set<string>,
  includeNameOnly = false
): boolean {
  if (!record || typeof record !== 'object') return false;
  const a = record as Record<string, unknown>;

  if (isLegacyDemoAssessmentId(a.id) || isLegacyDemoAssessmentId(a.assessmentId)) {
    return true;
  }

  const pid = typeof a.playerId === 'string' ? a.playerId : '';
  const aid = typeof a.athleteId === 'string' ? a.athleteId : '';

  if ((pid && removedPlayerIds?.has(pid)) || (aid && removedPlayerIds?.has(aid))) {
    return true;
  }
  if (isLegacyDemoPlayerId(pid) || isLegacyDemoPlayerId(aid)) {
    return true;
  }

  const name = norm(a.playerName ?? a.athleteName ?? a.studentName ?? a.fullName);
  if (name) {
    if (name.startsWith('cadet ') && name.endsWith(' exemplar')) return true;
    if (LEGACY_DEMO_PLAYER_NAMES.has(name)) {
      if (includeNameOnly) return true;
      const coach = norm(a.coachName ?? a.assessorName ?? a.evaluatorName);
      if (coach && LEGACY_DEMO_COACH_NAMES.has(coach)) return true;
      if (a.isDemo === true || a.isSample === true) return true;
    }
  }

  return a.isDemo === true || a.isSample === true;
}

export function isLegacyDemoBatch(record: unknown, removedPlayerIds?: Set<string>): boolean {
  if (!record || typeof record !== 'object') return false;
  const b = record as Record<string, unknown>;
  const id = norm(b.id);
  if (id && LEGACY_DEMO_BATCH_IDS.has(id)) return true;

  const name = norm(b.name ?? b.batchName ?? b.title);
  if (name && LEGACY_DEMO_BATCH_NAMES.has(name)) {
    const coach = norm(b.coachName);
    if (coach && LEGACY_DEMO_COACH_NAMES.has(coach)) return true;
    if (id.startsWith('batch-u12-') || id.startsWith('batch-u14-')) return true;
    const memberIds = Array.isArray(b.playerIds)
      ? b.playerIds.filter((x): x is string => typeof x === 'string')
      : [];
    if (
      memberIds.length === 0 ||
      memberIds.every((mid) => isLegacyDemoPlayerId(mid) || removedPlayerIds?.has(mid))
    ) {
      return true;
    }
  }

  return b.isDemo === true || b.isSample === true;
}

export function isLegacyDemoCoachProfile(record: unknown): boolean {
  if (!record || typeof record !== 'object') return false;
  const c = record as Record<string, unknown>;
  const name = norm(c.coachName ?? c.name);
  const academy = norm(c.academyName ?? c.programName ?? c.organization);
  if (name === 'coach suresh nair' || academy === 'pinnacle sports coaching academy & after-school club') {
    return true;
  }
  return false;
}

export interface PurgeResult {
  removedPlayerIds: string[];
  removedAssessmentIds: string[];
  removedBatchIds: string[];
  changed: boolean;
}

function safeReadJson<T>(storage: Storage, key: string): { exists: boolean; raw: string | null; value: T | null } {
  try {
    const raw = storage.getItem(key);
    if (raw === null) return { exists: false, raw: null, value: null };
    return { exists: true, raw, value: JSON.parse(raw) as T };
  } catch {
    return { exists: true, raw: null, value: null };
  }
}

export function purgeLegacyAcademyDemoStorage(options?: {
  forceNamePurge?: boolean;
  storage?: Storage;
}): PurgeResult {
  const result: PurgeResult = {
    removedPlayerIds: [],
    removedAssessmentIds: [],
    removedBatchIds: [],
    changed: false,
  };

  const storage =
    options?.storage ??
    (typeof window !== 'undefined' && window.localStorage
      ? window.localStorage
      : typeof globalThis !== 'undefined' && 'localStorage' in globalThis
      ? (globalThis as unknown as { localStorage?: Storage }).localStorage
      : undefined);
  if (!storage) return result;

  let alreadyPurged = false;
  try {
    alreadyPurged = storage.getItem(ACADEMY_DEMO_PURGED_FLAG_KEY) === 'true';
  } catch {
    return result;
  }

  const includeNameOnly = Boolean(options?.forceNamePurge || !alreadyPurged);
  const removedPlayerSet = new Set<string>();
  const removedAssessmentSet = new Set<string>();
  const removedBatchSet = new Set<string>();

  const playerKeys: Array<{ key: string; removeIfEmpty?: boolean }> = [
    { key: ACADEMY_STORAGE_KEYS.PLAYERS },
    { key: ACADEMY_STORAGE_KEYS.CLOUD_CACHE_ATHLETES },
    { key: ACADEMY_STORAGE_KEYS.COACHING_ATHLETES },
    { key: ACADEMY_STORAGE_KEYS.LEGACY_ACADEMIC_ATHLETES_V1, removeIfEmpty: true },
  ];

  for (const { key, removeIfEmpty } of playerKeys) {
    const { exists, value } = safeReadJson<unknown>(storage, key);
    if (!exists || !Array.isArray(value)) continue;

    const kept: unknown[] = [];
    let keyChanged = false;
    for (const item of value) {
      if (isLegacyDemoPlayer(item, includeNameOnly)) {
        keyChanged = true;
        const id = (item as Record<string, unknown>)?.id;
        if (typeof id === 'string' && id) removedPlayerSet.add(id);
      } else {
        kept.push(item);
      }
    }

    if (keyChanged || (removeIfEmpty && kept.length === 0)) {
      result.changed = true;
      try {
        if (removeIfEmpty && kept.length === 0) {
          storage.removeItem(key);
        } else {
          storage.setItem(key, JSON.stringify(kept));
        }
      } catch {
        // Ignore storage quota/security errors
      }
    }
  }

  const assessmentKeys: Array<{ key: string; removeIfEmpty?: boolean }> = [
    { key: ACADEMY_STORAGE_KEYS.ASSESSMENTS },
    { key: ACADEMY_STORAGE_KEYS.CLOUD_CACHE_ASSESSMENTS },
    { key: ACADEMY_STORAGE_KEYS.COACHING_ASSESSMENTS },
    { key: ACADEMY_STORAGE_KEYS.LEGACY_ASSESSMENTS_V1, removeIfEmpty: true },
    { key: ACADEMY_STORAGE_KEYS.LEGACY_ACADEMIC_ASSESSMENTS_V1, removeIfEmpty: true },
  ];

  for (const { key, removeIfEmpty } of assessmentKeys) {
    const { exists, value } = safeReadJson<unknown>(storage, key);
    if (!exists || !Array.isArray(value)) continue;

    const kept: unknown[] = [];
    let keyChanged = false;
    for (const item of value) {
      if (isLegacyDemoAssessment(item, removedPlayerSet, includeNameOnly)) {
        keyChanged = true;
        const id = (item as Record<string, unknown>)?.id;
        if (typeof id === 'string' && id) removedAssessmentSet.add(id);
      } else {
        kept.push(item);
      }
    }

    if (keyChanged || (removeIfEmpty && kept.length === 0)) {
      result.changed = true;
      try {
        if (removeIfEmpty && kept.length === 0) {
          storage.removeItem(key);
        } else {
          storage.setItem(key, JSON.stringify(kept));
        }
      } catch {
        // Ignore storage errors
      }
    }
  }

  // Batches / Squads
  const batchRead = safeReadJson<unknown>(storage, ACADEMY_STORAGE_KEYS.BATCHES);
  if (batchRead.exists && Array.isArray(batchRead.value)) {
    const keptBatches: unknown[] = [];
    let batchChanged = false;

    for (const item of batchRead.value) {
      if (isLegacyDemoBatch(item, removedPlayerSet)) {
        batchChanged = true;
        const id = (item as Record<string, unknown>)?.id;
        if (typeof id === 'string' && id) removedBatchSet.add(id);
        continue;
      }

      if (item && typeof item === 'object' && Array.isArray((item as Record<string, unknown>).playerIds)) {
        const b = item as Record<string, unknown>;
        const origIds = b.playerIds as unknown[];
        const filteredIds = origIds.filter(
          (mid) => !(typeof mid === 'string' && (isLegacyDemoPlayerId(mid) || removedPlayerSet.has(mid)))
        );
        if (filteredIds.length !== origIds.length) {
          batchChanged = true;
          keptBatches.push({ ...b, playerIds: filteredIds });
          continue;
        }
      }

      keptBatches.push(item);
    }

    if (batchChanged) {
      result.changed = true;
      try {
        storage.setItem(ACADEMY_STORAGE_KEYS.BATCHES, JSON.stringify(keptBatches));
      } catch {
        // Ignore storage errors
      }
    }
  }

  // Fake default coach profile
  const profileRead = safeReadJson<unknown>(storage, ACADEMY_STORAGE_KEYS.COACH_PROFILE);
  if (profileRead.exists && isLegacyDemoCoachProfile(profileRead.value)) {
    result.changed = true;
    try {
      storage.removeItem(ACADEMY_STORAGE_KEYS.COACH_PROFILE);
    } catch {
      // Ignore storage errors
    }
  }

  // Any cached report or snapshot keys under smartpe_academy_* or smartpe_coaching_* referencing demo records
  try {
    const knownKeys = new Set<string>([
      ...Object.values(ACADEMY_STORAGE_KEYS),
      ACADEMY_DEMO_PURGED_FLAG_KEY,
    ]);
    const keysToRemove: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (!k || knownKeys.has(k)) continue;
      if (!k.startsWith('smartpe_academy_') && !k.startsWith('smartpe_coaching_')) continue;
      if (!k.includes('report')) continue;
      const raw = storage.getItem(k);
      if (!raw) continue;
      const lower = raw.toLowerCase();
      const hasDemoRef =
        Array.from(LEGACY_DEMO_PLAYER_IDS).some((id) => lower.includes(id)) ||
        (includeNameOnly && Array.from(LEGACY_DEMO_PLAYER_NAMES).some((name) => lower.includes(name)));
      if (hasDemoRef) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      storage.removeItem(k);
      result.changed = true;
    }
  } catch {
    // Ignore storage iteration errors
  }

  if (!alreadyPurged) {
    try {
      storage.setItem(ACADEMY_DEMO_PURGED_FLAG_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  }

  result.removedPlayerIds = Array.from(removedPlayerSet);
  result.removedAssessmentIds = Array.from(removedAssessmentSet);
  result.removedBatchIds = Array.from(removedBatchSet);
  return result;
}
