export interface ReconciledUserRecord {
  uid: string;
  displayName: string;
  email: string;
  schoolName?: string;
  academyName?: string;
  schoolId?: string;
  academyId?: string;
  role: string;
  workspaceType: 'school' | 'academy';
  loginCount: number;
  createdAt?: string;
  lastLoginAt?: string;
  lastActiveAt?: string;
  authProvider?: string;
  emailVerified?: boolean;
  accountStatus: 'active' | 'invited_pending';
  sources: string[];
  [key: string]: any;
}

export interface ReconcileUsersInput {
  users?: any[];
  schoolMembers?: any[];
  schools?: any[];
  academicPrograms?: any[];
  loginActivity?: any[];
  usageEvents?: any[];
  feedbackList?: any[];
  tournaments?: any[];
}

function isSyntheticUid(uid: string): boolean {
  return !uid || uid.startsWith('pending_') || uid.startsWith('coach_') || uid === 'guest';
}

function normalizeEmail(email: unknown): string {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function toTimestampMs(iso?: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

function pickLaterIso(a?: string, b?: string): string | undefined {
  const ma = toTimestampMs(a);
  const mb = toTimestampMs(b);
  if (ma === 0 && mb === 0) return a || b;
  return mb > ma ? b : a;
}

function pickEarlierIso(a?: string, b?: string): string | undefined {
  const ma = toTimestampMs(a);
  const mb = toTimestampMs(b);
  if (ma === 0) return b;
  if (mb === 0) return a;
  return mb < ma ? b : a;
}

function addSource(record: ReconciledUserRecord, source: string): void {
  if (!record.sources.includes(source)) {
    record.sources.push(source);
  }
}

/**
 * Merges and deduplicates real authenticated users across all Firestore metadata collections
 * (users, schoolMembers, schools, academic_programs, login_activity, usage_events, teacher_feedback, tournaments).
 * Zero student/athlete PII is read or returned.
 */
export function reconcileRegisteredUsers(input: ReconcileUsersInput): ReconciledUserRecord[] {
  const userMap = new Map<string, ReconciledUserRecord>();
  const emailToUid = new Map<string, string>();

  const registerRecord = (uid: string, partial: Partial<ReconciledUserRecord>, source: string) => {
    const cleanUid = (uid || '').trim();
    if (!cleanUid) return;
    const email = normalizeEmail(partial.email);

    // If this is a synthetic/pending entry and an active account with the same email already exists, merge into it
    if (isSyntheticUid(cleanUid) && email && emailToUid.has(email)) {
      const targetUid = emailToUid.get(email)!;
      const existing = userMap.get(targetUid);
      if (existing) {
        if (!existing.displayName && partial.displayName) existing.displayName = partial.displayName;
        if (!existing.schoolName && partial.schoolName) existing.schoolName = partial.schoolName;
        if (!existing.academyName && partial.academyName) existing.academyName = partial.academyName;
        addSource(existing, source);
        return;
      }
    }

    // If an active UID arrives for an email that previously only had a synthetic/pending entry, upgrade/replace it
    if (!isSyntheticUid(cleanUid) && email && emailToUid.has(email)) {
      const prevUid = emailToUid.get(email)!;
      if (prevUid !== cleanUid && isSyntheticUid(prevUid)) {
        const prevSynthetic = userMap.get(prevUid);
        if (prevSynthetic) {
          userMap.delete(prevUid);
          partial = {
            ...prevSynthetic,
            ...partial,
            uid: cleanUid,
            accountStatus: 'active',
            sources: [...prevSynthetic.sources]
          };
        }
      }
    }

    const existing = userMap.get(cleanUid);
    if (existing) {
      if (!existing.email && email) existing.email = email;
      if ((!existing.displayName || existing.displayName === 'Registered User' || existing.displayName === 'Educator') && partial.displayName) {
        existing.displayName = partial.displayName;
      }
      if (!existing.schoolName && partial.schoolName) existing.schoolName = partial.schoolName;
      if (!existing.academyName && partial.academyName) existing.academyName = partial.academyName;
      if (!existing.schoolId && partial.schoolId) existing.schoolId = partial.schoolId;
      if (!existing.academyId && partial.academyId) existing.academyId = partial.academyId;
      if ((!existing.role || existing.role === 'teacher') && partial.role) existing.role = partial.role;
      if (!existing.authProvider && partial.authProvider) existing.authProvider = partial.authProvider;
      if (existing.emailVerified === undefined && partial.emailVerified !== undefined) {
        existing.emailVerified = partial.emailVerified;
      }
      if (partial.workspaceType === 'academy' && !existing.schoolName && existing.workspaceType !== 'academy') {
        existing.workspaceType = 'academy';
      }
      existing.createdAt = pickEarlierIso(existing.createdAt, partial.createdAt);
      existing.lastLoginAt = pickLaterIso(existing.lastLoginAt, partial.lastLoginAt);
      existing.lastActiveAt = pickLaterIso(existing.lastActiveAt, partial.lastActiveAt);
      existing.loginCount = Math.max(Number(existing.loginCount || 0), Number(partial.loginCount || 0));
      if (!isSyntheticUid(cleanUid)) {
        existing.accountStatus = 'active';
      }
      addSource(existing, source);
      if (email && !isSyntheticUid(cleanUid)) {
        emailToUid.set(email, cleanUid);
      }
      return;
    }

    const isPending = isSyntheticUid(cleanUid) || partial.accountStatus === 'invited_pending';
    const created: ReconciledUserRecord = {
      ...partial,
      uid: cleanUid,
      email,
      displayName: partial.displayName || (email ? email.split('@')[0] : 'Registered User'),
      role: partial.role || 'teacher',
      workspaceType: partial.workspaceType === 'academy' ? 'academy' : 'school',
      loginCount: isPending ? 0 : Math.max(Number(partial.loginCount || 0), 1),
      accountStatus: isPending ? 'invited_pending' : 'active',
      sources: Array.isArray(partial.sources) ? [...partial.sources] : []
    };
    addSource(created, source);
    userMap.set(cleanUid, created);
    if (email && (!emailToUid.has(email) || !isPending)) {
      emailToUid.set(email, cleanUid);
    }
  };

  // 1. Primary 'users' collection
  for (const u of input.users || []) {
    const uid = String(u.uid || u.id || '').trim();
    if (!uid) continue;
    registerRecord(uid, {
      ...u,
      uid,
      email: normalizeEmail(u.email),
      workspaceType: u.workspaceType || (u.academyId && !u.schoolId ? 'academy' : 'school'),
      accountStatus: 'active'
    }, 'users');
  }

  // 2. 'schoolMembers' collection
  for (const m of input.schoolMembers || []) {
    const uid = String(m.uid || m.id || '').trim();
    if (!uid) continue;
    registerRecord(uid, {
      uid,
      displayName: m.displayName || (m.email ? normalizeEmail(m.email).split('@')[0] : 'Educator'),
      email: normalizeEmail(m.email),
      schoolName: m.schoolName || 'School',
      schoolId: m.schoolId,
      role: m.role || 'teacher',
      workspaceType: 'school',
      createdAt: m.createdAt,
      accountStatus: uid.startsWith('pending_') ? 'invited_pending' : 'active'
    }, 'schoolMembers');
  }

  // 3. 'schools' collection (admin owners)
  for (const s of input.schools || []) {
    const adminId = String(s.adminId || '').trim();
    if (!adminId) continue;
    registerRecord(adminId, {
      uid: adminId,
      schoolId: s.id,
      schoolName: s.name || 'Partner School',
      role: 'admin',
      workspaceType: 'school',
      createdAt: s.createdAt,
      accountStatus: 'active'
    }, 'schools');
  }

  // 4. 'academic_programs' collection
  for (const prog of input.academicPrograms || []) {
    const progName = prog.programName || 'Sports Academy';
    if (prog.headCoachId) {
      registerRecord(String(prog.headCoachId), {
        uid: String(prog.headCoachId),
        displayName: prog.headCoachName || (prog.adminEmail ? normalizeEmail(prog.adminEmail).split('@')[0] : 'Head Coach'),
        email: normalizeEmail(prog.adminEmail),
        academyId: prog.id,
        academyName: progName,
        role: 'admin',
        workspaceType: 'academy',
        createdAt: prog.createdAt,
        accountStatus: 'active'
      }, 'academic_programs');
    }

    if (Array.isArray(prog.teachersList)) {
      prog.teachersList.forEach((teacher: any, idx: number) => {
        const email = normalizeEmail(teacher?.email);
        if (!email) return;
        registerRecord(`coach_${prog.id}_${idx}`, {
          displayName: teacher.name || email.split('@')[0],
          email,
          academyId: prog.id,
          academyName: progName,
          role: teacher.role || 'coach',
          workspaceType: 'academy',
          createdAt: teacher.addedAt || prog.createdAt,
          accountStatus: 'invited_pending'
        }, 'academic_programs');
      });
    }

    if (Array.isArray(prog.coachEmails)) {
      prog.coachEmails.forEach((cEmail: string, idx: number) => {
        const email = normalizeEmail(cEmail);
        if (!email) return;
        const cName = prog.coachNames?.[idx] || email.split('@')[0];
        const cUid = prog.coachUids?.[idx] || `coach_${prog.id}_c_${idx}`;
        registerRecord(String(cUid), {
          displayName: cName,
          email,
          academyId: prog.id,
          academyName: progName,
          role: 'coach',
          workspaceType: 'academy',
          createdAt: prog.createdAt,
          accountStatus: prog.coachUids?.[idx] ? 'active' : 'invited_pending'
        }, 'academic_programs');
      });
    }
  }

  // 5. 'login_activity' collection (reconciles real session timestamps & login counts)
  const activityByUid = new Map<string, {
    count: number;
    latest?: string;
    earliest?: string;
    email?: string;
    displayName?: string;
    schoolName?: string;
    workspaceType?: 'school' | 'academy';
  }>();

  for (const log of input.loginActivity || []) {
    const uid = String(log.uid || '').trim();
    if (!uid) continue;
    const prev = activityByUid.get(uid) || { count: 0 };
    prev.count += 1;
    if (log.timestamp) {
      if (!prev.latest || toTimestampMs(log.timestamp) > toTimestampMs(prev.latest)) {
        prev.latest = log.timestamp;
        prev.email = normalizeEmail(log.email) || prev.email;
        prev.displayName = log.displayName || prev.displayName;
        prev.schoolName = log.schoolName || prev.schoolName;
        prev.workspaceType = log.workspaceType === 'academy' ? 'academy' : 'school';
      }
      prev.earliest = pickEarlierIso(prev.earliest, log.timestamp);
    }
    activityByUid.set(uid, prev);
  }

  for (const [uid, stat] of activityByUid.entries()) {
    registerRecord(uid, {
      uid,
      displayName: stat.displayName || (stat.email ? stat.email.split('@')[0] : 'Educator'),
      email: stat.email || '',
      ...(stat.workspaceType === 'academy'
        ? { academyName: stat.schoolName || 'Sports Academy' }
        : { schoolName: stat.schoolName || 'School' }),
      workspaceType: stat.workspaceType || 'school',
      loginCount: stat.count,
      lastLoginAt: stat.latest,
      lastActiveAt: stat.latest,
      createdAt: stat.earliest || stat.latest,
      accountStatus: 'active'
    }, 'login_activity');
  }

  // 6. 'usage_events' collection (backfills active users whose login/profile write was missed)
  for (const evt of input.usageEvents || []) {
    const uid = String(evt.uid || '').trim();
    if (!uid || uid === 'guest') continue;
    registerRecord(uid, {
      uid,
      email: normalizeEmail(evt.userEmail),
      displayName: evt.userName,
      ...(evt.workspaceType === 'academy'
        ? { academyName: evt.schoolName || 'Sports Academy' }
        : { schoolName: evt.schoolName || 'School' }),
      workspaceType: evt.workspaceType === 'academy' ? 'academy' : 'school',
      lastActiveAt: evt.timestamp,
      createdAt: evt.timestamp,
      accountStatus: 'active'
    }, 'usage_events');
  }

  // 7. 'teacher_feedback' collection
  for (const fb of input.feedbackList || []) {
    const uid = String(fb.uid || '').trim();
    if (!uid || uid === 'guest') continue;
    registerRecord(uid, {
      uid,
      email: normalizeEmail(fb.teacherEmail),
      displayName: fb.teacherName,
      ...(fb.workspaceType === 'academy'
        ? { academyName: fb.schoolName }
        : { schoolName: fb.schoolName }),
      workspaceType: fb.workspaceType === 'academy' ? 'academy' : 'school',
      lastActiveAt: fb.createdAt,
      createdAt: fb.createdAt,
      accountStatus: 'active'
    }, 'teacher_feedback');
  }

  // 8. 'tournaments' collection (live tournament organizers)
  for (const t of input.tournaments || []) {
    const uid = String(t.ownerUid || '').trim();
    if (!uid) continue;
    registerRecord(uid, {
      uid,
      displayName: t.ownerName || 'Tournament Organizer',
      lastActiveAt: t.updatedAt || t.createdAt,
      createdAt: t.createdAt,
      accountStatus: 'active'
    }, 'tournaments');
  }

  // Sort active accounts first, then newest activity / registration descending
  return Array.from(userMap.values())
    .map((u) => ({
      ...u,
      loginCount: u.accountStatus === 'invited_pending' ? 0 : Math.max(Number(u.loginCount || 0), 1),
      displayName: u.displayName || (u.email ? u.email.split('@')[0] : 'Registered User')
    }))
    .sort((a, b) => {
      if (a.accountStatus !== b.accountStatus) {
        return a.accountStatus === 'active' ? -1 : 1;
      }
      const aTime = Math.max(
        toTimestampMs(a.lastActiveAt),
        toTimestampMs(a.lastLoginAt),
        toTimestampMs(a.createdAt)
      );
      const bTime = Math.max(
        toTimestampMs(b.lastActiveAt),
        toTimestampMs(b.lastLoginAt),
        toTimestampMs(b.createdAt)
      );
      return bTime - aTime;
    });
}
