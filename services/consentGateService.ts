import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, auth } from './firebase';
import { privacyAuditService } from './privacyAuditService';
import {
  buildConfirmation,
  buildRevocation,
  ConsentConfirmation,
  ConsentScope,
  parseConsentRecord,
  pickGoverningConsentRecord,
} from '../utils/consentGate';

/**
 * Persistence for the consent gate (see utils/consentGate.ts).
 *
 * Where the confirmation is recorded, in order of authority:
 *  1. schools/{schoolId}.consentGate — school-wide, readable by all members.
 *     Firestore rules only let a school admin write the school doc, so a
 *     non-admin teacher's confirmation cannot land here.
 *  2. users/{uid}.consentConfirmations[schoolId] — the confirmer's own doc,
 *     always writable by them; covers teachers and personal workspaces.
 *  3. localStorage cache — offline / signed-out device use.
 * Every confirm/revoke also writes an immutable privacy_audit_logs event
 * (who, when, scopes, version; no student data).
 *
 * Known limit: a confirmation recorded only in (2) is visible to that
 * teacher, not to colleagues, until a school admin confirms (which writes
 * (1)). The banner says where the record was stored.
 */

export const LOCAL_DEVICE_SCHOOL_ID = 'local_device';
export const CONSENT_GATE_CHANGED_EVENT = 'smartpe_consent_gate_changed';

const localKey = (schoolId: string) => `smartpe_consent_gate_${schoolId}`;

function readLocal(schoolId: string): ConsentConfirmation | null {
  try {
    const raw = localStorage.getItem(localKey(schoolId));
    if (!raw) return null;
    const parsed = parseConsentRecord(JSON.parse(raw));
    return parsed ? { ...parsed, source: 'local' } : null;
  } catch {
    return null;
  }
}

function writeLocal(record: ConsentConfirmation): void {
  try {
    const { source: _source, ...persisted } = record;
    localStorage.setItem(localKey(record.schoolId), JSON.stringify(persisted));
  } catch {
    // Storage full/blocked: Firestore copies above still apply.
  }
}

function notifyChanged(schoolId: string): void {
  try {
    window.dispatchEvent(new CustomEvent(CONSENT_GATE_CHANGED_EVENT, { detail: { schoolId } }));
  } catch {
    // Non-browser environment.
  }
}

export interface ConsentSaveResult {
  record: ConsentConfirmation;
  /** Human-readable places the record was actually stored. */
  storedIn: string[];
}

export const consentGateService = {
  async load(schoolId: string): Promise<ConsentConfirmation | null> {
    if (!schoolId) return null;
    const candidates: Array<ConsentConfirmation | null> = [readLocal(schoolId)];
    const user = auth.currentUser;
    if (user && schoolId !== LOCAL_DEVICE_SCHOOL_ID) {
      try {
        const schoolSnap = await getDoc(doc(db, 'schools', schoolId));
        if (schoolSnap.exists()) {
          const parsed = parseConsentRecord(schoolSnap.data()?.consentGate);
          if (parsed && parsed.schoolId === schoolId) {
            candidates.push({ ...parsed, source: 'school_doc' });
          }
        }
      } catch {
        // Offline or not a member: fall through to user doc / local.
      }
      try {
        const userSnap = await getDoc(doc(db, 'users', user.uid));
        if (userSnap.exists()) {
          const parsed = parseConsentRecord(
            userSnap.data()?.consentConfirmations?.[schoolId],
          );
          if (parsed && parsed.schoolId === schoolId) {
            candidates.push({ ...parsed, source: 'user_doc' });
          }
        }
      } catch {
        // Offline: local cache still applies.
      }
    }
    const governing = pickGoverningConsentRecord(candidates);
    if (governing) writeLocal(governing);
    return governing;
  },

  async save(record: ConsentConfirmation): Promise<ConsentSaveResult> {
    const { source: _source, ...persisted } = record;
    const storedIn: string[] = [];
    writeLocal(record);
    storedIn.push('this device');

    const user = auth.currentUser;
    if (user && record.schoolId !== LOCAL_DEVICE_SCHOOL_ID) {
      // 1) School doc (admin-writable; personal workspace doc is created
      //    with the owner as admin, matching firestore.rules create rule).
      try {
        const schoolRef = doc(db, 'schools', record.schoolId);
        const snap = await getDoc(schoolRef);
        if (snap.exists()) {
          await setDoc(schoolRef, { consentGate: persisted }, { merge: true });
          storedIn.push('school record (visible to school staff)');
        } else if (
          record.schoolId === `personal_${user.uid}` ||
          record.schoolId === `school_${user.uid}` ||
          record.schoolId === user.uid
        ) {
          await setDoc(
            schoolRef,
            { id: record.schoolId, adminId: user.uid, consentGate: persisted },
            { merge: true },
          );
          storedIn.push('your workspace record');
        }
      } catch {
        // Non-admin teacher: school doc is not writable; user doc below is.
      }
      // 2) Confirmer's own user doc.
      try {
        await setDoc(
          doc(db, 'users', user.uid),
          { consentConfirmations: { [record.schoolId]: persisted } },
          { merge: true },
        );
        if (!storedIn.some((s) => s.includes('school record') || s.includes('workspace'))) {
          storedIn.push('your account record');
        }
      } catch {
        // Local copy + audit log remain.
      }
      // 3) Immutable audit evidence (no student data).
      await privacyAuditService.recordEvent(
        record.status === 'revoked' ? 'consent_revoked' : 'consent_confirmed',
        record.schoolId,
        {
          scopes: record.scopes.join(','),
          classKeys: record.classKeys === 'all' ? 'all' : record.classKeys.join(','),
          version: record.version,
          confirmedBy: record.confirmedByEmail || record.confirmedByUid,
        },
      );
    }

    notifyChanged(record.schoolId);
    return { record, storedIn };
  },

  async confirm(input: {
    schoolId: string;
    scopes: ConsentScope[];
    classKeys?: string[] | 'all';
    uid: string;
    name?: string;
    email?: string;
  }): Promise<ConsentSaveResult> {
    const record = buildConfirmation({
      schoolId: input.schoolId,
      scopes: input.scopes,
      classKeys: input.classKeys,
      confirmedByUid: input.uid,
      confirmedByName: input.name,
      confirmedByEmail: input.email,
    });
    return consentGateService.save(record);
  },

  async revoke(
    record: ConsentConfirmation,
    input: { uid: string; name?: string },
  ): Promise<ConsentSaveResult> {
    const revoked = buildRevocation(record, {
      revokedByUid: input.uid,
      revokedByName: input.name,
    });
    return consentGateService.save(revoked);
  },
};
