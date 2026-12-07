import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  where
} from 'firebase/firestore';
import { auth, db } from './firebase.ts';
import { isBrandSuperAdmin } from '../types.ts';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export type UsageEventType = 'tool_used' | 'resource_downloaded' | 'resource_viewed' | 'resource_shared';

export interface UsageEventRecord {
  id: string;
  uid: string;
  userEmail?: string;
  userName?: string;
  schoolName?: string;
  workspaceType?: 'school' | 'academy';
  eventType: UsageEventType;
  featureName: string;
  category?: string;
  format?: string;
  timestamp: string;
}

export interface TeacherFeedbackRecord {
  id: string;
  uid: string;
  teacherName: string;
  teacherEmail?: string;
  schoolName?: string;
  workspaceType?: 'school' | 'academy';
  category: string;
  rating: number;
  message: string;
  status: 'new' | 'reviewed' | 'resolved';
  adminNote?: string;
  createdAt: string;
  updatedAt?: string;
  source?: 'teacher_feedback' | 'support_log';
}

export interface RegisteredInstitutionSummary {
  id: string;
  name: string;
  workspaceType: 'school' | 'academy';
  sport?: string;
  studentCount: number | null;
  statsSynced: boolean;
  createdAt?: string;
  statsUpdatedAt?: string;
}

export interface SuperAdminOverviewData {
  institutions: RegisteredInstitutionSummary[];
  totalSchools: number;
  totalAcademies: number;
  totalRegisteredStudents: number;
  syncedInstitutionsCount: number;
  feedbackList: TeacherFeedbackRecord[];
}

function cleanStr(val: unknown, maxLen: number): string {
  if (val === null || val === undefined) return '';
  return String(val).trim().slice(0, maxLen);
}

function makeSafeDocId(prefix: string): string {
  const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 8) || 'id';
  return `${prefix}_${Date.now()}_${rand}`;
}

/**
 * Records a sanitized tool usage or download event to Firestore (own UID scoped).
 * Strictly zero student PII is ever accepted or written.
 */
export async function recordUsageEventToFirestore(params: {
  eventType: UsageEventType;
  featureName: string;
  category?: string;
  format?: string;
}): Promise<void> {
  try {
    const user = auth.currentUser;
    if (!user || !user.uid) return;

    const featureName = cleanStr(params.featureName, 160);
    if (!featureName) return;

    const id = makeSafeDocId('evt');
    const savedWs = typeof window !== 'undefined' ? localStorage.getItem('smartpe_active_workspace') : null;
    const workspaceType: 'school' | 'academy' = savedWs === 'academy' ? 'academy' : 'school';
    const cachedSchool = typeof window !== 'undefined' ? localStorage.getItem('smartpe_school_name') : null;

    const payload: UsageEventRecord = {
      id,
      uid: user.uid,
      userEmail: cleanStr(user.email, 200),
      userName: cleanStr(user.displayName || user.email?.split('@')[0] || 'Educator', 160),
      schoolName: cleanStr(cachedSchool || (workspaceType === 'academy' ? 'Sports Academy' : 'School'), 200),
      workspaceType,
      eventType: params.eventType,
      featureName,
      timestamp: new Date().toISOString(),
      ...(params.category ? { category: cleanStr(params.category, 100) } : {}),
      ...(params.format ? { format: cleanStr(params.format, 40) } : {})
    };

    await setDoc(doc(db, 'usage_events', id), payload);
  } catch {
    // Non-fatal background usage tracking — never block teacher workflow
  }
}

/**
 * Submits educator feedback directly to Firestore teacher_feedback collection.
 */
export async function submitTeacherFeedback(input: {
  category: string;
  rating: number;
  message: string;
  teacherName?: string;
  teacherEmail?: string;
  schoolName?: string;
  workspaceType?: 'school' | 'academy';
}): Promise<TeacherFeedbackRecord> {
  const user = auth.currentUser;
  if (!user || !user.uid) {
    throw new Error('Please sign in to submit feedback.');
  }

  const cleanMessage = cleanStr(input.message, 2000);
  if (cleanMessage.length < 3) {
    throw new Error('Please enter at least 3 characters of feedback.');
  }

  const id = makeSafeDocId('fb');
  const nowIso = new Date().toISOString();
  const savedWs = typeof window !== 'undefined' ? localStorage.getItem('smartpe_active_workspace') : null;
  const cachedSchool = typeof window !== 'undefined' ? localStorage.getItem('smartpe_school_name') : null;

  const record: TeacherFeedbackRecord = {
    id,
    uid: user.uid,
    teacherName: cleanStr(input.teacherName || user.displayName || user.email?.split('@')[0] || 'PE Teacher', 120),
    teacherEmail: cleanStr(input.teacherEmail || user.email, 200),
    schoolName: cleanStr(input.schoolName || cachedSchool || 'SmartPE Educator', 200),
    workspaceType: input.workspaceType || (savedWs === 'academy' ? 'academy' : 'school'),
    category: cleanStr(input.category || 'General', 80),
    rating: Math.min(5, Math.max(1, Math.round(Number(input.rating) || 5))),
    message: cleanMessage,
    status: 'new',
    createdAt: nowIso
  };

  try {
    await setDoc(doc(db, 'teacher_feedback', id), record);
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `teacher_feedback/${id}`);
  }
}

/**
 * Super Admin: Update feedback status and optional admin note.
 */
export async function updateTeacherFeedbackStatus(
  feedback: TeacherFeedbackRecord,
  status: 'new' | 'reviewed' | 'resolved',
  adminNote?: string
): Promise<void> {
  if (!isBrandSuperAdmin(auth.currentUser?.email)) {
    throw new Error('Super Admin authorization required.');
  }
  const path = `teacher_feedback/${feedback.id}`;
  try {
    await updateDoc(doc(db, 'teacher_feedback', feedback.id), {
      status,
      updatedAt: new Date().toISOString(),
      ...(adminNote !== undefined ? { adminNote: cleanStr(adminNote, 500) } : {})
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Super Admin: Delete a feedback record.
 */
export async function deleteTeacherFeedback(feedbackId: string): Promise<void> {
  const path = `teacher_feedback/${feedbackId}`;
  try {
    await deleteDoc(doc(db, 'teacher_feedback', feedbackId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Fetches zero-PII Super Admin institution registry overview:
 * - Registered Schools & Sports Academies (Institution Name, Type, Registered Date ONLY)
 * - Numeric Student Registration Counts per school/academy from `school_registration_stats`
 * - Platform Teacher Feedback
 *
 * Strictly NEVER queries students, results, teams, users, schoolMembers,
 * workloads, login_activity, usage_events, or athlete/coach PII.
 */
export async function fetchSuperAdminOverview(): Promise<SuperAdminOverviewData> {
  if (!isBrandSuperAdmin(auth.currentUser?.email)) {
    throw new Error('Super Admin access required.');
  }

  const [
    schoolsSnap,
    programsSnap,
    statsSnap,
    feedbackSnap,
    supportFeedbackSnap
  ] = await Promise.all([
    getDocs(collection(db, 'schools')).catch(err => handleFirestoreError(err, OperationType.LIST, 'schools')),
    getDocs(collection(db, 'academic_programs')).catch(err => handleFirestoreError(err, OperationType.LIST, 'academic_programs')),
    getDocs(collection(db, 'school_registration_stats')).catch(() => null),
    getDocs(query(collection(db, 'teacher_feedback'), orderBy('createdAt', 'desc'), limit(200))).catch(() => null),
    getDocs(query(collection(db, 'system_logs'), where('category', '==', 'USER_FEEDBACK'), limit(100))).catch(() => null)
  ]);

  const statsByScopeId = new Map<string, { studentCount: number; updatedAt?: string }>();
  if (statsSnap) {
    statsSnap.docs.forEach(d => {
      const data = d.data() as any;
      statsByScopeId.set(d.id, {
        studentCount: Math.max(0, Math.round(Number(data.studentCount) || 0)),
        updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined
      });
    });
  }

  const schoolRows: RegisteredInstitutionSummary[] = schoolsSnap.docs.map(d => {
    const raw = d.data() as any;
    const stat = statsByScopeId.get(d.id);
    return {
      id: d.id,
      name: cleanStr(raw.name, 200) || 'Registered School',
      workspaceType: 'school',
      studentCount: stat ? stat.studentCount : null,
      statsSynced: Boolean(stat),
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : undefined,
      statsUpdatedAt: stat?.updatedAt
    };
  });

  const academyRows: RegisteredInstitutionSummary[] = programsSnap.docs.map(d => {
    const raw = d.data() as any;
    const stat = statsByScopeId.get(d.id);
    return {
      id: d.id,
      name: cleanStr(raw.programName, 200) || 'Sports Academy',
      workspaceType: 'academy',
      sport: cleanStr(raw.sport, 80) || undefined,
      studentCount: stat ? stat.studentCount : null,
      statsSynced: Boolean(stat),
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : undefined,
      statsUpdatedAt: stat?.updatedAt
    };
  });

  const institutions = [...schoolRows, ...academyRows].sort((a, b) =>
    (b.createdAt || '').localeCompare(a.createdAt || '')
  );

  let totalRegisteredStudents = 0;
  let syncedInstitutionsCount = 0;
  institutions.forEach(inst => {
    if (inst.statsSynced && inst.studentCount !== null) {
      totalRegisteredStudents += inst.studentCount;
      syncedInstitutionsCount += 1;
    }
  });

  // Merge primary teacher_feedback + legacy USER_FEEDBACK from system_logs
  const primaryFeedback: TeacherFeedbackRecord[] = feedbackSnap
    ? feedbackSnap.docs.map(d => ({
        id: d.id,
        ...(d.data() as Omit<TeacherFeedbackRecord, 'id'>),
        source: 'teacher_feedback' as const
      }))
    : [];

  const supportFeedback: TeacherFeedbackRecord[] = supportFeedbackSnap
    ? supportFeedbackSnap.docs.map(d => {
        const data = d.data();
        const details = typeof data.details === 'string' ? (() => { try { return JSON.parse(data.details); } catch { return {}; } })() : (data.details || {});
        const ts = data.timestamp?.toDate ? data.timestamp.toDate().toISOString() : (data.timestamp || new Date().toISOString());
        return {
          id: `log_${d.id}`,
          uid: data.userId || 'guest',
          teacherName: details?.name || data.userEmail?.split('@')[0] || 'Educator',
          teacherEmail: data.userEmail || '',
          schoolName: details?.schoolName || 'Contact / Support',
          workspaceType: 'school',
          category: details?.topic || data.module || 'Support Feedback',
          rating: 5,
          message: data.message || data.title || '',
          status: 'new',
          createdAt: ts,
          source: 'support_log' as const
        };
      })
    : [];

  const feedbackList = [...primaryFeedback, ...supportFeedback].sort((a, b) =>
    (b.createdAt || '').localeCompare(a.createdAt || '')
  );

  return {
    institutions,
    totalSchools: schoolRows.length,
    totalAcademies: academyRows.length,
    totalRegisteredStudents,
    syncedInstitutionsCount,
    feedbackList
  };
}
