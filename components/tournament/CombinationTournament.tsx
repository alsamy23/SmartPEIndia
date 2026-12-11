import React, { useEffect, useState, useMemo, useRef } from 'react';
import {
  Layers, Trophy, Clock, Printer,
  Share2, FileText, Sparkles, CheckCircle2,
  Users, Download, FileSpreadsheet, Image as ImageIcon, Save,
  ChevronDown, ChevronUp, Info, SlidersHorizontal
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { User as FirebaseUser } from 'firebase/auth';
import { toast } from '../../services/toast.ts';
import { trackEvent } from '../../services/analytics.ts';
import TournamentPrintPreviewModal from './TournamentPrintPreviewModal.tsx';
import LiveTournamentControlBar from './LiveTournamentControlBar.tsx';
import {
  LiveTournament,
  LiveTournamentMatch,
  computeLiveRoundRobinStandings,
  extractAvailableCourts,
  resolveCombinationLiveMatches,
  stripSeedPrefix
} from './liveBracketResolver.ts';
import {
  buildLiveShareUrl,
  formatTournamentErrorMessage,
  getActiveLiveTournamentId,
  publishCombinationTournament,
  setActiveLiveTournamentId,
  subscribeToLiveTournament,
  updateMatchLiveResult,
  updateTournamentVisibilityAndStatus
} from '../../services/tournamentLiveService.ts';
import { safeOpenExternal, downloadBlobFile } from '../../utils/safeBrowser.ts';
import {
  CombinationPoolSelection,
  TournamentPdfConfig,
  buildPoolsAndStandings,
  exportTournamentToCsv,
  formatDisplayDate,
  getRecommendedCombinationPoolCount,
  resolveCombinationPoolCount
} from './tournamentDrawEngine.ts';
import { buildTournamentVectorPdf } from './TournamentVectorPdf.ts';

interface CombinationTournamentProps {
  user?: FirebaseUser | null;
  onOpenAuth?: () => void;
  onOpenLiveView?: (tournamentId: string) => void;
  sport?: string;
  setSport?: (val: string) => void;
  venue?: string;
  courtsCount?: number;
  tournamentName: string;
  setTournamentName: (val: string) => void;
  subTitle: string;
  setSubTitle: (val: string) => void;
  category: string;
  setCategory: (val: string) => void;
  startDate: string;
  setStartDate: (val: string) => void;
  numTeams: number;
  setNumTeams: (val: number) => void;
  teamsList: string[];
  setTeamsList: React.Dispatch<React.SetStateAction<string[]>>;
  poolCountMode?: CombinationPoolSelection;
  setPoolCountMode?: (val: CombinationPoolSelection) => void;
}

const POOL_SIZE_PRESETS = [8, 10, 12, 16, 24];

export const CombinationTournament: React.FC<CombinationTournamentProps> = ({
  user = null,
  onOpenAuth,
  onOpenLiveView,
  sport: controlledSport,
  setSport: setControlledSport,
  venue = 'School Main Sports Ground',
  courtsCount = 2,
  tournamentName,
  subTitle,
  category,
  startDate,
  numTeams,
  setNumTeams,
  teamsList,
  setTeamsList,
  poolCountMode: controlledPoolCountMode,
  setPoolCountMode: setControlledPoolCountMode
}) => {
  const [combType, setCombType] = useState<'league-knockout' | 'knockout-league'>('league-knockout');
  const [localSport, setLocalSport] = useState<string>('Football');
  const sport = controlledSport ?? localSport;
  void setControlledSport;
  void setLocalSport;

  const [localPoolCountMode, setLocalPoolCountMode] = useState<CombinationPoolSelection>('auto');
  const poolCountMode = controlledPoolCountMode ?? localPoolCountMode;
  const setPoolCountMode = setControlledPoolCountMode ?? setLocalPoolCountMode;

  const [startTime, setStartTime] = useState('08:30');
  const [showTeamEditor, setShowTeamEditor] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const captureRef = useRef<HTMLDivElement>(null);

  // Live Firebase Tournament State
  const [liveTournamentId, setLiveTournamentId] = useState<string | null>(null);
  const [liveTournament, setLiveTournament] = useState<LiveTournament | null>(null);
  const [liveMatches, setLiveMatches] = useState<LiveTournamentMatch[]>([]);
  const [isPublishingLive, setIsPublishingLive] = useState(false);
  const [localScores, setLocalScores] = useState<Record<string, { score1: number | null; score2: number | null }>>({});
  const [savingMatchKey, setSavingMatchKey] = useState<string | null>(null);
  const syncTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    return () => {
      Object.values(syncTimersRef.current).forEach((t) => clearTimeout(t));
    };
  }, []);

  useEffect(() => {
    if (!user?.uid) {
      setLiveTournamentId(null);
      return;
    }
    const savedId = getActiveLiveTournamentId(user.uid, 'combination');
    if (savedId) {
      setLiveTournamentId(savedId);
    }
  }, [user?.uid]);

  useEffect(() => {
    if (!liveTournamentId) {
      setLiveTournament(null);
      setLiveMatches([]);
      return;
    }
    const unsub = subscribeToLiveTournament(liveTournamentId, {
      onTournament: (docData) => {
        setLiveTournament(docData);
        if (!docData && user?.uid) {
          setActiveLiveTournamentId(user.uid, 'combination', null);
          setLiveTournamentId(null);
        }
      },
      onMatches: (matchesData) => {
        setLiveMatches(matchesData);
        if (matchesData.length > 0) {
          setLocalScores((prev) => {
            const next = { ...prev };
            matchesData.forEach((m) => {
              if (m.score1 !== null || m.score2 !== null) {
                next[m.id] = { score1: m.score1, score2: m.score2 };
              }
            });
            return next;
          });
        }
      },
      onError: (err) => {
        console.error('Live combination sync error:', err);
      }
    });
    return () => unsub();
  }, [liveTournamentId, user?.uid]);

  const getSchoolName = () => {
    try {
      return localStorage.getItem('smartpe_school_name') || "SHRADDHA CHILDREN'S ACADEMY";
    } catch {
      return "SHRADDHA CHILDREN'S ACADEMY";
    }
  };

  // Team roster & group division helpers
  const recommendedPoolCount = useMemo(
    () => getRecommendedCombinationPoolCount(teamsList.length),
    [teamsList.length]
  );

  const effectivePoolCount = useMemo(
    () => resolveCombinationPoolCount(teamsList.length, poolCountMode),
    [teamsList.length, poolCountMode]
  );

  const handleNumTeamsChange = (rawCount: number) => {
    const clean = Math.max(2, Math.min(64, Math.floor(Number.isFinite(rawCount) ? rawCount : 8)));
    setNumTeams(clean);
    setTeamsList((prev) => {
      const next = [...prev];
      if (clean > next.length) {
        for (let i = next.length; i < clean; i++) {
          next.push(`Team ${i + 1}`);
        }
      } else {
        next.length = clean;
      }
      return next;
    });
  };

  const handleTeamNameChange = (idx: number, val: string) => {
    setTeamsList((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
  };

  // Master Stage 1 + Stage 2 generation from shared tournamentDrawEngine (1:1 parity with PDF, Print & CSV)
  const drawBundle = useMemo(() => {
    return buildPoolsAndStandings({
      organizationName: getSchoolName(),
      tournamentName,
      subTitle,
      sport,
      category,
      venue,
      startDate,
      startTime,
      format: 'combination',
      paperSize: 'A4',
      viewMode: 'round-robin-pools',
      teamsList,
      courtsCount,
      poolCount: effectivePoolCount,
      matchDurationMins: 35,
      restGapMins: 10
    });
  }, [tournamentName, subTitle, sport, category, venue, startDate, startTime, teamsList, courtsCount, effectivePoolCount]);

  // Flatten chronological Stage 1 pool matches with local score overlays
  const poolMatches = useMemo(() => {
    const all = drawBundle.pools.flatMap((pool, poolIdx) =>
      pool.matches.map((m) => {
        const docId = `m_pool_${m.id}`;
        const saved = localScores[docId];
        const s1 = saved?.score1 ?? null;
        const s2 = saved?.score2 ?? null;
        return {
          id: m.id,
          docId,
          poolName: pool.poolName,
          zoneLabel: drawBundle.pools.length === 1 ? 'Single Group' : `${pool.poolName} (Zone ${poolIdx + 1})`,
          roundNumber: m.roundNumber || 1,
          matchId: m.matchCode,
          team1: m.team1,
          team2: m.team2,
          time: m.time,
          court: m.court,
          score1: s1,
          score2: s2,
          completed: s1 !== null && s2 !== null
        };
      })
    );
    return all.sort((a, b) => a.id - b.id);
  }, [drawBundle.pools, localScores]);

  // Stage 1 Pool Cards with live computed standings inside each group
  const pools = useMemo(() => {
    return drawBundle.pools.map((pool, poolIdx) => {
      const groupMatches = poolMatches.filter((m) => m.poolName === pool.poolName);
      const syntheticMatches: LiveTournamentMatch[] = groupMatches.map((m, idx) => ({
        id: m.docId,
        tournamentId: liveTournamentId || 'local',
        matchNumber: m.id,
        matchCode: m.matchId,
        stage: m.poolName,
        poolName: m.poolName,
        roundIndex: m.roundNumber - 1,
        roundNumber: m.roundNumber,
        matchIndexInRound: idx,
        team1: m.team1,
        team2: m.team2,
        date: startDate,
        time: m.time,
        court: m.court,
        score1: m.score1,
        score2: m.score2,
        winner:
          m.completed && m.score1 !== null && m.score2 !== null
            ? m.score1 > m.score2
              ? m.team1
              : m.score2 > m.score1
              ? m.team2
              : null
            : null,
        loser: null,
        status: m.completed ? ('completed' as const) : ('upcoming' as const),
        updatedAt: ''
      }));
      const liveStandings = computeLiveRoundRobinStandings(pool.teams, syntheticMatches, 3, 1, 0);
      const anyMatchPlayed = groupMatches.some((m) => m.completed);
      return {
        shortLabel: pool.poolName,
        name: drawBundle.pools.length === 1 ? 'Pool A (Single Group)' : `${pool.poolName} (Zone ${poolIdx + 1})`,
        teams: pool.teams,
        standings: liveStandings,
        anyMatchPlayed,
        matchesCount: groupMatches.length
      };
    });
  }, [drawBundle.pools, poolMatches, liveTournamentId, startDate]);

  // Base Playoff Stage Matches derived dynamically from drawBundle.playoffTree
  const basePlayoffMatches = useMemo(() => {
    const tree = drawBundle.playoffTree;
    if (!tree) return [];
    const list: Array<{
      id: number;
      docId: string;
      roundIndex: number;
      matchIndexInRound: number;
      roundName: string;
      name: string;
      team1: string;
      team2: string;
      time: string;
      court: string;
      score1: number | null;
      score2: number | null;
      completed: boolean;
    }> = [];

    tree.rounds.forEach((round) => {
      round.matches.forEach((m) => {
        if (m.isBye) return;
        const docId = `m_${m.matchCode}`;
        const saved = localScores[docId];
        const s1 = saved?.score1 ?? null;
        const s2 = saved?.score2 ?? null;
        list.push({
          id: m.id,
          docId,
          roundIndex: round.roundIndex + 1,
          matchIndexInRound: m.matchIndexInRound,
          roundName: m.stage || round.roundName,
          name: m.matchCode,
          team1: m.team1,
          team2: m.team2,
          time: m.time,
          court: m.court,
          score1: s1,
          score2: s2,
          completed: s1 !== null && s2 !== null
        });
      });
    });
    return list;
  }, [drawBundle.playoffTree, localScores]);

  // Resolved playoff teams (auto-populated whenever pool or QF/SF matches finish!)
  const playoffMatches = useMemo(() => {
    const syntheticLive: LiveTournamentMatch[] = [
      ...poolMatches.map((m, idx) => ({
        id: m.docId,
        tournamentId: liveTournamentId || 'local',
        matchNumber: m.id,
        matchCode: m.matchId,
        stage: m.poolName,
        poolName: m.poolName,
        roundIndex: 0,
        roundNumber: 1,
        matchIndexInRound: idx,
        team1: m.team1,
        team2: m.team2,
        date: startDate,
        time: m.time,
        court: m.court,
        score1: m.score1,
        score2: m.score2,
        winner:
          m.completed && m.score1 !== null && m.score2 !== null
            ? m.score1 > m.score2
              ? m.team1
              : m.score2 > m.score1
              ? m.team2
              : null
            : null,
        loser: null,
        status: m.completed ? ('completed' as const) : ('upcoming' as const),
        updatedAt: ''
      })),
      ...basePlayoffMatches.map((pm) => ({
        id: pm.docId,
        tournamentId: liveTournamentId || 'local',
        matchNumber: pm.id,
        matchCode: pm.name,
        stage: pm.roundName,
        poolName: null,
        roundIndex: pm.roundIndex,
        roundNumber: pm.roundIndex + 1,
        matchIndexInRound: pm.matchIndexInRound,
        team1: pm.team1,
        team2: pm.team2,
        date: startDate,
        time: pm.time,
        court: pm.court,
        score1: pm.score1,
        score2: pm.score2,
        winner: null,
        loser: null,
        status: pm.completed ? ('completed' as const) : ('upcoming' as const),
        updatedAt: ''
      }))
    ];
    const resolved = resolveCombinationLiveMatches(syntheticLive, 3, 1, 0);
    const byId = new Map(resolved.map((r) => [r.id, r]));
    return basePlayoffMatches.map((pm) => {
      const r = byId.get(pm.docId);
      return {
        ...pm,
        resolvedTeam1: r?.resolvedTeam1 || pm.team1,
        resolvedTeam2: r?.resolvedTeam2 || pm.team2,
        isReady: Boolean(r?.isTeam1Ready && r?.isTeam2Ready)
      };
    });
  }, [poolMatches, basePlayoffMatches, liveTournamentId, startDate]);

  // Group Stage 2 matches dynamically by round column
  const playoffColumns = useMemo(() => {
    const byRound = new Map<number, {
      roundIndex: number;
      roundName: string;
      isFinal: boolean;
      matches: typeof playoffMatches;
      byeAdvances: string[];
    }>();

    playoffMatches.forEach((pm) => {
      const existing = byRound.get(pm.roundIndex);
      if (existing) {
        existing.matches.push(pm);
      } else {
        byRound.set(pm.roundIndex, {
          roundIndex: pm.roundIndex,
          roundName: pm.roundName,
          isFinal: pm.name === 'FINAL' || pm.roundName.toLowerCase().includes('final') && !pm.roundName.toLowerCase().includes('semi') && !pm.roundName.toLowerCase().includes('quarter'),
          matches: [pm],
          byeAdvances: []
        });
      }
    });

    // Attach R1 Bye info when poolCount === 3
    if (drawBundle.playoffTree) {
      drawBundle.playoffTree.rounds.forEach((r) => {
        const col = byRound.get(r.roundIndex + 1);
        if (!col) return;
        const byes = r.matches
          .filter((m) => m.isBye && m.advancesTeam)
          .map((m) => m.advancesTeam as string);
        if (byes.length > 0) {
          col.byeAdvances = byes;
        }
      });
    }

    return Array.from(byRound.values()).sort((a, b) => a.roundIndex - b.roundIndex);
  }, [playoffMatches, drawBundle.playoffTree]);

  const playoffSequenceLabel = useMemo(() => {
    if (playoffColumns.length === 0) return 'Championship Final';
    return playoffColumns.map((c) => c.roundName).join(' → ');
  }, [playoffColumns]);

  const availableLiveCourts = useMemo(() => {
    if (liveMatches.length > 0) {
      return extractAvailableCourts(liveMatches, courtsCount);
    }
    const seen = new Set<string>();
    poolMatches.forEach((m) => seen.add(m.court));
    return Array.from(seen).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  }, [liveMatches, poolMatches, courtsCount]);

  const [selectedPoolFilter, setSelectedPoolFilter] = useState<string>('all');

  // Reset pool filter if pool count shrinks and selected pool no longer exists
  useEffect(() => {
    if (selectedPoolFilter === 'all') return;
    const stillExists = pools.some(
      (p) => p.shortLabel.toLowerCase() === selectedPoolFilter.toLowerCase()
    );
    if (!stillExists) {
      setSelectedPoolFilter('all');
    }
  }, [pools, selectedPoolFilter]);

  const filteredPoolMatches = useMemo(() => {
    if (selectedPoolFilter === 'all') return poolMatches;
    return poolMatches.filter((m) => m.poolName.toLowerCase() === selectedPoolFilter.toLowerCase());
  }, [poolMatches, selectedPoolFilter]);

  const handlePublishOrSyncLive = async (forceCreateNew = false): Promise<boolean> => {
    if (!user) {
      toast.error('Please sign in first to save & publish a live combination tournament link.');
      onOpenAuth?.();
      return false;
    }
    if (!user.emailVerified) {
      toast.error('Please verify your email first (click "Send Verification Email" in the Live Sync bar) to save to Firebase.');
      return false;
    }
    if (poolMatches.length === 0) {
      toast.error('Add at least 2 teams to generate combination fixtures first.');
      return false;
    }
    setIsPublishingLive(true);
    try {
      const targetExistingId = forceCreateNew ? null : liveTournamentId;
      const published = await publishCombinationTournament({
        existingTournamentId: targetExistingId,
        tournamentName,
        subTitle,
        sport,
        category,
        venue,
        startDate,
        startTime,
        combinationType: combType,
        winPoints: 3,
        drawPoints: 1,
        lossPoints: 0,
        courtsCount,
        teamsList,
        poolMatches: poolMatches.map((m) => ({
          id: m.id,
          poolName: m.poolName,
          matchCode: m.matchId,
          team1: m.team1,
          team2: m.team2,
          time: m.time,
          date: startDate,
          court: m.court,
          score1: m.score1,
          score2: m.score2,
          completed: m.completed
        })),
        playoffMatches: basePlayoffMatches.map((pm, idx) => {
          const resolvedPm = playoffMatches[idx];
          const t1 = resolvedPm?.resolvedTeam1 || pm.team1;
          const t2 = resolvedPm?.resolvedTeam2 || pm.team2;
          let winner: string | null = null;
          let loser: string | null = null;
          if (pm.completed && pm.score1 !== null && pm.score2 !== null) {
            if (pm.score1 > pm.score2) {
              winner = stripSeedPrefix(t1);
              loser = stripSeedPrefix(t2);
            } else if (pm.score2 > pm.score1) {
              winner = stripSeedPrefix(t2);
              loser = stripSeedPrefix(t1);
            }
          }
          return {
            id: pm.id,
            matchCode: pm.name,
            roundName: pm.roundName,
            roundIndex: pm.roundIndex,
            matchIndexInRound: pm.matchIndexInRound,
            team1: pm.team1,
            team2: pm.team2,
            time: pm.time,
            date: startDate,
            court: pm.court,
            score1: pm.score1,
            score2: pm.score2,
            winner,
            loser,
            completed: pm.completed
          };
        })
      });
      setLiveTournamentId(published.id);
      setLiveTournament(published);
      toast.success(
        targetExistingId
          ? 'Combination tournament fixtures & scores saved to Firebase!'
          : 'Combination tournament auto-saved to Firebase! Share the Live Link with schools.'
      );
      trackEvent('tool_used', { tool_name: 'Live Combination Publisher' });
      return true;
    } catch (err: unknown) {
      toast.error(formatTournamentErrorMessage(err, 'Failed to publish live combination tournament.'));
      return false;
    } finally {
      setIsPublishingLive(false);
    }
  };

  const handleTogglePublicLive = async (nextPublic: boolean) => {
    if (!liveTournamentId) return;
    try {
      await updateTournamentVisibilityAndStatus(liveTournamentId, {
        isPublicLive: nextPublic,
        status: nextPublic ? 'live' : 'paused'
      });
      toast.success(nextPublic ? 'Public live link resumed.' : 'Public live link paused.');
    } catch (err: unknown) {
      toast.error(formatTournamentErrorMessage(err, 'Failed to update public visibility.'));
    }
  };

  const syncMatchScoreToFirebase = async (
    docId: string,
    team1: string,
    team2: string,
    score1: number | null,
    score2: number | null,
    silent = false
  ) => {
    if (!liveTournamentId || !user?.emailVerified || liveTournament?.ownerUid !== user.uid) return;
    const isCompleted = score1 !== null && score2 !== null;
    const status = isCompleted ? 'completed' : score1 !== null || score2 !== null ? 'live' : 'upcoming';
    let winner: string | null = null;
    let loser: string | null = null;
    if (isCompleted && score1 !== null && score2 !== null) {
      if (score1 > score2) {
        winner = stripSeedPrefix(team1);
        loser = stripSeedPrefix(team2);
      } else if (score2 > score1) {
        winner = stripSeedPrefix(team2);
        loser = stripSeedPrefix(team1);
      }
    }
    setSavingMatchKey(docId);
    try {
      await updateMatchLiveResult(liveTournamentId, docId, {
        score1,
        score2,
        winner,
        loser,
        status,
        updatedByName: user.displayName || user.email?.split('@')[0] || 'Organizer'
      });
      if (!silent) {
        toast.success('Match score saved live to Firebase!');
      }
    } catch (err: unknown) {
      toast.error(formatTournamentErrorMessage(err, 'Failed to update match score.'));
    } finally {
      setSavingMatchKey(null);
    }
  };

  const handleScoreInputChange = (
    docId: string,
    team1: string,
    team2: string,
    raw1: string,
    raw2: string
  ) => {
    const p1 = raw1 === '' ? null : parseInt(raw1, 10);
    const p2 = raw2 === '' ? null : parseInt(raw2, 10);
    const clean1 = p1 !== null && !Number.isNaN(p1) ? Math.max(0, Math.min(999, p1)) : null;
    const clean2 = p2 !== null && !Number.isNaN(p2) ? Math.max(0, Math.min(999, p2)) : null;

    setLocalScores((prev) => ({
      ...prev,
      [docId]: { score1: clean1, score2: clean2 }
    }));

    if (liveTournament && user?.emailVerified && liveTournament.ownerUid === user.uid) {
      if (syncTimersRef.current[docId]) {
        clearTimeout(syncTimersRef.current[docId]);
      }
      syncTimersRef.current[docId] = setTimeout(() => {
        syncMatchScoreToFirebase(docId, team1, team2, clean1, clean2, true);
      }, 900);
    }
  };

  const buildPdfConfig = (): TournamentPdfConfig => ({
    organizationName: getSchoolName(),
    tournamentName,
    subTitle,
    sport,
    category,
    venue,
    startDate,
    startTime,
    format: 'combination',
    paperSize: 'A4',
    viewMode: 'round-robin-pools',
    teamsList,
    courtsCount,
    poolCount: effectivePoolCount,
    matchDurationMins: 35,
    restGapMins: 10,
    existingMatches: [
      ...poolMatches.map((m) => ({
        name: m.matchId,
        roundName: m.poolName,
        poolName: m.poolName,
        team1: m.team1,
        team2: m.team2,
        date: startDate,
        time: m.time,
        court: m.court,
        score1: m.score1,
        score2: m.score2,
        completed: m.completed
      })),
      ...playoffMatches.map((pm) => ({
        name: pm.name,
        roundName: pm.roundName,
        team1: pm.resolvedTeam1,
        team2: pm.resolvedTeam2,
        date: startDate,
        time: pm.time,
        court: pm.court,
        score1: pm.score1,
        score2: pm.score2,
        completed: pm.completed
      }))
    ]
  });

  const handleDownloadPdf = () => {
    setIsExporting(true);
    try {
      const { doc, fileName } = buildTournamentVectorPdf(buildPdfConfig());
      doc.save(fileName);
      toast.success('Combination Vector PDF downloaded!');
      trackEvent('resource_downloaded', {
        resource_name: `Combination Tournament PDF (${sport})`,
        resource_type: 'Tournament Fixtures',
        format: 'pdf'
      });
    } catch (err) {
      console.error('Combination PDF error:', err);
      toast.error('Failed to generate PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadCsv = () => {
    try {
      const csv = exportTournamentToCsv(buildPdfConfig());
      const safeName = (tournamentName || 'Combination').replace(/[^a-z0-9]+/gi, '_');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      downloadBlobFile(blob, `${safeName}_Combination.csv`);
      toast.success('Combination CSV exported!');
    } catch (err) {
      console.error('Combination CSV error:', err);
      toast.error('Failed to export CSV.');
    }
  };

  const handleDownloadPng = async () => {
    if (!captureRef.current) {
      toast.error('Sheet is not ready for image export.');
      return;
    }
    setIsExporting(true);
    try {
      const dataUrl = await toPng(captureRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        width: 1200,
        skipFonts: true
      });
      const safeName = (tournamentName || 'Combination').replace(/[^a-z0-9]+/gi, '_');
      const link = document.createElement('a');
      link.download = `${safeName}_Combination.png`;
      link.href = dataUrl;
      link.click();
      toast.success('High-res PNG downloaded!');
    } catch (err) {
      console.error('Combination PNG error:', err);
      toast.error('Failed to export PNG.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportWord = () => {
    try {
      const esc = (v: string | number | null | undefined) =>
        String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const poolHtml = pools
        .map(
          (p) =>
            `<div style="margin-bottom:10px;"><b>${esc(p.name)}</b>: ${p.teams.map(esc).join(', ')}</div>`
        )
        .join('');
      const matchRows = poolMatches
        .map(
          (m) =>
            `<tr><td>${esc(m.matchId)}</td><td>${esc(m.poolName)}</td><td>${esc(m.time)}</td><td>${esc(m.court)}</td><td><b>${esc(m.team1)}</b></td><td>vs</td><td><b>${esc(m.team2)}</b></td></tr>`
        )
        .join('');
      const playoffRows = playoffMatches
        .map(
          (pm) =>
            `<tr><td><b>${esc(pm.name)}</b></td><td>${esc(pm.roundName)}</td><td>${esc(pm.time)}</td><td>${esc(pm.resolvedTeam1)}</td><td>vs</td><td>${esc(pm.resolvedTeam2)}</td></tr>`
        )
        .join('');
      const html = `<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"/><title>${esc(tournamentName)}</title><style>body{font-family:Calibri,Arial,sans-serif;color:#0f172a;padding:18px;}h1{color:#0D2B52;font-size:20px;margin-bottom:4px;}table{width:100%;border-collapse:collapse;margin:12px 0;font-size:11px;}th{background:#0D2B52;color:#fff;padding:6px;border:1px solid #cbd5e1;text-align:left;}td{padding:6px;border:1px solid #cbd5e1;}</style></head><body><h1>${esc(tournamentName)} (${esc(category)})</h1><p>${esc(getSchoolName())} | ${esc(sport)} | ${esc(venue)} | ${esc(formatDisplayDate(startDate))} | ${effectivePoolCount} ${effectivePoolCount === 1 ? 'Group' : 'Groups'}</p><h3>Stage 1: Pool Division (${effectivePoolCount} ${effectivePoolCount === 1 ? 'Group' : 'Pools'})</h3>${poolHtml}<h3>Intra-Pool Schedule</h3><table><thead><tr><th>Match</th><th>Pool</th><th>Time</th><th>Court</th><th>Team 1</th><th></th><th>Team 2</th></tr></thead><tbody>${matchRows}</tbody></table><h3>Stage 2: Playoff Bracket (${esc(playoffSequenceLabel)})</h3><table><thead><tr><th>Code</th><th>Stage</th><th>Time</th><th>Team 1</th><th></th><th>Team 2</th></tr></thead><tbody>${playoffRows}</tbody></table></body></html>`;
      const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
      const safeName = (tournamentName || 'Combination').replace(/[^a-z0-9]+/gi, '_');
      downloadBlobFile(blob, `${safeName}_Combination.doc`);
      toast.success('Word (.doc) document downloaded!');
    } catch (err) {
      console.error('Combination Word error:', err);
      toast.error('Failed to export Word document.');
    }
  };

  const handleWhatsAppQuickShare = () => {
    const liveShareLine = liveTournament
      ? `\n\n🔴 *LIVE SCORES & PLAYOFF LINK:*\n${buildLiveShareUrl(liveTournament.id)}`
      : '';
    const poolLabelSummary = pools.map((p) => p.shortLabel).join(', ');
    const text =
`🏆 *COMBINATION TOURNAMENT FIXTURES (${combType === 'league-knockout' ? 'League-cum-Knockout' : 'Knockout-cum-League'})*
📌 *Tournament:* ${tournamentName} (${category})
⚽ *Sport:* ${sport} | 📅 *Date:* ${startDate}
👥 *Teams:* ${teamsList.length} divided into ${effectivePoolCount} ${effectivePoolCount === 1 ? 'Group' : 'Pools'} (${poolLabelSummary})
🎯 *Stage 1:* Intra-pool Round Robin League (${poolMatches.length} matches)
🏅 *Stage 2:* Knockout (${playoffSequenceLabel})
CBSE-aligned PE Unit 1 format.${liveShareLine}`;

    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    safeOpenExternal(url, 'Opening WhatsApp with combination fixtures summary!');
  };

  const poolSizesText = useMemo(() => {
    if (pools.length === 0) return '0';
    const sizes = pools.map((p) => p.teams.length);
    const minS = Math.min(...sizes);
    const maxS = Math.max(...sizes);
    return minS === maxS ? `${minS} teams/pool` : `${minS}–${maxS} teams/pool`;
  }, [pools]);

  const poolGridClass =
    pools.length === 1
      ? 'sm:grid sm:grid-cols-1 max-w-xl'
      : pools.length === 2
      ? 'sm:grid sm:grid-cols-2'
      : pools.length === 3
      ? 'sm:grid sm:grid-cols-3'
      : 'sm:grid sm:grid-cols-2 lg:grid-cols-4';

  const groupSelectOptions: Array<{
    value: CombinationPoolSelection;
    label: string;
    sub: string;
    disabled?: boolean;
    disabledTitle?: string;
  }> = [
    {
      value: 'auto',
      label: `Auto (Recommended → ${recommendedPoolCount} ${recommendedPoolCount === 1 ? 'Group' : 'Groups'})`,
      sub: 'Smart CBSE sizing'
    },
    ...(teamsList.length <= 5
      ? [
          {
            value: 1 as const,
            label: '1 Group',
            sub: 'Single league + Final',
            disabled: teamsList.length < 2,
            disabledTitle: 'Requires at least 2 teams'
          }
        ]
      : []),
    {
      value: 2,
      label: '2 Groups',
      sub: 'Pools A & B → Semi-Finals',
      disabled: teamsList.length < 4,
      disabledTitle: 'Requires at least 4 teams (2 per group)'
    },
    {
      value: 3,
      label: '3 Groups',
      sub: 'Pools A–C → Play-In + SF',
      disabled: teamsList.length < 6,
      disabledTitle: 'Requires at least 6 teams (2 per group)'
    },
    {
      value: 4,
      label: '4 Groups',
      sub: 'Pools A–D → Quarter-Finals',
      disabled: teamsList.length < 8,
      disabledTitle: 'Requires at least 8 teams (2 per group)'
    },
    {
      value: 8,
      label: '8 Groups',
      sub: 'Pools A–H → Round of 16',
      disabled: teamsList.length < 16,
      disabledTitle: 'Requires at least 16 teams (2 per group)'
    }
  ];

  const showForcedFourGroupsAdvisory =
    poolCountMode === 4 && teamsList.length >= 8 && teamsList.length <= 11;

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Top Format Selector Card */}
      <div className="bg-white p-4 sm:p-8 rounded-[2rem] sm:rounded-[2.5rem] border-2 border-slate-900 shadow-sm space-y-6">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#0D2B52] text-[#D4A017] rounded-2xl flex items-center justify-center font-black shrink-0">
              <Layers size={24} />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl md:text-2xl font-black text-slate-900 uppercase tracking-tight break-words">
                Combination Tournament Studio
              </h3>
              <p className="text-xs font-bold text-slate-500 mt-0.5">
                CBSE Class 12 Syllabus: League-cum-Knockout & Knockout-cum-League Multi-Pool Formats
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isExporting}
              className="min-h-[44px] px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm transition-all disabled:opacity-50"
            >
              <ImageIcon size={14} />
              <span>PNG</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExporting}
              className="min-h-[44px] px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm transition-all disabled:opacity-50"
            >
              <Download size={14} />
              <span>PDF</span>
            </button>

            <button
              type="button"
              onClick={handleExportWord}
              className="min-h-[44px] px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm transition-all"
            >
              <FileText size={14} />
              <span>Word (.doc)</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="min-h-[44px] px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm transition-all"
            >
              <FileSpreadsheet size={14} />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={handleWhatsAppQuickShare}
              className="min-h-[44px] px-4 py-2 bg-[#25D366] hover:bg-[#20bd5a] text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-95"
            >
              <Share2 size={14} />
              <span>WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPrintModalOpen(true)}
              className="min-h-[44px] px-4 py-2 bg-[#D4A017] hover:bg-[#b88b14] text-[#0D2B52] rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-95"
            >
              <Printer size={14} />
              <span>Print Preview</span>
            </button>
          </div>
        </div>

        {/* Format Selector Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setCombType('league-knockout')}
            className={`p-4 sm:p-5 rounded-2xl border-2 text-left transition-all ${
              combType === 'league-knockout'
                ? 'border-[#0D2B52] bg-[#0D2B52]/5 ring-2 ring-[#0D2B52]/20'
                : 'border-slate-200 hover:border-slate-300 bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black uppercase text-[#0D2B52] tracking-wider flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-[#0D2B52] text-white flex items-center justify-center text-xs">1</span>
                League-cum-Knockout (L.C.K.)
              </span>
              {combType === 'league-knockout' && <CheckCircle2 size={16} className="text-[#0D2B52] shrink-0" />}
            </div>
            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              Teams are split into {effectivePoolCount} {effectivePoolCount === 1 ? 'Pool' : 'Pools'} ({pools.map((p) => p.shortLabel.replace('Pool ', '')).join(', ')}) playing intra-pool round-robin. Top 2 teams per pool advance to {playoffSequenceLabel}.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setCombType('knockout-league')}
            className={`p-4 sm:p-5 rounded-2xl border-2 text-left transition-all ${
              combType === 'knockout-league'
                ? 'border-[#0D2B52] bg-[#0D2B52]/5 ring-2 ring-[#0D2B52]/20'
                : 'border-slate-200 hover:border-slate-300 bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black uppercase text-[#0D2B52] tracking-wider flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-[#0D2B52] text-white flex items-center justify-center text-xs">2</span>
                Knockout-cum-League (K.C.L.)
              </span>
              {combType === 'knockout-league' && <CheckCircle2 size={16} className="text-[#0D2B52] shrink-0" />}
            </div>
            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              Teams compete across {effectivePoolCount} {effectivePoolCount === 1 ? 'Zone' : 'Zones'} in preliminary knockouts to crown zone qualifiers for the final Championship Stage.
            </p>
          </button>
        </div>

        {/* Combination Setup: Teams Count, Group/Pool Selector & Team Name Editor */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Users size={16} className="text-[#0D2B52]" />
                <label htmlFor="comb-team-count" className="text-xs font-black uppercase tracking-wider text-slate-800">
                  Total Teams:
                </label>
                <input
                  id="comb-team-count"
                  type="number"
                  min={2}
                  max={64}
                  value={numTeams}
                  onChange={(e) => handleNumTeamsChange(parseInt(e.target.value, 10) || 2)}
                  className="w-16 h-9 px-2 bg-white border border-slate-300 rounded-xl text-center font-black text-sm text-[#0D2B52] outline-none focus:border-[#0D2B52]"
                />
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {POOL_SIZE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleNumTeamsChange(preset)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-black transition-all ${
                      teamsList.length === preset
                        ? 'bg-[#0D2B52] text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5">
                <Clock size={14} className="text-[#0D2B52]" />
                <label htmlFor="comb-start-time" className="text-[11px] font-black uppercase text-slate-600">
                  Start:
                </label>
                <input
                  id="comb-start-time"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value || '08:30')}
                  className="text-xs font-black text-slate-900 bg-transparent outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowTeamEditor((v) => !v)}
                className="min-h-[38px] px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl text-xs font-black uppercase tracking-wider text-[#0D2B52] flex items-center gap-1.5 transition-all"
              >
                <span>Edit Teams ({teamsList.length})</span>
                {showTeamEditor ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            </div>
          </div>

          {showTeamEditor && (
            <div className="pt-3 border-t border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                  Team / School Names (Snake-seeded fairly across {effectivePoolCount} {effectivePoolCount === 1 ? 'Group' : 'Groups'})
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-60 overflow-y-auto pr-1">
                {teamsList.map((team, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5">
                    <span className="text-[10px] font-black text-slate-400 w-5 shrink-0">#{idx + 1}</span>
                    <input
                      type="text"
                      value={team}
                      onChange={(e) => handleTeamNameChange(idx, e.target.value)}
                      placeholder={`Team ${idx + 1}`}
                      aria-label={`Team ${idx + 1} name`}
                      className="w-full text-xs font-bold text-slate-900 bg-transparent outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Group / Pool Division Selector */}
          <div className="pt-3 border-t border-slate-200 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={14} className="text-[#0D2B52]" />
                <span className="text-xs font-black uppercase tracking-wider text-[#0D2B52]">
                  Number of Groups / Pools
                </span>
              </div>
              <span className="px-2.5 py-1 bg-[#0D2B52]/10 text-[#0D2B52] rounded-lg text-[11px] font-black">
                {teamsList.length} Teams → {effectivePoolCount} {effectivePoolCount === 1 ? 'Group' : 'Groups'} ({poolSizesText}) • {poolMatches.length} Pool + {playoffMatches.length} Knockout Matches
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {groupSelectOptions.map((opt) => {
                const isSelected = poolCountMode === opt.value;
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    disabled={opt.disabled}
                    title={opt.disabled ? opt.disabledTitle : opt.sub}
                    onClick={() => setPoolCountMode(opt.value)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      opt.disabled
                        ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-60'
                        : isSelected
                        ? 'bg-[#0D2B52] border-[#0D2B52] text-white shadow-sm'
                        : 'bg-white border-slate-200 hover:border-[#0D2B52]/50 text-slate-800'
                    }`}
                  >
                    <div className={`text-xs font-black leading-tight ${isSelected ? 'text-[#D4A017]' : ''}`}>
                      {opt.label}
                    </div>
                    <div className={`text-[10px] font-semibold mt-0.5 ${isSelected ? 'text-slate-200' : 'text-slate-500'}`}>
                      {opt.disabled ? opt.disabledTitle : opt.sub}
                    </div>
                  </button>
                );
              })}
            </div>

            {showForcedFourGroupsAdvisory && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950">
                <div className="flex items-start gap-2">
                  <Info size={15} className="text-amber-600 shrink-0 mt-0.5" />
                  <span className="font-semibold">
                    With {teamsList.length} teams, 4 groups puts only {poolSizesText} and qualifies almost every team. For richer league matches, <strong>2 Groups (Semi-Finals → Final)</strong> is recommended.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPoolCountMode(2)}
                  className="shrink-0 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-black uppercase tracking-wider"
                >
                  Use 2 Groups
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Save & Publish Live Combination Button */}
        <button
          type="button"
          onClick={() => handlePublishOrSyncLive(false)}
          disabled={isPublishingLive}
          className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white border-2 border-slate-900 rounded-2xl font-black text-sm uppercase tracking-widest transition-all shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] flex items-center justify-center gap-3"
        >
          <Sparkles size={18} />
          <span>{liveTournament ? 'Sync Combination Fixtures & Scores Live' : 'Generate & Save Live Combination Draw'}</span>
        </button>

        <LiveTournamentControlBar
          user={user}
          onOpenAuth={() => onOpenAuth?.()}
          onOpenLiveView={(id) => onOpenLiveView?.(id)}
          liveTournament={liveTournament}
          isPublishing={isPublishingLive}
          onPublishOrSync={() => handlePublishOrSyncLive(false).then(() => undefined)}
          onCreateNewLiveLink={() => handlePublishOrSyncLive(true).then(() => undefined)}
          onTogglePublicLive={handleTogglePublicLive}
          availableCourts={availableLiveCourts}
          formatLabel={combType === 'league-knockout' ? 'League-cum-Knockout' : 'Knockout-cum-League'}
          teamsCount={teamsList.length}
          matchesCount={poolMatches.length + playoffMatches.length}
        />

        {/* Dynamic Stage 1 Pools Grid with horizontal swipe on mobile */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-black uppercase tracking-wider text-slate-800">
              Stage 1: {effectivePoolCount} {effectivePoolCount === 1 ? 'Group' : 'Pool'} Division ({teamsList.length} Total Teams)
            </h4>
            <span className="text-xs font-bold text-slate-500 capitalize">
              {poolSizesText} • Top 2 qualify
            </span>
          </div>

          <div className={`flex ${poolGridClass} gap-3 sm:gap-4 overflow-x-auto [touch-action:pan-x_pan-y] no-scrollbar pb-2 sm:pb-0`}>
            {pools.map((pool, pIdx) => (
              <div key={pIdx} className="min-w-[240px] sm:min-w-0 flex-1 shrink-0 sm:shrink bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="font-black text-xs uppercase text-[#0D2B52]">{pool.name}</span>
                  <span className="text-[10px] font-bold text-slate-500">{pool.teams.length} Teams</span>
                </div>
                <ul className="space-y-1.5 text-xs font-semibold text-slate-700">
                  {pool.standings.map((row, tIdx) => {
                    const isQualifier = pool.anyMatchPlayed && tIdx < 2;
                    return (
                      <li
                        key={row.team + tIdx}
                        className={`p-1.5 rounded-lg border flex items-center justify-between gap-2 shadow-2xs ${
                          isQualifier ? 'bg-emerald-50/70 border-emerald-200' : 'bg-white border-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`w-4 h-4 rounded text-[9px] font-black flex items-center justify-center shrink-0 ${
                            isQualifier ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {tIdx + 1}
                          </span>
                          <span className="truncate">{row.team}</span>
                        </div>
                        {pool.anyMatchPlayed && (
                          <span className="text-[10px] font-black text-[#0D2B52] shrink-0 tabular-nums">
                            {row.pts} pts
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Intra-Pool League Match Schedule with Live Score Entry */}
        <div className="space-y-4 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h4 className="text-sm font-black uppercase tracking-wider text-slate-800">
              Intra-Pool Match Schedule ({filteredPoolMatches.length} of {poolMatches.length} Matches)
            </h4>

            {/* Dynamic pool filter chips matching active pools */}
            {pools.length > 1 && (
              <div className="flex items-center overflow-x-auto [touch-action:pan-x_pan-y] no-scrollbar gap-1.5 pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedPoolFilter('all')}
                  className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-lg text-[11px] font-black uppercase whitespace-nowrap transition-all ${
                    selectedPoolFilter === 'all'
                      ? 'bg-[#0D2B52] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All Pools
                </button>
                {pools.map((p) => (
                  <button
                    key={p.shortLabel}
                    type="button"
                    onClick={() => setSelectedPoolFilter(p.shortLabel)}
                    className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-lg text-[11px] font-black uppercase whitespace-nowrap transition-all ${
                      selectedPoolFilter === p.shortLabel
                        ? 'bg-[#0D2B52] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {p.shortLabel}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredPoolMatches.map((m) => (
              <div key={m.docId} className="p-3 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-200 text-xs space-y-2 transition-colors">
                <div className="flex justify-between items-center text-[9px] font-black text-slate-400">
                  <span className="text-[#0D2B52] font-black uppercase px-1.5 py-0.5 bg-white rounded border border-slate-200">
                    {m.matchId} • {m.poolName} • R{m.roundNumber}
                  </span>
                  <span className="text-rose-600 font-bold flex items-center gap-1">
                    <Clock size={10} />
                    <span>{m.court} • {m.time}</span>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-0.5 font-bold text-slate-900">
                  <span className="truncate flex-1 text-right">{m.team1}</span>
                  <div className="shrink-0 flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-1.5 py-0.5">
                    <input
                      type="number"
                      min={0}
                      max={999}
                      placeholder="-"
                      value={m.score1 !== null ? m.score1 : ''}
                      onChange={(e) =>
                        handleScoreInputChange(
                          m.docId,
                          m.team1,
                          m.team2,
                          e.target.value,
                          m.score2 !== null ? String(m.score2) : ''
                        )
                      }
                      aria-label={`${m.team1} score`}
                      className="w-8 h-7 bg-slate-50 border border-slate-300 rounded text-center font-black text-xs tabular-nums outline-none focus:border-[#0D2B52]"
                    />
                    <span className="text-[10px] text-slate-400 font-black">:</span>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      placeholder="-"
                      value={m.score2 !== null ? m.score2 : ''}
                      onChange={(e) =>
                        handleScoreInputChange(
                          m.docId,
                          m.team1,
                          m.team2,
                          m.score1 !== null ? String(m.score1) : '',
                          e.target.value
                        )
                      }
                      aria-label={`${m.team2} score`}
                      className="w-8 h-7 bg-slate-50 border border-slate-300 rounded text-center font-black text-xs tabular-nums outline-none focus:border-[#0D2B52]"
                    />
                  </div>
                  <span className="truncate flex-1 text-left">{m.team2}</span>
                </div>
                {liveTournament && (
                  <div className="flex items-center justify-between text-[10px] pt-1 border-t border-slate-200/60">
                    <span className="font-bold text-slate-500">
                      {savingMatchKey === m.docId ? 'Saving to Firebase...' : m.completed ? 'Synced Final' : 'Auto-saves when scored'}
                    </span>
                    <button
                      type="button"
                      disabled={savingMatchKey === m.docId}
                      onClick={() => syncMatchScoreToFirebase(m.docId, m.team1, m.team2, m.score1, m.score2)}
                      className="px-2 py-0.5 bg-[#0D2B52] text-white rounded font-black uppercase tracking-wider flex items-center gap-1"
                    >
                      <Save size={10} />
                      <span>Save</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic Stage 2 Playoff Knockout Bracket */}
        <div className="space-y-4 pt-6 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <h4 className="text-sm font-black uppercase tracking-wider text-[#0D2B52] flex items-center gap-2">
              <Trophy size={16} className="text-[#D4A017]" />
              <span>Stage 2: Championship Playoff Stage (Knockout Finals)</span>
            </h4>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {playoffSequenceLabel} (auto-advances when pools finish)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 px-3 py-2 bg-[#0D2B52]/5 border border-[#0D2B52]/15 rounded-xl text-[11px] font-bold text-[#0D2B52]">
            <span className="px-2 py-0.5 bg-[#0D2B52] text-[#D4A017] rounded text-[10px] font-black uppercase tracking-wider">
              Top 2 Qualify per Pool
            </span>
            <span>
              {pools.length === 1
                ? '1st (Winner) & 2nd (Runner-up) of Pool A advance to the Grand Final'
                : pools.length === 2
                ? 'Pool A (#1 & #2) + Pool B (#1 & #2) → Cross Semi-Finals: 1st Pool A vs 2nd Pool B • 1st Pool B vs 2nd Pool A'
                : pools.length === 3
                ? 'Pools A, B, C (#1 & #2 each = 6 teams) → 1st Pool A & 1st Pool B get SF Byes; Play-In QFs fill remaining 2 SF spots'
                : `${pools.map((p) => `${p.shortLabel} (#1 & #2)`).join(' • ')} advance to ${playoffSequenceLabel}`}
            </span>
          </div>

          {playoffColumns.length > 1 && (
            <div className="sm:hidden px-3 py-1.5 bg-indigo-50 border border-indigo-200 rounded-xl text-[10px] font-bold text-indigo-900 flex items-center justify-between">
              <span>Swipe horizontally to view full playoff bracket →</span>
            </div>
          )}

          {/* Dynamic Horizontal Playoff Columns matching poolCount (1, 2, 3, or 4 columns) */}
          <div className="w-full overflow-x-auto [touch-action:pan-x_pan-y] pb-3 -mx-1 px-1">
            <div
              className={`grid gap-4 items-start ${
                playoffColumns.length === 1
                  ? 'grid-cols-1 max-w-md'
                  : playoffColumns.length === 2
                  ? 'min-w-[540px] grid-cols-2'
                  : playoffColumns.length === 3
                  ? 'min-w-[700px] grid-cols-3'
                  : 'min-w-[920px] grid-cols-4'
              }`}
            >
              {playoffColumns.map((col, colIdx) => {
                const isSemi = col.roundName.toLowerCase().includes('semi');
                if (col.isFinal) {
                  const finalMatch = col.matches[0];
                  return (
                    <div key={col.roundIndex} className="space-y-3 bg-amber-50/70 p-3 rounded-2xl border border-[#D4A017]/40">
                      <div className="flex items-center justify-between border-b border-[#D4A017]/40 pb-2">
                        <span className="text-[11px] font-black uppercase text-[#0D2B52] flex items-center gap-1.5">
                          <Trophy size={13} className="text-[#D4A017]" />
                          <span>Grand Final</span>
                        </span>
                        <span className="text-[10px] font-black text-[#D4A017]">Trophy</span>
                      </div>
                      <div className={playoffColumns.length > 1 ? 'pt-4' : ''}>
                        {finalMatch && (
                          <div className="p-4 bg-white rounded-xl border-2 border-[#D4A017] text-xs space-y-2 shadow-md">
                            <div className="flex justify-between items-center text-[9px] font-black">
                              <span className="px-2 py-0.5 bg-[#D4A017] text-[#0D2B52] rounded font-black uppercase tracking-wider">
                                FINAL MATCH
                              </span>
                              <span className="text-rose-600 font-bold">{finalMatch.time}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span className="font-black text-slate-900 text-xs truncate">{finalMatch.resolvedTeam1}</span>
                              {finalMatch.isReady && (
                                <input
                                  type="number"
                                  min={0}
                                  max={999}
                                  placeholder="-"
                                  value={finalMatch.score1 !== null ? finalMatch.score1 : ''}
                                  onChange={(e) =>
                                    handleScoreInputChange(
                                      finalMatch.docId,
                                      finalMatch.resolvedTeam1,
                                      finalMatch.resolvedTeam2,
                                      e.target.value,
                                      finalMatch.score2 !== null ? String(finalMatch.score2) : ''
                                    )
                                  }
                                  aria-label={`${finalMatch.resolvedTeam1} score`}
                                  className="w-10 h-6 bg-slate-50 border border-slate-300 rounded text-center font-black text-xs tabular-nums"
                                />
                              )}
                            </div>
                            <div className="text-[10px] text-amber-700 font-black text-center my-1 bg-amber-100/60 py-0.5 rounded">
                              VS (GOLD MEDAL MATCH)
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-black text-slate-900 text-xs truncate">{finalMatch.resolvedTeam2}</span>
                              {finalMatch.isReady && (
                                <input
                                  type="number"
                                  min={0}
                                  max={999}
                                  placeholder="-"
                                  value={finalMatch.score2 !== null ? finalMatch.score2 : ''}
                                  onChange={(e) =>
                                    handleScoreInputChange(
                                      finalMatch.docId,
                                      finalMatch.resolvedTeam1,
                                      finalMatch.resolvedTeam2,
                                      finalMatch.score1 !== null ? String(finalMatch.score1) : '',
                                      e.target.value
                                    )
                                  }
                                  aria-label={`${finalMatch.resolvedTeam2} score`}
                                  className="w-10 h-6 bg-slate-50 border border-slate-300 rounded text-center font-black text-xs tabular-nums"
                                />
                              )}
                            </div>
                            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-center gap-1 text-[10px] font-black text-emerald-600">
                              <CheckCircle2 size={12} />
                              <span>
                                {finalMatch.completed && finalMatch.score1 !== null && finalMatch.score2 !== null && finalMatch.score1 !== finalMatch.score2
                                  ? `CHAMPION: ${finalMatch.score1 > finalMatch.score2 ? finalMatch.resolvedTeam1 : finalMatch.resolvedTeam2}`
                                  : 'TOURNAMENT CHAMPION'}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={col.roundIndex}
                    className={`space-y-3 p-3 rounded-2xl border ${
                      isSemi
                        ? 'bg-indigo-50/60 border-indigo-200/60'
                        : 'bg-slate-50/70 border-slate-200'
                    }`}
                  >
                    <div
                      className={`flex items-center justify-between border-b pb-2 ${
                        isSemi ? 'border-indigo-200/60' : 'border-slate-200'
                      }`}
                    >
                      <span className={`text-[11px] font-black uppercase ${isSemi ? 'text-indigo-950' : 'text-slate-700'}`}>
                        {col.roundName}
                      </span>
                      <span className={`text-[10px] font-bold ${isSemi ? 'text-indigo-500' : 'text-slate-400'}`}>
                        {col.matches.length} {col.matches.length === 1 ? 'Match' : 'Matches'}
                      </span>
                    </div>

                    {col.byeAdvances.length > 0 && (
                      <div className="px-2.5 py-1.5 bg-indigo-50 border border-indigo-200 rounded-xl text-[10px] font-bold text-indigo-900">
                        SF Byes: {col.byeAdvances.join(' & ')}
                      </div>
                    )}

                    <div className={`space-y-2.5 ${isSemi && colIdx > 0 ? 'pt-2' : ''}`}>
                      {col.matches.map((pm) => (
                        <div
                          key={pm.docId}
                          className={`p-3 bg-white rounded-xl border text-xs space-y-1.5 shadow-2xs ${
                            isSemi ? 'border-indigo-200' : 'border-slate-200'
                          }`}
                        >
                          <div className="flex justify-between items-center text-[9px] font-black">
                            <span className={`uppercase font-black ${isSemi ? 'text-indigo-900' : 'text-[#0D2B52]'}`}>
                              {pm.name}
                            </span>
                            <span className="text-rose-600 font-bold">{pm.time}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 text-[11px] truncate">{pm.resolvedTeam1}</span>
                            {pm.isReady && (
                              <input
                                type="number"
                                min={0}
                                max={999}
                                placeholder="-"
                                value={pm.score1 !== null ? pm.score1 : ''}
                                onChange={(e) =>
                                  handleScoreInputChange(
                                    pm.docId,
                                    pm.resolvedTeam1,
                                    pm.resolvedTeam2,
                                    e.target.value,
                                    pm.score2 !== null ? String(pm.score2) : ''
                                  )
                                }
                                aria-label={`${pm.resolvedTeam1} score`}
                                className="w-10 h-6 bg-slate-50 border border-slate-300 rounded text-center font-black text-[11px] tabular-nums"
                              />
                            )}
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 text-[11px] truncate">{pm.resolvedTeam2}</span>
                            {pm.isReady && (
                              <input
                                type="number"
                                min={0}
                                max={999}
                                placeholder="-"
                                value={pm.score2 !== null ? pm.score2 : ''}
                                onChange={(e) =>
                                  handleScoreInputChange(
                                    pm.docId,
                                    pm.resolvedTeam1,
                                    pm.resolvedTeam2,
                                    pm.score1 !== null ? String(pm.score1) : '',
                                    e.target.value
                                  )
                                }
                                aria-label={`${pm.resolvedTeam2} score`}
                                className="w-10 h-6 bg-slate-50 border border-slate-300 rounded text-center font-black text-[11px] tabular-nums"
                              />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Off-screen 1200px Capture Sheet for clean mobile PNG Export */}
      <div
        ref={captureRef}
        aria-hidden="true"
        className="fixed left-[-9999px] top-0 w-[1200px] bg-white text-slate-900 p-10 pointer-events-none select-none z-[-1]"
      >
        <div className="border-b-4 border-[#0D2B52] pb-4 mb-6 flex justify-between items-end">
          <div>
            <div className="text-xs font-black uppercase tracking-widest text-[#D4A017]">{getSchoolName()}</div>
            <h2 className="text-3xl font-black uppercase text-[#0D2B52]">{tournamentName}</h2>
            <p className="text-sm font-bold text-slate-600 mt-1">
              {subTitle} • {category} • {sport} • {venue} • {formatDisplayDate(startDate)}
            </p>
          </div>
          <div className="text-right text-xs font-bold text-slate-600">
            <div>Format: {combType === 'league-knockout' ? 'League-cum-Knockout' : 'Knockout-cum-League'}</div>
            <div>{teamsList.length} Teams • {effectivePoolCount} {effectivePoolCount === 1 ? 'Group' : 'Pools'}</div>
          </div>
        </div>

        <h3 className="text-sm font-black uppercase tracking-wider text-[#0D2B52] mb-2">
          Stage 1: {effectivePoolCount} {effectivePoolCount === 1 ? 'Group' : 'Pool'} Division
        </h3>
        <div
          className={`grid gap-4 mb-6 ${
            pools.length === 1
              ? 'grid-cols-1'
              : pools.length === 2
              ? 'grid-cols-2'
              : pools.length === 3
              ? 'grid-cols-3'
              : 'grid-cols-4'
          }`}
        >
          {pools.map((pool, idx) => (
            <div key={idx} className="bg-slate-50 border border-slate-300 rounded-xl p-3">
              <div className="text-xs font-black uppercase text-[#0D2B52] border-b border-slate-200 pb-1.5 mb-2">
                {pool.name} ({pool.teams.length})
              </div>
              <ul className="space-y-1 text-xs font-bold text-slate-700">
                {pool.teams.map((t, tIdx) => (
                  <li key={tIdx} className="bg-white border border-slate-200 rounded px-2 py-1">{t}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <h3 className="text-sm font-black uppercase tracking-wider text-[#0D2B52] mb-1">Stage 2: Playoff Knockout Bracket</h3>
        <p className="text-xs font-bold text-slate-600 mb-3">
          {pools.length === 2
            ? 'Qualifiers: Pool A (#1 & #2) + Pool B (#1 & #2) → SF-1: 1st Pool A vs 2nd Pool B • SF-2: 1st Pool B vs 2nd Pool A'
            : `Qualifiers: Top 2 (#1 & #2) from each pool → ${playoffSequenceLabel}`}
        </p>
        <div
          className={`grid gap-4 text-xs ${
            playoffColumns.length === 1
              ? 'grid-cols-1'
              : playoffColumns.length === 2
              ? 'grid-cols-2'
              : playoffColumns.length === 3
              ? 'grid-cols-3'
              : 'grid-cols-4'
          }`}
        >
          {playoffColumns.map((col) => (
            <div
              key={col.roundIndex}
              className={`border rounded-xl p-3 space-y-2 ${
                col.isFinal
                  ? 'bg-amber-50 border-[#D4A017]'
                  : col.roundName.toLowerCase().includes('semi')
                  ? 'bg-indigo-50 border-indigo-200'
                  : 'bg-slate-50 border-slate-300'
              }`}
            >
              <div className="font-black uppercase text-[#0D2B52]">{col.roundName}</div>
              {col.matches.map((m) => (
                <div
                  key={m.docId}
                  className={`bg-white rounded p-2 ${
                    col.isFinal ? 'border-2 border-[#D4A017] p-3' : 'border border-slate-200'
                  }`}
                >
                  <div className="font-black text-[10px] text-[#0D2B52]">{m.name} • {m.time}</div>
                  <div className={col.isFinal ? 'font-black text-sm mt-1' : 'font-bold'}>
                    {m.resolvedTeam1} vs {m.resolvedTeam2}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Vector Print & PDF Preview Modal */}
      <TournamentPrintPreviewModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        tournamentName={tournamentName}
        subTitle={subTitle}
        category={category}
        sport={sport}
        venue={venue}
        startDate={startDate}
        startTime={startTime}
        courtsCount={courtsCount}
        format="combination"
        poolCount={effectivePoolCount}
        teamsList={teamsList}
        matches={poolMatches.map((m) => ({
          name: m.matchId,
          roundName: m.poolName,
          poolName: m.poolName,
          team1: m.team1,
          team2: m.team2,
          date: startDate,
          time: m.time,
          court: m.court,
          score1: m.score1,
          score2: m.score2,
          completed: m.completed
        }))}
      />
    </div>
  );
};

export default CombinationTournament;
