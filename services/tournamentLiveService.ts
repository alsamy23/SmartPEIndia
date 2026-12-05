import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  onSnapshot,
  Unsubscribe
} from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';
import { auth, db } from './firebase.ts';
import {
  LiveMatchStatus,
  LiveTournament,
  LiveTournamentMatch,
  LiveTournamentStatus,
  TournamentScorekeeper,
  parseFeederSlot,
  stripSeedPrefix
} from '../components/tournament/liveBracketResolver.ts';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errMsg = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: errMsg,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(errMsg);
}

const TOURNAMENTS_COLLECTION = 'tournaments';
const RECENT_SCOREKEEPER_KEY = 'smartpe_recent_live_tournaments';

export interface RecentLiveTournamentEntry {
  tournamentId: string;
  tournamentName: string;
  sport: string;
  format: 'knockout' | 'roundrobin';
  role: 'owner' | 'scorekeeper';
  assignedCourt?: string;
  updatedAt: string;
}

export interface KnockoutPublishMatchInput {
  id: number;
  matchCode: string;
  stage: string;
  roundIndex: number;
  roundNumber: number;
  matchIndexInRound: number;
  team1: string;
  team2: string;
  seed1?: number | null;
  seed2?: number | null;
  isThirdPlace?: boolean;
  date?: string;
  time?: string;
  timeMinutes?: number;
  court?: string;
}

export interface RoundRobinPublishMatchInput {
  id: number;
  roundNumber: number;
  roundName: string;
  team1: string;
  team2: string;
  time?: string;
  date?: string;
  court?: string;
  score1?: number | null;
  score2?: number | null;
  completed?: boolean;
}

const generateTournamentDocId = (): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789abcdefghijkmnpqrstuvwxyz';
  const bytes = new Uint8Array(10);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `trn_${suffix}`;
};

const sanitizeEmailKey = (email: string): string => email.trim().toLowerCase();

const isValidEmailAddress = (email: string): boolean => {
  return /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/.test(email);
};

const requireVerifiedSignedInUser = (): FirebaseUser => {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in first to publish a live tournament and create a shareable link.');
  }
  if (!user.emailVerified) {
    throw new Error('Please verify your email address before publishing live tournament scores.');
  }
  return user;
};

export const buildLiveShareUrl = (tournamentId: string): string => {
  if (typeof window === 'undefined') {
    return `https://smartpeindia.app/live/${tournamentId}`;
  }
  return `${window.location.origin}/live/${tournamentId}`;
};

export const rememberRecentLiveTournament = (entry: RecentLiveTournamentEntry): void => {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(RECENT_SCOREKEEPER_KEY);
    const existing: RecentLiveTournamentEntry[] = raw ? JSON.parse(raw) : [];
    const filtered = existing.filter((item) => item.tournamentId !== entry.tournamentId);
    const updated = [entry, ...filtered].slice(0, 12);
    localStorage.setItem(RECENT_SCOREKEEPER_KEY, JSON.stringify(updated));
  } catch {
    // Ignore localStorage quota/privacy issues
  }
};

export const getRecentLiveTournaments = (): RecentLiveTournamentEntry[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_SCOREKEEPER_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const commitMatchBatches = async (
  tournamentId: string,
  matchDocs: LiveTournamentMatch[]
): Promise<void> => {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < matchDocs.length; i += CHUNK_SIZE) {
    const chunk = matchDocs.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    chunk.forEach((m) => {
      const mRef = doc(db, TOURNAMENTS_COLLECTION, tournamentId, 'matches', m.id);
      batch.set(mRef, m);
    });
    await batch.commit();
  }
};

export const publishKnockoutTournament = async (params: {
  existingTournamentId?: string | null;
  tournamentName: string;
  subTitle?: string;
  sport: string;
  category?: string;
  venue?: string;
  startDate?: string;
  startTime?: string;
  eliminationType?: 'single' | 'double';
  courtsCount: number;
  teamsList: string[];
  matches: KnockoutPublishMatchInput[];
}): Promise<LiveTournament> => {
  const user = requireVerifiedSignedInUser();
  const tournamentId = params.existingTournamentId || generateTournamentDocId();
  const now = new Date().toISOString();
  const ownerName = (user.displayName || user.email?.split('@')[0] || 'Tournament Organizer').slice(0, 120);

  let existingCreatedAt = now;
  let existingScorekeeperCount = 0;
  if (params.existingTournamentId) {
    const existingRef = doc(db, TOURNAMENTS_COLLECTION, params.existingTournamentId);
    try {
      const snap = await getDoc(existingRef);
      if (snap.exists()) {
        const data = snap.data() as LiveTournament;
        existingCreatedAt = data.createdAt || now;
        existingScorekeeperCount = data.scorekeeperCount || 0;
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `${TOURNAMENTS_COLLECTION}/${tournamentId}`);
    }
  }

  const tournamentDoc: LiveTournament = {
    id: tournamentId,
    ownerUid: user.uid,
    ownerName,
    tournamentName: (params.tournamentName || 'School Knockout Championship').trim().slice(0, 160),
    subTitle: (params.subTitle || '').trim().slice(0, 200),
    sport: (params.sport || 'Sports').trim().slice(0, 80),
    category: (params.category || '').trim().slice(0, 80),
    venue: (params.venue || '').trim().slice(0, 200),
    startDate: (params.startDate || '').trim().slice(0, 40),
    startTime: (params.startTime || '').trim().slice(0, 30),
    format: 'knockout',
    eliminationType: params.eliminationType || 'single',
    courtsCount: Math.max(1, Math.min(16, Number(params.courtsCount) || 2)),
    teamsList: params.teamsList.map((t) => stripSeedPrefix(t).slice(0, 140)).filter(Boolean).slice(0, 64),
    scorekeeperCount: existingScorekeeperCount,
    isPublicLive: true,
    status: 'live',
    createdAt: existingCreatedAt,
    updatedAt: now
  };

  if (tournamentDoc.teamsList.length < 2) {
    throw new Error('At least 2 teams are required to publish a live tournament.');
  }

  const matchDocs: LiveTournamentMatch[] = params.matches.map((m, idx) => {
    const parsed1 = parseFeederSlot(m.team1);
    const parsed2 = parseFeederSlot(m.team2);
    const cleanCode = (m.matchCode || `M${m.id || idx + 1}`).trim().slice(0, 24);
    const safeMatchId = `m_${cleanCode.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    return {
      id: safeMatchId,
      tournamentId,
      matchNumber: Math.max(1, m.id || idx + 1),
      matchCode: cleanCode,
      stage: (m.stage || `Round ${m.roundNumber}`).slice(0, 120),
      roundIndex: Math.max(0, m.roundIndex),
      roundNumber: Math.max(1, m.roundNumber),
      matchIndexInRound: Math.max(0, m.matchIndexInRound),
      team1: (m.team1 || 'TBD').slice(0, 160),
      team2: (m.team2 || 'TBD').slice(0, 160),
      seed1: m.seed1 ?? null,
      seed2: m.seed2 ?? null,
      sourceMatchCode1: parsed1.code,
      sourceRole1: parsed1.role,
      sourceMatchCode2: parsed2.code,
      sourceRole2: parsed2.role,
      isThirdPlace: Boolean(m.isThirdPlace),
      date: (m.date || params.startDate || '').slice(0, 40),
      time: (m.time || '').slice(0, 40),
      timeMinutes: typeof m.timeMinutes === 'number' ? m.timeMinutes : idx * 30,
      court: (m.court || 'Court 1').slice(0, 60),
      score1: null,
      score2: null,
      winner: null,
      loser: null,
      status: 'upcoming',
      updatedByUid: null,
      updatedByName: null,
      updatedAt: now
    };
  });

  const tournamentPath = `${TOURNAMENTS_COLLECTION}/${tournamentId}`;
  try {
    // Save parent document first so match create rules cleanly verify ownership via exists()
    await setDoc(doc(db, TOURNAMENTS_COLLECTION, tournamentId), tournamentDoc);

    // Clear old matches if republishing to the same tournament ID
    if (params.existingTournamentId) {
      const existingMatchesSnap = await getDocs(
        query(collection(db, TOURNAMENTS_COLLECTION, tournamentId, 'matches'), limit(256))
      );
      if (!existingMatchesSnap.empty) {
        const delBatch = writeBatch(db);
        existingMatchesSnap.docs.forEach((d) => delBatch.delete(d.ref));
        await delBatch.commit();
      }
    }

    await commitMatchBatches(tournamentId, matchDocs);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, tournamentPath);
  }

  rememberRecentLiveTournament({
    tournamentId,
    tournamentName: tournamentDoc.tournamentName,
    sport: tournamentDoc.sport,
    format: tournamentDoc.format,
    role: 'owner',
    updatedAt: now
  });

  return tournamentDoc;
};

export const publishRoundRobinTournament = async (params: {
  existingTournamentId?: string | null;
  tournamentName: string;
  subTitle?: string;
  sport: string;
  category?: string;
  venue?: string;
  startDate?: string;
  startTime?: string;
  leagueType: 'single' | 'double';
  winPoints: number;
  drawPoints: number;
  lossPoints: number;
  courtsCount: number;
  teamsList: string[];
  matches: RoundRobinPublishMatchInput[];
}): Promise<LiveTournament> => {
  const user = requireVerifiedSignedInUser();
  const tournamentId = params.existingTournamentId || generateTournamentDocId();
  const now = new Date().toISOString();
  const ownerName = (user.displayName || user.email?.split('@')[0] || 'Tournament Organizer').slice(0, 120);

  let existingCreatedAt = now;
  let existingScorekeeperCount = 0;
  if (params.existingTournamentId) {
    try {
      const snap = await getDoc(doc(db, TOURNAMENTS_COLLECTION, params.existingTournamentId));
      if (snap.exists()) {
        const data = snap.data() as LiveTournament;
        existingCreatedAt = data.createdAt || now;
        existingScorekeeperCount = data.scorekeeperCount || 0;
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `${TOURNAMENTS_COLLECTION}/${tournamentId}`);
    }
  }

  const tournamentDoc: LiveTournament = {
    id: tournamentId,
    ownerUid: user.uid,
    ownerName,
    tournamentName: (params.tournamentName || 'Round Robin League').trim().slice(0, 160),
    subTitle: (params.subTitle || '').trim().slice(0, 200),
    sport: (params.sport || 'Sports').trim().slice(0, 80),
    category: (params.category || '').trim().slice(0, 80),
    venue: (params.venue || '').trim().slice(0, 200),
    startDate: (params.startDate || '').trim().slice(0, 40),
    startTime: (params.startTime || '').trim().slice(0, 30),
    format: 'roundrobin',
    leagueType: params.leagueType,
    winPoints: Math.max(0, Math.min(100, Number(params.winPoints) || 0)),
    drawPoints: Math.max(0, Math.min(100, Number(params.drawPoints) || 0)),
    lossPoints: Math.max(0, Math.min(100, Number(params.lossPoints) || 0)),
    courtsCount: Math.max(1, Math.min(16, Number(params.courtsCount) || 2)),
    teamsList: params.teamsList.map((t) => stripSeedPrefix(t).slice(0, 140)).filter(Boolean).slice(0, 64),
    scorekeeperCount: existingScorekeeperCount,
    isPublicLive: true,
    status: 'live',
    createdAt: existingCreatedAt,
    updatedAt: now
  };

  if (tournamentDoc.teamsList.length < 2) {
    throw new Error('At least 2 teams are required to publish a live league.');
  }

  const matchDocs: LiveTournamentMatch[] = params.matches.map((m, idx) => {
    const matchCode = `M${m.id}`;
    const hasScores = m.score1 !== null && m.score1 !== undefined && m.score2 !== null && m.score2 !== undefined;
    let winner: string | null = null;
    let loser: string | null = null;
    if (m.completed && hasScores) {
      if (Number(m.score1) > Number(m.score2)) {
        winner = m.team1;
        loser = m.team2;
      } else if (Number(m.score2) > Number(m.score1)) {
        winner = m.team2;
        loser = m.team1;
      }
    }
    return {
      id: `m_${m.id}`,
      tournamentId,
      matchNumber: Math.max(1, m.id),
      matchCode,
      stage: (m.roundName || `Round ${m.roundNumber}`).slice(0, 120),
      roundIndex: Math.max(0, m.roundNumber - 1),
      roundNumber: Math.max(1, m.roundNumber),
      matchIndexInRound: idx,
      team1: (m.team1 || 'Team 1').slice(0, 160),
      team2: (m.team2 || 'Team 2').slice(0, 160),
      seed1: null,
      seed2: null,
      sourceMatchCode1: null,
      sourceRole1: null,
      sourceMatchCode2: null,
      sourceRole2: null,
      isThirdPlace: false,
      date: (m.date || params.startDate || '').slice(0, 40),
      time: (m.time || '').slice(0, 40),
      timeMinutes: idx * 30,
      court: (m.court || `Court ${(idx % tournamentDoc.courtsCount) + 1}`).slice(0, 60),
      score1: hasScores ? Number(m.score1) : null,
      score2: hasScores ? Number(m.score2) : null,
      winner,
      loser,
      status: m.completed ? 'completed' : 'upcoming',
      updatedByUid: m.completed ? user.uid : null,
      updatedByName: m.completed ? ownerName : null,
      updatedAt: now
    };
  });

  const tournamentPath = `${TOURNAMENTS_COLLECTION}/${tournamentId}`;
  try {
    await setDoc(doc(db, TOURNAMENTS_COLLECTION, tournamentId), tournamentDoc);

    if (params.existingTournamentId) {
      const existingMatchesSnap = await getDocs(
        query(collection(db, TOURNAMENTS_COLLECTION, tournamentId, 'matches'), limit(256))
      );
      if (!existingMatchesSnap.empty) {
        const delBatch = writeBatch(db);
        existingMatchesSnap.docs.forEach((d) => delBatch.delete(d.ref));
        await delBatch.commit();
      }
    }

    await commitMatchBatches(tournamentId, matchDocs);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, tournamentPath);
  }

  rememberRecentLiveTournament({
    tournamentId,
    tournamentName: tournamentDoc.tournamentName,
    sport: tournamentDoc.sport,
    format: tournamentDoc.format,
    role: 'owner',
    updatedAt: now
  });

  return tournamentDoc;
};

export const updateTournamentVisibilityAndStatus = async (
  tournamentId: string,
  updates: { isPublicLive?: boolean; status?: LiveTournamentStatus }
): Promise<void> => {
  requireVerifiedSignedInUser();
  const path = `${TOURNAMENTS_COLLECTION}/${tournamentId}`;
  try {
    await updateDoc(doc(db, TOURNAMENTS_COLLECTION, tournamentId), {
      ...updates,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
};

export const updateMatchLiveResult = async (
  tournamentId: string,
  matchId: string,
  payload: {
    score1: number | null;
    score2: number | null;
    winner: string | null;
    loser: string | null;
    status: LiveMatchStatus;
    updatedByName?: string | null;
  }
): Promise<void> => {
  const user = requireVerifiedSignedInUser();
  const path = `${TOURNAMENTS_COLLECTION}/${tournamentId}/matches/${matchId}`;
  const actorName = (
    payload.updatedByName ||
    user.displayName ||
    user.email?.split('@')[0] ||
    'Scorekeeper'
  ).slice(0, 120);

  const sanitizedScore1 =
    payload.score1 === null || Number.isNaN(Number(payload.score1))
      ? null
      : Math.max(0, Math.min(999, Math.floor(Number(payload.score1))));
  const sanitizedScore2 =
    payload.score2 === null || Number.isNaN(Number(payload.score2))
      ? null
      : Math.max(0, Math.min(999, Math.floor(Number(payload.score2))));

  try {
    await updateDoc(doc(db, TOURNAMENTS_COLLECTION, tournamentId, 'matches', matchId), {
      score1: sanitizedScore1,
      score2: sanitizedScore2,
      winner: payload.winner ? stripSeedPrefix(payload.winner).slice(0, 160) : null,
      loser: payload.loser ? stripSeedPrefix(payload.loser).slice(0, 160) : null,
      status: payload.status,
      updatedByUid: user.uid,
      updatedByName: actorName,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
};

export const subscribeToLiveTournament = (
  tournamentId: string,
  callbacks: {
    onTournament: (tournament: LiveTournament | null) => void;
    onMatches: (matches: LiveTournamentMatch[]) => void;
    onError?: (error: Error) => void;
  }
): Unsubscribe => {
  const tRef = doc(db, TOURNAMENTS_COLLECTION, tournamentId);
  const mQuery = query(
    collection(db, TOURNAMENTS_COLLECTION, tournamentId, 'matches'),
    limit(256)
  );

  const unsubTournament = onSnapshot(
    tRef,
    (snap) => {
      callbacks.onTournament(snap.exists() ? (snap.data() as LiveTournament) : null);
    },
    (err) => {
      console.error('Live tournament snapshot error:', err);
      callbacks.onError?.(err);
    }
  );

  const unsubMatches = onSnapshot(
    mQuery,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as LiveTournamentMatch)
        .sort((a, b) => a.roundIndex - b.roundIndex || a.matchNumber - b.matchNumber);
      callbacks.onMatches(list);
    },
    (err) => {
      console.error('Live matches snapshot error:', err);
      callbacks.onError?.(err);
    }
  );

  return () => {
    unsubTournament();
    unsubMatches();
  };
};

export const fetchMyLiveTournaments = async (ownerUid: string): Promise<LiveTournament[]> => {
  const path = `${TOURNAMENTS_COLLECTION}?ownerUid=${ownerUid}`;
  try {
    const q = query(
      collection(db, TOURNAMENTS_COLLECTION),
      where('ownerUid', '==', ownerUid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as LiveTournament)
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
};

export const listScorekeepers = async (tournamentId: string): Promise<TournamentScorekeeper[]> => {
  const path = `${TOURNAMENTS_COLLECTION}/${tournamentId}/scorekeepers`;
  try {
    const snap = await getDocs(query(collection(db, TOURNAMENTS_COLLECTION, tournamentId, 'scorekeepers'), limit(50)));
    return snap.docs
      .map((d) => d.data() as TournamentScorekeeper)
      .sort((a, b) => a.assignedCourt.localeCompare(b.assignedCourt) || a.email.localeCompare(b.email));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
};

export const addScorekeeper = async (
  tournamentId: string,
  input: { email: string; name?: string; assignedCourt: string }
): Promise<TournamentScorekeeper> => {
  const user = requireVerifiedSignedInUser();
  const normalizedEmail = sanitizeEmailKey(input.email);
  if (!isValidEmailAddress(normalizedEmail)) {
    throw new Error('Please enter a valid Google / educator email address for the scorekeeper.');
  }

  const now = new Date().toISOString();
  const record: TournamentScorekeeper = {
    email: normalizedEmail,
    name: (input.name || normalizedEmail.split('@')[0]).trim().slice(0, 120),
    assignedCourt: (input.assignedCourt || 'All Courts').trim().slice(0, 60),
    addedByUid: user.uid,
    createdAt: now
  };

  const path = `${TOURNAMENTS_COLLECTION}/${tournamentId}/scorekeepers/${normalizedEmail}`;
  try {
    await setDoc(doc(db, TOURNAMENTS_COLLECTION, tournamentId, 'scorekeepers', normalizedEmail), record);
    const all = await getDocs(query(collection(db, TOURNAMENTS_COLLECTION, tournamentId, 'scorekeepers'), limit(50)));
    await updateDoc(doc(db, TOURNAMENTS_COLLECTION, tournamentId), {
      scorekeeperCount: all.size,
      updatedAt: now
    });
    return record;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
};

export const removeScorekeeper = async (tournamentId: string, email: string): Promise<void> => {
  requireVerifiedSignedInUser();
  const normalizedEmail = sanitizeEmailKey(email);
  const path = `${TOURNAMENTS_COLLECTION}/${tournamentId}/scorekeepers/${normalizedEmail}`;
  try {
    await deleteDoc(doc(db, TOURNAMENTS_COLLECTION, tournamentId, 'scorekeepers', normalizedEmail));
    const all = await getDocs(query(collection(db, TOURNAMENTS_COLLECTION, tournamentId, 'scorekeepers'), limit(50)));
    await updateDoc(doc(db, TOURNAMENTS_COLLECTION, tournamentId), {
      scorekeeperCount: all.size,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
};

export interface ScorekeeperAccessResult {
  canScoreAnyMatch: boolean;
  role: 'owner' | 'scorekeeper' | 'spectator';
  assignedCourt: string | null;
}

export const checkScorekeeperAccess = async (
  tournament: LiveTournament | null,
  user: FirebaseUser | null
): Promise<ScorekeeperAccessResult> => {
  if (!tournament || !user) {
    return { canScoreAnyMatch: false, role: 'spectator', assignedCourt: null };
  }
  if (tournament.ownerUid === user.uid && user.emailVerified) {
    return { canScoreAnyMatch: true, role: 'owner', assignedCourt: 'All Courts' };
  }
  if (!user.email || !user.emailVerified) {
    return { canScoreAnyMatch: false, role: 'spectator', assignedCourt: null };
  }
  const normalizedEmail = sanitizeEmailKey(user.email);
  try {
    const skSnap = await getDoc(
      doc(db, TOURNAMENTS_COLLECTION, tournament.id, 'scorekeepers', normalizedEmail)
    );
    if (skSnap.exists()) {
      const sk = skSnap.data() as TournamentScorekeeper;
      rememberRecentLiveTournament({
        tournamentId: tournament.id,
        tournamentName: tournament.tournamentName,
        sport: tournament.sport,
        format: tournament.format,
        role: 'scorekeeper',
        assignedCourt: sk.assignedCourt,
        updatedAt: new Date().toISOString()
      });
      return {
        canScoreAnyMatch: true,
        role: 'scorekeeper',
        assignedCourt: sk.assignedCourt
      };
    }
  } catch {
    // Non-scorekeepers simply remain spectators
  }
  return { canScoreAnyMatch: false, role: 'spectator', assignedCourt: null };
};
