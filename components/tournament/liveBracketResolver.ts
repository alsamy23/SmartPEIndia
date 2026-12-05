// Pure TypeScript resolver for Live Tournament Brackets, Advancement & Standings.
// Kept free of Firebase SDK imports so both browser UI and Node tests can reuse it cleanly.

export type LiveTournamentFormat = 'knockout' | 'roundrobin';
export type LiveTournamentStatus = 'live' | 'paused' | 'completed';
export type LiveMatchStatus = 'upcoming' | 'live' | 'completed';

export interface LiveTournament {
  id: string;
  ownerUid: string;
  ownerName?: string;
  tournamentName: string;
  subTitle?: string;
  sport: string;
  category?: string;
  venue?: string;
  startDate?: string;
  startTime?: string;
  format: LiveTournamentFormat;
  eliminationType?: 'single' | 'double';
  leagueType?: 'single' | 'double';
  winPoints?: number;
  drawPoints?: number;
  lossPoints?: number;
  courtsCount: number;
  teamsList: string[];
  scorekeeperCount?: number;
  isPublicLive: boolean;
  status: LiveTournamentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface LiveTournamentMatch {
  id: string;
  tournamentId: string;
  matchNumber: number;
  matchCode: string;
  stage: string;
  roundIndex: number;
  roundNumber: number;
  matchIndexInRound: number;
  team1: string;
  team2: string;
  seed1?: number | null;
  seed2?: number | null;
  sourceMatchCode1?: string | null;
  sourceRole1?: 'winner' | 'loser' | null;
  sourceMatchCode2?: string | null;
  sourceRole2?: 'winner' | 'loser' | null;
  isThirdPlace?: boolean;
  date?: string;
  time?: string;
  timeMinutes?: number;
  court: string;
  score1: number | null;
  score2: number | null;
  winner: string | null;
  loser: string | null;
  status: LiveMatchStatus;
  updatedByUid?: string | null;
  updatedByName?: string | null;
  updatedAt: string;
}

export interface ResolvedLiveMatch extends LiveTournamentMatch {
  resolvedTeam1: string;
  resolvedTeam2: string;
  isTeam1Ready: boolean;
  isTeam2Ready: boolean;
}

export interface LiveStandingRow {
  pos: number;
  team: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
}

export interface TournamentScorekeeper {
  email: string;
  name?: string;
  assignedCourt: string;
  addedByUid: string;
  createdAt: string;
}

const SOURCE_SLOT_REGEX = /^(Winner|Loser)\s+(?:of\s+)?([A-Za-z0-9_-]+)$/i;

export const parseFeederSlot = (
  slotLabel: string
): { code: string | null; role: 'winner' | 'loser' | null } => {
  const clean = (slotLabel || '').trim();
  const match = SOURCE_SLOT_REGEX.exec(clean);
  if (!match) {
    return { code: null, role: null };
  }
  return {
    role: match[1].toLowerCase() === 'loser' ? 'loser' : 'winner',
    code: match[2].toUpperCase()
  };
};

export const stripSeedPrefix = (teamLabel: string): string => {
  return (teamLabel || '').replace(/^\[\d+\]\s*/, '').trim();
};

export const isPlaceholderTeamLabel = (label: string): boolean => {
  const clean = (label || '').trim();
  if (!clean) return true;
  if (SOURCE_SLOT_REGEX.test(clean)) return true;
  return /^(winner|loser)\s+/i.test(clean) || /^tbd$/i.test(clean);
};

/**
 * Resolves live Knockout match participants across rounds so completing earlier matches
 * automatically advances winners (and 3rd-place/losers-bracket losers) without multi-doc locking.
 */
export const resolveKnockoutLiveMatches = (matches: LiveTournamentMatch[]): ResolvedLiveMatch[] => {
  const ordered = [...matches].sort((a, b) => {
    if (a.roundIndex !== b.roundIndex) return a.roundIndex - b.roundIndex;
    if (Boolean(a.isThirdPlace) !== Boolean(b.isThirdPlace)) return a.isThirdPlace ? 1 : -1;
    return a.matchNumber - b.matchNumber;
  });

  const outcomeByCode = new Map<string, { winner: string | null; loser: string | null }>();

  const resolvedList: ResolvedLiveMatch[] = ordered.map((m) => {
    const parsed1 = parseFeederSlot(m.team1);
    const code1 = (m.sourceMatchCode1 || parsed1.code || '').toUpperCase();
    const role1 = m.sourceRole1 || parsed1.role;

    const parsed2 = parseFeederSlot(m.team2);
    const code2 = (m.sourceMatchCode2 || parsed2.code || '').toUpperCase();
    const role2 = m.sourceRole2 || parsed2.role;

    let resolvedTeam1 = m.team1;
    if (code1 && role1 && outcomeByCode.has(code1)) {
      const upstream = outcomeByCode.get(code1)!;
      const candidate = role1 === 'loser' ? upstream.loser : upstream.winner;
      if (candidate) {
        resolvedTeam1 = candidate;
      }
    }

    let resolvedTeam2 = m.team2;
    if (code2 && role2 && outcomeByCode.has(code2)) {
      const upstream = outcomeByCode.get(code2)!;
      const candidate = role2 === 'loser' ? upstream.loser : upstream.winner;
      if (candidate) {
        resolvedTeam2 = candidate;
      }
    }

    const ready1 = !isPlaceholderTeamLabel(resolvedTeam1);
    const ready2 = !isPlaceholderTeamLabel(resolvedTeam2);

    // Determine effective winner & loser for downstream resolution
    let effectiveWinner = m.winner ? stripSeedPrefix(m.winner) : null;
    let effectiveLoser = m.loser ? stripSeedPrefix(m.loser) : null;

    if (m.status === 'completed' && !effectiveWinner && m.score1 !== null && m.score2 !== null) {
      if (m.score1 > m.score2 && ready1) {
        effectiveWinner = stripSeedPrefix(resolvedTeam1);
        effectiveLoser = ready2 ? stripSeedPrefix(resolvedTeam2) : null;
      } else if (m.score2 > m.score1 && ready2) {
        effectiveWinner = stripSeedPrefix(resolvedTeam2);
        effectiveLoser = ready1 ? stripSeedPrefix(resolvedTeam1) : null;
      }
    } else if (m.status === 'completed' && effectiveWinner && !effectiveLoser && ready1 && ready2) {
      const clean1 = stripSeedPrefix(resolvedTeam1);
      const clean2 = stripSeedPrefix(resolvedTeam2);
      if (effectiveWinner === clean1) effectiveLoser = clean2;
      else if (effectiveWinner === clean2) effectiveLoser = clean1;
    }

    if (m.status === 'completed' && effectiveWinner) {
      outcomeByCode.set(m.matchCode.toUpperCase(), {
        winner: effectiveWinner,
        loser: effectiveLoser
      });
    }

    return {
      ...m,
      resolvedTeam1,
      resolvedTeam2,
      isTeam1Ready: ready1,
      isTeam2Ready: ready2
    };
  });

  return resolvedList;
};

/**
 * Computes Round Robin standings table directly from live matches.
 */
export const computeLiveRoundRobinStandings = (
  teamsList: string[],
  matches: LiveTournamentMatch[],
  winPoints = 3,
  drawPoints = 1,
  lossPoints = 0
): LiveStandingRow[] => {
  const tableMap: Record<string, LiveStandingRow> = {};

  teamsList.forEach((teamName, idx) => {
    const clean = stripSeedPrefix(teamName);
    if (!clean) return;
    tableMap[clean] = {
      pos: idx + 1,
      team: clean,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      pts: 0
    };
  });

  matches.forEach((m) => {
    if (m.status !== 'completed' || m.score1 === null || m.score2 === null) return;
    const s1 = Number(m.score1);
    const s2 = Number(m.score2);
    if (Number.isNaN(s1) || Number.isNaN(s2)) return;

    const name1 = stripSeedPrefix(m.team1);
    const name2 = stripSeedPrefix(m.team2);
    if (!tableMap[name1]) {
      tableMap[name1] = { pos: 0, team: name1, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, pts: 0 };
    }
    if (!tableMap[name2]) {
      tableMap[name2] = { pos: 0, team: name2, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, pts: 0 };
    }

    const r1 = tableMap[name1];
    const r2 = tableMap[name2];
    r1.played += 1;
    r2.played += 1;
    r1.gf += s1;
    r1.ga += s2;
    r2.gf += s2;
    r2.ga += s1;

    if (s1 > s2) {
      r1.won += 1;
      r2.lost += 1;
      r1.pts += winPoints;
      r2.pts += lossPoints;
    } else if (s2 > s1) {
      r2.won += 1;
      r1.lost += 1;
      r2.pts += winPoints;
      r1.pts += lossPoints;
    } else {
      r1.drawn += 1;
      r2.drawn += 1;
      r1.pts += drawPoints;
      r2.pts += drawPoints;
    }

    r1.gd = r1.gf - r1.ga;
    r2.gd = r2.gf - r2.ga;
  });

  return Object.values(tableMap)
    .sort(
      (a, b) =>
        b.pts - a.pts ||
        b.gd - a.gd ||
        b.gf - a.gf ||
        a.team.localeCompare(b.team, undefined, { numeric: true, sensitivity: 'base' })
    )
    .map((row, idx) => ({ ...row, pos: idx + 1 }));
};

/**
 * Finds the latest or next relevant match for a specific participating school/team.
 */
export const findTeamHighlightMatch = (
  resolvedMatches: ResolvedLiveMatch[],
  teamName: string
): ResolvedLiveMatch | null => {
  const target = stripSeedPrefix(teamName).toLowerCase();
  if (!target) return null;

  const teamMatches = resolvedMatches.filter(
    (m) =>
      stripSeedPrefix(m.resolvedTeam1).toLowerCase() === target ||
      stripSeedPrefix(m.resolvedTeam2).toLowerCase() === target
  );

  if (teamMatches.length === 0) return null;

  const liveMatch = teamMatches.find((m) => m.status === 'live');
  if (liveMatch) return liveMatch;

  const upcomingMatch = teamMatches.find((m) => m.status === 'upcoming');
  if (upcomingMatch) return upcomingMatch;

  return teamMatches[teamMatches.length - 1];
};

/**
 * Extracts clean ordered court list from live matches (plus numeric courtsCount fallback).
 */
export const extractAvailableCourts = (
  matches: LiveTournamentMatch[],
  courtsCount = 2
): string[] => {
  const seen = new Set<string>();
  matches.forEach((m) => {
    const c = (m.court || '').trim();
    if (c && c.toLowerCase() !== 'auto advance') {
      seen.add(c);
    }
  });
  if (seen.size === 0) {
    const count = Math.max(1, Math.min(16, courtsCount || 2));
    for (let i = 1; i <= count; i++) {
      seen.add(`Court ${i}`);
    }
  }
  return Array.from(seen).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
};
