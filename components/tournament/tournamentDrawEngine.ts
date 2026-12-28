// Pure TypeScript Tournament Draw, Seeding, Pool & Schedule Engine
// Single source of truth for Vector PDF Generation, Paginated Print Preview, and UI Draws.

export type TournamentFormat = 'knockout' | 'roundrobin' | 'combination';
export type EliminationType = 'single' | 'double';
export type PaperSize = 'A4' | 'A3';
export type ExportViewMode =
  | 'full-bracket'
  | 'round-robin-pools'
  | 'team-view'
  | 'master-schedule'
  | 'complete-pack';

export interface UnifiedMatch {
  id: number;
  matchCode: string; // e.g. M1, M2, WB-M1, LB-M1, GF, P-A1
  stage: string; // e.g. 'Round of 16', 'Quarterfinals', 'Pool A', 'Losers R1'
  roundIndex: number;
  matchIndexInRound: number;
  team1: string;
  team2: string;
  team1Id?: string;
  team2Id?: string;
  isConditional?: boolean;
  seed1?: number | null;
  seed2?: number | null;
  isBye?: boolean;
  isTeam1Bye?: boolean;
  isTeam2Bye?: boolean;
  advancesTeam?: string;
  advancesSeed?: number | null;
  date: string;
  time: string;
  timeMinutes: number;
  court: string;
  score1?: number | string | null;
  score2?: number | string | null;
  completed?: boolean;
  poolName?: string;
  roundNumber?: number;
  slot1?: number;
  slot2?: number;
  customLabel?: string;
}

export interface KnockoutSlotNode {
  slotIndex: number; // 0 .. P-1
  seed: number; // 1 .. P
  teamName: string;
  isBye: boolean;
}

export interface KnockoutRoundData {
  roundIndex: number;
  roundName: string;
  shortName: string;
  matches: UnifiedMatch[];
}

export interface KnockoutDrawTree {
  N: number;
  P: number;
  byesCount: number;
  totalRounds: number;
  slots: KnockoutSlotNode[];
  rounds: KnockoutRoundData[];
  thirdPlaceMatch: UnifiedMatch | null;
  losersRounds: KnockoutRoundData[];
  grandFinalMatch: UnifiedMatch | null;
  grandFinalResetMatch: UnifiedMatch | null;
  allPlayableMatches: UnifiedMatch[];
}

export interface PoolStandingRow {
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

export interface PoolData {
  poolName: string;
  teams: string[];
  slotTeams?: Array<{ slot: number; team: string }>;
  standings: PoolStandingRow[];
  matches: UnifiedMatch[];
  crossTable: Record<string, Record<string, string>>;
}

export interface TeamScheduleEntry {
  matchCode: string;
  stage: string;
  opponent: string;
  court: string;
  date: string;
  time: string;
  timeMinutes: number;
  scoreDisplay: string;
}

export interface TeamScheduleGroup {
  teamId?: string;
  teamName: string;
  seedOrPool: string;
  matches: TeamScheduleEntry[];
}

export type CombinationPoolSelection = 'auto' | 1 | 2 | 3 | 4 | 8;

export interface MatchManualOverride {
  matchCode?: string;
  stage?: string;
  roundNumber?: number;
  team1?: string;
  team2?: string;
  slot1?: number;
  slot2?: number;
  date?: string;
  time?: string;
  court?: string;
  score1?: number | null;
  score2?: number | null;
  completed?: boolean;
}

export interface TournamentPdfConfig {
  organizationName: string;
  tournamentName: string;
  subTitle?: string;
  sport: string;
  category: string;
  venue: string;
  startDate: string;
  startTime: string;
  format: TournamentFormat;
  eliminationType?: EliminationType;
  poolCount?: CombinationPoolSelection;
  paperSize: PaperSize;
  viewMode: ExportViewMode;
  teamsList: string[];
  courtsCount?: number;
  courtPrefix?: string;
  courtNames?: string[];
  matchDurationMins?: number;
  restGapMins?: number;
  thirdPlaceEnabled?: boolean;
  winPoints?: number;
  drawPoints?: number;
  lossPoints?: number;
  tieBreakerRule?: string;
  directorName?: string;
  chiefRefereeName?: string;
  slotRosters?: Record<string, string[]>;
  matchOverrides?: Record<string, MatchManualOverride>;
  // Optional pre-existing matches/scores from interactive Round Robin / Combination / Knockout states
  existingMatches?: Array<{
    id?: number | string;
    name?: string;
    roundName?: string;
    roundNumber?: number;
    poolName?: string;
    team1: string;
    team2: string;
    date?: string;
    time?: string;
    court?: string;
    score1?: number | null;
    score2?: number | null;
    completed?: boolean;
  }>;
  existingStandings?: Array<{
    team: string;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    gf: number;
    ga: number;
    gd: number;
    pts: number;
  }>;
  leagueType?: 'single' | 'double';
  matchTimeOverrides?: Record<string, { time?: string; date?: string; court?: string }>;
}

export const truncateText = (text: string, maxChars = 24): string => {
  const clean = (text || '').trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, Math.max(1, maxChars - 3)).trimEnd()}...`;
};

export const formatDisplayDate = (dateStr?: string): string => {
  if (!dateStr) return new Date().toLocaleDateString('en-GB');
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  return dateStr;
};

export const parseTimeToMinutes = (timeStr?: string): number => {
  if (!timeStr) return 8 * 60;
  const clean = timeStr.trim().toUpperCase();
  const ampmMatch = /^(\d{1,2})[:.](\d{2})\s*(AM|PM)?$/.exec(clean);
  if (ampmMatch) {
    let h = parseInt(ampmMatch[1], 10);
    const m = parseInt(ampmMatch[2], 10);
    const suffix = ampmMatch[3];
    if (suffix === 'PM' && h < 12) h += 12;
    if (suffix === 'AM' && h === 12) h = 0;
    return h * 60 + m;
  }
  return 8 * 60;
};

export const formatMinutesToTime = (totalMins: number): string => {
  const normalized = ((totalMins % (24 * 60)) + 24 * 60) % (24 * 60);
  const h24 = Math.floor(normalized / 60);
  const m = normalized % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
};

export const getCourtLabel = (
  matchIndexZeroBased: number,
  courtsCount = 2,
  prefix = 'Field',
  courtNames?: string[]
): string => {
  const safeCourts = Math.max(1, Math.min(16, courtsCount || 2));
  const slotIdx = matchIndexZeroBased % safeCourts;
  const custom = courtNames?.[slotIdx]?.trim();
  if (custom) return custom;
  return `${prefix} ${slotIdx + 1}`;
};

export const inferCourtPrefix = (sport: string): string => {
  const s = (sport || '').toLowerCase();
  if (
    s.includes('badminton') ||
    s.includes('basketball') ||
    s.includes('volleyball') ||
    s.includes('tennis') ||
    s.includes('kabaddi') ||
    s.includes('kho') ||
    s.includes('handball') ||
    s.includes('throwball')
  ) {
    return 'Court';
  }
  if (s.includes('table tennis')) return 'Table';
  if (s.includes('cricket') || s.includes('football') || s.includes('hockey')) return 'Pitch';
  return 'Field';
};

export const MAX_TOURNAMENT_TEAMS = 64;
export const MIN_TOURNAMENT_TEAMS = 2;

export interface TournamentTeamValidation {
  valid: boolean;
  errors: string[];
  warnings: string[];
  duplicateNames: string[];
}

/** Honest team-list validation: never fabricate, truncate, or silently drop teams. */
export const validateTournamentTeams = (
  teamsList: string[] | undefined | null
): TournamentTeamValidation => {
  const list = Array.isArray(teamsList) ? teamsList : [];
  const errors: string[] = [];
  const warnings: string[] = [];
  if (list.length < MIN_TOURNAMENT_TEAMS) {
    errors.push(`Add at least ${MIN_TOURNAMENT_TEAMS} teams to generate fixtures (currently ${list.length}).`);
  }
  if (list.length > MAX_TOURNAMENT_TEAMS) {
    errors.push(
      `Maximum ${MAX_TOURNAMENT_TEAMS} teams supported (currently ${list.length}). ` +
        `Please remove ${list.length - MAX_TOURNAMENT_TEAMS} team(s) or split into separate tournaments — extra teams are never silently dropped.`
    );
  }
  const blankSlots = list
    .map((t, i) => (!t || !String(t).trim() ? i + 1 : null))
    .filter((x): x is number => x !== null);
  if (blankSlots.length > 0) {
    errors.push(`Team name is blank for slot(s) ${blankSlots.join(', ')}. Please fill every team name.`);
  }
  const seen = new Map<string, number>();
  const duplicateNames: string[] = [];
  list.forEach((t) => {
    const key = String(t || '').trim().toLowerCase();
    if (!key) return;
    const count = (seen.get(key) || 0) + 1;
    seen.set(key, count);
    if (count === 2) duplicateNames.push(String(t).trim());
  });
  if (duplicateNames.length > 0) {
    warnings.push(
      `Duplicate team name(s): ${duplicateNames.join(', ')}. They are kept as separate teams — ` +
        'consider adding a suffix (e.g. "Alpha A" / "Alpha B") so players and parents can tell them apart.'
    );
  }
  return { valid: errors.length === 0, errors, warnings, duplicateNames };
};

export const assertValidTournamentTeams = (teamsList: string[] | undefined | null): string[] => {
  const validation = validateTournamentTeams(teamsList);
  if (!validation.valid) {
    throw new Error(validation.errors.join(' '));
  }
  return (teamsList as string[]).map((t) => String(t).trim());
};

export interface StandingSortRow {
  pts: number;
  gd: number;
  gf: number;
  slot?: number;
  pos: number;
}

export interface StandingSortMatch {
  team1Id?: string;
  team2Id?: string;
  score1?: number | string | null;
  score2?: number | string | null;
  completed?: boolean;
}

/**
 * Advertised tie-break order: 1. Points  2. Head-to-Head (mini-league among
 * teams tied on points: H2H points, H2H goal diff, H2H goals scored)
 * 3. Overall Goal/Point Diff  4. Goals Scored. Final fallback: slot order.
 */
export const sortStandingsWithHeadToHead = <T extends StandingSortRow>(
  rows: T[],
  matches: StandingSortMatch[],
  rowId: (row: T) => string,
  winPoints = 3,
  drawPoints = 1,
  lossPoints = 0
): T[] => {
  const anyPlayed = rows.some((r) => (r as { played?: number }).played);
  if (!anyPlayed) {
    return [...rows].sort((a, b) => (a.slot ?? a.pos) - (b.slot ?? b.pos));
  }
  const byPoints = [...rows].sort(
    (a, b) => b.pts - a.pts || (a.slot ?? a.pos) - (b.slot ?? b.pos)
  );
  const result: T[] = [];
  let i = 0;
  while (i < byPoints.length) {
    let j = i;
    while (j < byPoints.length && byPoints[j].pts === byPoints[i].pts) j++;
    const group = byPoints.slice(i, j);
    if (group.length > 1) {
      const ids = new Set(group.map(rowId));
      const h2h = new Map<string, { pts: number; gd: number; gf: number }>();
      group.forEach((r) => h2h.set(rowId(r), { pts: 0, gd: 0, gf: 0 }));
      matches.forEach((m) => {
        if (!m.completed || m.score1 == null || m.score2 == null) return;
        if (!m.team1Id || !m.team2Id || !ids.has(m.team1Id) || !ids.has(m.team2Id)) return;
        const s1 = Number(m.score1);
        const s2 = Number(m.score2);
        if (Number.isNaN(s1) || Number.isNaN(s2)) return;
        const a = h2h.get(m.team1Id)!;
        const b = h2h.get(m.team2Id)!;
        a.gf += s1; a.gd += s1 - s2;
        b.gf += s2; b.gd += s2 - s1;
        if (s1 > s2) { a.pts += winPoints; b.pts += lossPoints; }
        else if (s2 > s1) { b.pts += winPoints; a.pts += lossPoints; }
        else { a.pts += drawPoints; b.pts += drawPoints; }
      });
      group.sort((a, b) => {
        const ha = h2h.get(rowId(a))!;
        const hb = h2h.get(rowId(b))!;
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
  return result;
};

/**
 * Generates canonical tournament bracket seed placement order for a power-of-2 draw P.
 * Guarantees:
 * - Seed 1 is at the very top of Upper Half (slot 0), Seed 2 at very bottom of Lower Half (slot P-1)
 * - Top half and bottom half stay completely balanced
 * - Slots > N (Byes) always pair against top seeds and NEVER Bye-vs-Bye!
 */
export const generateCanonicalSeedOrder = (P: number): number[] => {
  let order = [1, 2];
  let currentSize = 2;
  while (currentSize < P) {
    currentSize *= 2;
    const next: number[] = [];
    const sum = currentSize + 1;
    for (let i = 0; i < order.length; i++) {
      const seed = order[i];
      if (i % 2 === 0) {
        next.push(seed, sum - seed);
      } else {
        next.push(sum - seed, seed);
      }
    }
    order = next;
  }
  return order;
};

export const getRoundTitle = (roundIdx: number, totalRounds: number): { full: string; short: string } => {
  const roundsFromEnd = totalRounds - 1 - roundIdx;
  if (roundsFromEnd === 0) return { full: 'Grand Final', short: 'FINAL' };
  if (roundsFromEnd === 1) return { full: 'Semifinals', short: 'SF' };
  if (roundsFromEnd === 2) return { full: 'Quarterfinals', short: 'QF' };
  if (roundsFromEnd === 3) return { full: 'Round of 16', short: 'R16' };
  if (roundsFromEnd === 4) return { full: 'Round of 32', short: 'R32' };
  if (roundsFromEnd === 5) return { full: 'Round of 64', short: 'R64' };
  return { full: `Round ${roundIdx + 1}`, short: `R${roundIdx + 1}` };
};

/**
 * Pure Seeded Knockout Bracket Builder (Supports 2..64 Teams, Single or Double Elimination)
 */
export const buildSeededKnockoutDraw = (config: TournamentPdfConfig): KnockoutDrawTree => {
  const cleanTeams = assertValidTournamentTeams(config.teamsList);

  const N = cleanTeams.length;
  const P = Math.max(2, Math.pow(2, Math.ceil(Math.log2(N))));
  const totalRounds = Math.log2(P);
  const byesCount = P - N;

  const courtsCount = Math.max(1, config.courtsCount || (N > 16 ? 4 : 2));
  const courtPrefix = config.courtPrefix || inferCourtPrefix(config.sport);
  const matchStep = Math.max(10, (config.matchDurationMins || 35) + (config.restGapMins || 10));
  const baseStartMins = parseTimeToMinutes(config.startTime || '08:30');
  const displayDate = formatDisplayDate(config.startDate);

  const seedOrder = generateCanonicalSeedOrder(P);
  const slots: KnockoutSlotNode[] = seedOrder.map((seed, slotIndex) => {
    const isBye = seed > N;
    return {
      slotIndex,
      seed,
      teamName: isBye ? 'BYE' : (cleanTeams[seed - 1] || `Team ${seed}`),
      isBye
    };
  });

  const rounds: KnockoutRoundData[] = [];
  const allPlayableMatches: UnifiedMatch[] = [];
  let matchCounter = 1;
  let scheduleSlotIdx = 0;

  // Compute time slot allowing simultaneous games across courts
  const nextScheduleMeta = (roundWaveOffsetMins: number) => {
    const wave = Math.floor(scheduleSlotIdx / courtsCount);
    const court = getCourtLabel(scheduleSlotIdx, courtsCount, courtPrefix);
    const timeMins = baseStartMins + roundWaveOffsetMins + wave * matchStep;
    scheduleSlotIdx++;
    return {
      court,
      timeMins,
      time: formatMinutesToTime(timeMins)
    };
  };

  // Track output label & seed from each match in previous round
  interface FeederRef {
    label: string;
    seed: number | null;
    sourceMatchCode: string | null;
    // Internal bye sentinel: a real team literally named "BYE" has isBye=false
    // and a teamId, so it can never be mistaken for an empty slot.
    isBye: boolean;
    teamId: string | null;
  }

  let currentFeeders: FeederRef[] = slots.map((s) => ({
    label: s.isBye ? 'BYE' : s.teamName,
    seed: s.isBye ? null : s.seed,
    sourceMatchCode: null,
    isBye: s.isBye,
    teamId: s.isBye ? null : `seed-${s.seed}`
  }));

  let cumulativeWaveMins = 0;

  for (let r = 0; r < totalRounds; r++) {
    const { full: roundName, short: shortName } = getRoundTitle(r, totalRounds);
    const matchesInRound = currentFeeders.length / 2;
    const roundMatches: UnifiedMatch[] = [];
    const nextFeeders: FeederRef[] = [];

    // Reset schedule wave per round so each round advances cleanly after previous round finishes
    const matchesPerWave = Math.ceil(matchesInRound / courtsCount);
    const roundScheduleStartIdx = scheduleSlotIdx;
    let roundPlayableCounter = 0;

    for (let m = 0; m < matchesInRound; m++) {
      const f1 = currentFeeders[m * 2];
      const f2 = currentFeeders[m * 2 + 1];
      const isTeam1Bye = f1.isBye;
      const isTeam2Bye = f2.isBye;
      const isByeMatch = isTeam1Bye || isTeam2Bye;

      if (isByeMatch) {
        const advancing = isTeam1Bye ? f2 : f1;
        const byeMatch: UnifiedMatch = {
          id: -1000 - (r * 100 + m),
          matchCode: 'BYE',
          stage: roundName,
          roundIndex: r,
          matchIndexInRound: m,
          team1: f1.label,
          team2: f2.label,
          seed1: f1.seed,
          seed2: f2.seed,
          isBye: true,
          isTeam1Bye,
          isTeam2Bye,
          advancesTeam: advancing.label,
          advancesSeed: advancing.seed,
          team1Id: f1.teamId || undefined,
          team2Id: f2.teamId || undefined,
          date: displayDate,
          time: 'BYE',
          timeMinutes: baseStartMins + cumulativeWaveMins,
          court: 'Auto Advance'
        };
        roundMatches.push(byeMatch);
        nextFeeders.push({
          label: advancing.label,
          seed: advancing.seed,
          sourceMatchCode: null,
          isBye: advancing.isBye,
          teamId: advancing.teamId
        });
      } else {
        const mNum = matchCounter++;
        const code = `M${mNum}`;
        const wave = Math.floor(roundPlayableCounter / courtsCount);
        const court = getCourtLabel(roundPlayableCounter, courtsCount, courtPrefix, config.courtNames);
        const timeMins = baseStartMins + cumulativeWaveMins + wave * matchStep;
        roundPlayableCounter++;

        const override = config.matchTimeOverrides?.[code];
        const matchTimeStr = override?.time || formatMinutesToTime(timeMins);
        const match: UnifiedMatch = {
          id: mNum,
          matchCode: code,
          stage: roundName,
          roundIndex: r,
          matchIndexInRound: m,
          team1: f1.label,
          team2: f2.label,
          team1Id: f1.teamId || undefined,
          team2Id: f2.teamId || undefined,
          seed1: f1.seed,
          seed2: f2.seed,
          isBye: false,
          date: override?.date ? formatDisplayDate(override.date) : displayDate,
          time: matchTimeStr,
          timeMinutes: override?.time ? parseTimeToMinutes(override.time) : timeMins,
          court: override?.court || court
        };
        roundMatches.push(match);
        allPlayableMatches.push(match);
        nextFeeders.push({
          label: `Winner ${code}`,
          seed: null,
          sourceMatchCode: code,
          isBye: false,
          teamId: null
        });
      }
    }

    const wavesUsed = Math.max(1, Math.ceil(Math.max(1, roundPlayableCounter) / courtsCount));
    if (roundPlayableCounter > 0) {
      cumulativeWaveMins += wavesUsed * matchStep;
    }
    void roundScheduleStartIdx;
    void nextScheduleMeta;
    void matchesPerWave;

    rounds.push({
      roundIndex: r,
      roundName,
      shortName,
      matches: roundMatches
    });
    currentFeeders = nextFeeders;
  }

  // Optional 3rd Place Playoff (from Semifinals losers)
  let thirdPlaceMatch: UnifiedMatch | null = null;
  const sfRound = rounds.length >= 2 ? rounds[rounds.length - 2] : null;
  if (
    config.thirdPlaceEnabled !== false &&
    sfRound &&
    sfRound.matches.length === 2 &&
    !sfRound.matches[0].isBye &&
    !sfRound.matches[1].isBye &&
    config.eliminationType !== 'double'
  ) {
    const sf1 = sfRound.matches[0];
    const sf2 = sfRound.matches[1];
    const mNum = matchCounter++;
    const finalMatch = rounds[rounds.length - 1]?.matches[0];
    // 3rd-place starts only after BOTH semifinals finish; the Final is then
    // shifted one slot later so it never clashes with the 3rd-place match.
    const sfEndMins = Math.max(sf1.timeMinutes, sf2.timeMinutes) + matchStep;
    const tpTimeMins = Math.max(sfEndMins, finalMatch?.timeMinutes || sfEndMins);
    if (finalMatch && !config.matchTimeOverrides?.[finalMatch.matchCode]?.time) {
      finalMatch.timeMinutes = tpTimeMins + matchStep;
      finalMatch.time = formatMinutesToTime(finalMatch.timeMinutes);
    }
    thirdPlaceMatch = {
      id: mNum,
      matchCode: `M${mNum}`,
      stage: '3rd Place Playoff',
      roundIndex: rounds.length - 1,
      matchIndexInRound: 1,
      team1: `Loser ${sf1.matchCode}`,
      team2: `Loser ${sf2.matchCode}`,
      seed1: null,
      seed2: null,
      isBye: false,
      date: displayDate,
      time: formatMinutesToTime(tpTimeMins),
      timeMinutes: tpTimeMins,
      court: getCourtLabel(1, courtsCount, courtPrefix, config.courtNames)
    };
    allPlayableMatches.push(thirdPlaceMatch);
  }

  // Optional Double Elimination (Losers Bracket + Grand Final)
  const losersRounds: KnockoutRoundData[] = [];
  let grandFinalMatch: UnifiedMatch | null = null;
  let grandFinalResetMatch: UnifiedMatch | null = null;

  if (config.eliminationType === 'double' && rounds.length >= 2) {
    // Build canonical Losers Bracket structure dropping from Winners Bracket
    let lbWaveMins = matchStep;
    let lbRoundCounter = 1;
    let currentLbFeeders: FeederRef[] = [];

    // Collect playable matches from WB R1 as initial losers
    const wbR1Playable = rounds[0].matches.filter((m) => !m.isBye);
    for (let i = 0; i < wbR1Playable.length; i++) {
      currentLbFeeders.push({
        label: `Loser ${wbR1Playable[i].matchCode}`,
        seed: null,
        sourceMatchCode: wbR1Playable[i].matchCode,
        isBye: false,
        teamId: null
      });
    }

    // Pair WB R1 losers, then interleave subsequent WB round losers
    for (let r = 1; r < rounds.length; r++) {
      // If >= 2 feeders in LB, run an internal LB elimination round first (when needed to balance)
      if (currentLbFeeders.length >= 2) {
        const lbMatchesA: UnifiedMatch[] = [];
        const nextLbA: FeederRef[] = [];
        let playableCount = 0;
        for (let i = 0; i < currentLbFeeders.length; i += 2) {
          if (i + 1 >= currentLbFeeders.length) {
            nextLbA.push(currentLbFeeders[i]);
            continue;
          }
          const mNum = matchCounter++;
          const code = `L${mNum}`;
          const tMins = baseStartMins + lbWaveMins + Math.floor(playableCount / courtsCount) * matchStep;
          const m: UnifiedMatch = {
            id: mNum,
            matchCode: code,
            stage: `Losers Round ${lbRoundCounter}`,
            roundIndex: lbRoundCounter - 1,
            matchIndexInRound: playableCount,
            team1: currentLbFeeders[i].label,
            team2: currentLbFeeders[i + 1].label,
            isBye: false,
            date: displayDate,
            time: formatMinutesToTime(tMins),
            timeMinutes: tMins,
            court: getCourtLabel(playableCount, courtsCount, courtPrefix)
          };
          playableCount++;
          lbMatchesA.push(m);
          allPlayableMatches.push(m);
          nextLbA.push({ label: `Winner ${code}`, seed: null, sourceMatchCode: code, isBye: false, teamId: null });
        }
        if (lbMatchesA.length > 0) {
          losersRounds.push({
            roundIndex: losersRounds.length,
            roundName: `Losers Round ${lbRoundCounter}`,
            shortName: `LR${lbRoundCounter}`,
            matches: lbMatchesA
          });
          lbRoundCounter++;
          lbWaveMins += Math.ceil(playableCount / courtsCount) * matchStep;
        }
        currentLbFeeders = nextLbA;
      }

      // Drop losers from WB round `r`
      const wbDropMatches = rounds[r].matches.filter((m) => !m.isBye);
      if (wbDropMatches.length > 0) {
        const dropFeeders: FeederRef[] = wbDropMatches.map((m) => ({
          label: `Loser ${m.matchCode}`,
          seed: null,
          sourceMatchCode: m.matchCode,
          isBye: false,
          teamId: null
        }));

        // Pair each LB survivor with a WB drop-down (reverse order to avoid immediate rematches)
        const combinedCount = Math.min(currentLbFeeders.length, dropFeeders.length);
        const lbMatchesB: UnifiedMatch[] = [];
        const nextLbB: FeederRef[] = [];
        let playableCount = 0;

        for (let i = 0; i < combinedCount; i++) {
          const dropIdx = combinedCount - 1 - i;
          const mNum = matchCounter++;
          const code = `L${mNum}`;
          const tMins = baseStartMins + lbWaveMins + Math.floor(playableCount / courtsCount) * matchStep;
          const m: UnifiedMatch = {
            id: mNum,
            matchCode: code,
            stage: `Losers Round ${lbRoundCounter}`,
            roundIndex: lbRoundCounter - 1,
            matchIndexInRound: playableCount,
            team1: currentLbFeeders[i].label,
            team2: dropFeeders[dropIdx].label,
            isBye: false,
            date: displayDate,
            time: formatMinutesToTime(tMins),
            timeMinutes: tMins,
            court: getCourtLabel(playableCount, courtsCount, courtPrefix)
          };
          playableCount++;
          lbMatchesB.push(m);
          allPlayableMatches.push(m);
          nextLbB.push({ label: `Winner ${code}`, seed: null, sourceMatchCode: code, isBye: false, teamId: null });
        }

        // Any unpaired survivors or drops carry forward
        for (let i = combinedCount; i < currentLbFeeders.length; i++) nextLbB.push(currentLbFeeders[i]);
        for (let i = combinedCount; i < dropFeeders.length; i++) nextLbB.push(dropFeeders[i]);

        if (lbMatchesB.length > 0) {
          losersRounds.push({
            roundIndex: losersRounds.length,
            roundName: `Losers Round ${lbRoundCounter}`,
            shortName: `LR${lbRoundCounter}`,
            matches: lbMatchesB
          });
          lbRoundCounter++;
          lbWaveMins += Math.ceil(playableCount / courtsCount) * matchStep;
        }
        currentLbFeeders = nextLbB;
      }
    }

    // Reduce remaining LB feeders down to 1 Losers Finalist
    while (currentLbFeeders.length >= 2) {
      const lbFinalMatches: UnifiedMatch[] = [];
      const nextLbF: FeederRef[] = [];
      let playableCount = 0;
      for (let i = 0; i < currentLbFeeders.length; i += 2) {
        if (i + 1 >= currentLbFeeders.length) {
          nextLbF.push(currentLbFeeders[i]);
          continue;
        }
        const mNum = matchCounter++;
        const code = `L${mNum}`;
        const tMins = baseStartMins + lbWaveMins + Math.floor(playableCount / courtsCount) * matchStep;
        const stageName = currentLbFeeders.length === 2 ? 'Losers Final' : `Losers Round ${lbRoundCounter}`;
        const m: UnifiedMatch = {
          id: mNum,
          matchCode: code,
          stage: stageName,
          roundIndex: lbRoundCounter - 1,
          matchIndexInRound: playableCount,
          team1: currentLbFeeders[i].label,
          team2: currentLbFeeders[i + 1].label,
          isBye: false,
          date: displayDate,
          time: formatMinutesToTime(tMins),
          timeMinutes: tMins,
          court: getCourtLabel(playableCount, courtsCount, courtPrefix)
        };
        playableCount++;
        lbFinalMatches.push(m);
        allPlayableMatches.push(m);
        nextLbF.push({ label: `Winner ${code}`, seed: null, sourceMatchCode: code, isBye: false, teamId: null });
      }
      losersRounds.push({
        roundIndex: losersRounds.length,
        roundName: currentLbFeeders.length === 2 ? 'Losers Final' : `Losers Round ${lbRoundCounter}`,
        shortName: currentLbFeeders.length === 2 ? 'L-FINAL' : `LR${lbRoundCounter}`,
        matches: lbFinalMatches
      });
      lbRoundCounter++;
      lbWaveMins += matchStep;
      currentLbFeeders = nextLbF;
    }

    // Grand Final
    const wbFinalCode = rounds[rounds.length - 1]?.matches[0]?.matchCode || 'WB-Final';
    const lbWinnerLabel = currentLbFeeders[0]?.label || 'Winner Losers Bracket';
    const gfNum = matchCounter++;
    const gfMins = Math.max(baseStartMins + cumulativeWaveMins, baseStartMins + lbWaveMins);
    grandFinalMatch = {
      id: gfNum,
      matchCode: `GF`,
      stage: 'Grand Final',
      roundIndex: losersRounds.length,
      matchIndexInRound: 0,
      team1: `Winner ${wbFinalCode}`,
      team2: lbWinnerLabel,
      isBye: false,
      date: displayDate,
      time: formatMinutesToTime(gfMins),
      timeMinutes: gfMins,
      court: `${courtPrefix} 1 (Center)`
    };
    allPlayableMatches.push(grandFinalMatch);

    // Bracket reset: if the Losers Bracket champion wins the Grand Final,
    // both finalists then have one loss, so a deciding reset match is played.
    const resetNum = matchCounter++;
    grandFinalResetMatch = {
      id: resetNum,
      matchCode: 'GF-RESET',
      stage: 'Grand Final Reset (only if Losers Bracket champion wins Grand Final)',
      roundIndex: losersRounds.length,
      matchIndexInRound: 1,
      team1: `Winner ${wbFinalCode}`,
      team2: lbWinnerLabel,
      isBye: false,
      isConditional: true,
      date: displayDate,
      time: formatMinutesToTime(gfMins + matchStep),
      timeMinutes: gfMins + matchStep,
      court: `${courtPrefix} 1 (Center)`
    };
    allPlayableMatches.push(grandFinalResetMatch);
  }

  return {
    N,
    P,
    byesCount,
    totalRounds,
    slots,
    rounds,
    thirdPlaceMatch,
    losersRounds,
    grandFinalMatch,
    grandFinalResetMatch,
    allPlayableMatches
  };
};

/**
 * Expert recommendation for number of Pools/Groups in League-cum-Knockout based on team count:
 * - < 4 teams: 1 Group (Single League -> Top 2 Final)
 * - 4–11 teams (e.g. 8 or 10 teams): 2 Groups (Pool A & B -> Top 2 each -> Semi-Finals -> Final)
 * - 12–23 teams (e.g. 12, 16 teams): 4 Groups (Pools A–D -> Top 2 each -> Quarter-Finals -> SF -> Final)
 * - 24+ teams: 8 Groups (Pools A–H -> Top 2 each -> Round of 16 -> QF -> SF -> Final)
 */
export const getRecommendedCombinationPoolCount = (teamCount: number): 1 | 2 | 3 | 4 | 8 => {
  const n = Math.max(2, teamCount);
  if (n < 4) return 1;
  if (n <= 11) return 2;
  if (n <= 23) return 4;
  return 8;
};

export const resolveCombinationPoolCount = (
  teamCount: number,
  requested?: CombinationPoolSelection
): 1 | 2 | 3 | 4 | 8 => {
  const n = Math.max(2, teamCount);
  const maxValidPools = Math.max(1, Math.floor(n / 2));
  const supported: Array<1 | 2 | 3 | 4 | 8> = [8, 4, 3, 2, 1];
  const snapSupported = (target: number): 1 | 2 | 3 | 4 | 8 => {
    const capped = Math.min(maxValidPools, target);
    return supported.find((s) => s <= capped) ?? 1;
  };

  if (!requested || requested === 'auto') {
    return snapSupported(getRecommendedCombinationPoolCount(n));
  }
  const numeric = Number(requested);
  if (!Number.isFinite(numeric) || numeric < 1) {
    return snapSupported(getRecommendedCombinationPoolCount(n));
  }
  return snapSupported(Math.floor(numeric));
};

export const distributeTeamsIntoPools = (
  teamsList: string[],
  numPools: number
): Array<{ name: string; shortName: string; teams: string[] }> => {
  const safePools = Math.max(1, Math.min(8, numPools));
  const buckets: string[][] = Array.from({ length: safePools }, () => []);
  teamsList.forEach((team, idx) => {
    const row = Math.floor(idx / safePools);
    const col = row % 2 === 0 ? idx % safePools : safePools - 1 - (idx % safePools);
    buckets[col].push(team);
  });
  const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  return buckets
    .map((teams, idx) => ({
      name: safePools === 1 ? 'Pool A (Single Group)' : `Pool ${letters[idx]} (Zone ${idx + 1})`,
      shortName: `Pool ${letters[idx]}`,
      teams
    }))
    .filter((p) => p.teams.length > 0);
};

export const buildSlotRostersFromTeams = (
  teamsList: string[],
  numPools: number
): Record<string, string[]> => {
  const distributed = distributeTeamsIntoPools(teamsList, numPools);
  const rosters: Record<string, string[]> = {};
  distributed.forEach((p) => {
    rosters[p.shortName] = [...p.teams];
  });
  return rosters;
};

/**
 * Builds Stage 2 Playoff KnockoutDrawTree matching exact pool count (1, 2, 3, 4, or 8 pools)
 * while strictly avoiding same-pool rematches prior to the Championship Final.
 */
export const buildCombinationStage2Tree = (
  poolCount: number,
  config: TournamentPdfConfig,
  startTimeMins: number
): KnockoutDrawTree => {
  const courtsCount = Math.max(1, config.courtsCount || 2);
  const courtPrefix = config.courtPrefix || inferCourtPrefix(config.sport);
  const matchStep = Math.max(10, (config.matchDurationMins || 35) + (config.restGapMins || 10));
  const displayDate = formatDisplayDate(config.startDate);

  const rounds: KnockoutRoundData[] = [];
  const allPlayableMatches: UnifiedMatch[] = [];
  const slots: KnockoutSlotNode[] = [];

  const createMatch = (
    idNum: number,
    code: string,
    stage: string,
    roundIndex: number,
    matchIndexInRound: number,
    team1: string,
    team2: string,
    timeOffsetMins: number,
    courtIdx: number
  ): UnifiedMatch => {
    const manual = config.matchOverrides?.[code] || config.matchOverrides?.[code.toUpperCase()];
    const existing = config.existingMatches?.find(
      (em) => (em.name || '').toUpperCase() === code.toUpperCase()
    );
    const tMins = startTimeMins + timeOffsetMins;
    const resolvedTime = manual?.time || existing?.time || formatMinutesToTime(tMins);
    const resolvedDate = manual?.date
      ? formatDisplayDate(manual.date)
      : existing?.date
      ? formatDisplayDate(existing.date)
      : displayDate;
    const resolvedCourt =
      manual?.court ||
      existing?.court ||
      getCourtLabel(courtIdx, courtsCount, courtPrefix, config.courtNames);

    return {
      id: idNum,
      matchCode: code,
      stage: manual?.stage?.trim() ? manual.stage.trim() : stage,
      customLabel: manual?.stage?.trim() || undefined,
      roundIndex,
      matchIndexInRound,
      team1: manual?.team1?.trim() ? manual.team1.trim() : team1,
      team2: manual?.team2?.trim() ? manual.team2.trim() : team2,
      seed1: null,
      seed2: null,
      isBye: false,
      date: resolvedDate,
      time: resolvedTime,
      timeMinutes: parseTimeToMinutes(resolvedTime),
      court: resolvedCourt,
      score1: manual?.score1 !== undefined ? manual.score1 : existing?.score1 ?? null,
      score2: manual?.score2 !== undefined ? manual.score2 : existing?.score2 ?? null,
      completed: manual?.completed !== undefined ? manual.completed : existing?.completed ?? false
    };
  };

  let idCounter = 901;
  let waveMins = 0;

  const pushRound = (roundIndex: number, roundName: string, shortName: string, roundMatches: UnifiedMatch[]) => {
    rounds.push({ roundIndex, roundName, shortName, matches: roundMatches });
    const playable = roundMatches.filter((m) => !m.isBye);
    allPlayableMatches.push(...playable);
    if (playable.length > 0) {
      waveMins += Math.max(1, Math.ceil(playable.length / courtsCount)) * matchStep;
    }
  };

  if (poolCount <= 1) {
    const finalM = createMatch(idCounter++, 'FINAL', 'Championship Final', 0, 0, '1st Pool A (Winner)', '2nd Pool A (Runner-up)', waveMins, 0);
    pushRound(0, 'Grand Final', 'FINAL', [finalM]);
  } else if (poolCount === 2) {
    const sf1 = createMatch(idCounter++, 'SF-1', 'Semi-Finals', 0, 0, '1st Pool A (Winner)', '2nd Pool B (Runner-up)', waveMins, 0);
    const sf2 = createMatch(idCounter++, 'SF-2', 'Semi-Finals', 0, 1, '1st Pool B (Winner)', '2nd Pool A (Runner-up)', waveMins + Math.floor(1 / courtsCount) * matchStep, 1);
    pushRound(0, 'Semifinals', 'SF', [sf1, sf2]);

    const finalM = createMatch(idCounter++, 'FINAL', 'Championship Final', 1, 0, 'Winner SF-1', 'Winner SF-2', waveMins, 0);
    pushRound(1, 'Grand Final', 'FINAL', [finalM]);
  } else if (poolCount === 3) {
    const byeB: UnifiedMatch = {
      id: -901,
      matchCode: 'BYE',
      stage: 'Quarterfinals',
      roundIndex: 0,
      matchIndexInRound: 0,
      team1: '1st Pool B (Winner)',
      team2: 'BYE',
      isBye: true,
      isTeam2Bye: true,
      advancesTeam: '1st Pool B (Winner)',
      date: displayDate,
      time: 'BYE',
      timeMinutes: startTimeMins,
      court: 'Auto Advance'
    };
    const qf1 = createMatch(idCounter++, 'QF-1', 'Quarter-Finals', 0, 1, '2nd Pool A (Runner-up)', '2nd Pool C (Runner-up)', waveMins, 0);
    const byeA: UnifiedMatch = {
      id: -902,
      matchCode: 'BYE',
      stage: 'Quarterfinals',
      roundIndex: 0,
      matchIndexInRound: 2,
      team1: '1st Pool A (Winner)',
      team2: 'BYE',
      isBye: true,
      isTeam2Bye: true,
      advancesTeam: '1st Pool A (Winner)',
      date: displayDate,
      time: 'BYE',
      timeMinutes: startTimeMins,
      court: 'Auto Advance'
    };
    const qf2 = createMatch(idCounter++, 'QF-2', 'Quarter-Finals', 0, 3, '1st Pool C (Winner)', '2nd Pool B (Runner-up)', waveMins + Math.floor(1 / courtsCount) * matchStep, 1);
    pushRound(0, 'Quarterfinals', 'QF', [byeB, qf1, byeA, qf2]);

    const sf1 = createMatch(idCounter++, 'SF-1', 'Semi-Finals', 1, 0, '1st Pool B (Winner)', 'Winner QF-1', waveMins, 0);
    const sf2 = createMatch(idCounter++, 'SF-2', 'Semi-Finals', 1, 1, '1st Pool A (Winner)', 'Winner QF-2', waveMins + Math.floor(1 / courtsCount) * matchStep, 1);
    pushRound(1, 'Semifinals', 'SF', [sf1, sf2]);

    const finalM = createMatch(idCounter++, 'FINAL', 'Championship Final', 2, 0, 'Winner SF-1', 'Winner SF-2', waveMins, 0);
    pushRound(2, 'Grand Final', 'FINAL', [finalM]);
  } else if (poolCount === 4) {
    const qfs = [
      createMatch(idCounter++, 'QF-1', 'Quarter-Finals', 0, 0, '1st Pool A (Winner)', '2nd Pool B (Runner-up)', waveMins + Math.floor(0 / courtsCount) * matchStep, 0),
      createMatch(idCounter++, 'QF-2', 'Quarter-Finals', 0, 1, '1st Pool C (Winner)', '2nd Pool D (Runner-up)', waveMins + Math.floor(1 / courtsCount) * matchStep, 1),
      createMatch(idCounter++, 'QF-3', 'Quarter-Finals', 0, 2, '1st Pool B (Winner)', '2nd Pool A (Runner-up)', waveMins + Math.floor(2 / courtsCount) * matchStep, 2),
      createMatch(idCounter++, 'QF-4', 'Quarter-Finals', 0, 3, '1st Pool D (Winner)', '2nd Pool C (Runner-up)', waveMins + Math.floor(3 / courtsCount) * matchStep, 3)
    ];
    pushRound(0, 'Quarterfinals', 'QF', qfs);

    const sfs = [
      createMatch(idCounter++, 'SF-1', 'Semi-Finals', 1, 0, 'Winner QF-1', 'Winner QF-2', waveMins + Math.floor(0 / courtsCount) * matchStep, 0),
      createMatch(idCounter++, 'SF-2', 'Semi-Finals', 1, 1, 'Winner QF-3', 'Winner QF-4', waveMins + Math.floor(1 / courtsCount) * matchStep, 1)
    ];
    pushRound(1, 'Semifinals', 'SF', sfs);

    const finalM = createMatch(idCounter++, 'FINAL', 'Championship Final', 2, 0, 'Winner SF-1', 'Winner SF-2', waveMins, 0);
    pushRound(2, 'Grand Final', 'FINAL', [finalM]);
  } else {
    // 8 Pools -> Round of 16 -> Quarter-Finals -> Semi-Finals -> Championship Final
    const r16Pairs: Array<[string, string]> = [
      ['1st Pool A (Winner)', '2nd Pool B (Runner-up)'],
      ['1st Pool C (Winner)', '2nd Pool D (Runner-up)'],
      ['1st Pool E (Winner)', '2nd Pool F (Runner-up)'],
      ['1st Pool G (Winner)', '2nd Pool H (Runner-up)'],
      ['1st Pool B (Winner)', '2nd Pool A (Runner-up)'],
      ['1st Pool D (Winner)', '2nd Pool C (Runner-up)'],
      ['1st Pool F (Winner)', '2nd Pool E (Runner-up)'],
      ['1st Pool H (Winner)', '2nd Pool G (Runner-up)']
    ];
    const r16Matches = r16Pairs.map(([t1, t2], idx) =>
      createMatch(idCounter++, `R16-${idx + 1}`, 'Round of 16', 0, idx, t1, t2, waveMins + Math.floor(idx / courtsCount) * matchStep, idx)
    );
    pushRound(0, 'Round of 16', 'R16', r16Matches);

    const qfs = [0, 1, 2, 3].map((idx) =>
      createMatch(idCounter++, `QF-${idx + 1}`, 'Quarter-Finals', 1, idx, `Winner R16-${idx * 2 + 1}`, `Winner R16-${idx * 2 + 2}`, waveMins + Math.floor(idx / courtsCount) * matchStep, idx)
    );
    pushRound(1, 'Quarterfinals', 'QF', qfs);

    const sfs = [
      createMatch(idCounter++, 'SF-1', 'Semi-Finals', 2, 0, 'Winner QF-1', 'Winner QF-2', waveMins, 0),
      createMatch(idCounter++, 'SF-2', 'Semi-Finals', 2, 1, 'Winner QF-3', 'Winner QF-4', waveMins + Math.floor(1 / courtsCount) * matchStep, 1)
    ];
    pushRound(2, 'Semifinals', 'SF', sfs);

    const finalM = createMatch(idCounter++, 'FINAL', 'Championship Final', 3, 0, 'Winner SF-1', 'Winner SF-2', waveMins, 0);
    pushRound(3, 'Grand Final', 'FINAL', [finalM]);
  }

  // Populate slots for bracket visualizer from round 0
  rounds[0].matches.forEach((m) => {
    const sIdx1 = slots.length;
    slots.push({ slotIndex: sIdx1, seed: sIdx1 + 1, teamName: m.team1, isBye: m.team1 === 'BYE' });
    const sIdx2 = slots.length;
    slots.push({ slotIndex: sIdx2, seed: sIdx2 + 1, teamName: m.team2, isBye: m.team2 === 'BYE' });
  });

  let thirdPlaceMatch: UnifiedMatch | null = null;
  const sfRound = rounds.length >= 2 ? rounds[rounds.length - 2] : null;
  if (config.thirdPlaceEnabled !== false && sfRound && sfRound.matches.length === 2) {
    const finalMatch = rounds[rounds.length - 1]?.matches[0];
    // 3rd-place occupies the slot right after semifinals (where the Final
    // was), and the Final shifts one slot later — never a semifinal clash.
    const tpDefaultOffset = waveMins;
    thirdPlaceMatch = createMatch(
      idCounter++,
      'TP-1',
      '3rd Place / Bronze',
      rounds.length - 1,
      1,
      `Loser ${sfRound.matches[0].matchCode}`,
      `Loser ${sfRound.matches[1].matchCode}`,
      tpDefaultOffset,
      courtsCount > 1 ? 1 : 0
    );
    // Unless manually overridden, schedule Final immediately after 3rd Place match
    const finalOverride = config.matchOverrides?.['FINAL'];
    if (finalMatch && !finalOverride?.time) {
      const nextFinalMins = startTimeMins + tpDefaultOffset + matchStep;
      finalMatch.time = formatMinutesToTime(nextFinalMins);
      finalMatch.timeMinutes = nextFinalMins;
    }
    allPlayableMatches.push(thirdPlaceMatch);
  }

  const P = Math.max(2, slots.length);
  return {
    N: P,
    P,
    byesCount: slots.filter((s) => s.isBye).length,
    totalRounds: rounds.length,
    slots,
    rounds,
    thirdPlaceMatch,
    losersRounds: [],
    grandFinalMatch: null,
    grandFinalResetMatch: null,
    allPlayableMatches
  };
};

/**
 * Pure Round Robin / Pool Generator (Supports both Single League & Multi-Pool Combination)
 */
export const buildPoolsAndStandings = (config: TournamentPdfConfig): {
  pools: PoolData[];
  playoffTree: KnockoutDrawTree | null;
} => {
  const cleanTeams = assertValidTournamentTeams(config.teamsList);

  const courtsCount = Math.max(1, config.courtsCount || 2);
  const courtPrefix = config.courtPrefix || inferCourtPrefix(config.sport);
  const matchStep = Math.max(10, (config.matchDurationMins || 30) + (config.restGapMins || 10));
  const baseStartMins = parseTimeToMinutes(config.startTime || '09:00');
  const displayDate = formatDisplayDate(config.startDate);
  const winPts = config.winPoints ?? 3;
  const drawPts = config.drawPoints ?? 1;
  const lossPts = config.lossPoints ?? 0;

  const poolGroups: Array<{ name: string; teams: string[] }> = [];
  const poolLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

  if (config.format === 'combination') {
    const slotRosterKeys = config.slotRosters
      ? Object.keys(config.slotRosters).filter((k) => (config.slotRosters?.[k]?.length || 0) >= 2)
      : [];
    if (config.slotRosters && slotRosterKeys.length > 0) {
      const requestedNum = resolveCombinationPoolCount(
        cleanTeams.length,
        config.poolCount
      );
      for (let i = 0; i < requestedNum; i++) {
        const key = `Pool ${poolLetters[i]}`;
        const explicit = config.slotRosters[key];
        if (explicit && explicit.length >= 2) {
          poolGroups.push({ name: key, teams: [...explicit] });
        }
      }
      if (poolGroups.length === 0) {
        const distributed = distributeTeamsIntoPools(cleanTeams, requestedNum);
        distributed.forEach((pg) => {
          if (pg.teams.length >= 2) {
            poolGroups.push({ name: pg.shortName, teams: pg.teams });
          }
        });
      }
    } else {
      const numPools = resolveCombinationPoolCount(cleanTeams.length, config.poolCount);
      const distributed = distributeTeamsIntoPools(cleanTeams, numPools);
      distributed.forEach((pg) => {
        if (pg.teams.length >= 2) {
          poolGroups.push({ name: pg.shortName, teams: pg.teams });
        }
      });
    }
  } else {
    poolGroups.push({ name: 'League Standings & Schedule', teams: cleanTeams });
  }

  interface TempPoolMatch {
    poolIdx: number;
    poolName: string;
    roundNumber: number;
    matchIndexInRound: number;
    team1: string;
    team2: string;
    slot1: number;
    slot2: number;
  }

  const perPoolRawMatches: TempPoolMatch[][] = poolGroups.map(() => []);
  let maxRoundAcrossPools = 0;

  poolGroups.forEach((pg, poolIdx) => {
    const slotted = pg.teams.map((t, idx) => ({ team: t, slot: idx + 1 }));
    const odd = slotted.length % 2 !== 0;
    const rotSlots = odd ? [...slotted, { team: '__BYE__', slot: 0 }] : [...slotted];
    const totalSlots = rotSlots.length;
    const numRounds = totalSlots - 1;
    const matchesPerRound = totalSlots / 2;
    const cycles = config.leagueType === 'double' ? 2 : 1;
    maxRoundAcrossPools = Math.max(maxRoundAcrossPools, numRounds * cycles);

    for (let c = 0; c < cycles; c++) {
      let arr = [...rotSlots];
      for (let r = 0; r < numRounds; r++) {
        const roundNo = c * numRounds + r + 1;
        let roundMatchIdx = 0;
        for (let i = 0; i < matchesPerRound; i++) {
          const itemA = arr[i];
          const itemB = arr[totalSlots - 1 - i];
          if (itemA.team === '__BYE__' || itemB.team === '__BYE__') continue;

          const first = c === 1 ? itemB : itemA;
          const second = c === 1 ? itemA : itemB;
          perPoolRawMatches[poolIdx].push({
            poolIdx,
            poolName: pg.name,
            roundNumber: roundNo,
            matchIndexInRound: roundMatchIdx++,
            team1: first.team,
            team2: second.team,
            slot1: first.slot,
            slot2: second.slot
          });
        }

        // Clockwise cyclic rotation keeping Slot 1 (index 0) fixed
        const fixed = arr[0];
        const last = arr[arr.length - 1];
        const middle = arr.slice(1, arr.length - 1);
        arr = [fixed, last, ...middle];
      }
    }
  });

  // Interleave rounds across pools so courts run in parallel without double-booking & teams get balanced rest
  const perPoolMatches: UnifiedMatch[][] = poolGroups.map(() => []);
  let globalMatchNum = 1;
  // Round barrier: every match of round R finishes before round R+1 starts,
  // so no team can be scheduled twice in the same time slot even when there
  // are more courts than matches in a round.
  let roundStartWave = 0;

  for (let roundNo = 1; roundNo <= maxRoundAcrossPools; roundNo++) {
    const roundBuckets = poolGroups.map((_, pIdx) =>
      perPoolRawMatches[pIdx].filter((m) => m.roundNumber === roundNo)
    );
    const maxMatchesInRound = roundBuckets.reduce((mx, b) => Math.max(mx, b.length), 0);
    const totalMatchesInRound = roundBuckets.reduce((sum, b) => sum + b.length, 0);
    let slotInRound = 0;

    for (let mSlot = 0; mSlot < maxMatchesInRound; mSlot++) {
      for (let poolIdx = 0; poolIdx < poolGroups.length; poolIdx++) {
        const raw = roundBuckets[poolIdx][mSlot];
        if (!raw) continue;

        const mNum = globalMatchNum++;
        const code = `M${mNum}`;
        const manual = config.matchOverrides?.[code] || config.matchOverrides?.[code.toUpperCase()];
        const existingByCode = config.existingMatches?.find(
          (em) => (em.name || '').toUpperCase() === code.toUpperCase()
        );
        const poolTeamNames = poolGroups[poolIdx].teams.map((t) => t.trim().toLowerCase());
        const poolHasDuplicateNames = new Set(poolTeamNames).size !== poolTeamNames.length;
        const existingByTeams =
          !manual && !existingByCode && !poolHasDuplicateNames
            ? config.existingMatches?.find(
                (em) =>
                  ((em.team1 === raw.team1 && em.team2 === raw.team2) ||
                    (em.team1 === raw.team2 && em.team2 === raw.team1)) &&
                  (!em.poolName || em.poolName.includes(raw.poolName) || poolGroups.length === 1)
              )
            : undefined;
        const existing = existingByCode || existingByTeams;

        const courtIdx = slotInRound % courtsCount;
        const wave = roundStartWave + Math.floor(slotInRound / courtsCount);
        const timeMins = baseStartMins + wave * matchStep;
        slotInRound++;

        const resolvedRoundNo = manual?.roundNumber ?? raw.roundNumber;
        const resolvedTime = manual?.time || existing?.time || formatMinutesToTime(timeMins);
        const resolvedCourt =
          manual?.court ||
          existing?.court ||
          getCourtLabel(courtIdx, courtsCount, courtPrefix, config.courtNames);
        const resolvedDate = manual?.date
          ? formatDisplayDate(manual.date)
          : existing?.date
          ? formatDisplayDate(existing.date)
          : displayDate;
        const resolvedTeam1 = manual?.team1?.trim() ? manual.team1.trim() : raw.team1;
        const resolvedTeam2 = manual?.team2?.trim() ? manual.team2.trim() : raw.team2;
        const resolvedStage = manual?.stage?.trim()
          ? manual.stage.trim()
          : `${raw.poolName} • R${resolvedRoundNo}`;

        const s1 = manual?.score1 !== undefined ? manual.score1 : existing?.score1 ?? null;
        const s2 = manual?.score2 !== undefined ? manual.score2 : existing?.score2 ?? null;
        const isComp =
          manual?.completed !== undefined
            ? manual.completed
            : existing?.completed !== undefined
            ? existing.completed
            : s1 !== null && s2 !== null;

        perPoolMatches[poolIdx].push({
          id: mNum,
          team1Id: `${raw.poolName}:slot${raw.slot1}`,
          team2Id: `${raw.poolName}:slot${raw.slot2}`,
          matchCode: code,
          stage: resolvedStage,
          poolName: raw.poolName,
          roundNumber: resolvedRoundNo,
          roundIndex: resolvedRoundNo - 1,
          matchIndexInRound: raw.matchIndexInRound,
          team1: resolvedTeam1,
          team2: resolvedTeam2,
          slot1: manual?.slot1 ?? raw.slot1,
          slot2: manual?.slot2 ?? raw.slot2,
          date: resolvedDate,
          time: resolvedTime,
          timeMinutes: parseTimeToMinutes(resolvedTime),
          court: resolvedCourt,
          score1: s1,
          score2: s2,
          completed: isComp
        });
      }
    }
    roundStartWave += Math.max(1, Math.ceil(totalMatchesInRound / courtsCount));
  }

  const pools: PoolData[] = [];

  poolGroups.forEach((pg, poolIdx) => {
    const teams = [...pg.teams];
    const poolMatches = perPoolMatches[poolIdx];

    // Compute Standings & Head-to-Head Cross Table
    // Identity is the pool slot, never the display name: duplicate names and
    // a team literally named "BYE" stay separate rows.
    const statsMap: Record<number, PoolStandingRow> = {};
    const crossTable: Record<string, Record<string, string>> = {};
    teams.forEach((t, idx) => {
      statsMap[idx + 1] = {
        pos: idx + 1,
        slot: idx + 1,
        teamId: `${pg.name}:slot${idx + 1}`,
        team: t,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        gf: 0,
        ga: 0,
        gd: 0,
        pts: 0
      };
      crossTable[String(idx + 1)] = {};
      teams.forEach((t2, idx2) => {
        crossTable[String(idx + 1)][String(idx2 + 1)] = idx === idx2 ? 'X' : '';
      });
    });

    poolMatches.forEach((m) => {
      if (
        m.completed &&
        m.score1 !== null &&
        m.score1 !== undefined &&
        m.score2 !== null &&
        m.score2 !== undefined
      ) {
        const s1 = Number(m.score1);
        const s2 = Number(m.score2);
        if (!Number.isNaN(s1) && !Number.isNaN(s2)) {
          if (m.slot1 && m.slot2) {
            if (crossTable[String(m.slot1)]) crossTable[String(m.slot1)][String(m.slot2)] = `${s1}-${s2}`;
            if (crossTable[String(m.slot2)]) crossTable[String(m.slot2)][String(m.slot1)] = `${s2}-${s1}`;
          }

          const st1 = m.slot1 ? statsMap[m.slot1] : undefined;
          const st2 = m.slot2 ? statsMap[m.slot2] : undefined;
          if (st1 && st2) {
            st1.played++;
            st2.played++;
            st1.gf += s1;
            st1.ga += s2;
            st2.gf += s2;
            st2.ga += s1;
            if (s1 > s2) {
              st1.won++;
              st2.lost++;
              st1.pts += winPts;
              st2.pts += lossPts;
            } else if (s2 > s1) {
              st2.won++;
              st1.lost++;
              st2.pts += winPts;
              st1.pts += lossPts;
            } else {
              st1.drawn++;
              st2.drawn++;
              st1.pts += drawPts;
              st2.pts += drawPts;
            }
            st1.gd = st1.gf - st1.ga;
            st2.gd = st2.gf - st2.ga;
          }
        }
      }
    });

    const standings = sortStandingsWithHeadToHead(
      Object.values(statsMap),
      poolMatches,
      (row) => row.teamId || `${pg.name}:slot${row.slot}`,
      winPts,
      drawPts,
      lossPts
    ).map((row, idx) => ({ ...row, pos: idx + 1 }));

    pools.push({
      poolName: pg.name,
      teams,
      slotTeams: teams.map((team, idx) => ({ slot: idx + 1, team })),
      standings,
      matches: poolMatches,
      crossTable
    });
  });

  // For Combination tournaments, Stage 2 Playoff Bracket (matches exact pool count without same-pool rematches)
  let playoffTree: KnockoutDrawTree | null = null;
  if (config.format === 'combination' && pools.length > 0) {
    const lastPoolTime = pools.flatMap((p) => p.matches).reduce((acc, m) => Math.max(acc, m.timeMinutes), baseStartMins);
    playoffTree = buildCombinationStage2Tree(pools.length, config, lastPoolTime + matchStep);
  }

  return { pools, playoffTree };
};

/**
 * Team-Wise Schedule & Chronological Master Order of Play Builder
 */
export const buildTeamSchedulesAndOrderOfPlay = (config: TournamentPdfConfig): {
  teamSchedules: TeamScheduleGroup[];
  masterOrderOfPlay: UnifiedMatch[];
} => {
  const cleanTeams = assertValidTournamentTeams(config.teamsList);

  let allMatches: UnifiedMatch[] = [];
  // Identity is seed/pool-slot based, never the display name, so duplicate
  // names (and a team named "BYE") each get their own schedule.
  const roster: Array<{ teamId: string; teamName: string; seedOrPool: string }> = [];

  if (config.format === 'knockout') {
    const tree = buildSeededKnockoutDraw(config);
    allMatches = [...tree.allPlayableMatches];
    cleanTeams.forEach((teamName, idx) => {
      roster.push({ teamId: `seed-${idx + 1}`, teamName, seedOrPool: `Seed #${idx + 1}` });
    });
    tree.rounds[0]?.matches.forEach((m) => {
      if (m.isBye && m.advancesTeam) {
        allMatches.push({
          ...m,
          matchCode: 'BYE',
          stage: 'Round 1 (Bye Advance)',
          team1: m.advancesTeam,
          team1Id: m.advancesSeed ? `seed-${m.advancesSeed}` : undefined,
          team2: 'BYE (Advances to R2)',
          team2Id: undefined,
          court: 'No R1 Match',
          time: 'Auto Advance',
          timeMinutes: m.timeMinutes
        });
      }
    });
  } else {
    const { pools, playoffTree } = buildPoolsAndStandings(config);
    pools.forEach((pool) => {
      pool.teams.forEach((teamName, idx) => {
        roster.push({
          teamId: `${pool.poolName}:slot${idx + 1}`,
          teamName,
          seedOrPool: pools.length > 1 ? `${pool.poolName} • Slot ${idx + 1}` : `League • #${idx + 1}`
        });
      });
      allMatches.push(...pool.matches);
    });
    if (playoffTree) {
      allMatches.push(...playoffTree.allPlayableMatches);
    }
  }

  const masterOrderOfPlay = allMatches
    .filter((m) => !m.isBye)
    .sort((a, b) => a.timeMinutes - b.timeMinutes || a.id - b.id);

  const teamSchedules: TeamScheduleGroup[] = roster.map(({ teamId, teamName, seedOrPool }) => {
    const matchesForTeam: TeamScheduleEntry[] = [];
    allMatches.forEach((m) => {
      const isTeam1 = m.team1Id ? m.team1Id === teamId : m.team1 === teamName;
      const isTeam2 = m.team2Id ? m.team2Id === teamId : m.team2 === teamName;
      if (isTeam1 || isTeam2) {
        const opponent = isTeam1 ? m.team2 : m.team1;
        const scoreDisplay =
          m.completed && m.score1 !== null && m.score2 !== null
            ? isTeam1
              ? `${m.score1} - ${m.score2}`
              : `${m.score2} - ${m.score1}`
            : m.isBye
            ? 'BYE'
            : '[   ] - [   ]';
        matchesForTeam.push({
          matchCode: m.matchCode,
          stage: m.stage,
          opponent,
          court: m.court,
          date: m.date,
          time: m.time,
          timeMinutes: m.timeMinutes,
          scoreDisplay
        });
      }
    });
    matchesForTeam.sort((a, b) => a.timeMinutes - b.timeMinutes);
    return { teamId, teamName, seedOrPool, matches: matchesForTeam };
  });

  return { teamSchedules, masterOrderOfPlay };
};

/**
 * Computes Bracket Split Pages Metadata for both Vector PDF and Multi-Page Print Preview UI
 */
export interface BracketPageSlice {
  pageNumber: number;
  title: string;
  sectionLabel: string;
  mode: 'single-full' | 'full-with-schedule' | 'slice' | 'final-stage' | 'losers-stage';
  slotStart: number; // inclusive slot index in 0..P-1
  slotEnd: number; // exclusive
  startRound: number;
  endRound: number; // exclusive
  includeThirdPlace?: boolean;
  includeGrandFinal?: boolean;
  isA3BottomWithFinals?: boolean;
}

export const computeKnockoutPaginationPlan = (
  N: number,
  P: number,
  totalRounds: number,
  paperSize: PaperSize,
  eliminationType: EliminationType = 'single'
): BracketPageSlice[] => {
  const pages: BracketPageSlice[] = [];

  if (P <= 8) {
    pages.push({
      pageNumber: 1,
      title: 'Full Draw & Match Schedule',
      sectionLabel: `FULL DRAW (${N} TEAMS) & MATCH SCHEDULE`,
      mode: 'full-with-schedule',
      slotStart: 0,
      slotEnd: P,
      startRound: 0,
      endRound: totalRounds,
      includeThirdPlace: true
    });
  } else if (P === 16) {
    pages.push({
      pageNumber: 1,
      title: '16-Slot Official Knockout Draw',
      sectionLabel: `FULL 16-SLOT KNOCKOUT DRAW (${N} TEAMS)`,
      mode: 'single-full',
      slotStart: 0,
      slotEnd: 16,
      startRound: 0,
      endRound: 4,
      includeThirdPlace: true
    });
  } else if (P === 32) {
    if (paperSize === 'A3') {
      pages.push({
        pageNumber: 1,
        title: '32-Team Master Poster Draw (A3)',
        sectionLabel: `COMPLETE 32-SLOT DRAW (${N} TEAMS)`,
        mode: 'single-full',
        slotStart: 0,
        slotEnd: 32,
        startRound: 0,
        endRound: 5,
        includeThirdPlace: true
      });
    } else {
      // A4 Landscape: 3 Pages (Upper Half 1-16, Lower Half 17-32, Final Stage QF->Final)
      pages.push({
        pageNumber: 1,
        title: 'UPPER HALF DRAW (Top 16)',
        sectionLabel: 'UPPER HALF DRAW (Top 16)',
        mode: 'slice',
        slotStart: 0,
        slotEnd: 16,
        startRound: 0,
        endRound: 2 // R32 (8) -> R16 (4) feeding into QF1, QF2
      });
      pages.push({
        pageNumber: 2,
        title: 'LOWER HALF DRAW (Bottom 16)',
        sectionLabel: 'LOWER HALF DRAW (Bottom 16)',
        mode: 'slice',
        slotStart: 16,
        slotEnd: 32,
        startRound: 0,
        endRound: 2 // R32 (8) -> R16 (4) feeding into QF3, QF4
      });
      pages.push({
        pageNumber: 3,
        title: 'FINAL STAGE (Quarterfinals to Final)',
        sectionLabel: 'FINAL STAGE (Quarterfinals to Final)',
        mode: 'final-stage',
        slotStart: 0,
        slotEnd: 32,
        startRound: 2, // QF -> SF -> Final
        endRound: 5,
        includeThirdPlace: true
      });
    }
  } else {
    // 33 to 64 Teams (P = 64, totalRounds = 6)
    if (paperSize === 'A3') {
      // 2 A3 Landscape Pages: Top 32 + Bottom 32/Finals
      pages.push({
        pageNumber: 1,
        title: 'UPPER HALF DRAW (Top 32)',
        sectionLabel: 'UPPER HALF DRAW (Teams 1–32 • Through Quarterfinals)',
        mode: 'slice',
        slotStart: 0,
        slotEnd: 32,
        startRound: 0,
        endRound: 4 // R64 -> R32 -> R16 -> QF (2 matches)
      });
      pages.push({
        pageNumber: 2,
        title: 'LOWER HALF DRAW (Bottom 32) & FINAL STAGE',
        sectionLabel: 'LOWER HALF DRAW (Teams 33–64) & CHAMPIONSHIP FINALS',
        mode: 'slice',
        slotStart: 32,
        slotEnd: 64,
        startRound: 0,
        endRound: 4,
        isA3BottomWithFinals: true,
        includeThirdPlace: true
      });
    } else {
      // 5 A4 Landscape Pages: Q1 (1-16), Q2 (17-32), Q3 (33-48), Q4 (49-64), Final Stage (QF->Final)
      pages.push({
        pageNumber: 1,
        title: 'QUARTER 1 DRAW (Teams 1–16)',
        sectionLabel: 'QUARTER 1 DRAW (Teams 1–16)',
        mode: 'slice',
        slotStart: 0,
        slotEnd: 16,
        startRound: 0,
        endRound: 3 // R64 -> R32 -> R16
      });
      pages.push({
        pageNumber: 2,
        title: 'QUARTER 2 DRAW (Teams 17–32)',
        sectionLabel: 'QUARTER 2 DRAW (Teams 17–32)',
        mode: 'slice',
        slotStart: 16,
        slotEnd: 32,
        startRound: 0,
        endRound: 3
      });
      pages.push({
        pageNumber: 3,
        title: 'QUARTER 3 DRAW (Teams 33–48)',
        sectionLabel: 'QUARTER 3 DRAW (Teams 33–48)',
        mode: 'slice',
        slotStart: 32,
        slotEnd: 48,
        startRound: 0,
        endRound: 3
      });
      pages.push({
        pageNumber: 4,
        title: 'QUARTER 4 DRAW (Teams 49–64)',
        sectionLabel: 'QUARTER 4 DRAW (Teams 49–64)',
        mode: 'slice',
        slotStart: 48,
        slotEnd: 64,
        startRound: 0,
        endRound: 3
      });
      pages.push({
        pageNumber: 5,
        title: 'FINAL STAGE (Quarterfinals to Final)',
        sectionLabel: 'FINAL STAGE (Quarterfinals to Final)',
        mode: 'final-stage',
        slotStart: 0,
        slotEnd: 64,
        startRound: 3, // QF -> SF -> Final
        endRound: 6,
        includeThirdPlace: true
      });
    }
  }

  if (eliminationType === 'double') {
    pages.push({
      pageNumber: pages.length + 1,
      title: 'LOSERS BRACKET & GRAND FINAL',
      sectionLabel: 'LOSERS BRACKET & GRAND FINAL (DOUBLE ELIMINATION)',
      mode: 'losers-stage',
      slotStart: 0,
      slotEnd: P,
      startRound: 0,
      endRound: totalRounds,
      includeGrandFinal: true
    });
  }

  return pages;
};

/**
 * Formula-injection safe CSV cell escaper
 */
const escapeCsvCell = (raw: string | number | null | undefined): string => {
  const str = String(raw ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
};

/**
 * Exports unified Tournament Matches (and Standings for League/Combination) as clean CSV
 */
export const exportTournamentToCsv = (config: TournamentPdfConfig): string => {
  const lines: string[] = [];
  lines.push(
    [
      'Tournament',
      config.tournamentName || 'School Championship',
      'Sport',
      config.sport || '',
      'Category',
      config.category || '',
      'Venue',
      config.venue || '',
      'Date',
      formatDisplayDate(config.startDate)
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  lines.push('');

  const { masterOrderOfPlay } = buildTeamSchedulesAndOrderOfPlay(config);
  lines.push(
    ['Match #', 'Stage / Round', 'Date', 'Time', 'Court / Field', 'Team 1', 'Score 1', 'Score 2', 'Team 2']
      .map(escapeCsvCell)
      .join(',')
  );

  masterOrderOfPlay.forEach((m) => {
    lines.push(
      [
        m.matchCode,
        m.stage,
        m.date,
        m.time,
        m.court,
        m.team1,
        m.score1 ?? '',
        m.score2 ?? '',
        m.team2
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  });

  if (config.format === 'roundrobin' || config.format === 'combination') {
    const { pools } = buildPoolsAndStandings(config);
    pools.forEach((pool) => {
      lines.push('');
      lines.push([`${pool.poolName} - Standings`].map(escapeCsvCell).join(','));
      lines.push(['Pos', 'Team', 'P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'PTS'].map(escapeCsvCell).join(','));
      pool.standings.forEach((row) => {
        lines.push(
          [row.pos, row.team, row.played, row.won, row.drawn, row.lost, row.gf, row.ga, row.gd, row.pts]
            .map(escapeCsvCell)
            .join(',')
        );
      });
    });
  }

  return lines.join('\r\n');
};

