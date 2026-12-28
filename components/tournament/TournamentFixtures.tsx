import React, { useEffect, useMemo, useRef, useState } from 'react';
import { 
  Trophy, RefreshCw, Sparkles, Layers, Printer, Share2, 
  FileText, Shield, CheckCircle2, ChevronRight, HelpCircle,
  Radio, ExternalLink
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import KnockoutBracket from './KnockoutBracket.tsx';
import RoundRobinLeague from './RoundRobinLeague.tsx';
import CombinationTournament from './CombinationTournament.tsx';
import TournamentPrintPreviewModal from './TournamentPrintPreviewModal.tsx';
import { toast } from '../../services/toast.ts';
import { safeOpenExternal } from '../../utils/safeBrowser.ts';
import { trackEvent } from '../../services/analytics.ts';
import {
  fetchMyLiveTournaments,
  getRecentLiveTournaments,
  RecentLiveTournamentEntry
} from '../../services/tournamentLiveService.ts';
import { LiveTournament } from './liveBracketResolver.ts';
import {
  CombinationPoolSelection,
  MatchManualOverride,
  inferCourtPrefix,
  validateTournamentTeams
} from './tournamentDrawEngine.ts';
import {
  StudentPrivacyNotice,
  ToolFinalActionsBar,
  ToolUsabilityBar,
  clearToolDraft,
  loadToolDraft,
  saveToolDraft
} from '../common/ToolUsabilityBar.tsx';

interface TournamentDraft {
  fixtureMode: FixtureMode;
  sport: string;
  tournamentName: string;
  subTitle: string;
  category: string;
  venue: string;
  startDate: string;
  startTime: string;
  courtsCount: number;
  courtNames: string[];
  matchDurationMins: number;
  restGapMins: number;
  thirdPlaceEnabled: boolean;
  tieBreakerRule: string;
  directorName: string;
  chiefRefereeName: string;
  organizationName: string;
  numTeams: number;
  teamsList: string[];
  slotRosters: Record<string, string[]>;
  matchOverrides: Record<string, MatchManualOverride>;
  combinationPoolCount: CombinationPoolSelection;
}

export type FixtureMode = 'knockout' | 'roundrobin' | 'combination';

export interface TournamentFixturesProps {
  initialMode?: FixtureMode;
  user?: FirebaseUser | null;
  onOpenAuth?: () => void;
  onOpenLiveView?: (tournamentId: string) => void;
}

export const TournamentFixtures: React.FC<TournamentFixturesProps> = ({
  initialMode = 'knockout',
  user = null,
  onOpenAuth,
  onOpenLiveView
}) => {
  const [initialDraft] = useState(() => loadToolDraft<TournamentDraft>('tournament_fixtures'));
  const [fixtureMode, setFixtureMode] = useState<FixtureMode>(initialDraft?.fixtureMode ?? initialMode);
  const [myLiveTournaments, setMyLiveTournaments] = useState<LiveTournament[]>([]);
  const [recentScorekeeperTournaments, setRecentScorekeeperTournaments] = useState<RecentLiveTournamentEntry[]>([]);

  useEffect(() => {
    trackEvent('tool_start', {
      tool_name: 'tournament_fixture_generator',
      route_path: '/school-tournament-fixture-generator'
    });
  }, []);

  useEffect(() => {
    setRecentScorekeeperTournaments(
      getRecentLiveTournaments().filter((item) => item.role === 'scorekeeper')
    );
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) {
      setMyLiveTournaments([]);
      return;
    }
    let active = true;
    fetchMyLiveTournaments(user.uid)
      .then((list) => {
        if (active) setMyLiveTournaments(list);
      })
      .catch(() => {
        // Non-blocking quick access bar
      });
    return () => {
      active = false;
    };
  }, [user?.uid]);

  // Shared Tournament State across formats
  const [sport, setSport] = useState<string>(initialDraft?.sport ?? 'Football');
  const [tournamentName, setTournamentName] = useState(initialDraft?.tournamentName ?? 'Football U-11 Championship');
  const [subTitle, setSubTitle] = useState(initialDraft?.subTitle ?? '16-Team Knockout Fixture');
  const [category, setCategory] = useState(initialDraft?.category ?? 'U - 11');
  const [venue, setVenue] = useState(initialDraft?.venue ?? 'School Main Sports Ground');
  const [startDate, setStartDate] = useState(initialDraft?.startDate ?? new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState(initialDraft?.startTime ?? '08:30');
  const [courtsCount, setCourtsCount] = useState<number>(initialDraft?.courtsCount ?? 2);
  const [courtNames, setCourtNames] = useState<string[]>(initialDraft?.courtNames ?? ['Pitch 1', 'Pitch 2']);
  const [matchDurationMins, setMatchDurationMins] = useState<number>(initialDraft?.matchDurationMins ?? 35);
  const [restGapMins, setRestGapMins] = useState<number>(initialDraft?.restGapMins ?? 10);
  const [thirdPlaceEnabled, setThirdPlaceEnabled] = useState<boolean>(initialDraft?.thirdPlaceEnabled ?? true);
  const [tieBreakerRule, setTieBreakerRule] = useState<string>(
    initialDraft?.tieBreakerRule ??
      'Tie-Breaker: 1. Points  2. Head-to-Head  3. Goal/Point Diff  4. Goals Scored'
  );
  const [directorName, setDirectorName] = useState<string>(initialDraft?.directorName ?? '');
  const [chiefRefereeName, setChiefRefereeName] = useState<string>(initialDraft?.chiefRefereeName ?? '');
  const [organizationName, setOrganizationName] = useState<string>(() => {
    if (initialDraft?.organizationName) return initialDraft.organizationName;
    try {
      return localStorage.getItem('smartpe_school_name') || 'SMARTPE INDIA';
    } catch {
      return 'SMARTPE INDIA';
    }
  });
  const [numTeams, setNumTeams] = useState<number>(initialDraft?.numTeams ?? 16);
  const [teamsList, setTeamsList] = useState<string[]>(() => {
    if (Array.isArray(initialDraft?.teamsList) && initialDraft.teamsList.length >= 2) {
      return initialDraft.teamsList;
    }
    return Array.from({ length: 16 }, (_, i) => `Team ${i + 1}`);
  });
  const [slotRosters, setSlotRosters] = useState<Record<string, string[]>>(initialDraft?.slotRosters ?? {});
  const [matchOverrides, setMatchOverrides] = useState<Record<string, MatchManualOverride>>(
    initialDraft?.matchOverrides ?? {}
  );

  useEffect(() => {
    const prefix = inferCourtPrefix(sport);
    setCourtNames((prev) => {
      const next = [...prev];
      while (next.length < courtsCount) {
        next.push(`${prefix} ${next.length + 1}`);
      }
      return next.slice(0, Math.max(1, courtsCount));
    });
  }, [courtsCount, sport]);

  // Global Print Preview Modal state
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [combinationPoolCount, setCombinationPoolCount] = useState<CombinationPoolSelection>(
    initialDraft?.combinationPoolCount ?? 'auto'
  );
  const [isExample, setIsExample] = useState(false);
  const [draftSaved, setDraftSaved] = useState(Boolean(initialDraft));
  const isFirstRenderRef = useRef(true);
  const savedUserStateRef = useRef<TournamentDraft | null>(null);

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    if (isExample) return;
    const saved = saveToolDraft<TournamentDraft>('tournament_fixtures', {
      fixtureMode,
      sport,
      tournamentName,
      subTitle,
      category,
      venue,
      startDate,
      startTime,
      courtsCount,
      courtNames,
      matchDurationMins,
      restGapMins,
      thirdPlaceEnabled,
      tieBreakerRule,
      directorName,
      chiefRefereeName,
      organizationName,
      numTeams,
      teamsList,
      slotRosters,
      matchOverrides,
      combinationPoolCount
    });
    if (saved) setDraftSaved(true);
  }, [
    fixtureMode,
    sport,
    tournamentName,
    subTitle,
    category,
    venue,
    startDate,
    startTime,
    courtsCount,
    courtNames,
    matchDurationMins,
    restGapMins,
    thirdPlaceEnabled,
    tieBreakerRule,
    directorName,
    chiefRefereeName,
    organizationName,
    numTeams,
    teamsList,
    slotRosters,
    matchOverrides,
    combinationPoolCount,
    isExample
  ]);

  const applyDraftSnapshot = (snap: TournamentDraft) => {
    setFixtureMode(snap.fixtureMode);
    setSport(snap.sport);
    setTournamentName(snap.tournamentName);
    setSubTitle(snap.subTitle);
    setCategory(snap.category);
    setVenue(snap.venue);
    setStartDate(snap.startDate);
    setStartTime(snap.startTime);
    setCourtsCount(snap.courtsCount);
    setCourtNames(snap.courtNames);
    setMatchDurationMins(snap.matchDurationMins);
    setRestGapMins(snap.restGapMins);
    setThirdPlaceEnabled(snap.thirdPlaceEnabled);
    setTieBreakerRule(snap.tieBreakerRule);
    setDirectorName(snap.directorName);
    setChiefRefereeName(snap.chiefRefereeName);
    setOrganizationName(snap.organizationName);
    setNumTeams(snap.numTeams);
    setTeamsList(snap.teamsList);
    setSlotRosters(snap.slotRosters);
    setMatchOverrides(snap.matchOverrides);
    setCombinationPoolCount(snap.combinationPoolCount);
  };

  const handleClearDraft = () => {
    clearToolDraft('tournament_fixtures');
    savedUserStateRef.current = null;
    setIsExample(false);
    setFixtureMode(initialMode);
    setSport('Football');
    setTournamentName('Football U-11 Championship');
    setSubTitle('16-Team Knockout Fixture');
    setCategory('U - 11');
    setVenue('School Main Sports Ground');
    setStartDate(new Date().toISOString().split('T')[0]);
    setStartTime('08:30');
    setCourtsCount(2);
    setCourtNames(['Pitch 1', 'Pitch 2']);
    setMatchDurationMins(35);
    setRestGapMins(10);
    setThirdPlaceEnabled(true);
    setTieBreakerRule('Tie-Breaker: 1. Points  2. Head-to-Head  3. Goal/Point Diff  4. Goals Scored');
    setDirectorName('');
    setChiefRefereeName('');
    setNumTeams(16);
    setTeamsList(Array.from({ length: 16 }, (_, i) => `Team ${i + 1}`));
    setSlotRosters({});
    setMatchOverrides({});
    setCombinationPoolCount('auto');
    setDraftSaved(false);
  };

  const handleToggleExample = () => {
    if (isExample) {
      const prev = savedUserStateRef.current;
      savedUserStateRef.current = null;
      if (prev) applyDraftSnapshot(prev);
      setIsExample(false);
      return;
    }

    savedUserStateRef.current = {
      fixtureMode,
      sport,
      tournamentName,
      subTitle,
      category,
      venue,
      startDate,
      startTime,
      courtsCount,
      courtNames,
      matchDurationMins,
      restGapMins,
      thirdPlaceEnabled,
      tieBreakerRule,
      directorName,
      chiefRefereeName,
      organizationName,
      numTeams,
      teamsList,
      slotRosters,
      matchOverrides,
      combinationPoolCount
    };
    setIsExample(true);
    setFixtureMode('combination');
    setSport('Football');
    setTournamentName('Sample U-12 Football Cup (Example)');
    setSubTitle('Sample 8-Team Pool & Knockout Schedule');
    setCategory('U - 12');
    setVenue('Main School Ground');
    setStartDate(new Date().toISOString().split('T')[0]);
    setStartTime('08:30');
    setCourtsCount(2);
    setCourtNames(['Pitch 1', 'Pitch 2']);
    setMatchDurationMins(20);
    setRestGapMins(5);
    setNumTeams(8);
    setTeamsList([
      'Sample School A',
      'Sample School B',
      'Sample School C',
      'Sample School D',
      'Sample School E',
      'Sample School F',
      'Sample School G',
      'Sample School H'
    ]);
    setSlotRosters({});
    setMatchOverrides({});
    setCombinationPoolCount(2);
  };

  const teamValidation = useMemo(() => validateTournamentTeams(teamsList), [teamsList]);

  const missingItems = useMemo(() => {
    const items: string[] = [];
    if (!tournamentName.trim()) items.push('Tournament title');
    if (!venue.trim()) items.push('Venue or ground name');
    if (!startDate.trim()) items.push('Tournament date');
    const filled = teamsList.filter((t) => t.trim());
    if (filled.length < 2) items.push('At least 2 team names');
    if (teamsList.some((t) => !t.trim())) items.push('One or more team slots are blank');
    if (!isExample && teamsList.length > 0 && teamsList.every((t) => /^Team \d+$/i.test(t.trim()))) {
      items.push('Default team names (Team 1, Team 2...) are still used');
    }
    if (isExample) items.push('Example teams are currently shown (tap Exit Example to enter your own)');
    return items;
  }, [tournamentName, venue, startDate, teamsList, isExample]);

  // Quick WhatsApp bulletin trigger
  const handleQuickWhatsApp = () => {
    const formatLabel =
      fixtureMode === 'knockout'
        ? 'Knockout Bracket'
        : fixtureMode === 'roundrobin'
        ? 'Round Robin League'
        : 'Combination Tournament';
    const text =
`🏆 *TOURNAMENT FIXTURES*
📌 *Tournament:* ${tournamentName} (${category})
⚽ *Sport:* ${sport} | 📍 *Venue:* ${venue}
📅 *Date:* ${startDate} | 👥 *Teams:* ${teamsList.length} Teams
🏅 *Format:* ${formatLabel}

Create free fixtures for your school:
https://smartpeindia.app/school-tournament-fixture-generator`;
    trackEvent('resource_shared', {
      resource_type: 'Tournament Fixtures',
      channel: 'WhatsApp'
    });
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    safeOpenExternal(waUrl, "Opening WhatsApp with tournament summary!");
  };

  return (
    <div className="space-y-8 pb-20 max-w-7xl mx-auto">
      {/* Top Banner & Tagline Header in SmartPE Brand Palette (Navy #0D2B52 & Gold #D4A017) */}
      <div className="bg-[#0D2B52] text-white p-4 sm:p-8 md:p-10 rounded-[2rem] sm:rounded-[2.5rem] border-2 border-[#164077] shadow-xl relative overflow-hidden">
        <div className="relative z-10 space-y-4">
          {/* Top Badges & Quick Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3.5 py-1.5 bg-[#D4A017]/15 border border-[#D4A017]/40 text-[#D4A017] rounded-full text-[11px] font-black uppercase tracking-[0.2em] flex items-center gap-1.5 shadow-xs">
                <Sparkles size={13} className="text-[#D4A017]" />
                <span>Tournament Fixtures</span>
              </span>
              <span className="px-3 py-1 bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 rounded-full text-[10px] font-black uppercase tracking-wider">
                CBSE / BWF / FIFA Print Engine
              </span>
            </div>

            {/* Quick Top Print & WhatsApp Buttons */}
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleQuickWhatsApp}
                className="flex-1 sm:flex-initial min-h-[44px] px-3.5 py-2 bg-[#25D366] hover:bg-[#20bd5a] text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-95"
                title="Share quick tournament summary to WhatsApp"
              >
                <Share2 size={14} />
                <span>Share on WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={() => setIsPrintModalOpen(true)}
                className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 bg-[#D4A017] hover:bg-[#b88b14] text-[#0D2B52] rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-95"
                title="Open Print and Download PDF Preview (A4/A3)"
              >
                <Printer size={14} />
                <span>Print &amp; Download PDF</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 pt-1">
            <div>
              <h1 className="text-2xl sm:text-3xl md:text-5xl font-black uppercase tracking-tight text-white font-display">
                Tournament Fixtures Studio
              </h1>
              <p className="text-slate-300 text-xs sm:text-sm md:text-base font-medium mt-2 max-w-2xl leading-relaxed">
                Create CBSE-aligned <strong className="text-[#D4A017] font-black">Knockout Brackets</strong>, <strong className="text-emerald-300 font-black">Round Robin League Schedules</strong>, and <strong className="text-amber-200 font-black">Combination Tournaments</strong>.
              </p>
            </div>

            {/* Mode Switcher Tabs - Grid layout so Knockout, League & Combination never clip or scroll */}
            <div className="w-full lg:w-auto shrink-0 bg-[#08182D]/95 p-1.5 rounded-2xl border border-white/10 shadow-lg grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setFixtureMode('knockout')}
                className={`min-h-[44px] px-2.5 sm:px-4 py-2.5 rounded-xl font-black text-[11px] sm:text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 min-w-0 ${
                  fixtureMode === 'knockout'
                    ? 'bg-[#D4A017] text-[#0D2B52] shadow-md shadow-amber-950/40 ring-2 ring-[#D4A017]'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Trophy size={14} className="shrink-0" />
                <span className="truncate">Knockout</span>
              </button>

              <button
                type="button"
                onClick={() => setFixtureMode('roundrobin')}
                className={`min-h-[44px] px-2.5 sm:px-4 py-2.5 rounded-xl font-black text-[11px] sm:text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 min-w-0 ${
                  fixtureMode === 'roundrobin'
                    ? 'bg-[#059669] text-white shadow-md shadow-emerald-950/40 ring-2 ring-emerald-400'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <RefreshCw size={14} className="shrink-0" />
                <span className="truncate">League</span>
              </button>

              <button
                type="button"
                onClick={() => setFixtureMode('combination')}
                className={`min-h-[44px] px-2.5 sm:px-4 py-2.5 rounded-xl font-black text-[11px] sm:text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 min-w-0 ${
                  fixtureMode === 'combination'
                    ? 'bg-[#1D4ED8] text-white shadow-md shadow-blue-950/40 ring-2 ring-blue-400'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Layers size={14} className="shrink-0" />
                <span className="truncate">Combination</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-3 print:hidden">
        <ToolUsabilityBar
          steps={['Event & teams', 'Check fixed match order', 'Print or share']}
          currentStep={
            isPrintModalOpen
              ? 3
              : teamsList.some((t) => t.trim() && !/^Team \d+$/i.test(t.trim()))
              ? 2
              : 1
          }
          onStepClick={(step) => {
            if (step === 3) setIsPrintModalOpen(true);
          }}
          isExample={isExample}
          onToggleExample={handleToggleExample}
          draftSaved={draftSaved}
          onClearDraft={handleClearDraft}
        />
        <StudentPrivacyNotice />
        <p className="text-xs sm:text-sm font-semibold text-slate-600 px-1">
          Matches use a <strong className="text-[#0D2B52]">Fixed match order</strong> so typing team names never scrambles times or pitches.
        </p>
      </div>

      {/* QUICK ACCESS: PUBLISHED LIVE TOURNAMENTS & SCOREKEEPER SESSIONS */}
      {(myLiveTournaments.length > 0 || recentScorekeeperTournaments.length > 0) && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#0D2B52]">
              <Radio size={15} className="text-emerald-600" />
              <span>Active Live Tournaments</span>
            </div>
            <span className="text-[11px] font-medium text-slate-500">
              Jump directly to any published Live Match Center
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {myLiveTournaments.slice(0, 6).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onOpenLiveView?.(t.id)}
                className="text-left p-3 rounded-2xl border border-slate-200 hover:border-[#0D2B52] bg-slate-50 hover:bg-white transition-all flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-black text-slate-900 truncate">{t.tournamentName}</div>
                  <div className="text-[11px] font-semibold text-slate-500 truncate">
                    {t.sport} • {t.format === 'knockout' ? 'Knockout' : t.format === 'combination' ? 'Combination' : 'League'} • {t.isPublicLive ? 'Public Live' : 'Paused'}
                  </div>
                </div>
                <ExternalLink size={15} className="text-[#0D2B52] shrink-0" />
              </button>
            ))}

            {recentScorekeeperTournaments
              .filter((r) => !myLiveTournaments.some((m) => m.id === r.tournamentId))
              .slice(0, 3)
              .map((r) => (
                <button
                  key={r.tournamentId}
                  type="button"
                  onClick={() => onOpenLiveView?.(r.tournamentId)}
                  className="text-left p-3 rounded-2xl border border-amber-200 hover:border-amber-400 bg-amber-50/50 hover:bg-amber-50 transition-all flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-900 truncate">{r.tournamentName}</div>
                    <div className="text-[11px] font-semibold text-amber-800 truncate">
                      Scorekeeper ({r.assignedCourt || 'Court'}) • {r.sport}
                    </div>
                  </div>
                  <ExternalLink size={15} className="text-amber-700 shrink-0" />
                </button>
              ))}
          </div>
        </div>
      )}

      {!teamValidation.valid && (
        <div role="alert" className="bg-rose-50 border-2 border-rose-300 text-rose-900 rounded-2xl p-4 text-sm font-bold space-y-1">
          {teamValidation.errors.map((err) => (
            <p key={err}>⚠ {err}</p>
          ))}
          <p className="font-semibold">Fixtures are paused until this is fixed — no teams have been added, removed, or changed automatically.</p>
        </div>
      )}
      {teamValidation.valid && teamValidation.warnings.length > 0 && (
        <div role="status" className="bg-amber-50 border-2 border-amber-300 text-amber-900 rounded-2xl p-4 text-sm font-bold">
          {teamValidation.warnings.map((w) => (
            <p key={w}>⚠ {w}</p>
          ))}
        </div>
      )}

      {/* RENDER ACTIVE MODE */}
      {fixtureMode === 'knockout' && (
        <KnockoutBracket
          user={user}
          onOpenAuth={onOpenAuth}
          onOpenLiveView={onOpenLiveView}
          sport={sport}
          setSport={setSport}
          venue={venue}
          setVenue={setVenue}
          startTime={startTime}
          setStartTime={setStartTime}
          courtsCount={courtsCount}
          setCourtsCount={setCourtsCount}
          tournamentName={tournamentName}
          setTournamentName={setTournamentName}
          subTitle={subTitle}
          setSubTitle={setSubTitle}
          category={category}
          setCategory={setCategory}
          startDate={startDate}
          setStartDate={setStartDate}
          numTeams={numTeams}
          setNumTeams={setNumTeams}
          teamsList={teamsList}
          setTeamsList={setTeamsList}
        />
      )}

      {fixtureMode === 'roundrobin' && (
        <RoundRobinLeague
          user={user}
          onOpenAuth={onOpenAuth}
          onOpenLiveView={onOpenLiveView}
          tournamentName={tournamentName}
          setTournamentName={setTournamentName}
          subTitle={subTitle}
          setSubTitle={setSubTitle}
          category={category}
          setCategory={setCategory}
          startDate={startDate}
          setStartDate={setStartDate}
          numTeams={numTeams}
          setNumTeams={setNumTeams}
          teamsList={teamsList}
          setTeamsList={setTeamsList}
          sport={sport}
          venue={venue}
          courtsCount={courtsCount}
        />
      )}

      {fixtureMode === 'combination' && (
        <CombinationTournament
          user={user}
          onOpenAuth={onOpenAuth}
          onOpenLiveView={onOpenLiveView}
          tournamentName={tournamentName}
          setTournamentName={setTournamentName}
          subTitle={subTitle}
          setSubTitle={setSubTitle}
          category={category}
          setCategory={setCategory}
          startDate={startDate}
          setStartDate={setStartDate}
          startTime={startTime}
          setStartTime={setStartTime}
          numTeams={numTeams}
          setNumTeams={setNumTeams}
          teamsList={teamsList}
          setTeamsList={setTeamsList}
          sport={sport}
          setSport={setSport}
          venue={venue}
          setVenue={setVenue}
          courtsCount={courtsCount}
          setCourtsCount={setCourtsCount}
          courtNames={courtNames}
          setCourtNames={setCourtNames}
          matchDurationMins={matchDurationMins}
          setMatchDurationMins={setMatchDurationMins}
          restGapMins={restGapMins}
          setRestGapMins={setRestGapMins}
          thirdPlaceEnabled={thirdPlaceEnabled}
          setThirdPlaceEnabled={setThirdPlaceEnabled}
          tieBreakerRule={tieBreakerRule}
          setTieBreakerRule={setTieBreakerRule}
          directorName={directorName}
          setDirectorName={setDirectorName}
          chiefRefereeName={chiefRefereeName}
          setChiefRefereeName={setChiefRefereeName}
          organizationName={organizationName}
          setOrganizationName={setOrganizationName}
          slotRosters={slotRosters}
          setSlotRosters={setSlotRosters}
          matchOverrides={matchOverrides}
          setMatchOverrides={setMatchOverrides}
          poolCountMode={combinationPoolCount}
          setPoolCountMode={setCombinationPoolCount}
        />
      )}

      <ToolFinalActionsBar
        title="Print or share your schedule"
        subtitle="Check your fixture sheet before printing or sending to coaches."
        toolName="tournament_fixture_generator"
        routePath="/school-tournament-fixture-generator"
        missingItems={missingItems}
        isExample={isExample}
        onPrint={() => setIsPrintModalOpen(true)}
        onDownloadPdf={() => setIsPrintModalOpen(true)}
        onShareWhatsApp={handleQuickWhatsApp}
      />

      {/* Vector Print & PDF Preview Studio */}
      <TournamentPrintPreviewModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        organizationName={organizationName}
        tournamentName={tournamentName}
        subTitle={subTitle}
        category={category}
        sport={sport}
        venue={venue}
        startDate={startDate}
        startTime={startTime}
        courtsCount={courtsCount}
        courtNames={courtNames}
        matchDurationMins={matchDurationMins}
        restGapMins={restGapMins}
        thirdPlaceEnabled={thirdPlaceEnabled}
        tieBreakerRule={tieBreakerRule}
        directorName={directorName}
        chiefRefereeName={chiefRefereeName}
        slotRosters={fixtureMode === 'combination' ? slotRosters : undefined}
        matchOverrides={fixtureMode === 'combination' ? matchOverrides : undefined}
        format={fixtureMode}
        poolCount={combinationPoolCount}
        teamsList={teamsList}
      />
    </div>
  );
};

export default TournamentFixtures;
