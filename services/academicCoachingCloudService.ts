import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  deleteDoc, 
  updateDoc, 
  arrayUnion 
} from 'firebase/firestore';
import { db, auth } from './firebase';
import { AthleteProfile, AssessmentRecord, CoachProgramType } from './sportsCoachingService';
import { logError } from './logService';
import {
  isLegacyDemoAssessment,
  isLegacyDemoPlayer,
  purgeLegacyAcademyDemoStorage
} from '../utils/academyDemoPurge';

export interface AcademyTeacher {
  id?: string;
  name: string;
  email: string;
  sport?: string;
  role?: string; // 'Lead Coach' | 'Specialist Coach' | 'PE Teacher' | 'Assistant'
  addedAt?: string;
}

export interface AcademicCoachingProgram {
  id: string;
  programName: string;
  programType: CoachProgramType;
  sport: string;
  sportsOffered?: string[];
  logoUrl?: string; // Academy custom logo URL or Base64 data URL
  headCoachId: string;
  headCoachName: string;
  adminEmail?: string;
  coachEmails: string[];
  coachNames: string[];
  coachUids: string[];
  teachersList?: AcademyTeacher[];
  inviteCode: string;
  inviteStatus?: 'active' | 'revoked';
  inviteExpiresAt?: string;
  inviteRevokedAt?: string | null;
  inviteUpdatedAt?: string;
  isHeadCoach?: boolean;
  pendingCloudSync?: boolean;
  trialExpiresAt: string;
  createdAt: string;
  isCloudSynced: boolean;
  contactNumber?: string;
  location?: string;
}

const LOCAL_PROGRAM_KEY = 'smartpe_academic_coaching_program';
const LOCAL_ATHLETES_KEY = 'smartpe_sports_academy_athletes';
const LOCAL_ASSESSMENTS_KEY = 'smartpe_sports_academy_assessments';

export const academicCoachingCloudService = {
  /**
   * Calculates the remaining days and hours in the 5-Day Academic Access Window
   */
  calculateRemainingTrialDays(trialExpiresAt: string): { 
    days: number; 
    hours: number; 
    totalHoursLeft: number;
    isExpired: boolean; 
    formatted: string 
  } {
    if (!trialExpiresAt) {
      return { days: 5, hours: 0, totalHoursLeft: 120, isExpired: false, formatted: '5 Days' };
    }
    const expiryTime = new Date(trialExpiresAt).getTime();
    const now = Date.now();
    const diffMs = expiryTime - now;

    if (diffMs <= 0) {
      return { days: 0, hours: 0, totalHoursLeft: 0, isExpired: true, formatted: 'Expired' };
    }

    const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;

    let formatted = '';
    if (days > 0) {
      formatted = `${days}d ${hours}h`;
    } else {
      formatted = `${hours}h remaining`;
    }

    return { days, hours, totalHoursLeft: totalHours, isExpired: false, formatted };
  },

  /**
   * Generates a cryptographically random group invite code (e.g. CP-7K9M2P4Q)
   */
  generateInviteCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'CP-';
    const webCrypto = typeof globalThis !== 'undefined' ? (globalThis as any).crypto : undefined;
    if (webCrypto && typeof webCrypto.getRandomValues === 'function') {
      const buf = new Uint32Array(8);
      webCrypto.getRandomValues(buf);
      for (let i = 0; i < 8; i++) {
        code += chars.charAt(buf[i] % chars.length);
      }
      return code;
    }
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  },

  /**
   * Loads local cached active academic program
   */
  getLocalProgram(): AcademicCoachingProgram | null {
    try {
      const stored = localStorage.getItem(LOCAL_PROGRAM_KEY);
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.error('Failed to read local coaching program', e);
    }
    return null;
  },

  /**
   * Saves local program cache
   */
  setLocalProgram(program: AcademicCoachingProgram): void {
    try {
      localStorage.setItem(LOCAL_PROGRAM_KEY, JSON.stringify(program));
    } catch (e) {
      console.error('Failed to cache coaching program', e);
    }
  },

  /**
   * Fetches or resolves the active Academic Coaching Program for the current authenticated user from Firestore
   */
  async getOrFetchProgramForCurrentUser(): Promise<AcademicCoachingProgram | null> {
    const user = auth.currentUser;
    if (!user) {
      return this.getLocalProgram();
    }

    try {
      const userEmail = (user.email || '').trim().toLowerCase();
      const userUid = user.uid;
      const userDisplayName = user.displayName?.trim() || userEmail.split('@')[0] || 'Coach';

      // 1. Check user profile document in 'users' collection
      const userSnap = await getDoc(doc(db, 'users', userUid));
      if (userSnap.exists()) {
        const uData = userSnap.data();
        if (uData.academyId) {
          const progSnap = await getDoc(doc(db, 'academic_programs', uData.academyId));
          if (progSnap.exists()) {
            const prog = progSnap.data() as AcademicCoachingProgram;
            // Only the Head Coach has permission to update academic_programs arrays
            if (prog.headCoachId === userUid && user.emailVerified) {
              const updates: any = {};
              const nextUids = [...(prog.coachUids || [])];
              const nextEmails = [...(prog.coachEmails || [])];
              const nextNames = [...(prog.coachNames || [])];
              let needsUpdate = false;

              if (userUid && !nextUids.includes(userUid) && nextUids.length < 3) {
                updates.coachUids = arrayUnion(userUid);
                nextUids.push(userUid);
                needsUpdate = true;
              }
              if (userEmail && !nextEmails.includes(userEmail) && nextEmails.length < 5) {
                updates.coachEmails = arrayUnion(userEmail);
                nextEmails.push(userEmail);
                needsUpdate = true;
              }
              if (userDisplayName && !nextNames.includes(userDisplayName) && nextNames.length < 5) {
                updates.coachNames = arrayUnion(userDisplayName);
                nextNames.push(userDisplayName);
                needsUpdate = true;
              }
              if (needsUpdate) {
                try {
                  await updateDoc(progSnap.ref, updates);
                  prog.coachUids = nextUids;
                  prog.coachEmails = nextEmails;
                  prog.coachNames = nextNames;
                } catch (e) {
                  console.warn('Could not sync head coach profile arrays:', e);
                }
              }
            }
            prog.isHeadCoach = prog.headCoachId === userUid;
            this.setLocalProgram(prog);
            return prog;
          } else if (user.emailVerified) {
            // Complete deferred cloud upload if academy was created before email verification
            const localProg = this.getLocalProgram();
            if (localProg && localProg.id === uData.academyId && localProg.headCoachId === userUid) {
              const syncedProg: AcademicCoachingProgram = {
                ...localProg,
                inviteStatus: localProg.inviteStatus || 'active',
                inviteExpiresAt: localProg.inviteExpiresAt || localProg.trialExpiresAt,
                isCloudSynced: true,
                pendingCloudSync: false,
                isHeadCoach: true
              };
              try {
                await setDoc(doc(db, 'academic_programs', syncedProg.id), syncedProg);
                this.setLocalProgram(syncedProg);
                return syncedProg;
              } catch (syncErr) {
                console.warn('Deferred academy cloud sync failed:', syncErr);
              }
            }
          }
        }
      }

      // 2. Query where headCoachId == userUid
      const qHead = query(collection(db, 'academic_programs'), where('headCoachId', '==', userUid));
      let snap = await getDocs(qHead);
      if (!snap.empty) {
        const prog = { ...(snap.docs[0].data() as AcademicCoachingProgram), isHeadCoach: true };
        this.setLocalProgram(prog);
        return prog;
      }

      // 3. Query where coachUids array-contains userUid
      const qUids = query(collection(db, 'academic_programs'), where('coachUids', 'array-contains', userUid));
      snap = await getDocs(qUids);
      if (!snap.empty) {
        const raw = snap.docs[0].data() as AcademicCoachingProgram;
        const prog = { ...raw, isHeadCoach: raw.headCoachId === userUid };
        this.setLocalProgram(prog);
        return prog;
      }

      // 4. Query where coachEmails array-contains userEmail
      if (userEmail) {
        const qEmails = query(collection(db, 'academic_programs'), where('coachEmails', 'array-contains', userEmail));
        snap = await getDocs(qEmails);
        if (!snap.empty) {
          const progDoc = snap.docs[0];
          const prog = progDoc.data() as AcademicCoachingProgram;
          prog.isHeadCoach = prog.headCoachId === userUid;

          // Link to users collection profile (without violating academic_programs head-coach-only rules)
          try {
            await setDoc(doc(db, 'users', userUid), {
              academyId: prog.id,
              academyName: prog.programName,
              workspaceType: 'academy',
              activeWorkspace: 'academy',
              displayName: userDisplayName,
              email: userEmail,
              updatedAt: new Date().toISOString()
            }, { merge: true });
          } catch (e) {}

          this.setLocalProgram(prog);
          return prog;
        }

        // 5. Query where adminEmail == userEmail
        const qAdmin = query(collection(db, 'academic_programs'), where('adminEmail', '==', userEmail));
        snap = await getDocs(qAdmin);
        if (!snap.empty) {
          const prog = snap.docs[0].data() as AcademicCoachingProgram;
          this.setLocalProgram(prog);
          return prog;
        }
      }
    } catch (err) {
      console.warn('Error querying cloud academic program:', err);
    }

    return this.getLocalProgram();
  },

  /**
   * Registers a new Academic Coaching Program in Cloud Firestore with 5-Day Access
   */
  async registerAcademicProgram(params: {
    programName: string;
    programType: CoachProgramType;
    sport: string;
    sportsOffered?: string[];
    logoUrl?: string;
    coachName: string;
    adminEmail?: string;
    contactNumber?: string;
    location?: string;
    teachersList?: AcademyTeacher[];
  }): Promise<AcademicCoachingProgram> {
    const user = auth.currentUser;
    const coachUid = user?.uid || `guest_coach_${Date.now()}`;
    const coachEmail = (params.adminEmail?.trim() || user?.email || 'coach@academic.smartpe.in').toLowerCase();
    const cleanCoachName = params.coachName.trim() || user?.displayName?.trim() || coachEmail.split('@')[0] || 'Head Coach';
    const programId = `acad_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    
    // Exactly 5 days from registration
    const now = new Date();
    const trialDate = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
    const trialExpiresAt = trialDate.toISOString();
    const inviteCode = this.generateInviteCode();

    const initialTeachers: AcademyTeacher[] = params.teachersList || [
      {
        name: cleanCoachName,
        email: coachEmail,
        sport: params.sport || 'football',
        role: 'Lead Coach',
        addedAt: now.toISOString()
      }
    ];

    const allCoachEmails = Array.from(new Set([
      coachEmail,
      ...(params.teachersList?.map(t => t.email.trim().toLowerCase()) || [])
    ]));

    const allCoachNames = Array.from(new Set([
      cleanCoachName,
      ...(params.teachersList?.map(t => t.name.trim()) || [])
    ]));

    const canSyncNow = Boolean(user && user.emailVerified);

    const program: AcademicCoachingProgram = {
      id: programId,
      programName: params.programName.trim() || `${cleanCoachName}'s Sports Academy`,
      programType: params.programType,
      sport: params.sport,
      sportsOffered: params.sportsOffered && params.sportsOffered.length > 0 ? params.sportsOffered : [params.sport],
      logoUrl: params.logoUrl || '',
      headCoachId: coachUid,
      headCoachName: cleanCoachName,
      adminEmail: coachEmail,
      coachEmails: allCoachEmails,
      coachNames: allCoachNames,
      coachUids: [coachUid],
      teachersList: initialTeachers,
      inviteCode,
      inviteStatus: 'active',
      inviteExpiresAt: trialExpiresAt,
      inviteUpdatedAt: now.toISOString(),
      trialExpiresAt,
      createdAt: now.toISOString(),
      isCloudSynced: canSyncNow,
      pendingCloudSync: Boolean(user && !user.emailVerified),
      isHeadCoach: true,
      contactNumber: params.contactNumber || '',
      location: params.location || ''
    };

    // Save locally immediately
    this.setLocalProgram(program);

    // Save to Firestore only if signed in with a verified email (otherwise wait for verification sync)
    if (canSyncNow) {
      try {
        await setDoc(doc(db, 'academic_programs', programId), program);
      } catch (err) {
        console.warn('Firestore offline or failed to save academic program, relying on local backup:', err);
        program.isCloudSynced = false;
        program.pendingCloudSync = true;
        this.setLocalProgram(program);
        logError(err, 'error', { action: 'registerAcademicProgram', programId });
      }
    }

    return program;
  },

  /**
   * Updates an existing Academic Coaching Program in Firestore & Local Cache
   */
  async updateAcademicProgram(
    programId: string,
    updates: Partial<AcademicCoachingProgram>
  ): Promise<AcademicCoachingProgram> {
    const user = auth.currentUser;
    const current = this.getLocalProgram();

    if (user) {
      if (!user.emailVerified) {
        throw new Error('Please verify your email address before saving academy changes to the cloud.');
      }
      if ((current?.headCoachId && current.headCoachId !== user.uid) || current?.isHeadCoach === false) {
        throw new Error('Only the Lead Coach can modify academy settings or rosters.');
      }
    }

    const updated: AcademicCoachingProgram = {
      ...(current || {
        id: programId,
        programName: 'Sports Academy',
        programType: 'after_school_academy',
        sport: 'football',
        headCoachId: user?.uid || 'coach',
        headCoachName: 'Head Coach',
        coachEmails: [],
        coachNames: [],
        coachUids: [],
        inviteCode: this.generateInviteCode(),
        inviteStatus: 'active',
        trialExpiresAt: new Date(Date.now() + 5 * 86400000).toISOString(),
        createdAt: new Date().toISOString(),
        isCloudSynced: Boolean(user)
      }),
      ...updates,
      id: programId
    };

    if (user) {
      // Never allow client updates to extend trialExpiresAt or reassign headCoachId
      const safeUpdates: Record<string, any> = { ...updates };
      delete safeUpdates.trialExpiresAt;
      delete safeUpdates.headCoachId;
      delete safeUpdates.createdAt;
      delete safeUpdates.id;

      await updateDoc(doc(db, 'academic_programs', programId), safeUpdates);
    }

    this.setLocalProgram(updated);
    return updated;
  },

  /**
   * Directly adds a colleague coach by email to the Academy Database (Head Coach only)
   */
  async addColleagueCoach(
    programId: string,
    colleagueEmail: string,
    colleagueName?: string
  ): Promise<AcademicCoachingProgram> {
    const user = auth.currentUser;
    const email = colleagueEmail.trim().toLowerCase();
    const name = colleagueName?.trim() || email.split('@')[0] || 'Colleague Coach';
    const current = this.getLocalProgram();

    if (!current) throw new Error('No active academy database found.');
    if (user) {
      if (!user.emailVerified) {
        throw new Error('Please verify your email address before adding coaches.');
      }
      if ((current.headCoachId && current.headCoachId !== user.uid) || current.isHeadCoach === false) {
        throw new Error('Only the Lead Coach can add coaches to the academy roster.');
      }
    }
    if ((current.coachEmails || []).map(e => e.toLowerCase()).includes(email)) {
      throw new Error(`Coach with email ${email} is already registered in this academy.`);
    }

    const updatedEmails = [...(current.coachEmails || []), email];
    const updatedNames = [...(current.coachNames || []), name];

    const updatedProg: AcademicCoachingProgram = {
      ...current,
      coachEmails: updatedEmails,
      coachNames: updatedNames
    };

    if (user) {
      await updateDoc(doc(db, 'academic_programs', programId), {
        coachEmails: arrayUnion(email),
        coachNames: arrayUnion(name)
      });
    }

    this.setLocalProgram(updatedProg);
    return updatedProg;
  },

  /**
   * Removes a colleague coach from the Academy Database (Head Coach only)
   */
  async removeColleagueCoach(
    programId: string,
    colleagueEmail: string
  ): Promise<AcademicCoachingProgram> {
    const user = auth.currentUser;
    const email = colleagueEmail.trim().toLowerCase();
    const current = this.getLocalProgram();
    if (!current) throw new Error('No active academy database found.');
    if (user) {
      if (!user.emailVerified) {
        throw new Error('Please verify your email address before removing coaches.');
      }
      if ((current.headCoachId && current.headCoachId !== user.uid) || current.isHeadCoach === false) {
        throw new Error('Only the Lead Coach can remove coaches from the academy roster.');
      }
    }

    const idx = (current.coachEmails || []).findIndex(e => e.toLowerCase() === email);
    if (idx === -1) return current;

    const updatedEmails = current.coachEmails.filter((_, i) => i !== idx);
    const updatedNames = current.coachNames.filter((_, i) => i !== idx);

    const updatedProg: AcademicCoachingProgram = {
      ...current,
      coachEmails: updatedEmails,
      coachNames: updatedNames
    };

    if (user) {
      await updateDoc(doc(db, 'academic_programs', programId), {
        coachEmails: updatedEmails,
        coachNames: updatedNames
      });
    }

    this.setLocalProgram(updatedProg);
    return updatedProg;
  },

  /**
   * Regenerates or revokes the academy invitation code (Head Coach only)
   */
  async manageInviteCode(
    programId: string,
    action: 'regenerate' | 'revoke'
  ): Promise<AcademicCoachingProgram> {
    const user = auth.currentUser;
    const current = this.getLocalProgram();
    if (!user) {
      throw new Error('You must be signed in to manage academy invitation codes.');
    }
    if (!user.emailVerified) {
      throw new Error('Please verify your email address before managing invitation codes.');
    }
    if ((current?.headCoachId && current.headCoachId !== user.uid) || current?.isHeadCoach === false) {
      throw new Error('Only the Lead Coach can manage invitation codes.');
    }

    const token = await user.getIdToken();
    const res = await fetch('/api/academy/invite/manage', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ programId, action })
    });

    if (res.status === 503) {
      // Fallback to verified headCoachId Firestore client update when Admin IAM is not provisioned
      const nowIso = new Date().toISOString();
      const expiryIso = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
      const nextFields =
        action === 'revoke'
          ? { inviteCode: '', inviteStatus: 'revoked' as const, inviteRevokedAt: nowIso, inviteUpdatedAt: nowIso }
          : {
              inviteCode: this.generateInviteCode(),
              inviteStatus: 'active' as const,
              inviteExpiresAt: expiryIso,
              inviteRevokedAt: null,
              inviteUpdatedAt: nowIso
            };

      await updateDoc(doc(db, 'academic_programs', programId), nextFields);
      const updated = { ...(current || ({ id: programId } as AcademicCoachingProgram)), ...nextFields };
      this.setLocalProgram(updated);
      return updated;
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to update invitation code.');
    }

    const updated: AcademicCoachingProgram = {
      ...(current || ({ id: programId } as AcademicCoachingProgram)),
      inviteCode: data.inviteCode ?? '',
      inviteStatus: data.inviteStatus || (action === 'revoke' ? 'revoked' : 'active'),
      inviteExpiresAt: data.inviteExpiresAt || current?.inviteExpiresAt,
      inviteRevokedAt: data.inviteRevokedAt ?? null,
      inviteUpdatedAt: new Date().toISOString()
    };
    this.setLocalProgram(updated);
    return updated;
  },

  /**
   * Allows 1 or 2 colleague teachers to join a group using an active Invite Code
   */
  async joinProgramWithInviteCode(
    inviteCode: string,
    coachName: string
  ): Promise<AcademicCoachingProgram> {
    const cleanCode = inviteCode.trim().toUpperCase();
    const user = auth.currentUser;
    if (!user) {
      throw new Error("You must be signed in to join an academy program.");
    }
    const cleanCoachName = coachName.trim() || 'Co-Coach';

    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/academy/join", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ inviteCode: cleanCode, coachName: cleanCoachName })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || "Failed to join coaching group.");
      }

      const rawProgram = data.program || {};
      const programData: AcademicCoachingProgram = {
        id: rawProgram.id,
        programName: rawProgram.programName || 'Sports Coaching Academy',
        programType: rawProgram.programType || 'after_school_academy',
        sport: rawProgram.sport || 'football',
        headCoachId: rawProgram.headCoachId || '',
        headCoachName: rawProgram.headCoachName || (Array.isArray(rawProgram.coachNames) ? rawProgram.coachNames[0] : 'Head Coach'),
        coachEmails: Array.isArray(rawProgram.coachEmails) ? rawProgram.coachEmails : [],
        coachNames: Array.isArray(rawProgram.coachNames) ? rawProgram.coachNames : [],
        coachUids: Array.isArray(rawProgram.coachUids) ? rawProgram.coachUids : [],
        inviteCode: rawProgram.inviteCode || '',
        inviteStatus: rawProgram.inviteStatus || 'active',
        isHeadCoach: Boolean(rawProgram.isHeadCoach),
        trialExpiresAt: rawProgram.trialExpiresAt || new Date(Date.now() + 5 * 86400000).toISOString(),
        createdAt: rawProgram.createdAt || new Date().toISOString(),
        isCloudSynced: true
      };

      // Update user document if authenticated
      if (user?.uid) {
        try {
          await setDoc(doc(db, 'users', user.uid), {
            academyId: programData.id,
            academyName: programData.programName,
            workspaceType: 'academy',
            activeWorkspace: 'academy',
            displayName: cleanCoachName,
            email: user.email || '',
            updatedAt: new Date().toISOString()
          }, { merge: true });
        } catch (e) {}
      }

      this.setLocalProgram(programData);

      try {
        await Promise.all([
          this.fetchCloudAthletes(programData.id),
          this.fetchCloudAssessments(programData.id)
        ]);
      } catch (e) {}

      return programData;
    } catch (error: any) {
      console.error('Failed to join coaching group:', error);
      throw error;
    }
  },

  /**
   * Saves an Athlete to Firestore under the Academic Coaching Program
   */
  async saveCloudAthlete(
    athlete: Omit<AthleteProfile, 'id'> & { id?: string },
    programId: string
  ): Promise<AthleteProfile> {
    const user = auth.currentUser;
    const id = athlete.id || `ath_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    const fullAthlete: AthleteProfile = {
      ...athlete,
      id
    };

    // Save to local cache first
    try {
      const raw = localStorage.getItem(LOCAL_ATHLETES_KEY);
      const list: AthleteProfile[] = raw ? JSON.parse(raw) : [];
      const idx = list.findIndex(a => a.id === id);
      if (idx >= 0) list[idx] = fullAthlete;
      else list.unshift(fullAthlete);
      localStorage.setItem(LOCAL_ATHLETES_KEY, JSON.stringify(list));
    } catch (e) {
      console.error('Local athlete cache error', e);
    }

    // Save to Firestore
    try {
      await setDoc(doc(db, 'academic_athletes', id), {
        ...fullAthlete,
        programId,
        createdByCoachId: user?.uid || 'coach',
        updatedAt: new Date().toISOString()
      });
      if (programId && !programId.startsWith('solo_') && user?.uid) {
        const raw = localStorage.getItem(LOCAL_ATHLETES_KEY);
        const list: AthleteProfile[] = raw ? JSON.parse(raw) : [];
        const localProg = this.getLocalProgram();
        this.syncAcademyRegistrationCount(programId, localProg?.programName || 'Sports Academy', list.length).catch(() => {});
      }
    } catch (err) {
      console.warn('Could not sync athlete to Firestore, cached locally:', err);
    }

    return fullAthlete;
  },

  /**
   * Bulk saves multiple Athletes to Firestore and local storage (e.g. 30-40 students at once)
   */
  async saveCloudAthletesBatch(
    athletes: (Omit<AthleteProfile, 'id'> & { id?: string })[],
    programId: string
  ): Promise<number> {
    const user = auth.currentUser;
    const now = new Date().toISOString();
    
    // Read local cache
    let list: AthleteProfile[] = [];
    try {
      const raw = localStorage.getItem(LOCAL_ATHLETES_KEY);
      if (raw) list = JSON.parse(raw);
    } catch (e) {}

    const fullAthletes: AthleteProfile[] = athletes.map((a, idx) => ({
      ...a,
      id: a.id || `ath_${Date.now()}_${idx}_${Math.random().toString(36).substr(2, 4)}`
    }));

    // Update local cache
    fullAthletes.forEach(fa => {
      const existingIdx = list.findIndex(item => item.id === fa.id || (item.name.toLowerCase() === fa.name.toLowerCase() && item.sport === fa.sport));
      if (existingIdx >= 0) {
        list[existingIdx] = fa;
      } else {
        list.unshift(fa);
      }
    });

    try {
      localStorage.setItem(LOCAL_ATHLETES_KEY, JSON.stringify(list));
    } catch (e) {
      console.error('Failed to update local athlete batch cache', e);
    }

    // Save to Firestore in batches/parallel
    try {
      await Promise.all(
        fullAthletes.map(fa => 
          setDoc(doc(db, 'academic_athletes', fa.id), {
            ...fa,
            programId,
            createdByCoachId: user?.uid || 'coach',
            updatedAt: now
          })
        )
      );
      if (programId && !programId.startsWith('solo_') && user?.uid) {
        const localProg = this.getLocalProgram();
        this.syncAcademyRegistrationCount(programId, localProg?.programName || 'Sports Academy', list.length).catch(() => {});
      }
    } catch (err) {
      console.warn('Could not sync some batch athletes to Firestore (saved locally):', err);
    }

    return fullAthletes.length;
  },

  /**
   * Saves an Assessment to Firestore under the Academic Coaching Program
   */
  async saveCloudAssessment(
    assessment: AssessmentRecord | any,
    programId: string
  ): Promise<any> {
    // Save locally
    try {
      const raw = localStorage.getItem(LOCAL_ASSESSMENTS_KEY);
      const list: AssessmentRecord[] = raw ? JSON.parse(raw) : [];
      const idx = list.findIndex(a => a.id === assessment.id);
      if (idx >= 0) list[idx] = assessment;
      else list.unshift(assessment);
      localStorage.setItem(LOCAL_ASSESSMENTS_KEY, JSON.stringify(list));
    } catch (e) {
      console.error('Local assessment cache error', e);
    }

    // Save to Firestore
    try {
      await setDoc(doc(db, 'academic_assessments', assessment.id), {
        ...assessment,
        programId,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      console.warn('Could not sync assessment to Firestore, cached locally:', err);
    }

    return assessment;
  },

  /**
   * Fetches all athletes for an Academic Program from Firestore (with local fallback)
   */
  async fetchCloudAthletes(programId: string): Promise<AthleteProfile[]> {
    const user = auth.currentUser;
    const athleteMap = new Map<string, AthleteProfile>();

    try {
      if (programId) {
        const q = query(collection(db, 'academic_athletes'), where('programId', '==', programId));
        const snap = await getDocs(q);
        snap.docs.forEach(d => {
          const data = d.data();
          const item = {
            id: data.id || d.id,
            name: data.name,
            age: data.age,
            gender: data.gender,
            sport: data.sport,
            programType: data.programType,
            squadOrBatch: data.squadOrBatch,
            jerseyNo: data.jerseyNo,
            guardianName: data.guardianName,
            guardianContact: data.guardianContact,
            notes: data.notes,
            joiningDate: data.joiningDate
          } as AthleteProfile;
          athleteMap.set(item.id, item);
        });
      }

      // Also query by coach UID if current user is logged in
      if (user?.uid) {
        const qCoach = query(collection(db, 'academic_athletes'), where('createdByCoachId', '==', user.uid));
        const snapCoach = await getDocs(qCoach);
        snapCoach.docs.forEach(d => {
          const data = d.data();
          const item = {
            id: data.id || d.id,
            name: data.name,
            age: data.age,
            gender: data.gender,
            sport: data.sport,
            programType: data.programType,
            squadOrBatch: data.squadOrBatch,
            jerseyNo: data.jerseyNo,
            guardianName: data.guardianName,
            guardianContact: data.guardianContact,
            notes: data.notes,
            joiningDate: data.joiningDate
          } as AthleteProfile;
          if (!athleteMap.has(item.id)) {
            athleteMap.set(item.id, item);
          }
        });
      }

      const allFetched = Array.from(athleteMap.values());
      const demoIds: string[] = [];
      const athletes = allFetched.filter(a => {
        if (isLegacyDemoPlayer(a, false)) {
          if (a.id) demoIds.push(a.id);
          return false;
        }
        return true;
      });

      if (demoIds.length > 0 && user?.uid) {
        this.deleteCloudAthletesBatch(demoIds).catch(() => {});
      }

      if (programId && !programId.startsWith('solo_') && user?.uid) {
        const localProg = this.getLocalProgram();
        this.syncAcademyRegistrationCount(programId, localProg?.programName || 'Sports Academy', athletes.length).catch(() => {});
      }

      localStorage.setItem(LOCAL_ATHLETES_KEY, JSON.stringify(athletes));
      return athletes;
    } catch (err) {
      console.warn('Cloud athletes fetch failed or offline, reading local cache:', err);
      purgeLegacyAcademyDemoStorage();
      try {
        const stored = localStorage.getItem(LOCAL_ATHLETES_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            return parsed.filter(a => !isLegacyDemoPlayer(a, false));
          }
        }
      } catch (e) {}
      return [];
    }
  },

  /**
   * Fetches all assessments for an Academic Program from Firestore (with local fallback on offline/error)
   */
  async fetchCloudAssessments(programId: string): Promise<AssessmentRecord[]> {
    const user = auth.currentUser;
    const assessmentMap = new Map<string, AssessmentRecord>();

    try {
      if (programId) {
        const q = query(collection(db, 'academic_assessments'), where('programId', '==', programId));
        const snap = await getDocs(q);
        snap.docs.forEach(d => {
          const item = d.data() as AssessmentRecord;
          assessmentMap.set(item.id || d.id, item);
        });
      }

      // Also query by examinerUid/coach UID if current user is logged in
      if (user?.uid) {
        const qCoach = query(collection(db, 'academic_assessments'), where('examinerUid', '==', user.uid));
        const snapCoach = await getDocs(qCoach);
        snapCoach.docs.forEach(d => {
          const item = d.data() as AssessmentRecord;
          if (!assessmentMap.has(item.id || d.id)) {
            assessmentMap.set(item.id || d.id, item);
          }
        });
      }

      const allFetched = Array.from(assessmentMap.values());
      const demoIds: string[] = [];
      const assessments = allFetched.filter(a => {
        if (isLegacyDemoAssessment(a, undefined, false)) {
          if (a.id) demoIds.push(a.id);
          return false;
        }
        return true;
      });

      if (demoIds.length > 0 && user?.uid) {
        Promise.all(demoIds.map(id => this.deleteCloudAssessment(id).catch(() => {}))).catch(() => {});
      }

      localStorage.setItem(LOCAL_ASSESSMENTS_KEY, JSON.stringify(assessments));
      return assessments;
    } catch (err) {
      console.warn('Cloud assessments fetch failed or offline, reading local cache:', err);
      purgeLegacyAcademyDemoStorage();
      try {
        const stored = localStorage.getItem(LOCAL_ASSESSMENTS_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            return parsed.filter(a => !isLegacyDemoAssessment(a, undefined, false));
          }
        }
      } catch (e) {}
      return [];
    }
  },

  /**
   * Fetches a single assessment by ID from Firestore (with local fallback) for link-sharing
   */
  async fetchSingleCloudAssessment(assessmentId: string): Promise<any | null> {
    if (isLegacyDemoAssessment({ id: assessmentId }, undefined, false)) {
      return null;
    }

    // Check local storage first
    try {
      const raw = localStorage.getItem(LOCAL_ASSESSMENTS_KEY);
      if (raw) {
        const list = JSON.parse(raw);
        const found = list.find((a: any) => a.id === assessmentId);
        if (found && !isLegacyDemoAssessment(found, undefined, false)) return found;
      }
    } catch (e) {}

    // Check academyService assessments (v2 and legacy v1)
    for (const key of ['smartpe_academy_evaluations_v2', 'smartpe_academy_assessments_v1']) {
      try {
        const rawAcad = localStorage.getItem(key);
        if (rawAcad) {
          const list = JSON.parse(rawAcad);
          const found = list.find((a: any) => a.id === assessmentId);
          if (found && !isLegacyDemoAssessment(found, undefined, false)) return found;
        }
      } catch (e) {}
    }

    // Query Firestore collection 'academic_assessments'
    try {
      const snap = await getDoc(doc(db, 'academic_assessments', assessmentId));
      if (snap.exists()) {
        const data = snap.data();
        if (!isLegacyDemoAssessment({ id: assessmentId, ...data }, undefined, false)) {
          return data;
        }
      }
    } catch (err) {
      console.warn('Could not fetch cloud assessment by id:', err);
    }

    return null;
  },

  /**
   * Deletes an athlete from both Firestore and local storage
   */
  async deleteCloudAthlete(athleteId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, 'academic_athletes', athleteId));
    } catch (err) {
      console.warn('Cloud athlete deletion error:', err);
    }

    try {
      const raw = localStorage.getItem(LOCAL_ATHLETES_KEY);
      if (raw) {
        const list: AthleteProfile[] = JSON.parse(raw);
        const filtered = list.filter(a => a.id !== athleteId);
        localStorage.setItem(LOCAL_ATHLETES_KEY, JSON.stringify(filtered));
      }
    } catch (e) {}
  },

  /**
   * Deletes multiple athletes in batch from Firestore and local storage
   */
  async deleteCloudAthletesBatch(athleteIds: string[]): Promise<void> {
    if (!athleteIds || athleteIds.length === 0) return;
    const idSet = new Set(athleteIds);

    // Delete from Firestore
    try {
      await Promise.all(
        athleteIds.map(id => deleteDoc(doc(db, 'academic_athletes', id)).catch(e => console.warn(`Failed to delete athlete ${id}`, e)))
      );
    } catch (err) {
      console.warn('Cloud batch athletes delete error:', err);
    }

    // Delete from local cache
    try {
      const raw = localStorage.getItem(LOCAL_ATHLETES_KEY);
      if (raw) {
        const list: AthleteProfile[] = JSON.parse(raw);
        const filtered = list.filter(a => !idSet.has(a.id));
        localStorage.setItem(LOCAL_ATHLETES_KEY, JSON.stringify(filtered));
      }
    } catch (e) {}
  },

  /**
   * Syncs only the aggregate numeric athlete count for a registered academy (zero PII).
   */
  async syncAcademyRegistrationCount(programId: string, programName: string, athleteCount: number): Promise<void> {
    try {
      const uid = auth.currentUser?.uid;
      if (!uid || !programId || programId.startsWith('solo_')) return;
      const safeCount = Math.max(0, Math.min(100000, Math.round(Number(athleteCount) || 0)));
      const cleanName = (programName || 'Sports Academy').trim().slice(0, 200) || 'Sports Academy';
      await setDoc(
        doc(db, 'school_registration_stats', programId),
        {
          scopeId: programId,
          institutionName: cleanName,
          workspaceType: 'academy',
          studentCount: safeCount,
          updatedAt: new Date().toISOString(),
          updatedByUid: uid
        },
        { merge: true }
      );
    } catch {
      // Non-fatal background count sync
    }
  },

  /**
   * Deletes an assessment from both Firestore and local storage
   */
  async deleteCloudAssessment(assessmentId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, 'academic_assessments', assessmentId));
    } catch (err) {
      console.warn('Cloud assessment deletion error:', err);
    }

    try {
      const raw = localStorage.getItem(LOCAL_ASSESSMENTS_KEY);
      if (raw) {
        const list: AssessmentRecord[] = JSON.parse(raw);
        const filtered = list.filter(a => a.id !== assessmentId);
        localStorage.setItem(LOCAL_ASSESSMENTS_KEY, JSON.stringify(filtered));
      }
    } catch (e) {}
  }
};
