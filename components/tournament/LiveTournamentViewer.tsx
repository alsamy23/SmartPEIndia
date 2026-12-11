import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Eye,
  EyeOff,
  Filter,
  Loader2,
  LogIn,
  LogOut,
  MailCheck,
  MapPin,
  Radio,
  Share2,
  ShieldCheck,
  Table,
  Trash2,
  Trophy,
  UserPlus,
  Users
} from 'lucide-react';
import { sendEmailVerification, signOut, User as FirebaseUser } from 'firebase/auth';
import { auth } from '../../services/firebase.ts';
import {
  LiveMatchStatus,
  LiveTournament,
  LiveTournamentMatch,
  ResolvedLiveMatch,
  TournamentScorekeeper,
  computeLiveRoundRobinStandings,
  extractAvailableCourts,
  findTeamHighlightMatch,
  isPlaceholderTeamLabel,
  resolveCombinationLiveMatches,
  resolveKnockoutLiveMatches,
  stripSeedPrefix
} from './liveBracketResolver.ts';
import {
  ScorekeeperAccessResult,
  addScorekeeper,
  buildLiveShareUrl,
  checkScorekeeperAccess,
  formatTournamentErrorMessage,
  listScorekeepers,
  removeScorekeeper,
  subscribeToLiveTournament,
  updateMatchLiveResult,
  updateTournamentVisibilityAndStatus
} from '../../services/tournamentLiveService.ts';
import LiveMatchScoreEditor from './LiveMatchScoreRow.tsx';
import { toast } from '../../services/toast.ts';
import { safeCopyToClipboard, safeOpenExternal } from '../../utils/safeBrowser.ts';

interface LiveTournamentViewerProps {
  tournamentId: string;
  user: FirebaseUser | null;
  isAuthReady?: boolean;
  onOpenAuth: () => void;
  onExitLive: () => void;
}

export const LiveTournamentViewer: React.FC<LiveTournamentViewerProps> = ({
  tournamentId,
  user,
  isAuthReady = true,
  onOpenAuth,
  onExitLive
}) => {
  const [tournament, setTournament] = useState<LiveTournament | null>(null);
  const [matches, setMatches] = useState<LiveTournamentMatch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [access, setAccess] = useState<ScorekeeperAccessResult>({
    canScoreAnyMatch: false,
    role: 'spectator',
    assignedCourt: null
  });
  const [scorekeeperModeEnabled, setScorekeeperModeEnabled] = useState(true);

  // Filters for Participating Schools & Courts
  const [selectedTeam, setSelectedTeam] = useState<string>('');
  const [selectedCourt, setSelectedCourt] = useState<string>('ALL');
  const [activeLeagueTab, setActiveLeagueTab] = useState<'matches' | 'standings'>('matches');
  const [activeComboTab, setActiveComboTab] = useState<'pool-matches' | 'pool-standings' | 'playoffs'>('pool-matches');
  const [copied, setCopied] = useState(false);

  // Email verification & organizer inline management states
  const [verifyTick, setVerifyTick] = useState(0);
  const [sendingVerify, setSendingVerify] = useState(false);
  const [refreshingVerify, setRefreshingVerify] = useState(false);
  const [showOrganizerPanel, setShowOrganizerPanel] = useState(false);
  const [scorekeepers, setScorekeepers] = useState<TournamentScorekeeper[]>([]);
  const [isLoadingSk, setIsLoadingSk] = useState(false);
  const [isSavingSk, setIsSavingSk] = useState(false);
  const [skEmail, setSkEmail] = useState('');
  const [skName, setSkName] = useState('');
  const [skCourt, setSkCourt] = useState('All Courts');
  const [togglingVisibility, setTogglingVisibility] = useState(false);

  useEffect(() => {
    if (!isAuthReady) {
      setIsLoading(true);
      return;
    }

    setIsLoading(true);
    setAccessError(null);

    const unsubscribe = subscribeToLiveTournament(tournamentId, {
      onTournament: (t) => {
        setTournament(t);
        setIsLoading(false);
        if (!t) {
          setAccessError('This live tournament link was not found or may have been removed.');
        } else {
          setAccessError(null);
        }
      },
      onMatches: (mList) => {
        setMatches(mList);
      },
      onError: (err) => {
        setIsLoading(false);
        const msg = err?.message || '';
        if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
          setAccessError(
            'Public live viewing is currently paused by the tournament organizer, or you need to sign in with the organizer / authorized scorekeeper account.'
          );
        } else {
          setAccessError('Unable to connect to live tournament feed. Please check your internet connection.');
        }
      }
    });

    return () => unsubscribe();
  }, [tournamentId, user?.uid, isAuthReady]);

  useEffect(() => {
    let active = true;
    checkScorekeeperAccess(tournament, user).then((res) => {
      if (active) {
        setAccess(res);
      }
    });
    return () => {
      active = false;
    };
  }, [tournament?.id, tournament?.ownerUid, user?.uid, user?.email, user?.emailVerified, verifyTick]);

  useEffect(() => {
    if (!tournament || access.role !== 'owner' || !showOrganizerPanel) return;
    let active = true;
    setIsLoadingSk(true);
    listScorekeepers(tournament.id)
      .then((list) => {
        if (active) setScorekeepers(list);
      })
      .catch((err) => {
        console.error('Failed to load scorekeepers:', err);
      })
      .finally(() => {
        if (active) setIsLoadingSk(false);
      });
    return () => {
      active = false;
    };
  }, [tournament?.id, access.role, showOrganizerPanel]);

  const resolvedMatches = useMemo(() => {
    if (!tournament) return [];
    if (tournament.format === 'knockout') {
      return resolveKnockoutLiveMatches(matches);
    }
    if (tournament.format === 'combination') {
      return resolveCombinationLiveMatches(
        matches,
        tournament.winPoints ?? 3,
        tournament.drawPoints ?? 1,
        tournament.lossPoints ?? 0
      );
    }
    return matches.map((m) => ({
      ...m,
      resolvedTeam1: m.team1,
      resolvedTeam2: m.team2,
      isTeam1Ready: true,
      isTeam2Ready: true
    }));
  }, [tournament, matches]);

  const availableCourts = useMemo(() => {
    return extractAvailableCourts(matches, tournament?.courtsCount || 2);
  }, [matches, tournament?.courtsCount]);

  const standings = useMemo(() => {
    if (!tournament || tournament.format !== 'roundrobin') return [];
    return computeLiveRoundRobinStandings(
      tournament.teamsList || [],
      matches,
      tournament.winPoints ?? 3,
      tournament.drawPoints ?? 1,
      tournament.lossPoints ?? 0
    );
  }, [tournament, matches]);

  // Pool-by-pool standings & playoff groups for Combination Tournaments
  const combinationPoolStandings = useMemo(() => {
    if (!tournament || tournament.format !== 'combination') return [];
    const poolGroups = new Map<string, LiveTournamentMatch[]>();
    matches
      .filter((m) => Boolean(m.poolName && m.poolName.trim()))
      .forEach((m) => {
        const name = (m.poolName || '').trim();
        const existing = poolGroups.get(name) || [];
        existing.push(m);
        poolGroups.set(name, existing);
      });

    return Array.from(poolGroups.entries())
      .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
      .map(([poolName, groupMatches]) => {
        const poolTeams = Array.from(
          new Set(groupMatches.flatMap((m) => [stripSeedPrefix(m.team1), stripSeedPrefix(m.team2)]).filter(Boolean))
        );
        return {
          poolName,
          standings: computeLiveRoundRobinStandings(
            poolTeams,
            groupMatches,
            tournament.winPoints ?? 3,
            tournament.drawPoints ?? 1,
            tournament.lossPoints ?? 0
          )
        };
      });
  }, [tournament, matches]);

  // Determine Championship Winner when Final completes (Knockout or Combination)
  const knockoutChampion = useMemo(() => {
    if (
      !tournament ||
      (tournament.format !== 'knockout' && tournament.format !== 'combination') ||
      resolvedMatches.length === 0
    ) {
      return null;
    }
    const finalMatches = resolvedMatches.filter(
      (m) =>
        !m.isThirdPlace &&
        (m.stage.toLowerCase().includes('grand final') ||
          m.stage.toLowerCase().includes('championship final') ||
          m.stage.toLowerCase() === 'final' ||
          m.matchCode === 'GF' ||
          m.matchCode === 'FINAL')
    );
    const completedFinal = finalMatches.find((m) => m.status === 'completed' && m.winner);
    if (completedFinal?.winner) return stripSeedPrefix(completedFinal.winner);

    const maxRound = resolvedMatches
      .filter((m) => !m.isThirdPlace)
      .reduce((acc, m) => Math.max(acc, m.roundIndex), -1);
    const lastRoundMatches = resolvedMatches.filter((m) => !m.isThirdPlace && m.roundIndex === maxRound);
    if (lastRoundMatches.length === 1 && lastRoundMatches[0].status === 'completed' && lastRoundMatches[0].winner) {
      return stripSeedPrefix(lastRoundMatches[0].winner);
    }
    return null;
  }, [tournament, resolvedMatches]);

  // Group Knockout / Combination Playoff matches by Round for Bracket visualization
  const knockoutRoundGroups = useMemo(() => {
    if (!tournament || (tournament.format !== 'knockout' && tournament.format !== 'combination')) return [];
    const targetMatches =
      tournament.format === 'combination'
        ? resolvedMatches.filter((m) => !m.poolName || !m.poolName.trim())
        : resolvedMatches;

    const groups = new Map<number, { roundIndex: number; stage: string; matches: ResolvedLiveMatch[] }>();
    targetMatches.forEach((m) => {
      const key = m.isThirdPlace ? m.roundIndex + 0.5 : m.roundIndex;
      const existing = groups.get(key);
      if (existing) {
        existing.matches.push(m);
      } else {
        groups.set(key, {
          roundIndex: key,
          stage: m.stage,
          matches: [m]
        });
      }
    });
    return Array.from(groups.values()).sort((a, b) => a.roundIndex - b.roundIndex);
  }, [tournament, resolvedMatches]);

  const teamHighlightMatch = useMemo(() => {
    if (!selectedTeam) return null;
    return findTeamHighlightMatch(resolvedMatches, selectedTeam);
  }, [resolvedMatches, selectedTeam]);

  const filteredMatches = useMemo(() => {
    return resolvedMatches.filter((m) => {
      if (selectedCourt !== 'ALL' && m.court !== selectedCourt) return false;
      if (selectedTeam) {
        const target = stripSeedPrefix(selectedTeam).toLowerCase();
        const t1 = stripSeedPrefix(m.resolvedTeam1).toLowerCase();
        const t2 = stripSeedPrefix(m.resolvedTeam2).toLowerCase();
        if (t1 !== target && t2 !== target) return false;
      }
      return true;
    });
  }, [resolvedMatches, selectedCourt, selectedTeam]);

  const filteredPoolMatches = useMemo(
    () => filteredMatches.filter((m) => Boolean(m.poolName && m.poolName.trim())),
    [filteredMatches]
  );

  const filteredPlayoffMatches = useMemo(
    () => filteredMatches.filter((m) => !m.poolName || !m.poolName.trim()),
    [filteredMatches]
  );

  const canEditSpecificMatch = (m: ResolvedLiveMatch): boolean => {
    if (!access.canScoreAnyMatch || !scorekeeperModeEnabled) return false;
    if (access.role === 'owner' || access.assignedCourt === 'All Courts') return true;
    return access.assignedCourt === m.court;
  };

  const handleSaveMatchResult = async (
    match: ResolvedLiveMatch,
    payload: {
      score1: number | null;
      score2: number | null;
      winner: string | null;
      loser: string | null;
      status: LiveMatchStatus;
    }
  ) => {
    try {
      await updateMatchLiveResult(tournamentId, match.id, {
        ...payload,
        updatedByName: user?.displayName || user?.email?.split('@')[0] || 'Court Scorekeeper'
      });
      toast.success(`${match.matchCode} (${match.court}) updated live in Firebase!`);
    } catch (err: unknown) {
      toast.error(formatTournamentErrorMessage(err, `Permission error updating ${match.matchCode}.`));
    }
  };

  const handleCopyShareLink = async () => {
    const url = buildLiveShareUrl(tournamentId);
    const ok = await safeCopyToClipboard(url, 'Live results link copied!');
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleWhatsAppShare = () => {
    if (!tournament) return;
    const url = buildLiveShareUrl(tournamentId);
    const msg =
      `LIVE MATCH UPDATES — ${tournament.tournamentName}\n` +
      `Sport: ${tournament.sport}${tournament.category ? ` (${tournament.category})` : ''}\n` +
      `View live scores & fixtures (no login needed for spectators):\n${url}\n` +
      `(Organizer / assigned referees: Sign in on that page to enter match scores live.)`;
    safeOpenExternal(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`,
      'Opening WhatsApp with Live Match Center link!'
    );
  };

  const handleSwitchAccount = async () => {
    try {
      await signOut(auth);
      onOpenAuth();
    } catch (err) {
      toast.error(formatTournamentErrorMessage(err, 'Could not switch account.'));
    }
  };

  const handleSendVerification = async () => {
    if (!user) return;
    setSendingVerify(true);
    try {
      await sendEmailVerification(user);
      toast.success(`Verification email sent to ${user.email}. Click the link in your inbox.`);
    } catch (err) {
      toast.error(formatTournamentErrorMessage(err, 'Could not send verification email.'));
    } finally {
      setSendingVerify(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!user) return;
    setRefreshingVerify(true);
    try {
      await user.reload();
      setVerifyTick((t) => t + 1);
      if (user.emailVerified) {
        toast.success('Email verified! Live scoring controls are now unlocked.');
      } else {
        toast.info('Verification not detected yet. Check your inbox/spam and click the verification link.');
      }
    } catch (err) {
      toast.error(formatTournamentErrorMessage(err, 'Could not refresh account status.'));
    } finally {
      setRefreshingVerify(false);
    }
  };

  const handleAddScorekeeper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tournament) return;
    if (!skEmail.trim()) {
      toast.error('Please enter the coach / referee email address.');
      return;
    }
    setIsSavingSk(true);
    try {
      const added = await addScorekeeper(tournament.id, {
        email: skEmail,
        name: skName,
        assignedCourt: skCourt
      });
      setScorekeepers((prev) => {
        const filtered = prev.filter((item) => item.email !== added.email);
        return [...filtered, added].sort((a, b) => a.assignedCourt.localeCompare(b.assignedCourt));
      });
      setSkEmail('');
      setSkName('');
      toast.success(`Scorekeeper ${added.email} assigned to ${added.assignedCourt}.`);
    } catch (err) {
      toast.error(formatTournamentErrorMessage(err, 'Could not add scorekeeper.'));
    } finally {
      setIsSavingSk(false);
    }
  };

  const handleRemoveScorekeeper = async (email: string) => {
    if (!tournament) return;
    try {
      await removeScorekeeper(tournament.id, email);
      setScorekeepers((prev) => prev.filter((item) => item.email !== email));
      toast.success(`Removed ${email} from live scorekeepers.`);
    } catch (err) {
      toast.error(formatTournamentErrorMessage(err, 'Could not remove scorekeeper.'));
    }
  };

  const handleToggleVisibility = async () => {
    if (!tournament) return;
    setTogglingVisibility(true);
    try {
      const nextPublic = !tournament.isPublicLive;
      await updateTournamentVisibilityAndStatus(tournament.id, {
        isPublicLive: nextPublic,
        status: nextPublic ? 'live' : 'paused'
      });
      toast.success(nextPublic ? 'Public live link resumed.' : 'Public live link paused.');
    } catch (err) {
      toast.error(formatTournamentErrorMessage(err, 'Could not update public visibility.'));
    } finally {
      setTogglingVisibility(false);
    }
  };

  const completedCount = resolvedMatches.filter((m) => m.status === 'completed').length;
  const liveNowCount = resolvedMatches.filter((m) => m.status === 'live').length;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-16">
      {/* Top Match Center Header */}
      <header className="bg-[#0D2B52] text-white border-b-4 border-[#D4A017] shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onExitLive}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-black uppercase tracking-wider text-white transition-colors"
            >
              <ArrowLeft size={14} />
              <span>SmartPE India Studio</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {tournament && (
                <>
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-black uppercase tracking-wider flex items-center gap-1.5"
                  >
                    {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    <span>{copied ? 'Copied' : 'Copy Link'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleWhatsAppShare}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5"
                  >
                    <Share2 size={14} />
                    <span>WhatsApp</span>
                  </button>
                </>
              )}

              {!user ? (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#D4A017] hover:bg-[#b88b14] text-[#0D2B52] text-xs font-black uppercase tracking-wider flex items-center gap-1.5"
                >
                  <LogIn size={14} />
                  <span>Scorekeeper Sign In</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="px-3 py-2 rounded-xl bg-white/10 text-xs font-bold text-slate-200 max-w-[200px] truncate">
                    {user.email}
                  </span>
                  <button
                    type="button"
                    onClick={handleSwitchAccount}
                    className="min-h-[40px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5"
                    title="Sign out and switch to another account"
                  >
                    <LogOut size={13} />
                    <span className="hidden sm:inline">Switch</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {tournament && (
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-black uppercase tracking-[0.18em]">
                  <span className="inline-flex items-center gap-1.5 text-emerald-300">
                    <Radio size={14} className="animate-pulse" />
                    Live Match Center
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="text-[#D4A017]">
                    {tournament.format === 'knockout'
                      ? 'Knockout Championship'
                      : tournament.format === 'combination'
                      ? 'Combination Championship'
                      : 'Round Robin League'}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-white">
                  {tournament.tournamentName}
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-slate-200 font-medium">
                  <span>{tournament.sport}</span>
                  {tournament.category && <span>Category: {tournament.category}</span>}
                  {tournament.venue && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={14} className="text-[#D4A017]" />
                      {tournament.venue}
                    </span>
                  )}
                  {tournament.startDate && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={14} className="text-[#D4A017]" />
                      {tournament.startDate}
                    </span>
                  )}
                </div>
              </div>

              {/* Concise Scoreboard Summary Metrics */}
              <div className="grid grid-cols-3 gap-2.5 shrink-0">
                <div className="bg-[#08182D]/90 border border-white/10 rounded-2xl px-4 py-3 text-center">
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Teams</div>
                  <div className="text-xl sm:text-2xl font-black text-white tabular-nums">
                    {tournament.teamsList.length}
                  </div>
                </div>
                <div className="bg-[#08182D]/90 border border-white/10 rounded-2xl px-4 py-3 text-center">
                  <div className="text-[10px] font-black uppercase tracking-wider text-rose-300">Live Now</div>
                  <div className="text-xl sm:text-2xl font-black text-rose-400 tabular-nums">
                    {liveNowCount}
                  </div>
                </div>
                <div className="bg-[#08182D]/90 border border-white/10 rounded-2xl px-4 py-3 text-center">
                  <div className="text-[10px] font-black uppercase tracking-wider text-emerald-300">Completed</div>
                  <div className="text-xl sm:text-2xl font-black text-emerald-400 tabular-nums">
                    {completedCount}/{resolvedMatches.length}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {isLoading ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3 shadow-sm">
            <Loader2 size={36} className="animate-spin text-[#0D2B52] mx-auto" />
            <p className="text-sm font-bold text-slate-600">Connecting to live tournament scoreboard...</p>
          </div>
        ) : accessError || !tournament ? (
          <div className="bg-white rounded-3xl border-2 border-slate-300 p-8 sm:p-12 text-center space-y-4 max-w-xl mx-auto shadow-sm">
            <Trophy size={40} className="text-slate-400 mx-auto" />
            <h2 className="text-xl font-black text-slate-900 uppercase">Tournament Feed Unavailable</h2>
            <p className="text-sm font-medium text-slate-600">
              {accessError || 'Unable to load this tournament.'}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {!user ? (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="px-5 py-2.5 bg-[#0D2B52] text-white rounded-xl text-xs font-black uppercase tracking-wider"
                >
                  Sign In
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  className="px-5 py-2.5 bg-[#0D2B52] text-white rounded-xl text-xs font-black uppercase tracking-wider"
                >
                  Switch Account
                </button>
              )}
              <button
                type="button"
                onClick={onExitLive}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-black uppercase tracking-wider"
              >
                Back to SmartPE India
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Email verification warning if signed-in user isn't verified */}
            {user && !user.emailVerified && (
              <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs text-amber-950">
                  <MailCheck size={18} className="text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-black uppercase tracking-wider">Verify Your Email to Enter Scores</div>
                    <p className="font-medium text-amber-900">
                      Signed in as <strong>{user.email}</strong>, but your email is not verified yet. Verify via inbox link (or use Google Sign-In) to unlock live score entry.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleSendVerification}
                    disabled={sendingVerify}
                    className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black uppercase tracking-wider disabled:opacity-50"
                  >
                    {sendingVerify ? 'Sending...' : 'Send Verification'}
                  </button>
                  <button
                    type="button"
                    onClick={handleRefreshVerification}
                    disabled={refreshingVerify}
                    className="px-3.5 py-2 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 rounded-xl text-xs font-black uppercase tracking-wider disabled:opacity-50"
                  >
                    {refreshingVerify ? 'Checking...' : "I've Verified"}
                  </button>
                </div>
              </div>
            )}

            {/* Spectator / How-to-Score Guide Banner when viewing read-only */}
            {!access.canScoreAnyMatch && (
              <div className="bg-blue-50/80 border border-blue-200 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-700">
                <p className="font-medium">
                  <strong className="text-[#0D2B52] font-black">Live Spectator Mode:</strong> Scores update automatically.{' '}
                  {user
                    ? `Signed in as ${user.email}. If you are the organizer or an assigned court referee, make sure your exact email is added in Multi-Court Scorekeepers.`
                    : 'Are you the organizer or a court referee? Click "Scorekeeper Sign In" above with your authorized email to enter match results.'}
                </p>
              </div>
            )}

            {/* Scorekeeper Role Banner + Inline Owner Management */}
            {access.canScoreAnyMatch && (
              <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-3">
                    <ShieldCheck size={20} className="text-emerald-700 shrink-0 mt-0.5 sm:mt-0" />
                    <div>
                      <div className="text-xs font-black uppercase tracking-wider text-emerald-950">
                        {access.role === 'owner'
                          ? 'Tournament Organizer Access — All Courts'
                          : `Authorized Court Scorekeeper — ${access.assignedCourt}`}
                      </div>
                      <p className="text-xs text-emerald-800 font-medium">
                        {access.assignedCourt === 'All Courts'
                          ? 'You can update live scores across every match and court on any device.'
                          : `You can enter live scores on ${access.assignedCourt}. Other courts remain read-only.`}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {access.role === 'owner' && (
                      <button
                        type="button"
                        onClick={() => setShowOrganizerPanel((prev) => !prev)}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider border border-emerald-300 bg-white text-emerald-900 hover:bg-emerald-100 flex items-center gap-1.5"
                      >
                        <Users size={14} />
                        <span>{showOrganizerPanel ? 'Hide Coaches' : 'Manage Coaches & Link'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setScorekeeperModeEnabled((prev) => !prev)}
                      className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-colors ${
                        scorekeeperModeEnabled
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-emerald-900 border-emerald-300'
                      }`}
                    >
                      {scorekeeperModeEnabled ? 'Scoring Mode: ON' : 'Scoring Mode: OFF (Preview)'}
                    </button>
                  </div>
                </div>

                {/* Inline Owner Management for Scorekeepers & Public Visibility */}
                {access.role === 'owner' && showOrganizerPanel && (
                  <div className="bg-white border border-emerald-200 rounded-xl p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="text-xs text-slate-600 font-medium">
                        <strong className="text-slate-900">Public Link Status:</strong>{' '}
                        {tournament.isPublicLive
                          ? 'Active — any school with this link can watch scores.'
                          : 'Paused — only you & assigned scorekeepers can view.'}
                      </div>
                      <button
                        type="button"
                        onClick={handleToggleVisibility}
                        disabled={togglingVisibility}
                        className="px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-black uppercase tracking-wider flex items-center gap-1.5"
                      >
                        {tournament.isPublicLive ? <EyeOff size={14} /> : <Eye size={14} />}
                        <span>{tournament.isPublicLive ? 'Pause Public Link' : 'Resume Public Link'}</span>
                      </button>
                    </div>

                    <form onSubmit={handleAddScorekeeper} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <input
                        type="email"
                        required
                        value={skEmail}
                        onChange={(e) => setSkEmail(e.target.value)}
                        placeholder="Other Coach / Referee Email"
                        className="sm:col-span-5 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 outline-none focus:border-[#0D2B52]"
                      />
                      <input
                        type="text"
                        value={skName}
                        onChange={(e) => setSkName(e.target.value)}
                        placeholder="Name (optional)"
                        className="sm:col-span-3 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 outline-none focus:border-[#0D2B52]"
                      />
                      <select
                        value={skCourt}
                        onChange={(e) => setSkCourt(e.target.value)}
                        aria-label="Assigned Court"
                        className="sm:col-span-2 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-[#0D2B52]"
                      >
                        {['All Courts', ...availableCourts].map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <button
                        type="submit"
                        disabled={isSavingSk}
                        className="sm:col-span-2 min-h-[38px] px-3 py-2 bg-[#0D2B52] hover:bg-[#164077] disabled:opacity-50 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
                      >
                        {isSavingSk ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
                        <span>Add Coach</span>
                      </button>
                    </form>

                    {isLoadingSk ? (
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Loader2 size={14} className="animate-spin" />
                        <span>Loading assigned scorekeepers...</span>
                      </div>
                    ) : scorekeepers.length > 0 ? (
                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                        {scorekeepers.map((sk) => (
                          <div key={sk.email} className="flex items-center justify-between gap-3 px-3 py-2 text-xs bg-white">
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 truncate">{sk.name || sk.email}</div>
                              <div className="text-[11px] text-slate-500 truncate">{sk.email}</div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-[10px] font-black uppercase text-slate-700">
                                {sk.assignedCourt}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveScorekeeper(sk.email)}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                                aria-label={`Remove scorekeeper ${sk.email}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-500 font-medium">
                        No other coaches added yet. Add a referee email above so they can sign in on this link and enter scores too.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Champion Banner */}
            {knockoutChampion && (
              <div className="bg-gradient-to-r from-amber-100 via-amber-50 to-white border-2 border-amber-400 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-amber-400 text-[#0D2B52] flex items-center justify-center shrink-0">
                    <Trophy size={26} />
                  </div>
                  <div>
                    <div className="text-[11px] font-black uppercase tracking-[0.2em] text-amber-800">
                      Tournament Champion
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-slate-900 uppercase">
                      {knockoutChampion}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-bold text-amber-900">
                  Final results confirmed live
                </span>
              </div>
            )}

            {/* Participating School / Court Filter Bar */}
            <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="live-school-filter"
                    className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5"
                  >
                    <Users size={13} />
                    <span>Find Your School / Team</span>
                  </label>
                  <select
                    id="live-school-filter"
                    value={selectedTeam}
                    onChange={(e) => setSelectedTeam(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-[#0D2B52]"
                  >
                    <option value="">All Participating Schools ({tournament.teamsList.length})</option>
                    {tournament.teamsList.map((team) => (
                      <option key={team} value={team}>
                        {team}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="live-court-filter"
                    className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5"
                  >
                    <Filter size={13} />
                    <span>Filter by Court / Field</span>
                  </label>
                  <select
                    id="live-court-filter"
                    value={selectedCourt}
                    onChange={(e) => setSelectedCourt(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-[#0D2B52]"
                  >
                    <option value="ALL">All Courts ({availableCourts.length})</option>
                    {availableCourts.map((court) => (
                      <option key={court} value={court}>
                        {court}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* School Spotlight Banner */}
              {selectedTeam && teamHighlightMatch && (
                <div className="bg-[#0D2B52]/5 border border-[#0D2B52]/20 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-[11px] font-black uppercase tracking-wider text-[#0D2B52]">
                      {teamHighlightMatch.status === 'live'
                        ? `${selectedTeam} — Playing Live Now`
                        : teamHighlightMatch.status === 'upcoming'
                        ? `${selectedTeam} — Next Scheduled Match`
                        : `${selectedTeam} — Latest Completed Match`}
                    </div>
                    <div className="text-sm font-black text-slate-900">
                      {teamHighlightMatch.matchCode} ({teamHighlightMatch.stage}):{' '}
                      {teamHighlightMatch.resolvedTeam1} vs {teamHighlightMatch.resolvedTeam2}
                    </div>
                    <div className="text-xs font-semibold text-slate-600">
                      {teamHighlightMatch.court}
                      {teamHighlightMatch.time ? ` • ${teamHighlightMatch.time}` : ''}
                      {teamHighlightMatch.status === 'completed' && teamHighlightMatch.winner
                        ? ` • Winner: ${teamHighlightMatch.winner}`
                        : ''}
                    </div>
                  </div>
                  {teamHighlightMatch.score1 !== null && teamHighlightMatch.score2 !== null && (
                    <div className="px-4 py-2 bg-white border border-slate-300 rounded-xl text-lg font-black tabular-nums text-[#0D2B52] shrink-0">
                      {teamHighlightMatch.score1} - {teamHighlightMatch.score2}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Format-specific Layout */}
            {tournament.format === 'roundrobin' && (
              <div className="space-y-6">
                <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 w-full sm:w-fit">
                  <button
                    type="button"
                    onClick={() => setActiveLeagueTab('matches')}
                    className={`flex-1 sm:flex-initial min-h-[42px] px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 ${
                      activeLeagueTab === 'matches'
                        ? 'bg-[#0D2B52] text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Radio size={14} />
                    <span>Live Matches ({filteredMatches.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveLeagueTab('standings')}
                    className={`flex-1 sm:flex-initial min-h-[42px] px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 ${
                      activeLeagueTab === 'standings'
                        ? 'bg-[#059669] text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Table size={14} />
                    <span>Points Table</span>
                  </button>
                </div>

                {/* Live Standings Table (Always shown on Standings tab or above on desktop if desired) */}
                {activeLeagueTab === 'standings' && (
                  <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <h2 className="text-lg font-black text-slate-900 uppercase flex items-center gap-2">
                        <Trophy size={20} className="text-amber-500" />
                        <span>Live League Standings</span>
                      </h2>
                      <span className="text-xs font-bold text-slate-500">
                        Win: {tournament.winPoints ?? 3} • Draw: {tournament.drawPoints ?? 1} • Loss: {tournament.lossPoints ?? 0}
                      </span>
                    </div>

                    <div className="w-full overflow-x-auto pb-1">
                      <table className="w-full min-w-[560px] text-left border-collapse">
                        <thead>
                          <tr className="border-b-2 border-slate-900 text-[10px] font-black uppercase tracking-widest text-slate-500">
                            <th className="p-3 w-12 text-center">Pos</th>
                            <th className="p-3">School / Team</th>
                            <th className="p-3 text-center">P</th>
                            <th className="p-3 text-center">W</th>
                            <th className="p-3 text-center">D</th>
                            <th className="p-3 text-center">L</th>
                            <th className="p-3 text-center">GF</th>
                            <th className="p-3 text-center">GA</th>
                            <th className="p-3 text-center">GD</th>
                            <th className="p-3 text-center text-slate-900">PTS</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs sm:text-sm tabular-nums">
                          {standings.map((row) => {
                            const isSelected =
                              selectedTeam && stripSeedPrefix(selectedTeam) === row.team;
                            return (
                              <tr
                                key={row.team}
                                className={
                                  isSelected
                                    ? 'bg-indigo-50/70 font-black'
                                    : row.pos === 1
                                    ? 'bg-amber-50/50 font-bold'
                                    : 'font-semibold'
                                }
                              >
                                <td className="p-3 text-center">{row.pos}</td>
                                <td className="p-3 text-slate-900">{row.team}</td>
                                <td className="p-3 text-center text-slate-600">{row.played}</td>
                                <td className="p-3 text-center text-emerald-700">{row.won}</td>
                                <td className="p-3 text-center text-amber-700">{row.drawn}</td>
                                <td className="p-3 text-center text-rose-700">{row.lost}</td>
                                <td className="p-3 text-center text-slate-600">{row.gf}</td>
                                <td className="p-3 text-center text-slate-600">{row.ga}</td>
                                <td className="p-3 text-center text-slate-900">
                                  {row.gd > 0 ? `+${row.gd}` : row.gd}
                                </td>
                                <td className="p-3 text-center font-black text-[#0D2B52]">{row.pts}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {activeLeagueTab === 'matches' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredMatches.map((m) => (
                      <LiveMatchScoreEditor
                        key={m.id}
                        match={m}
                        format="roundrobin"
                        canEdit={canEditSpecificMatch(m)}
                        onSaveResult={handleSaveMatchResult}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {tournament.format === 'knockout' && (
              <div className="space-y-6">
                {/* Round-by-Round Bracket Columns */}
                <section className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <h2 className="text-lg font-black text-slate-900 uppercase flex items-center gap-2">
                      <Trophy size={18} className="text-[#D4A017]" />
                      <span>Live Knockout Bracket Progression</span>
                    </h2>
                    <span className="text-xs font-medium text-slate-500">
                      Advancing winners update automatically as each match finishes
                    </span>
                  </div>

                  <div className="flex gap-5 overflow-x-auto pb-3">
                    {knockoutRoundGroups.map((group) => (
                      <div key={group.roundIndex} className="min-w-[260px] flex-1 space-y-3">
                        <div className="px-3 py-2 bg-[#0D2B52] text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-between">
                          <span>{group.stage}</span>
                          <span className="text-[#D4A017] tabular-nums">{group.matches.length}</span>
                        </div>
                        <div className="space-y-2.5">
                          {group.matches.map((m) => {
                            const t1Clean = stripSeedPrefix(m.resolvedTeam1);
                            const t2Clean = stripSeedPrefix(m.resolvedTeam2);
                            const winnerClean = m.winner ? stripSeedPrefix(m.winner) : '';
                            return (
                              <div
                                key={m.id}
                                className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                                  m.status === 'live'
                                    ? 'border-rose-300 bg-rose-50/40'
                                    : m.status === 'completed'
                                    ? 'border-emerald-200 bg-emerald-50/20'
                                    : 'border-slate-200 bg-slate-50/70'
                                }`}
                              >
                                <div className="flex items-center justify-between text-[10px] font-black text-slate-500 uppercase">
                                  <span>{m.matchCode} • {m.court}</span>
                                  <span>{m.status === 'completed' ? 'Final' : m.status === 'live' ? 'Live' : m.time || 'Scheduled'}</span>
                                </div>
                                <div
                                  className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg ${
                                    winnerClean && winnerClean === t1Clean
                                      ? 'bg-emerald-100/80 font-black text-emerald-950'
                                      : 'bg-white border border-slate-200'
                                  }`}
                                >
                                  <span
                                    className={`truncate ${
                                      isPlaceholderTeamLabel(m.resolvedTeam1)
                                        ? 'italic text-slate-400'
                                        : 'text-slate-900'
                                    }`}
                                  >
                                    {m.resolvedTeam1}
                                  </span>
                                  <span className="font-black tabular-nums shrink-0">
                                    {m.score1 !== null && m.score1 !== undefined ? m.score1 : '—'}
                                  </span>
                                </div>
                                <div
                                  className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg ${
                                    winnerClean && winnerClean === t2Clean
                                      ? 'bg-emerald-100/80 font-black text-emerald-950'
                                      : 'bg-white border border-slate-200'
                                  }`}
                                >
                                  <span
                                    className={`truncate ${
                                      isPlaceholderTeamLabel(m.resolvedTeam2)
                                        ? 'italic text-slate-400'
                                        : 'text-slate-900'
                                    }`}
                                  >
                                    {m.resolvedTeam2}
                                  </span>
                                  <span className="font-black tabular-nums shrink-0">
                                    {m.score2 !== null && m.score2 !== undefined ? m.score2 : '—'}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Detailed Match Scorecards & Multi-Court Scorekeeping Grid */}
                <section className="space-y-3">
                  <h2 className="text-base font-black text-slate-900 uppercase tracking-tight">
                    Match Scorecards ({filteredMatches.length})
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredMatches.map((m) => (
                      <LiveMatchScoreEditor
                        key={m.id}
                        match={m}
                        format="knockout"
                        canEdit={canEditSpecificMatch(m)}
                        onSaveResult={handleSaveMatchResult}
                      />
                    ))}
                  </div>
                </section>
              </div>
            )}

            {tournament.format === 'combination' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 w-full sm:w-fit">
                  <button
                    type="button"
                    onClick={() => setActiveComboTab('pool-matches')}
                    className={`flex-1 sm:flex-initial min-h-[42px] px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 ${
                      activeComboTab === 'pool-matches'
                        ? 'bg-[#0D2B52] text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Radio size={14} />
                    <span>Pool Matches ({filteredPoolMatches.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveComboTab('pool-standings')}
                    className={`flex-1 sm:flex-initial min-h-[42px] px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 ${
                      activeComboTab === 'pool-standings'
                        ? 'bg-[#059669] text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Table size={14} />
                    <span>Pool Standings ({combinationPoolStandings.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveComboTab('playoffs')}
                    className={`flex-1 sm:flex-initial min-h-[42px] px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 ${
                      activeComboTab === 'playoffs'
                        ? 'bg-[#D4A017] text-[#0D2B52]'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Trophy size={14} />
                    <span>Playoff Bracket ({filteredPlayoffMatches.length})</span>
                  </button>
                </div>

                {activeComboTab === 'pool-matches' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredPoolMatches.map((m) => (
                      <LiveMatchScoreEditor
                        key={m.id}
                        match={m}
                        format="combination"
                        canEdit={canEditSpecificMatch(m)}
                        onSaveResult={handleSaveMatchResult}
                      />
                    ))}
                  </div>
                )}

                {activeComboTab === 'pool-standings' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {combinationPoolStandings.map((pool) => (
                      <div key={pool.poolName} className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                          <h3 className="text-base font-black text-[#0D2B52] uppercase flex items-center gap-2">
                            <Trophy size={16} className="text-amber-500" />
                            <span>{pool.poolName}</span>
                          </h3>
                          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                            Top 2 Qualify
                          </span>
                        </div>
                        <div className="w-full overflow-x-auto">
                          <table className="w-full min-w-[440px] text-left border-collapse text-xs tabular-nums">
                            <thead>
                              <tr className="border-b-2 border-slate-900 text-[10px] font-black uppercase text-slate-500">
                                <th className="p-2 text-center w-10">Pos</th>
                                <th className="p-2">Team</th>
                                <th className="p-2 text-center">P</th>
                                <th className="p-2 text-center">W</th>
                                <th className="p-2 text-center">D</th>
                                <th className="p-2 text-center">L</th>
                                <th className="p-2 text-center">GD</th>
                                <th className="p-2 text-center text-slate-900">PTS</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-semibold">
                              {pool.standings.map((row) => (
                                <tr key={row.team} className={row.pos <= 2 ? 'bg-emerald-50/40 font-bold' : ''}>
                                  <td className="p-2 text-center">{row.pos}</td>
                                  <td className="p-2 text-slate-900">{row.team}</td>
                                  <td className="p-2 text-center text-slate-600">{row.played}</td>
                                  <td className="p-2 text-center text-emerald-700">{row.won}</td>
                                  <td className="p-2 text-center text-amber-700">{row.drawn}</td>
                                  <td className="p-2 text-center text-rose-700">{row.lost}</td>
                                  <td className="p-2 text-center">{row.gd > 0 ? `+${row.gd}` : row.gd}</td>
                                  <td className="p-2 text-center font-black text-[#0D2B52]">{row.pts}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeComboTab === 'playoffs' && (
                  <div className="space-y-6">
                    <section className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <h2 className="text-lg font-black text-slate-900 uppercase flex items-center gap-2">
                          <Trophy size={18} className="text-[#D4A017]" />
                          <span>Stage 2: Playoff Bracket Progression</span>
                        </h2>
                        <span className="text-xs font-medium text-slate-500">
                          Pool Winners & Runners-up populate automatically once each pool finishes
                        </span>
                      </div>

                      <div className="flex gap-5 overflow-x-auto pb-3">
                        {knockoutRoundGroups.map((group) => (
                          <div key={group.roundIndex} className="min-w-[260px] flex-1 space-y-3">
                            <div className="px-3 py-2 bg-[#0D2B52] text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-between">
                              <span>{group.stage}</span>
                              <span className="text-[#D4A017] tabular-nums">{group.matches.length}</span>
                            </div>
                            <div className="space-y-2.5">
                              {group.matches.map((m) => {
                                const t1Clean = stripSeedPrefix(m.resolvedTeam1);
                                const t2Clean = stripSeedPrefix(m.resolvedTeam2);
                                const winnerClean = m.winner ? stripSeedPrefix(m.winner) : '';
                                return (
                                  <div
                                    key={m.id}
                                    className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                                      m.status === 'live'
                                        ? 'border-rose-300 bg-rose-50/40'
                                        : m.status === 'completed'
                                        ? 'border-emerald-200 bg-emerald-50/20'
                                        : 'border-slate-200 bg-slate-50/70'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between text-[10px] font-black text-slate-500 uppercase">
                                      <span>{m.matchCode} • {m.court}</span>
                                      <span>{m.status === 'completed' ? 'Final' : m.status === 'live' ? 'Live' : m.time || 'Scheduled'}</span>
                                    </div>
                                    <div
                                      className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg ${
                                        winnerClean && winnerClean === t1Clean
                                          ? 'bg-emerald-100/80 font-black text-emerald-950'
                                          : 'bg-white border border-slate-200'
                                      }`}
                                    >
                                      <span className={`truncate ${isPlaceholderTeamLabel(m.resolvedTeam1) ? 'italic text-slate-400' : 'text-slate-900'}`}>
                                        {m.resolvedTeam1}
                                      </span>
                                      <span className="font-black tabular-nums shrink-0">
                                        {m.score1 !== null && m.score1 !== undefined ? m.score1 : '—'}
                                      </span>
                                    </div>
                                    <div
                                      className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg ${
                                        winnerClean && winnerClean === t2Clean
                                          ? 'bg-emerald-100/80 font-black text-emerald-950'
                                          : 'bg-white border border-slate-200'
                                      }`}
                                    >
                                      <span className={`truncate ${isPlaceholderTeamLabel(m.resolvedTeam2) ? 'italic text-slate-400' : 'text-slate-900'}`}>
                                        {m.resolvedTeam2}
                                      </span>
                                      <span className="font-black tabular-nums shrink-0">
                                        {m.score2 !== null && m.score2 !== undefined ? m.score2 : '—'}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="space-y-3">
                      <h2 className="text-base font-black text-slate-900 uppercase tracking-tight">
                        Playoff Match Scorecards ({filteredPlayoffMatches.length})
                      </h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredPlayoffMatches.map((m) => (
                          <LiveMatchScoreEditor
                            key={m.id}
                            match={m}
                            format="knockout"
                            canEdit={canEditSpecificMatch(m)}
                            onSaveResult={handleSaveMatchResult}
                          />
                        ))}
                      </div>
                    </section>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default LiveTournamentViewer;
