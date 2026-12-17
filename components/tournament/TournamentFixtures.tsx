import React, { useEffect, useState } from 'react';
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
  inferCourtPrefix
} from './tournamentDrawEngine.ts';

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
  const [fixtureMode, setFixtureMode] = useState<FixtureMode>(initialMode);
  const [myLiveTournaments, setMyLiveTournaments] = useState<LiveTournament[]>([]);
  const [recentScorekeeperTournaments, setRecentScorekeeperTournaments] = useState<RecentLiveTournamentEntry[]>([]);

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
  const [sport, setSport] = useState<string>('Football');
  const [tournamentName, setTournamentName] = useState('Football U-11 Championship');
  const [subTitle, setSubTitle] = useState('Official 16-Team Knockout Fixture');
  const [category, setCategory] = useState('U - 11');
  const [venue, setVenue] = useState('School Main Sports Ground');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('08:30');
  const [courtsCount, setCourtsCount] = useState<number>(2);
  const [courtNames, setCourtNames] = useState<string[]>(['Pitch 1', 'Pitch 2']);
  const [matchDurationMins, setMatchDurationMins] = useState<number>(35);
  const [restGapMins, setRestGapMins] = useState<number>(10);
  const [thirdPlaceEnabled, setThirdPlaceEnabled] = useState<boolean>(true);
  const [tieBreakerRule, setTieBreakerRule] = useState<string>(
    'Tie-Breaker: 1. Points  2. Head-to-Head  3. Goal/Point Diff  4. Goals Scored'
  );
  const [directorName, setDirectorName] = useState<string>('');
  const [chiefRefereeName, setChiefRefereeName] = useState<string>('');
  const [organizationName, setOrganizationName] = useState<string>(() => {
    try {
      return localStorage.getItem('smartpe_school_name') || 'SMARTPE INDIA';
    } catch {
      return 'SMARTPE INDIA';
    }
  });
  const [numTeams, setNumTeams] = useState<number>(16);
  const [teamsList, setTeamsList] = useState<string[]>(() => {
    return Array.from({ length: 16 }, (_, i) => `Team ${i + 1}`);
  });
  const [slotRosters, setSlotRosters] = useState<Record<string, string[]>>({});
  const [matchOverrides, setMatchOverrides] = useState<Record<string, MatchManualOverride>>({});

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
  const [combinationPoolCount, setCombinationPoolCount] = useState<CombinationPoolSelection>('auto');

  // Quick WhatsApp bulletin trigger
  const handleQuickWhatsApp = () => {
    const formatLabel =
      fixtureMode === 'knockout'
        ? 'Knockout Bracket'
        : fixtureMode === 'roundrobin'
        ? 'Round Robin League'
        : 'Combination Tournament';
    const text =
`🏆 *OFFICIAL TOURNAMENT FIXTURES*
📌 *Tournament:* ${tournamentName} (${category})
⚽ *Sport:* ${sport} | 📍 *Venue:* ${venue}
📅 *Date:* ${startDate} | 👥 *Teams:* ${teamsList.length} Teams
🏅 *Format:* ${formatLabel}
CBSE-aligned PE (Code 048) fixture draw.

Create free fixtures for your school:
https://smartpeindia.app/tournament-fixtures`;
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
                <span>Share WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={() => setIsPrintModalOpen(true)}
                className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 bg-[#D4A017] hover:bg-[#b88b14] text-[#0D2B52] rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-95"
                title="Open Vector PDF & Multi-Page Print Studio (A4/A3)"
              >
                <Printer size={14} />
                <span>Vector PDF & Print</span>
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
