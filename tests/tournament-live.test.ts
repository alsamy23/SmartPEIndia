import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildPoolsAndStandings,
  buildSeededKnockoutDraw,
  buildSlotRostersFromTeams
} from '../components/tournament/tournamentDrawEngine.ts';
import { buildTournamentVectorPdf } from '../components/tournament/TournamentVectorPdf.ts';
import {
  LiveTournamentMatch,
  computeLiveRoundRobinStandings,
  extractAvailableCourts,
  findTeamHighlightMatch,
  resolveCombinationLiveMatches,
  resolveKnockoutLiveMatches
} from '../components/tournament/liveBracketResolver.ts';

describe('Live Tournament Phase 1 & Phase 3 Logic', () => {
  it('resolves 10-team knockout draw advancement and 3rd place loser routing dynamically', () => {
    const teams10 = Array.from({ length: 10 }, (_, i) => `School ${i + 1}`);
    const tree = buildSeededKnockoutDraw({
      organizationName: 'District PE',
      tournamentName: '10-School Championship',
      sport: 'Badminton',
      category: 'U-14',
      venue: 'Indoor Stadium',
      startDate: '2026-12-06',
      startTime: '09:00',
      format: 'knockout',
      eliminationType: 'single',
      paperSize: 'A4',
      viewMode: 'full-bracket',
      teamsList: teams10,
      courtsCount: 2,
      thirdPlaceEnabled: true
    });

    assert.equal(tree.N, 10);
    assert.equal(tree.P, 16);
    assert.equal(tree.byesCount, 6);

    const liveMatches: LiveTournamentMatch[] = tree.allPlayableMatches.map((m, idx) => ({
      id: `m_${m.matchCode}`,
      tournamentId: 'trn_demo10',
      matchNumber: m.id,
      matchCode: m.matchCode,
      stage: m.stage,
      roundIndex: m.roundIndex,
      roundNumber: m.roundIndex + 1,
      matchIndexInRound: m.matchIndexInRound,
      team1: m.seed1 ? `[${m.seed1}] ${m.team1}` : m.team1,
      team2: m.seed2 ? `[${m.seed2}] ${m.team2}` : m.team2,
      seed1: m.seed1 ?? null,
      seed2: m.seed2 ?? null,
      isThirdPlace: m.stage === '3rd Place Playoff',
      court: m.court,
      time: m.time,
      timeMinutes: m.timeMinutes,
      score1: null,
      score2: null,
      winner: null,
      loser: null,
      status: 'upcoming',
      updatedAt: '2026-12-06T09:00:00.000Z'
    }));

    assert.ok(liveMatches.length >= 9);

    // Finish R1 matches M1 and M2 simultaneously on Court 1 and Court 2
    const m1 = liveMatches.find((m) => m.matchCode === 'M1')!;
    const m2 = liveMatches.find((m) => m.matchCode === 'M2')!;
    m1.score1 = 21;
    m1.score2 = 14;
    m1.winner = m1.team1.replace(/^\[\d+\]\s*/, '');
    m1.status = 'completed';

    m2.score1 = 16;
    m2.score2 = 21;
    m2.winner = m2.team2.replace(/^\[\d+\]\s*/, '');
    m2.status = 'completed';

    const afterR1 = resolveKnockoutLiveMatches(liveMatches);
    const qfReceivesM1 = afterR1.find((m) => m.team1 === 'Winner M1' || m.team2 === 'Winner M1')!;
    const qfReceivesM2 = afterR1.find((m) => m.team1 === 'Winner M2' || m.team2 === 'Winner M2')!;

    assert.equal(
      qfReceivesM1.team1 === 'Winner M1' ? qfReceivesM1.resolvedTeam1 : qfReceivesM1.resolvedTeam2,
      m1.winner
    );
    assert.equal(
      qfReceivesM1.team1 === 'Winner M1' ? qfReceivesM1.isTeam1Ready : qfReceivesM1.isTeam2Ready,
      true
    );
    assert.equal(
      qfReceivesM2.team1 === 'Winner M2' ? qfReceivesM2.resolvedTeam1 : qfReceivesM2.resolvedTeam2,
      m2.winner
    );
    assert.equal(
      qfReceivesM2.team1 === 'Winner M2' ? qfReceivesM2.isTeam1Ready : qfReceivesM2.isTeam2Ready,
      true
    );

    // Complete Semifinals to populate Final AND 3rd Place Playoff
    const sfs = afterR1.filter((m) => m.stage === 'Semifinals');
    assert.equal(sfs.length, 2);

    const sf1Raw = liveMatches.find((m) => m.matchCode === sfs[0].matchCode)!;
    const sf2Raw = liveMatches.find((m) => m.matchCode === sfs[1].matchCode)!;

    sf1Raw.score1 = 21;
    sf1Raw.score2 = 12;
    sf1Raw.winner = 'School 1';
    sf1Raw.loser = 'School 4';
    sf1Raw.status = 'completed';

    sf2Raw.score1 = 15;
    sf2Raw.score2 = 21;
    sf2Raw.winner = 'School 2';
    sf2Raw.loser = 'School 3';
    sf2Raw.status = 'completed';

    const afterSf = resolveKnockoutLiveMatches(liveMatches);
    const grandFinal = afterSf.find((m) => m.stage === 'Grand Final')!;
    const thirdPlace = afterSf.find((m) => m.isThirdPlace)!;

    assert.equal(grandFinal.resolvedTeam1, 'School 1');
    assert.equal(grandFinal.resolvedTeam2, 'School 2');
    assert.equal(thirdPlace.resolvedTeam1, 'School 4');
    assert.equal(thirdPlace.resolvedTeam2, 'School 3');
  });

  it('computes Round Robin league standings accurately from completed live matches', () => {
    const teams = ['Alpha Public', 'Beta High', 'Gamma Academy', 'Delta Convent'];
    const matches: LiveTournamentMatch[] = [
      {
        id: 'm_1',
        tournamentId: 'trn_rr1',
        matchNumber: 1,
        matchCode: 'M1',
        stage: 'Round 1',
        roundIndex: 0,
        roundNumber: 1,
        matchIndexInRound: 0,
        team1: 'Alpha Public',
        team2: 'Beta High',
        court: 'Field 1',
        score1: 3,
        score2: 1,
        winner: 'Alpha Public',
        loser: 'Beta High',
        status: 'completed',
        updatedAt: '2026-12-06T09:30:00.000Z'
      },
      {
        id: 'm_2',
        tournamentId: 'trn_rr1',
        matchNumber: 2,
        matchCode: 'M2',
        stage: 'Round 1',
        roundIndex: 0,
        roundNumber: 1,
        matchIndexInRound: 1,
        team1: 'Gamma Academy',
        team2: 'Delta Convent',
        court: 'Field 2',
        score1: 2,
        score2: 2,
        winner: null,
        loser: null,
        status: 'completed',
        updatedAt: '2026-12-06T09:40:00.000Z'
      },
      {
        id: 'm_3',
        tournamentId: 'trn_rr1',
        matchNumber: 3,
        matchCode: 'M3',
        stage: 'Round 2',
        roundIndex: 1,
        roundNumber: 2,
        matchIndexInRound: 0,
        team1: 'Alpha Public',
        team2: 'Gamma Academy',
        court: 'Field 1',
        score1: 1,
        score2: 0,
        winner: 'Alpha Public',
        loser: 'Gamma Academy',
        status: 'live',
        updatedAt: '2026-12-06T10:15:00.000Z'
      }
    ];

    const standings = computeLiveRoundRobinStandings(teams, matches, 3, 1, 0);
    assert.equal(standings[0].team, 'Alpha Public');
    assert.equal(standings[0].pts, 3);
    assert.equal(standings[0].played, 1); // M3 is 'live', not counted as final yet
    assert.equal(standings[1].pts, 1);
    assert.equal(standings[3].team, 'Beta High');
    assert.equal(standings[3].pts, 0);

    // Highlight finder prioritizes 'live' match for Alpha Public
    const resolved = matches.map((m) => ({
      ...m,
      resolvedTeam1: m.team1,
      resolvedTeam2: m.team2,
      isTeam1Ready: true,
      isTeam2Ready: true
    }));
    const alphaHighlight = findTeamHighlightMatch(resolved, 'Alpha Public');
    assert.equal(alphaHighlight?.matchCode, 'M3');
    assert.deepEqual(extractAvailableCourts(matches, 2), ['Field 1', 'Field 2']);
  });

  it('resolves Combination pool standings into QF, SF, and Final dynamically', () => {
    const combinationMatches: LiveTournamentMatch[] = [
      // Pool A (3 teams)
      {
        id: 'pool_a_1',
        tournamentId: 'trn_comb1',
        matchNumber: 1,
        matchCode: 'Pool A-M1',
        stage: 'Pool A',
        poolName: 'Pool A',
        roundIndex: 0,
        roundNumber: 1,
        matchIndexInRound: 0,
        team1: 'Lions FC',
        team2: 'Tigers FC',
        court: 'Field 1',
        score1: 2,
        score2: 0,
        winner: 'Lions FC',
        loser: 'Tigers FC',
        status: 'completed',
        updatedAt: '2026-12-06T09:00:00.000Z'
      },
      {
        id: 'pool_a_2',
        tournamentId: 'trn_comb1',
        matchNumber: 2,
        matchCode: 'Pool A-M2',
        stage: 'Pool A',
        poolName: 'Pool A',
        roundIndex: 0,
        roundNumber: 1,
        matchIndexInRound: 1,
        team1: 'Tigers FC',
        team2: 'Eagles FC',
        court: 'Field 2',
        score1: 3,
        score2: 1,
        winner: 'Tigers FC',
        loser: 'Eagles FC',
        status: 'completed',
        updatedAt: '2026-12-06T09:20:00.000Z'
      },
      // Pool B (2 teams)
      {
        id: 'pool_b_1',
        tournamentId: 'trn_comb1',
        matchNumber: 3,
        matchCode: 'Pool B-M1',
        stage: 'Pool B',
        poolName: 'Pool B',
        roundIndex: 0,
        roundNumber: 1,
        matchIndexInRound: 2,
        team1: 'Sharks FC',
        team2: 'Hawks FC',
        court: 'Field 1',
        score1: 1,
        score2: 4,
        winner: 'Hawks FC',
        loser: 'Sharks FC',
        status: 'completed',
        updatedAt: '2026-12-06T09:40:00.000Z'
      },
      // Playoff QF-1 (Winner Pool A vs Runner-up Pool B)
      {
        id: 'po_qf_1',
        tournamentId: 'trn_comb1',
        matchNumber: 4,
        matchCode: 'QF-1',
        stage: 'Quarter-Finals',
        roundIndex: 1,
        roundNumber: 2,
        matchIndexInRound: 0,
        team1: 'Winner Pool A',
        team2: 'Runner-up Pool B',
        court: 'Field 1',
        score1: 2,
        score2: 1,
        winner: 'Lions FC',
        loser: 'Sharks FC',
        status: 'completed',
        updatedAt: '2026-12-06T10:20:00.000Z'
      },
      {
        id: 'po_qf_2',
        tournamentId: 'trn_comb1',
        matchNumber: 5,
        matchCode: 'QF-2',
        stage: 'Quarter-Finals',
        roundIndex: 1,
        roundNumber: 2,
        matchIndexInRound: 1,
        team1: 'Winner Pool B',
        team2: 'Runner-up Pool A',
        court: 'Field 2',
        score1: 0,
        score2: 1,
        winner: 'Tigers FC',
        loser: 'Hawks FC',
        status: 'completed',
        updatedAt: '2026-12-06T10:30:00.000Z'
      },
      {
        id: 'po_sf_1',
        tournamentId: 'trn_comb1',
        matchNumber: 6,
        matchCode: 'SF-1',
        stage: 'Semi-Finals',
        roundIndex: 2,
        roundNumber: 3,
        matchIndexInRound: 0,
        team1: 'Winner QF-1',
        team2: 'Winner QF-2',
        court: 'Field 1',
        score1: null,
        score2: null,
        winner: null,
        loser: null,
        status: 'upcoming',
        updatedAt: '2026-12-06T11:00:00.000Z'
      }
    ];

    const resolved = resolveCombinationLiveMatches(combinationMatches, 3, 1, 0);
    const qf1 = resolved.find((m) => m.matchCode === 'QF-1')!;
    const qf2 = resolved.find((m) => m.matchCode === 'QF-2')!;
    const sf1 = resolved.find((m) => m.matchCode === 'SF-1')!;

    assert.equal(qf1.resolvedTeam1, 'Lions FC');
    assert.equal(qf1.resolvedTeam2, 'Sharks FC');
    assert.equal(qf2.resolvedTeam1, 'Hawks FC');
    assert.equal(qf2.resolvedTeam2, 'Tigers FC');
    assert.equal(sf1.resolvedTeam1, 'Lions FC');
    assert.equal(sf1.resolvedTeam2, 'Tigers FC');
    assert.equal(sf1.isTeam1Ready, true);
    assert.equal(sf1.isTeam2Ready, true);
  });

  it('enforces Phase 1 + Phase 3 + Combination Firestore rules and blueprint parity', () => {
    const rules = fs.readFileSync(path.join(process.cwd(), 'firestore.rules'), 'utf8');
    const blueprint = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), 'firebase-blueprint.json'), 'utf8')
    );

    assert.ok(rules.includes('match /tournaments/{tournamentId}'));
    assert.ok(rules.includes('match /scorekeepers/{scorekeeperEmail}'));
    assert.ok(rules.includes('match /matches/{matchId}'));
    assert.ok(rules.includes('isScorekeeperForCourt(tournamentId, resource.data.court)'));
    assert.ok(rules.includes('resource.data.isPublicLive == true'));
    assert.ok(rules.includes("'combination'"));
    assert.ok(rules.includes("'poolName'"));

    assert.ok(blueprint.entities.LiveTournament);
    assert.ok(blueprint.entities.LiveTournament.properties.format.enum.includes('combination'));
    assert.ok(blueprint.entities.LiveTournamentMatch);
    assert.ok(blueprint.entities.LiveTournamentMatch.properties.poolName);
    assert.ok(blueprint.entities.TournamentScorekeeper);
    assert.ok(blueprint.firestore['/tournaments/{tournamentId}']);
    assert.ok(blueprint.firestore['/tournaments/{tournamentId}/matches/{matchId}']);
    assert.ok(blueprint.firestore['/tournaments/{tournamentId}/scorekeepers/{scorekeeperEmail}']);
  });

  it('maintains fixed slot-based match order M1-M12 across team renames, supports overrides/reset, and exports matching Vector PDF', () => {
    const initialRosters: Record<string, string[]> = {
      'Pool A': ['Alpha A1', 'Alpha A2', 'Alpha A3', 'Alpha A4'],
      'Pool B': ['Beta B1', 'Beta B2', 'Beta B3', 'Beta B4']
    };
    const renamedRosters: Record<string, string[]> = {
      'Pool A': [
        'Zebra International Public School',
        'Aarav Memorial Sports Academy',
        'Maverick Kids Football Club',
        'Beacon Heritage High School'
      ],
      'Pool B': [
        'St. Xavier Convent Ground Zero',
        'Deccan United Junior Strikers',
        'Chinmaya Vidyalaya Senior Wing',
        'Apex Champions Sports Foundation'
      ]
    };

    const baseConfig = {
      organizationName: 'SmartPE India',
      tournamentName: 'Interschool Champions League 2026',
      subTitle: 'Football U-8 Championship',
      sport: 'Football',
      category: 'U-8',
      venue: 'Main Turf Arena',
      startDate: '2026-12-13',
      startTime: '08:30',
      format: 'combination' as const,
      paperSize: 'A4' as const,
      viewMode: 'round-robin-pools' as const,
      teamsList: [...initialRosters['Pool A'], ...initialRosters['Pool B']],
      courtsCount: 2,
      courtNames: ['Pitch North', 'Pitch South'],
      poolCount: 2 as const,
      matchDurationMins: 25,
      restGapMins: 5,
      thirdPlaceEnabled: true,
      tieBreakerRule: 'Tie-Breaker: 1. Pts  2. Head-to-Head  3. GD  4. GF',
      directorName: 'Coach Vikram',
      chiefRefereeName: 'Referee Priya',
      slotRosters: initialRosters
    };

    const initialDraw = buildPoolsAndStandings(baseConfig);
    const renamedDraw = buildPoolsAndStandings({
      ...baseConfig,
      teamsList: [...renamedRosters['Pool A'], ...renamedRosters['Pool B']],
      slotRosters: renamedRosters
    });

    assert.equal(initialDraw.pools.length, 2);
    assert.equal(renamedDraw.pools.length, 2);

    // Unplayed standings stay locked to Slot 1..4 order (never alphabetically re-sorted)
    assert.deepEqual(
      renamedDraw.pools[0].standings.map((s) => s.team),
      renamedRosters['Pool A']
    );
    assert.deepEqual(
      renamedDraw.pools[0].standings.map((s) => s.slot),
      [1, 2, 3, 4]
    );

    // Every pool match keeps exact same matchCode, roundNumber, slots, time, and custom pitch name after renaming
    const initialFlat = initialDraw.pools.flatMap((p) => p.matches).sort((a, b) => a.id - b.id);
    const renamedFlat = renamedDraw.pools.flatMap((p) => p.matches).sort((a, b) => a.id - b.id);
    assert.equal(initialFlat.length, 12);
    assert.equal(renamedFlat.length, 12);

    initialFlat.forEach((m, idx) => {
      const rm = renamedFlat[idx];
      assert.equal(rm.matchCode, m.matchCode);
      assert.equal(rm.roundNumber, m.roundNumber);
      assert.equal(rm.slot1, m.slot1);
      assert.equal(rm.slot2, m.slot2);
      assert.equal(rm.time, m.time);
      assert.equal(rm.court, m.court);
      assert.ok(rm.court === 'Pitch North' || rm.court === 'Pitch South');
    });

    // Verify manual matchOverrides (including TP-1 3rd Place / Bronze & FINAL) and reset behavior
    const overriddenDraw = buildPoolsAndStandings({
      ...baseConfig,
      teamsList: [...renamedRosters['Pool A'], ...renamedRosters['Pool B']],
      slotRosters: renamedRosters,
      matchOverrides: {
        M1: { time: '09:15', court: 'Pitch South' },
        'TP-1': { stage: 'Bronze Medal Match', time: '14:30', court: 'Pitch South' },
        FINAL: { stage: 'Grand Finale U-8', time: '15:15', court: 'Pitch North' }
      }
    });

    const m1 = overriddenDraw.pools[0].matches.find((m) => m.matchCode === 'M1')!;
    assert.equal(m1.time, '09:15');
    assert.equal(m1.court, 'Pitch South');
    assert.equal(overriddenDraw.playoffTree?.thirdPlaceMatch?.stage, 'Bronze Medal Match');
    assert.equal(overriddenDraw.playoffTree?.thirdPlaceMatch?.time, '14:30');
    assert.equal(overriddenDraw.playoffTree?.rounds[1].matches[0].stage, 'Grand Finale U-8');
    assert.equal(overriddenDraw.playoffTree?.rounds[1].matches[0].time, '15:15');

    // Resetting overrides restores default schedule
    const resetDraw = buildPoolsAndStandings({
      ...baseConfig,
      teamsList: [...renamedRosters['Pool A'], ...renamedRosters['Pool B']],
      slotRosters: renamedRosters,
      matchOverrides: {}
    });
    assert.equal(resetDraw.pools[0].matches.find((m) => m.matchCode === 'M1')!.time, initialFlat[0].time);
    assert.equal(resetDraw.playoffTree?.thirdPlaceMatch?.stage, '3rd Place / Bronze');

    // buildSlotRostersFromTeams splits 8 teams into 2 explicit pools cleanly
    const builtRosters = buildSlotRostersFromTeams(renamedRosters['Pool A'].concat(renamedRosters['Pool B']), 2);
    assert.equal(Object.keys(builtRosters).length, 2);
    assert.equal(builtRosters['Pool A'].length, 4);
    assert.equal(builtRosters['Pool B'].length, 4);

    // Pure Vector PDF builds cleanly from live state without throwing
    const pdfResult = buildTournamentVectorPdf({
      ...baseConfig,
      teamsList: [...renamedRosters['Pool A'], ...renamedRosters['Pool B']],
      slotRosters: renamedRosters,
      matchOverrides: {
        'TP-1': { stage: '3rd Place / Bronze', time: '14:30', court: 'Pitch South' }
      }
    });
    assert.ok(pdfResult.pageCount >= 2);
    assert.ok(pdfResult.fileName.endsWith('.pdf'));
  });
});
