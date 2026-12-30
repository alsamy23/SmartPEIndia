import {
  collection, doc, getDoc, getDocs, query, setDoc, Timestamp, updateDoc, where,
} from 'firebase/firestore';
import { db } from './firebase.ts';
import {
  buildParentReportSnapshot, generateParentReportToken, isValidParentReportToken,
  parentReportState, type ParentReportSnapshot, type ParentReportState,
} from '../utils/parentReport.ts';
import type { FitnessResult, Student } from '../types.ts';

/**
 * Parent QR Fitness Report — Firestore access.
 *
 * - `parentReports/{token}`: minimal public snapshot. Public `get` only
 *   while not revoked and not expired; `list` is denied in rules.
 * - `parentReportLinks/{studentId}`: teacher-side mapping (school members
 *   only) so links can be revoked/regenerated after a page reload. The
 *   token itself is never stored anywhere public.
 *
 * If Firestore rules for these collections are not deployed yet, writes
 * fail with permission-denied. Callers must surface that honestly
 * ("rules activation pending") — never fake success.
 */

export interface ParentReportLink {
  studentId: string;
  schoolId: string;
  token: string;
  expiresAt: string; // ISO
  revoked: boolean;
  updatedAt: string; // ISO
  createdByUid: string;
}

const toIso = (value: unknown): string => {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value && typeof value === 'object' && 'toDate' in (value as Record<string, unknown>)) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return typeof value === 'string' ? value : '';
};

export const isPermissionDenied = (err: unknown): boolean =>
  Boolean(err && typeof err === 'object' && (err as { code?: string }).code === 'permission-denied');

export const RULES_PENDING_MESSAGE =
  'Parent report links are not activated yet: the school admin must deploy the updated Firestore rules (parentReports) in Firebase Console. No link was created.';

async function writeSnapshot(token: string, snapshot: ParentReportSnapshot): Promise<void> {
  await setDoc(doc(db, 'parentReports', token), {
    ...snapshot,
    generatedAt: Timestamp.fromDate(new Date(snapshot.generatedAt)),
    expiresAt: Timestamp.fromDate(new Date(snapshot.expiresAt)),
  });
}

async function writeLink(link: ParentReportLink): Promise<void> {
  await setDoc(doc(db, 'parentReportLinks', link.studentId), {
    ...link,
    expiresAt: Timestamp.fromDate(new Date(link.expiresAt)),
    updatedAt: Timestamp.fromDate(new Date(link.updatedAt)),
  });
}

/** Create (or replace) the parent link for one student. Returns the link. */
export async function createParentReportLink(args: {
  student: Student;
  results: FitnessResult[];
  schoolName: string;
  schoolId: string;
  academicYear: string;
  createdByUid: string;
  expiryDays: number;
  previousToken?: string | null;
  /** Refresh snapshot on the SAME token so already-shared links stay active. */
  reuseToken?: string | null;
}): Promise<ParentReportLink> {
  const snapshot = buildParentReportSnapshot({
    student: args.student, results: args.results, schoolName: args.schoolName,
    schoolId: args.schoolId, academicYear: args.academicYear,
    createdByUid: args.createdByUid, expiryDays: args.expiryDays,
  });
  let token = generateParentReportToken();
  if (args.reuseToken && isValidParentReportToken(args.reuseToken)) {
    // Only reuse if the existing link was not revoked; a revoked link must
    // stay dead, so fall through to a fresh token in that case.
    try {
      const existing = await getDoc(doc(db, 'parentReports', args.reuseToken));
      if (existing.exists() && existing.data().revoked !== true) token = args.reuseToken;
    } catch { /* keep fresh token */ }
  }
  await writeSnapshot(token, snapshot);
  const link: ParentReportLink = {
    studentId: args.student.id, schoolId: args.schoolId, token,
    expiresAt: snapshot.expiresAt, revoked: false,
    updatedAt: new Date().toISOString(), createdByUid: args.createdByUid,
  };
  await writeLink(link);
  // Regenerate: kill the old link so only the newest QR/link works.
  if (args.previousToken && args.previousToken !== token && isValidParentReportToken(args.previousToken)) {
    await revokeParentReportToken(args.previousToken).catch(() => undefined);
  }
  return link;
}

export async function revokeParentReportToken(token: string): Promise<void> {
  await updateDoc(doc(db, 'parentReports', token), { revoked: true });
}

export async function revokeParentReportLink(link: ParentReportLink): Promise<ParentReportLink> {
  await revokeParentReportToken(link.token);
  const updated = { ...link, revoked: true, updatedAt: new Date().toISOString() };
  await writeLink(updated);
  return updated;
}

/** Teacher-side: existing links for a school (school members only). */
export async function loadParentReportLinks(schoolId: string): Promise<Record<string, ParentReportLink>> {
  const snap = await getDocs(query(collection(db, 'parentReportLinks'), where('schoolId', '==', schoolId)));
  const links: Record<string, ParentReportLink> = {};
  snap.forEach((d) => {
    const data = d.data();
    if (typeof data.token === 'string' && typeof data.studentId === 'string') {
      links[data.studentId] = {
        studentId: data.studentId, schoolId: String(data.schoolId || schoolId), token: data.token,
        expiresAt: toIso(data.expiresAt), revoked: data.revoked === true,
        updatedAt: toIso(data.updatedAt), createdByUid: String(data.createdByUid || ''),
      };
    }
  });
  return links;
}

export interface ParentReportFetch {
  state: ParentReportState;
  snapshot: ParentReportSnapshot | null;
}

/**
 * Public parent read. Rules deny `get` for revoked/expired snapshots, so a
 * permission-denied here means the link is revoked, expired, or rules are
 * not deployed — shown honestly as "link no longer active".
 */
export async function fetchParentReport(token: string): Promise<ParentReportFetch> {
  if (!isValidParentReportToken(token)) return { state: 'missing', snapshot: null };
  try {
    const snap = await getDoc(doc(db, 'parentReports', token));
    if (!snap.exists()) return { state: 'missing', snapshot: null };
    const data = snap.data();
    const snapshot: ParentReportSnapshot = {
      version: 1,
      studentName: String(data.studentName || ''),
      grade: String(data.grade || ''),
      section: String(data.section || ''),
      schoolName: String(data.schoolName || ''),
      schoolId: String(data.schoolId || ''),
      studentId: String(data.studentId || ''),
      academicYear: String(data.academicYear || ''),
      generatedAt: toIso(data.generatedAt),
      expiresAt: toIso(data.expiresAt),
      revoked: data.revoked === true,
      createdByUid: String(data.createdByUid || ''),
      results: Array.isArray(data.results) ? data.results : [],
      summary: data.summary && typeof data.summary === 'object'
        ? data.summary
        : { improved: 0, same: 0, needsAttention: 0, baselineOnly: 0, notTested: 0 },
    };
    return { state: parentReportState(snapshot), snapshot };
  } catch (err) {
    if (isPermissionDenied(err)) return { state: 'revoked', snapshot: null };
    throw err;
  }
}
