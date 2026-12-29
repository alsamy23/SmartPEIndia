/**
 * Consent gate — pure logic (no Firebase / DOM imports, unit-testable).
 *
 * Audit finding (2026-12-29, privacy #2): parental consent was asserted in
 * copy but nothing gated student entry on it and no confirmation was
 * recorded. This module defines the recorded confirmation and the decision
 * logic; services/consentGateService.ts persists it (Firestore school doc
 * when writable, else the confirmer's user doc + local cache + audit log).
 *
 * A confirmation is an attestation by the school/teacher (Data Fiduciary)
 * that parent/guardian notice + consent has been obtained through the
 * school. SmartPE does not collect consent from parents directly.
 */

export const CONSENT_GATE_VERSION = 'v1-2026-12-29';

export type ConsentScope = 'student_records' | 'fitness_recording' | 'camera';

export type ConsentAction =
  | 'add_student'
  | 'import_students'
  | 'record_fitness'
  | 'camera';

export const CONSENT_SCOPES: ConsentScope[] = [
  'student_records',
  'fitness_recording',
  'camera',
];

export const ACTION_REQUIRED_SCOPE: Record<ConsentAction, ConsentScope> = {
  add_student: 'student_records',
  import_students: 'student_records',
  record_fitness: 'fitness_recording',
  camera: 'camera',
};

export const SCOPE_LABELS: Record<ConsentScope, string> = {
  student_records: 'Student records (name, roll number, class)',
  fitness_recording: 'Fitness test recording & reports',
  camera: 'AI camera / photo-video assessment',
};

export type ConsentRecordSource = 'school_doc' | 'user_doc' | 'local';

export interface ConsentConfirmation {
  status: 'confirmed' | 'revoked';
  /** Workspace the confirmation covers (schoolId, personal_<uid>, or local_device). */
  schoolId: string;
  scopes: ConsentScope[];
  /** 'all' classes in the workspace, or explicit class keys (see classKey()). */
  classKeys: string[] | 'all';
  confirmedByUid: string;
  confirmedByName?: string;
  confirmedByEmail?: string;
  /** ISO timestamp of the (latest) confirmation. */
  confirmedAt: string;
  version: string;
  revokedByUid?: string;
  revokedByName?: string;
  revokedAt?: string;
  /** Where this copy was read from; set by the service layer, not persisted. */
  source?: ConsentRecordSource;
}

export type ConsentBlockReason =
  | 'ok'
  | 'missing'
  | 'revoked'
  | 'outdated_version'
  | 'scope_not_covered'
  | 'class_not_covered';

export interface ConsentDecision {
  allowed: boolean;
  reason: ConsentBlockReason;
  /** Plain-language explanation suitable for showing to a teacher. */
  message: string;
}

/** Normalised class key, e.g. grade "6" + section "a" -> "6-A". */
export function classKey(grade?: string | null, section?: string | null): string {
  const g = String(grade ?? '').trim().toUpperCase().replace(/^CLASS\s*/, '');
  const s = String(section ?? '').trim().toUpperCase();
  if (!g) return s ? `-${s}` : '';
  return s ? `${g}-${s}` : g;
}

const ACTION_MESSAGES: Record<ConsentAction, string> = {
  add_student: 'adding students',
  import_students: 'importing students',
  record_fitness: 'recording fitness results',
  camera: 'using the AI camera with students',
};

export function evaluateConsent(
  record: ConsentConfirmation | null | undefined,
  action: ConsentAction,
  opts?: { classKey?: string; currentVersion?: string },
): ConsentDecision {
  const what = ACTION_MESSAGES[action];
  if (!record) {
    return {
      allowed: false,
      reason: 'missing',
      message: `Before ${what}, confirm that parent/guardian notice and consent have been obtained through your school. Existing records stay visible — nothing is deleted.`,
    };
  }
  if (record.status === 'revoked') {
    return {
      allowed: false,
      reason: 'revoked',
      message: `Consent confirmation was withdrawn${record.revokedAt ? ` on ${record.revokedAt.slice(0, 10)}` : ''}, so ${what} is paused. Existing records stay visible and are not deleted. Confirm again only when parent/guardian consent is in place.`,
    };
  }
  const currentVersion = opts?.currentVersion ?? CONSENT_GATE_VERSION;
  if (record.version !== currentVersion) {
    return {
      allowed: false,
      reason: 'outdated_version',
      message: `The consent confirmation on record is an older version (${record.version}). Please review and confirm the current version before ${what}. Existing records stay visible.`,
    };
  }
  const required = ACTION_REQUIRED_SCOPE[action];
  if (!record.scopes.includes(required)) {
    return {
      allowed: false,
      reason: 'scope_not_covered',
      message: `The consent confirmation on record does not cover ${SCOPE_LABELS[required].toLowerCase()}. Confirm that scope before ${what}.`,
    };
  }
  const wantedClass = opts?.classKey ? classKey(opts.classKey.split('-')[0], opts.classKey.split('-').slice(1).join('-')) : '';
  if (wantedClass && record.classKeys !== 'all' && !record.classKeys.includes(wantedClass)) {
    return {
      allowed: false,
      reason: 'class_not_covered',
      message: `The consent confirmation on record does not cover class ${wantedClass}. Confirm consent for that class before ${what}.`,
    };
  }
  return { allowed: true, reason: 'ok', message: 'Consent confirmation on record.' };
}

export interface BuildConfirmationInput {
  schoolId: string;
  scopes: ConsentScope[];
  classKeys?: string[] | 'all';
  confirmedByUid: string;
  confirmedByName?: string;
  confirmedByEmail?: string;
  confirmedAt?: string;
  version?: string;
}

export function buildConfirmation(input: BuildConfirmationInput): ConsentConfirmation {
  if (!input.schoolId?.trim()) throw new Error('Consent confirmation needs a school/workspace id.');
  if (!input.confirmedByUid?.trim()) throw new Error('Consent confirmation needs who confirmed it.');
  const scopes = CONSENT_SCOPES.filter((s) => input.scopes?.includes(s));
  if (scopes.length === 0) throw new Error('Select at least one consent scope to confirm.');
  return {
    status: 'confirmed',
    schoolId: input.schoolId.trim(),
    scopes,
    classKeys: input.classKeys === undefined ? 'all' : input.classKeys,
    confirmedByUid: input.confirmedByUid.trim(),
    ...(input.confirmedByName?.trim() ? { confirmedByName: input.confirmedByName.trim() } : {}),
    ...(input.confirmedByEmail?.trim() ? { confirmedByEmail: input.confirmedByEmail.trim() } : {}),
    confirmedAt: input.confirmedAt ?? new Date().toISOString(),
    version: input.version ?? CONSENT_GATE_VERSION,
  };
}

export function buildRevocation(
  record: ConsentConfirmation,
  input: { revokedByUid: string; revokedByName?: string; revokedAt?: string },
): ConsentConfirmation {
  if (!input.revokedByUid?.trim()) throw new Error('Revoking consent confirmation needs who revoked it.');
  const { source: _source, ...rest } = record;
  return {
    ...rest,
    status: 'revoked',
    revokedByUid: input.revokedByUid.trim(),
    ...(input.revokedByName?.trim() ? { revokedByName: input.revokedByName.trim() } : {}),
    revokedAt: input.revokedAt ?? new Date().toISOString(),
  };
}

/** Validate an untrusted persisted value; returns null when unusable. */
export function parseConsentRecord(raw: unknown): ConsentConfirmation | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (r.status !== 'confirmed' && r.status !== 'revoked') return null;
  if (typeof r.schoolId !== 'string' || !r.schoolId.trim()) return null;
  if (typeof r.confirmedByUid !== 'string' || !r.confirmedByUid.trim()) return null;
  if (typeof r.confirmedAt !== 'string' || Number.isNaN(Date.parse(r.confirmedAt))) return null;
  if (typeof r.version !== 'string' || !r.version.trim()) return null;
  if (!Array.isArray(r.scopes)) return null;
  const scopes = CONSENT_SCOPES.filter((s) => (r.scopes as unknown[]).includes(s));
  if (scopes.length === 0) return null;
  let classKeys: string[] | 'all';
  if (r.classKeys === 'all' || r.classKeys === undefined) {
    classKeys = 'all';
  } else if (Array.isArray(r.classKeys)) {
    classKeys = r.classKeys.filter((k): k is string => typeof k === 'string' && k.trim().length > 0);
    if (classKeys.length === 0) return null;
  } else {
    return null;
  }
  return {
    status: r.status,
    schoolId: r.schoolId,
    scopes,
    classKeys,
    confirmedByUid: r.confirmedByUid,
    ...(typeof r.confirmedByName === 'string' ? { confirmedByName: r.confirmedByName } : {}),
    ...(typeof r.confirmedByEmail === 'string' ? { confirmedByEmail: r.confirmedByEmail } : {}),
    confirmedAt: r.confirmedAt,
    version: r.version,
    ...(typeof r.revokedByUid === 'string' ? { revokedByUid: r.revokedByUid } : {}),
    ...(typeof r.revokedByName === 'string' ? { revokedByName: r.revokedByName } : {}),
    ...(typeof r.revokedAt === 'string' ? { revokedAt: r.revokedAt } : {}),
  };
}

/**
 * Pick the governing record when several copies exist (school doc, own user
 * doc, local cache). A revocation anywhere wins over a confirmation that
 * predates it; otherwise the most recent confirmation wins. This keeps a
 * teacher-level revoke effective even if the school-doc copy is stale.
 */
export function pickGoverningConsentRecord(
  records: Array<ConsentConfirmation | null | undefined>,
): ConsentConfirmation | null {
  const valid = records.filter((r): r is ConsentConfirmation => Boolean(r));
  if (valid.length === 0) return null;
  const stamp = (r: ConsentConfirmation) =>
    Date.parse(r.status === 'revoked' && r.revokedAt ? r.revokedAt : r.confirmedAt) || 0;
  return [...valid].sort((a, b) => stamp(b) - stamp(a))[0];
}
