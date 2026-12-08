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
import { LiveMatchStatus, LiveTournament, LiveTournamentFormat, LiveTournamentMatch, LiveTournamentStatus, TournamentScorekeeper, parseFeederSlot, stripSeedPrefix } from '../components/tournament/liveBracketResolver.ts';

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
  const serialized = JSON.stringify(errInfo);
  console.error('Firestore Error:', serialized);
  throw new Error(serialized);
}

export function formatTournamentErrorMessage(
  error: unknown,
  fallback = 'Could not save tournament changes. Please try again.'
): string {
  const raw = error instanceof Error ? error.message : String(error || '');
  let extracted = raw;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.error === 'string') {
      extracted = parsed.error;
    }
  } catch {
    // plain string message
  }

  const lower = extracted.toLowerCase();
  if (extracted.startsWith('EMAIL_NOT_VERIFIED:')) {
    return extracted.replace('EMAIL_NOT_VERIFIED:', '').trim();
  }
  if (lower.includes('missing or insufficient permissions') || lower.includes('permission-denied') || lower.includes('permission_denied')) {
    if (!auth.currentUser) {
      return 'Please sign in first to save or update live tournament scores.';
    }
    if (!auth.currentUser.emailVerified) {
      return 'Please verify your email address first before saving live tournament scores.';
    }
    return 'Permission denied by Firebase. Please make sure you are signed in with the same organizer account (or an assigned court scorekeeper email).';
  }
  if (lower.includes('unauthenticated')) {
    return 'Your login session expired. Please sign in again to save scores.';
  }
  if (lower.includes('quota')) {
    return 'Daily Firebase database quota reached. Please try again later.';
  }
  return extracted || fallback;
}

const TOURNAMENTS_COLLECTION = 'tournaments';
const RECENT_SCOREKEEPER_KEY = 'smartpe_recent_live_tournaments';
const ACTIVE_FORMAT_ID_PREFIX = 'smartpe_active_live_';

export interface RecentLiveTournamentEntry {
  tournamentId: string;
  tournamentName: string;
  sport: string;
  format: LiveTournamentFormat;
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

export interface CombinationPublishPoolMatchInput {
  id: number;
  poolName: string;
  matchCode: string;
  team1: string;
  team2: string;
  time?: string;
  date?: string;
  court?: string;
  score1?: number | null;
  score2?: number | null;
  completed?: boolean;
}

export interface CombinationPublishPlayoffInput {
  id: number;
  matchCode: string;
  roundName: string;
  roundIndex: number;
  matchIndexInRound: number;
  team1: string;
  team2: string;
  time?: string;
  date?: string;
  court?: string;
  score1?: number | null;
  score2?: number | null;
  winner?: string | null;
  loser?: string | null;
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

const sanitizeNonEmpty = (value: string | undefined | null, fallback: string, maxLen: number): string => {
  const trimmed = (value || '').trim();
  const resolved = trimmed.length > 0 ? trimmed : fallback;
  return resolved.slice(0, maxLen);
};

const requireVerifiedSignedInUser = (): FirebaseUser => {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in first to publish a live tournament and create a shareable link.');
  }
  if (!user.emailVerified) {
    throw new Error('EMAIL_NOT_VERIFIED: Please verify your email address before publishing live tournament scores.');
  }
  return user;
};

export const getActiveLiveTournamentId = (
  uid: string | undefined | null,
  format: LiveTournamentFormat
): string | null => {
  if (typeof window === 'undefined' || !uid) return null;
  try {
    const val = localStorage.getItem(`${ACTIVE_FORMAT_ID_PREFIX}${uid}_${format}`);
    return val && /^[a-zA-Z0-9_-]+$/.test(val) ? val : null;
  } catch {
    return null;
  }
};

export const setActiveLiveTournamentId = (
  uid: string | undefined | null,
  format: LiveTournamentFormat,
  tournamentId: string | null
): void => {
  if (typeof window === 'undefined' || !uid) return;
  try {
    const key = `${ACTIVE_FORMAT_ID_PREFIX}${uid}_${format}`;
    if (tournamentId) {
      localStorage.setItem(key, tournamentId);
    } else {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage restriction errors
  }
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

const clearExistingMatches = async (tournamentId: string): Promise<void> => {
  while (true) {
    const snap = await getDocs(
      query(collection(db, TOURNAMENTS_COLLECTION, tournamentId, 'matches'), limit(400))
    );
    if (snap.empty) break;
    const delBatch = writeBatch(db);
    snap.docs.forEach((d) => delBatch.delete(d.ref));
    await delBatch.commit();
    if (snap.size < 400) break;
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

const resolveExistingMeta = async (
  existingTournamentId: string | null | undefined,
  currentUid: string,
  fallbackNow: string
): Promise<{ tournamentId: string; createdAt: string; scorekeeperCount: number }> => {
  if (!existingTournamentId) {
    return { tournamentId: generateTournamentDocId(), createdAt: fallbackNow, scorekeeperCount: 0 };
  }
  try {
    const snap = await getDoc(doc(db, TOURNAMENTS_COLLECTION, existingTournamentId));
    if (snap.exists()) {
      const data = snap.data() as LiveTournament;
      if (data.ownerUid === currentUid) {
        return {
          tournamentId: existingTournamentId,
          createdAt: data.createdAt || fallbackNow,
          scorekeeperCount: data.scorekeeperCount || 0
        };
      }
      // Existing ID belongs to a different account — mint a fresh ID safely
      return { tournamentId: generateTournamentDocId(), createdAt: fallbackNow, scorekeeperCount: 0 };
    }
  } catch {
    // Missing or inaccessible existing ID — mint a fresh ID safely
    return { tournamentId: generateTournamentDocId(), createdAt: fallbackNow, scorekeeperCount: 0 };
  }
  return { tournamentId: existingTournamentId, createdAt: fallbackNow, scorekeeperCount: 0 };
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
  const now = new Date().toISOString();
  const ownerName = sanitizeNonEmpty(user.displayName || user.email?.split('@')[0], 'Tournament Organizer', 120);
  const meta = await resolveExistingMeta(params.existingTournamentId, user.uid, now);
  const tournamentId = meta.tournamentId;

  const cleanTeams = params.teamsList
    .map((t, idx) => stripSeedPrefix(t) || `Team ${idx + 1}`)
    .map((t) => t.slice(0, 140))
    .filter(Boolean)
    .slice(0, 64);

  if (cleanTeams.length < 2) {
    throw new Error('At least 2 teams are required to publish a live tournament.');
  }

  const tournamentDoc: LiveTournament = {
    id: tournamentId,
    ownerUid: user.uid,
    ownerName,
    tournamentName: sanitizeNonEmpty(params.tournamentName, 'School Knockout Championship', 160),
    subTitle: (params.subTitle || '').trim().slice(0, 200),
    sport: sanitizeNonEmpty(params.sport, 'Sports', 80),
    category: (params.category || '').trim().slice(0, 80),
    venue: (params.venue || '').trim().slice(0, 200),
    startDate: (params.startDate || '').trim().slice(0, 40),
    startTime: (params.startTime || '').trim().slice(0, 30),
    format: 'knockout',
    eliminationType: params.eliminationType || 'single',
    courtsCount: Math.max(1, Math.min(16, Number(params.courtsCount) || 2)),
    teamsList: cleanTeams,
    scorekeeperCount: meta.scorekeeperCount,
    isPublicLive: true,
    status: 'live',
    createdAt: meta.createdAt,
    updatedAt: now
  };

  const matchDocs: LiveTournamentMatch[] = params.matches.map((m, idx) => {
    const parsed1 = parseFeederSlot(m.team1);
    const parsed2 = parseFeederSlot(m.team2);
    const cleanCode = sanitizeNonEmpty(m.matchCode, `M${m.id || idx + 1}`, 24);
    const safeMatchId = `m_${cleanCode.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    return {
      id: safeMatchId,
      tournamentId,
      matchNumber: Math.max(1, Math.min(1000, m.id || idx + 1)),
      matchCode: cleanCode,
      stage: sanitizeNonEmpty(m.stage, `Round ${Math.max(1, m.roundNumber)}`, 120),
      roundIndex: Math.max(0, Math.min(100, m.roundIndex)),
      roundNumber: Math.max(1, Math.min(150, m.roundNumber)),
      matchIndexInRound: Math.max(0, Math.min(500, m.matchIndexInRound)),
      team1: sanitizeNonEmpty(m.team1, 'TBD', 160),
      team2: sanitizeNonEmpty(m.team2, 'TBD', 160),
      seed1: m.seed1 ?? null,
      seed2: m.seed2 ?? null,
      sourceMatchCode1: parsed1.code,
      sourceRole1: parsed1.role,
      sourceMatchCode2: parsed2.code,
      sourceRole2: parsed2.role,
      isThirdPlace: Boolean(m.isThirdPlace),
      date: (m.date || params.startDate || '').trim().slice(0, 40),
      time: (m.time || '').trim().slice(0, 40),
      timeMinutes:
        typeof m.timeMinutes === 'number' && !Number.isNaN(m.timeMinutes)
          ? Math.max(0, Math.min(100000, Math.floor(m.timeMinutes)))
          : idx * 30,
      court: sanitizeNonEmpty(m.court, 'Court 1', 60),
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
    await setDoc(doc(db, TOURNAMENTS_COLLECTION, tournamentId), tournamentDoc);
    if (meta.tournamentId === params.existingTournamentId) {
      await clearExistingMatches(tournamentId);
    }
    await commitMatchBatches(tournamentId, matchDocs);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, tournamentPath);
  }

  setActiveLiveTournamentId(user.uid, 'knockout', tournamentId);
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
  const now = new Date().toISOString();
  const ownerName = sanitizeNonEmpty(user.displayName || user.email?.split('@')[0], 'Tournament Organizer', 120);
  const meta = await resolveExistingMeta(params.existingTournamentId, user.uid, now);
  const tournamentId = meta.tournamentId;

  const cleanTeams = params.teamsList
    .map((t, idx) => stripSeedPrefix(t) || `Team ${idx + 1}`)
    .map((t) => t.slice(0, 140))
    .filter(Boolean)
    .slice(0, 64);

  if (cleanTeams.length < 2) {
    throw new Error('At least 2 teams are required to publish a live league.');
  }

  const tournamentDoc: LiveTournament = {
    id: tournamentId,
    ownerUid: user.uid,
    ownerName,
    tournamentName: sanitizeNonEmpty(params.tournamentName, 'Round Robin League', 160),
    subTitle: (params.subTitle || '').trim().slice(0, 200),
    sport: sanitizeNonEmpty(params.sport, 'Sports', 80),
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
    teamsList: cleanTeams,
    scorekeeperCount: meta.scorekeeperCount,
    isPublicLive: true,
    status: 'live',
    createdAt: meta.createdAt,
    updatedAt: now
  };

  const roundIndexCounters: Record<number, number> = {};
  const matchDocs: LiveTournamentMatch[] = params.matches.map((m, idx) => {
    const rNum = Math.max(1, Math.min(150, m.roundNumber || 1));
    const rIdx = Math.max(0, rNum - 1);
    const inRoundIdx = roundIndexCounters[rIdx] || 0;
    roundIndexCounters[rIdx] = inRoundIdx + 1;

    const matchNum = Math.max(1, Math.min(1000, m.id || idx + 1));
    const matchCode = `M${matchNum}`;
    const t1Clean = sanitizeNonEmpty(m.team1, 'Team 1', 160);
    const t2Clean = sanitizeNonEmpty(m.team2, 'Team 2', 160);
    const hasScores =
      m.score1 !== null &&
      m.score1 !== undefined &&
      !Number.isNaN(Number(m.score1)) &&
      m.score2 !== null &&
      m.score2 !== undefined &&
      !Number.isNaN(Number(m.score2));

    let winner: string | null = null;
    let loser: string | null = null;
    if (m.completed && hasScores) {
      if (Number(m.score1) > Number(m.score2)) {
        winner = t1Clean;
        loser = t2Clean;
      } else if (Number(m.score2) > Number(m.score1)) {
        winner = t2Clean;
        loser = t1Clean;
      }
    }

    return {
      id: `m_${matchNum}`,
      tournamentId,
      matchNumber: matchNum,
      matchCode,
      stage: sanitizeNonEmpty(m.roundName, `Round ${rNum}`, 120),
      roundIndex: rIdx,
      roundNumber: rNum,
      matchIndexInRound: Math.min(500, inRoundIdx),
      team1: t1Clean,
      team2: t2Clean,
      seed1: null,
      seed2: null,
      sourceMatchCode1: null,
      sourceRole1: null,
      sourceMatchCode2: null,
      sourceRole2: null,
      isThirdPlace: false,
      date: (m.date || params.startDate || '').trim().slice(0, 40),
      time: (m.time || '').trim().slice(0, 40),
      timeMinutes: Math.min(100000, idx * 30),
      court: sanitizeNonEmpty(m.court, `Court ${(inRoundIdx % tournamentDoc.courtsCount) + 1}`, 60),
      score1: hasScores ? Math.max(0, Math.min(999, Math.floor(Number(m.score1)))) : null,
      score2: hasScores ? Math.max(0, Math.min(999, Math.floor(Number(m.score2)))) : null,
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
    if (meta.tournamentId === params.existingTournamentId) {
      await clearExistingMatches(tournamentId);
    }
    await commitMatchBatches(tournamentId, matchDocs);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, tournamentPath);
  }

  setActiveLiveTournamentId(user.uid, 'roundrobin', tournamentId);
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

export const publishCombinationTournament = async (params: {
  existingTournamentId?: string | null;
  tournamentName: string;
  subTitle?: string;
  sport: string;
  category?: string;
  venue?: string;
  startDate?: string;
  startTime?: string;
  combinationType: 'league-knockout' | 'knockout-league';
  winPoints?: number;
  drawPoints?: number;
  lossPoints?: number;
  courtsCount: number;
  teamsList: string[];
  poolMatches: CombinationPublishPoolMatchInput[];
  playoffMatches: CombinationPublishPlayoffInput[];
}): Promise<LiveTournament> => {
  const user = requireVerifiedSignedInUser();
  const now = new Date().toISOString();
  const ownerName = sanitizeNonEmpty(user.displayName || user.email?.split('@')[0], 'Tournament Organizer', 120);
  const meta = await resolveExistingMeta(params.existingTournamentId, user.uid, now);
  const tournamentId = meta.tournamentId;

  const cleanTeams = params.teamsList
    .map((t, idx) => stripSeedPrefix(t) || `Team ${idx + 1}`)
    .map((t) => t.slice(0, 140))
    .filter(Boolean)
    .slice(0, 64);

  if (cleanTeams.length < 2) {
    throw new Error('At least 2 teams are required to publish a live combination tournament.');
  }

  const tournamentDoc: LiveTournament = {
    id: tournamentId,
    ownerUid: user.uid,
    ownerName,
    tournamentName: sanitizeNonEmpty(params.tournamentName, 'Combination Championship', 160),
    subTitle: (params.subTitle || '').trim().slice(0, 200),
    sport: sanitizeNonEmpty(params.sport, 'Sports', 80),
    category: (params.category || '').trim().slice(0, 80),
    venue: (params.venue || '').trim().slice(0, 200),
    startDate: (params.startDate || '').trim().slice(0, 40),
    startTime: (params.startTime || '').trim().slice(0, 30),
    format: 'combination',
    combinationType: params.combinationType,
    winPoints: Math.max(0, Math.min(100, Number(params.winPoints ?? 3))),
    drawPoints: Math.max(0, Math.min(100, Number(params.drawPoints ?? 1))),
    lossPoints: Math.max(0, Math.min(100, Number(params.lossPoints ?? 0))),
    courtsCount: Math.max(1, Math.min(16, Number(params.courtsCount) || 2)),
    teamsList: cleanTeams,
    scorekeeperCount: meta.scorekeeperCount,
    isPublicLive: true,
    status: 'live',
    createdAt: meta.createdAt,
    updatedAt: now
  };

  const poolDocs: LiveTournamentMatch[] = params.poolMatches.map((m, idx) => {
    const cleanCode = sanitizeNonEmpty(m.matchCode, `P${idx + 1}`, 24);
    const t1Clean = sanitizeNonEmpty(m.team1, 'Team 1', 160);
    const t2Clean = sanitizeNonEmpty(m.team2, 'Team 2', 160);
    const hasScores =
      m.score1 !== null &&
      m.score1 !== undefined &&
      !Number.isNaN(Number(m.score1)) &&
      m.score2 !== null &&
      m.score2 !== undefined &&
      !Number.isNaN(Number(m.score2));

    let winner: string | null = null;
    let loser: string | null = null;
    if (m.completed && hasScores) {
      if (Number(m.score1) > Number(m.score2)) {
        winner = t1Clean;
        loser = t2Clean;
      } else if (Number(m.score2) > Number(m.score1)) {
        winner = t2Clean;
        loser = t1Clean;
      }
    }

    return {
      id: `m_pool_${m.id}`,
      tournamentId,
      matchNumber: Math.max(1, m.id),
      matchCode: cleanCode,
      stage: sanitizeNonEmpty(m.poolName, 'Pool Stage', 120),
      poolName: sanitizeNonEmpty(m.poolName, 'Pool A (Zone 1)', 80),
      roundIndex: 0,
      roundNumber: 1,
      matchIndexInRound: idx,
      team1: t1Clean,
      team2: t2Clean,
      seed1: null,
      seed2: null,
      sourceMatchCode1: null,
      sourceRole1: null,
      sourceMatchCode2: null,
      sourceRole2: null,
      isThirdPlace: false,
      date: (m.date || params.startDate || '').trim().slice(0, 40),
      time: (m.time || '').trim().slice(0, 40),
      timeMinutes: idx * 30,
      court: sanitizeNonEmpty(m.court, `Court ${(idx % tournamentDoc.courtsCount) + 1}`, 60),
      score1: hasScores ? Math.max(0, Math.min(999, Math.floor(Number(m.score1)))) : null,
      score2: hasScores ? Math.max(0, Math.min(999, Math.floor(Number(m.score2)))) : null,
      winner,
      loser,
      status: m.completed ? 'completed' : 'upcoming',
      updatedByUid: m.completed ? user.uid : null,
      updatedByName: m.completed ? ownerName : null,
      updatedAt: now
    };
  });

  const baseNumber = poolDocs.length + 1;
  const playoffDocs: LiveTournamentMatch[] = params.playoffMatches.map((pm, idx) => {
    const cleanCode = sanitizeNonEmpty(pm.matchCode, `PO${idx + 1}`, 24);
    const parsed1 = parseFeederSlot(pm.team1);
    const parsed2 = parseFeederSlot(pm.team2);
    const hasScores =
      pm.score1 !== null &&
      pm.score1 !== undefined &&
      !Number.isNaN(Number(pm.score1)) &&
      pm.score2 !== null &&
      pm.score2 !== undefined &&
      !Number.isNaN(Number(pm.score2));

    return {
      id: `m_${cleanCode.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
      tournamentId,
      matchNumber: Math.max(1, pm.id || baseNumber + idx),
      matchCode: cleanCode,
      stage: sanitizeNonEmpty(pm.roundName, 'Playoffs', 120),
      poolName: null,
      roundIndex: Math.max(1, pm.roundIndex),
      roundNumber: Math.max(2, pm.roundIndex + 1),
      matchIndexInRound: Math.max(0, pm.matchIndexInRound),
      team1: sanitizeNonEmpty(pm.team1, 'TBD', 160),
      team2: sanitizeNonEmpty(pm.team2, 'TBD', 160),
      seed1: null,
      seed2: null,
      sourceMatchCode1: parsed1.code,
      sourceRole1: parsed1.role,
      sourceMatchCode2: parsed2.code,
      sourceRole2: parsed2.role,
      isThirdPlace: false,
      date: (pm.date || params.startDate || '').trim().slice(0, 40),
      time: (pm.time || '').trim().slice(0, 40),
      timeMinutes: (poolDocs.length + idx) * 35,
      court: sanitizeNonEmpty(pm.court, `Court ${(idx % tournamentDoc.courtsCount) + 1}`, 60),
      score1: hasScores ? Math.max(0, Math.min(999, Math.floor(Number(pm.score1)))) : null,
      score2: hasScores ? Math.max(0, Math.min(999, Math.floor(Number(pm.score2)))) : null,
      winner: pm.winner ? stripSeedPrefix(pm.winner).slice(0, 160) : null,
      loser: pm.loser ? stripSeedPrefix(pm.loser).slice(0, 160) : null,
      status: pm.completed ? 'completed' : 'upcoming',
      updatedByUid: pm.completed ? user.uid : null,
      updatedByName: pm.completed ? ownerName : null,
      updatedAt: now
    };
  });

  const matchDocs = [...poolDocs, ...playoffDocs];
  const tournamentPath = `${TOURNAMENTS_COLLECTION}/${tournamentId}`;
  try {
    await setDoc(doc(db, TOURNAMENTS_COLLECTION, tournamentId), tournamentDoc);
    if (meta.tournamentId === params.existingTournamentId) {
      await clearExistingMatches(tournamentId);
    }
    await commitMatchBatches(tournamentId, matchDocs);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, tournamentPath);
  }

  setActiveLiveTournamentId(user.uid, 'combination', tournamentId);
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
    limit(500)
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
