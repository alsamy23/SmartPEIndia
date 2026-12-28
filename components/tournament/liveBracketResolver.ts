// Pure TypeScript resolver for Live Tournament Brackets, Advancement & Standings.
// Kept free of Firebase SDK imports so both browser UI and Node tests can reuse it cleanly.

export type LiveTournamentFormat = 'knockout' | 'roundrobin' | 'combination';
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
  combinationType?: 'league-knockout' | 'knockout-league';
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
  poolName?: string | null;
  roundIndex: number;
  roundNumber: number;
  matchIndexInRound: number;
  team1: string;
  team2: string;
  team1Id?: string;
  team2Id?: string;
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
  slot?: number;
  teamId?: string;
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
const POOL_SLOT_REGEX = /^(Winner|Runner-up)\s+(?:of\s+)?(Pool\s+[A-Z0-9]+)$/i;
const POOL_RANK_SLOT_REGEX = /^(?:(1st|2nd)\s+(?:of\s+)?(Pool\s+[A-Z0-9]+)(?:\s*\((?:Winner|Runner-up|1st|2nd)\))?|(Pool\s+[A-Z0-9]+)\s*[-–]?\s*#?(1|2)(?:st|nd)?(?:\s*\((?:Winner|Runner-up|1st|2nd)\))?)$/i;

export const parsePoolSlotLabel = (
  slotLabel: string
): { role: 'winner' | 'runner-up'; poolKey: string } | null => {
  const clean = (slotLabel || '').trim();
  const legacy = POOL_SLOT_REGEX.exec(clean);
  if (legacy) {
    return {
      role: legacy[1].toLowerCase() === 'runner-up' ? 'runner-up' : 'winner',
      poolKey: legacy[2].toLowerCase()
    };
  }
  const ranked = POOL_RANK_SLOT_REGEX.exec(clean);
  if (ranked) {
    const rankStr = (ranked[1] || ranked[4] || '').toLowerCase();
    const poolStr = (ranked[2] || ranked[3] || '').toLowerCase();
    if (poolStr) {
      return {
        role: rankStr === '2nd' || rankStr === '2' ? 'runner-up' : 'winner',
        poolKey: poolStr
      };
    }
  }
  return null;
};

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
  if (SOURCE_SLOT_REGEX.test(clean) || parsePoolSlotLabel(clean) !== null) return true;
  return /^(winner|loser|runner-up|1st|2nd)\s+/i.test(clean) || /^tbd$/i.test(clean);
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
 * Resolves Combination tournaments (Intra-pool League + Playoff Knockout bracket).
 * When all matches in a Pool are completed, the top 2 teams automatically advance into Quarter-Finals.
 */
export const resolveCombinationLiveMatches = (
  matches: LiveTournamentMatch[],
  winPoints = 3,
  drawPoints = 1,
  lossPoints = 0
): ResolvedLiveMatch[] => {
  const poolMatches = matches.filter((m) => Boolean(m.poolName && m.poolName.trim()));
  const playoffMatches = matches.filter((m) => !m.poolName || !m.poolName.trim());

  const poolGroups = new Map<string, LiveTournamentMatch[]>();
  poolMatches.forEach((m) => {
    const keyMatch = /Pool\s+[A-Z0-9]+/i.exec(m.poolName || '');
    const key = (keyMatch ? keyMatch[0] : (m.poolName || '')).toLowerCase();
    if (!key) return;
    const list = poolGroups.get(key) || [];
    list.push(m);
    poolGroups.set(key, list);
  });

  const poolQualifiers = new Map<string, { winner: string | null; runnerUp: string | null }>();
  poolGroups.forEach((groupMatches, poolKey) => {
    if (groupMatches.length === 0) return;
    const allCompleted = groupMatches.every((m) => m.status === 'completed');
    if (!allCompleted) return;
    const seenIds = new Set<string>();
    const poolTeams: string[] = [];
    const poolTeamIds: string[] = [];
    groupMatches.forEach((m) => {
      const pairs: Array<[string, string | undefined]> = [
        [stripSeedPrefix(m.team1), m.team1Id],
        [stripSeedPrefix(m.team2), m.team2Id]
      ];
      pairs.forEach(([name, id]) => {
        if (!name) return;
        const key = id || `name:${name.toLowerCase()}`;
        if (seenIds.has(key)) return;
        seenIds.add(key);
        poolTeams.push(name);
        poolTeamIds.push(id || key);
      });
    });
    const table = computeLiveRoundRobinStandings(poolTeams, groupMatches, winPoints, drawPoints, lossPoints, poolTeamIds);
    poolQualifiers.set(poolKey, {
      winner: table[0]?.team || null,
      runnerUp: table[1]?.team || null
    });
  });

  const substitutePoolSlot = (label: string): string => {
    const parsed = parsePoolSlotLabel(label);
    if (!parsed) return label;
    const qualifiers = poolQualifiers.get(parsed.poolKey);
    if (!qualifiers) return label;
    if (parsed.role === 'winner' && qualifiers.winner) return qualifiers.winner;
    if (parsed.role === 'runner-up' && qualifiers.runnerUp) return qualifiers.runnerUp;
    return label;
  };

  const hydratedPlayoffs = playoffMatches.map((m) => ({
    ...m,
    team1: substitutePoolSlot(m.team1),
    team2: substitutePoolSlot(m.team2)
  }));

  const resolvedPoolMatches: ResolvedLiveMatch[] = poolMatches
    .sort((a, b) => a.matchNumber - b.matchNumber)
    .map((m) => ({
      ...m,
      resolvedTeam1: m.team1,
      resolvedTeam2: m.team2,
      isTeam1Ready: !isPlaceholderTeamLabel(m.team1),
      isTeam2Ready: !isPlaceholderTeamLabel(m.team2)
    }));

  const resolvedPlayoffs = resolveKnockoutLiveMatches(hydratedPlayoffs);
  return [...resolvedPoolMatches, ...resolvedPlayoffs];
};

/**
 * Computes Round Robin standings table directly from live matches.
 */
export const computeLiveRoundRobinStandings = (
  teamsList: string[],
  matches: LiveTournamentMatch[],
  winPoints = 3,
  drawPoints = 1,
  lossPoints = 0,
  teamIds?: string[]
): LiveStandingRow[] => {
  // Identity by unique id/slot, never display name alone: duplicate names
  // remain separate rows when ids are supplied.
  const rows: LiveStandingRow[] = [];
  teamsList.forEach((teamName, idx) => {
    const clean = stripSeedPrefix(teamName);
    if (!clean) return;
    rows.push({
      pos: idx + 1,
      slot: idx + 1,
      teamId: teamIds?.[idx] || `team-${idx + 1}`,
      team: clean,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      pts: 0
    });
  });
  const byId = new Map(rows.map((r) => [r.teamId as string, r]));
  const findRow = (id: string | undefined, name: string, exclude?: LiveStandingRow) =>
    (id && byId.get(id)) || rows.find((r) => r.team === name && r !== exclude);

  const completed = matches.filter(
    (m) => m.status === 'completed' && m.score1 !== null && m.score2 !== null
  );
  completed.forEach((m) => {
    const s1 = Number(m.score1);
    const s2 = Number(m.score2);
    if (Number.isNaN(s1) || Number.isNaN(s2)) return;
    const r1 = findRow(m.team1Id, stripSeedPrefix(m.team1));
    const r2 = findRow(m.team2Id, stripSeedPrefix(m.team2), r1);
    if (!r1 || !r2) return;
    r1.played += 1;
    r2.played += 1;
    r1.gf += s1;
    r1.ga += s2;
    r2.gf += s2;
    r2.ga += s1;
    if (s1 > s2) {
      r1.won += 1;
      r1.pts += winPoints;
      r2.lost += 1;
      r2.pts += lossPoints;
    } else if (s2 > s1) {
      r2.won += 1;
      r2.pts += winPoints;
      r1.lost += 1;
      r1.pts += lossPoints;
    } else {
      r1.drawn += 1;
      r1.pts += drawPoints;
      r2.drawn += 1;
      r2.pts += drawPoints;
    }
    r1.gd = r1.gf - r1.ga;
    r2.gd = r2.gf - r2.ga;
  });

  const anyPlayed = rows.some((r) => r.played > 0);
  if (!anyPlayed) {
    return rows
      .sort((a, b) => (a.slot ?? a.pos) - (b.slot ?? b.pos))
      .map((row, idx) => ({ ...row, pos: idx + 1 }));
  }

  // Tie-break: Points -> Head-to-Head (mini-league among tied teams)
  // -> Goal Diff -> Goals Scored -> slot order.
  const byPoints = [...rows].sort(
    (a, b) => b.pts - a.pts || (a.slot ?? a.pos) - (b.slot ?? b.pos)
  );
  const result: LiveStandingRow[] = [];
  let i = 0;
  while (i < byPoints.length) {
    let j = i;
    while (j < byPoints.length && byPoints[j].pts === byPoints[i].pts) j++;
    const group = byPoints.slice(i, j);
    if (group.length > 1) {
      const ids = new Set(group.map((r) => r.teamId));
      const h2h = new Map<string, { pts: number; gd: number; gf: number }>();
      group.forEach((r) => h2h.set(r.teamId as string, { pts: 0, gd: 0, gf: 0 }));
      completed.forEach((m) => {
        const r1 = findRow(m.team1Id, stripSeedPrefix(m.team1));
        const r2 = findRow(m.team2Id, stripSeedPrefix(m.team2), r1);
        if (!r1 || !r2 || !ids.has(r1.teamId) || !ids.has(r2.teamId)) return;
        const s1 = Number(m.score1);
        const s2 = Number(m.score2);
        const a = h2h.get(r1.teamId as string)!;
        const b = h2h.get(r2.teamId as string)!;
        a.gf += s1; a.gd += s1 - s2;
        b.gf += s2; b.gd += s2 - s1;
        if (s1 > s2) { a.pts += winPoints; b.pts += lossPoints; }
        else if (s2 > s1) { b.pts += winPoints; a.pts += lossPoints; }
        else { a.pts += drawPoints; b.pts += drawPoints; }
      });
      group.sort((a, b) => {
        const ha = h2h.get(a.teamId as string)!;
        const hb = h2h.get(b.teamId as string)!;
        return (
          hb.pts - ha.pts ||
          hb.gd - ha.gd ||
          hb.gf - ha.gf ||
          b.gd - a.gd ||
          b.gf - a.gf ||
          (a.slot ?? a.pos) - (b.slot ?? b.pos)
        );
      });
    }
    result.push(...group);
    i = j;
  }
  return result.map((row, idx) => ({ ...row, pos: idx + 1 }));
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
