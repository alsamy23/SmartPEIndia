import React, { useEffect, useState } from 'react';
import {
  Radio,
  Link2,
  Copy,
  Check,
  Share2,
  ExternalLink,
  UserPlus,
  Trash2,
  ShieldCheck,
  Lock,
  RefreshCw,
  Eye,
  EyeOff,
  Loader2,
  Users,
  MailCheck,
  PlusCircle
} from 'lucide-react';
import { sendEmailVerification, User as FirebaseUser } from 'firebase/auth';
import {
  addScorekeeper,
  buildLiveShareUrl,
  formatTournamentErrorMessage,
  listScorekeepers,
  removeScorekeeper
} from '../../services/tournamentLiveService.ts';
import { LiveTournament, TournamentScorekeeper } from './liveBracketResolver.ts';
import { toast } from '../../services/toast.ts';
import { safeCopyToClipboard, safeOpenExternal } from '../../utils/safeBrowser.ts';

interface LiveTournamentControlBarProps {
  user: FirebaseUser | null;
  onOpenAuth: () => void;
  onOpenLiveView: (tournamentId: string) => void;
  liveTournament: LiveTournament | null;
  isPublishing: boolean;
  onPublishOrSync: () => Promise<void>;
  onCreateNewLiveLink?: () => Promise<void>;
  onTogglePublicLive: (nextPublic: boolean) => Promise<void>;
  availableCourts: string[];
  formatLabel: string;
  teamsCount: number;
  matchesCount: number;
}

export const LiveTournamentControlBar: React.FC<LiveTournamentControlBarProps> = ({
  user,
  onOpenAuth,
  onOpenLiveView,
  liveTournament,
  isPublishing,
  onPublishOrSync,
  onCreateNewLiveLink,
  onTogglePublicLive,
  availableCourts,
  formatLabel,
  teamsCount,
  matchesCount
}) => {
  const [copied, setCopied] = useState(false);
  const [showScorekeepers, setShowScorekeepers] = useState(false);
  const [scorekeepers, setScorekeepers] = useState<TournamentScorekeeper[]>([]);
  const [isLoadingSk, setIsLoadingSk] = useState(false);
  const [isSavingSk, setIsSavingSk] = useState(false);
  const [skEmail, setSkEmail] = useState('');
  const [skName, setSkName] = useState('');
  const [skCourt, setSkCourt] = useState('All Courts');
  const [togglingVisibility, setTogglingVisibility] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);
  const [refreshingVerify, setRefreshingVerify] = useState(false);

  const shareUrl = liveTournament ? buildLiveShareUrl(liveTournament.id) : '';
  const isOwner = Boolean(user && liveTournament && liveTournament.ownerUid === user.uid);
  const needsEmailVerification = Boolean(user && !user.emailVerified);

  useEffect(() => {
    if (!liveTournament || !showScorekeepers || !isOwner) return;
    let active = true;
    setIsLoadingSk(true);
    listScorekeepers(liveTournament.id)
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
  }, [liveTournament?.id, showScorekeepers, isOwner]);

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    const ok = await safeCopyToClipboard(
      shareUrl,
      'Live results link copied! Share it with participating schools or court referees.'
    );
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleShareLiveWhatsApp = () => {
    if (!liveTournament || !shareUrl) return;
    const msg =
      `LIVE MATCH SCORES & FIXTURES\n` +
      `Tournament: ${liveTournament.tournamentName}${liveTournament.category ? ` (${liveTournament.category})` : ''}\n` +
      `Sport: ${liveTournament.sport} | Format: ${formatLabel}\n` +
      `${liveTournament.venue ? `Venue: ${liveTournament.venue}\n` : ''}` +
      `\nView live match results & fixtures (no login needed for spectators):\n` +
      `${shareUrl}\n` +
      `\n(Organizer / assigned Court Scorekeepers: Sign in on that page to enter match scores live.)`;
    safeOpenExternal(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`,
      'Opening WhatsApp with Live Match Center link!'
    );
  };

  const handleSendVerification = async () => {
    if (!user) return;
    setSendingVerify(true);
    try {
      await sendEmailVerification(user);
      toast.success(`Verification email sent to ${user.email}. Open your inbox and click the link.`);
    } catch (err) {
      toast.error(formatTournamentErrorMessage(err, 'Could not send verification email right now.'));
    } finally {
      setSendingVerify(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!user) return;
    setRefreshingVerify(true);
    try {
      await user.reload();
      if (user.emailVerified) {
        toast.success('Email verified! You can now auto-save and publish live scores.');
      } else {
        toast.info('Verification not detected yet. Check your email inbox/spam and click the verification link.');
      }
    } catch (err) {
      toast.error(formatTournamentErrorMessage(err, 'Could not refresh account status.'));
    } finally {
      setRefreshingVerify(false);
    }
  };

  const handleAddScorekeeper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveTournament) return;
    if (!skEmail.trim()) {
      toast.error('Please enter the scorekeeper email address.');
      return;
    }
    setIsSavingSk(true);
    try {
      const added = await addScorekeeper(liveTournament.id, {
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
    } catch (err: unknown) {
      toast.error(formatTournamentErrorMessage(err, 'Could not add scorekeeper.'));
    } finally {
      setIsSavingSk(false);
    }
  };

  const handleRemoveScorekeeper = async (email: string) => {
    if (!liveTournament) return;
    try {
      await removeScorekeeper(liveTournament.id, email);
      setScorekeepers((prev) => prev.filter((item) => item.email !== email));
      toast.success(`Removed ${email} from live scorekeepers.`);
    } catch (err: unknown) {
      toast.error(formatTournamentErrorMessage(err, 'Could not remove scorekeeper.'));
    }
  };

  const handleToggleVisibility = async () => {
    if (!liveTournament) return;
    setTogglingVisibility(true);
    try {
      await onTogglePublicLive(!liveTournament.isPublicLive);
    } finally {
      setTogglingVisibility(false);
    }
  };

  const courtOptions = ['All Courts', ...availableCourts];

  return (
    <div className="bg-white rounded-[2rem] border-2 border-[#0D2B52] shadow-md overflow-hidden">
      {/* Top Action Strip */}
      <div className="bg-[#0D2B52] text-white px-5 py-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.18em] text-[#D4A017]">
              <Radio size={14} className={liveTournament?.isPublicLive ? 'text-emerald-400 animate-pulse' : 'text-[#D4A017]'} />
              <span>Live Firebase Sync & Share Link</span>
            </span>
            {liveTournament && (
              <span
                className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md border ${
                  liveTournament.isPublicLive
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                    : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                }`}
              >
                {liveTournament.isPublicLive ? 'Auto-Saved • Live Link Active' : 'Paused (Owner Only)'}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-200 font-medium">
            {liveTournament
              ? `Stored in Firebase (${teamsCount} teams, ${matchesCount} matches). Sign in with this same account on any device to enter scores, or add other coaches below.`
              : `When signed in, clicking Generate auto-saves this ${formatLabel} draw to Firebase and creates a live link for ${teamsCount} teams.`}
          </p>
        </div>

        {/* Publish / Auth CTA */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!user ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="min-h-[44px] px-4 py-2.5 bg-[#D4A017] hover:bg-[#b88b14] text-[#0D2B52] rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-sm transition-all active:scale-95"
            >
              <Lock size={14} />
              <span>Sign In to Auto-Save & Share Live</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onPublishOrSync}
                disabled={isPublishing || matchesCount === 0}
                className="min-h-[44px] px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-sm transition-all active:scale-95"
              >
                {isPublishing ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>{liveTournament ? 'Saving to Firebase...' : 'Publishing Live...'}</span>
                  </>
                ) : liveTournament ? (
                  <>
                    <RefreshCw size={14} />
                    <span>Sync Updated Fixtures</span>
                  </>
                ) : (
                  <>
                    <Radio size={14} />
                    <span>Save Live & Create Share Link</span>
                  </>
                )}
              </button>

              {liveTournament && onCreateNewLiveLink && (
                <button
                  type="button"
                  onClick={onCreateNewLiveLink}
                  disabled={isPublishing || matchesCount === 0}
                  className="min-h-[44px] px-3.5 py-2.5 bg-white/10 hover:bg-white/20 disabled:opacity-50 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all"
                  title="Publish as a brand-new separate tournament link without overwriting the previous link"
                >
                  <PlusCircle size={14} />
                  <span>New Link</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Email verification helper strip for password accounts that haven't verified yet */}
      {needsEmailVerification && (
        <div className="bg-amber-50 border-b border-amber-200 px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-950">
            <MailCheck size={16} className="text-amber-700 shrink-0 mt-0.5" />
            <p className="font-medium">
              Your account (<strong className="font-black">{user?.email}</strong>) is not verified yet. Firebase requires email verification (or Google Sign-In) before saving live tournament links.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSendVerification}
              disabled={sendingVerify}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-black uppercase tracking-wider disabled:opacity-50"
            >
              {sendingVerify ? 'Sending...' : 'Send Verification Email'}
            </button>
            <button
              type="button"
              onClick={handleRefreshVerification}
              disabled={refreshingVerify}
              className="px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 rounded-lg text-[11px] font-black uppercase tracking-wider disabled:opacity-50"
            >
              {refreshingVerify ? 'Checking...' : "I've Verified"}
            </button>
          </div>
        </div>
      )}

      {/* Share Bar & Multi-Court Scorekeeper Controls when Live */}
      {liveTournament && (
        <div className="p-4 sm:p-6 space-y-4 bg-slate-50/70">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
            <div className="flex-1 flex items-center gap-2 bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 min-w-0">
              <Link2 size={16} className="text-[#0D2B52] shrink-0" />
              <input
                type="text"
                readOnly
                value={shareUrl}
                aria-label="Shareable live tournament URL"
                onClick={(e) => (e.target as HTMLInputElement).select()}
                className="w-full text-xs sm:text-sm font-mono font-semibold text-slate-800 bg-transparent outline-none truncate"
              />
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyLink}
                className="min-h-[44px] px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
              >
                {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                <span>{copied ? 'Copied' : 'Copy Link'}</span>
              </button>

              <button
                type="button"
                onClick={handleShareLiveWhatsApp}
                className="min-h-[44px] px-3.5 py-2 bg-[#25D366] hover:bg-[#20bd5a] text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
              >
                <Share2 size={14} />
                <span>WhatsApp Live Link</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenLiveView(liveTournament.id)}
                className="min-h-[44px] px-3.5 py-2 bg-[#0D2B52] hover:bg-[#164077] text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
              >
                <ExternalLink size={14} />
                <span>Open Live Center</span>
              </button>

              {isOwner && (
                <button
                  type="button"
                  onClick={handleToggleVisibility}
                  disabled={togglingVisibility}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                    liveTournament.isPublicLive
                      ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                  }`}
                >
                  {liveTournament.isPublicLive ? <EyeOff size={14} /> : <Eye size={14} />}
                  <span>{liveTournament.isPublicLive ? 'Pause Public' : 'Resume Public'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Phase 3 Multi-Court Scorekeepers Management */}
          {isOwner && (
            <div className="border-t border-slate-200 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowScorekeepers((prev) => !prev)}
                  className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#0D2B52] hover:text-indigo-700 transition-colors py-1"
                >
                  <Users size={15} />
                  <span>
                    Let Other Coaches Enter Scores ({liveTournament.scorekeeperCount ?? scorekeepers.length})
                  </span>
                  <span className="text-[11px] font-bold text-slate-500 normal-case tracking-normal">
                    — {showScorekeepers ? 'Hide panel' : 'Same account already works everywhere; add court referee emails here'}
                  </span>
                </button>
              </div>

              {showScorekeepers && (
                <div className="mt-3 bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
                  <div className="flex items-start gap-2.5 text-xs text-slate-600 bg-blue-50/70 border border-blue-200/80 rounded-xl p-3">
                    <ShieldCheck size={16} className="text-blue-700 shrink-0 mt-0.5" />
                    <p>
                      <strong className="text-slate-900">Your Same Account:</strong> Open the shared{' '}
                      <strong className="text-slate-900">Live Center Link</strong> on any phone/laptop and sign in with{' '}
                      <span className="font-mono text-slate-800">{user?.email}</span> to enter scores for all matches.
                      <br />
                      <strong className="text-slate-900">Other Teachers / Referees:</strong> Add their verified email below and assign a Court (or All Courts) so they can also enter scores when they sign in on the shared link.
                    </p>
                  </div>

                  <form onSubmit={handleAddScorekeeper} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <input
                      type="email"
                      required
                      value={skEmail}
                      onChange={(e) => setSkEmail(e.target.value)}
                      placeholder="Referee / Coach Google Email"
                      className="sm:col-span-5 px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 outline-none focus:border-[#0D2B52]"
                    />
                    <input
                      type="text"
                      value={skName}
                      onChange={(e) => setSkName(e.target.value)}
                      placeholder="Coach Name (optional)"
                      className="sm:col-span-3 px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 outline-none focus:border-[#0D2B52]"
                    />
                    <select
                      value={skCourt}
                      onChange={(e) => setSkCourt(e.target.value)}
                      aria-label="Assigned Court"
                      className="sm:col-span-2 px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-[#0D2B52]"
                    >
                      {courtOptions.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      disabled={isSavingSk}
                      className="sm:col-span-2 min-h-[42px] px-3 py-2 bg-[#0D2B52] hover:bg-[#164077] disabled:opacity-50 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
                    >
                      {isSavingSk ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
                      <span>Add</span>
                    </button>
                  </form>

                  {isLoadingSk ? (
                    <div className="flex items-center gap-2 text-xs text-slate-500 py-2">
                      <Loader2 size={14} className="animate-spin" />
                      <span>Loading assigned scorekeepers...</span>
                    </div>
                  ) : scorekeepers.length === 0 ? (
                    <div className="text-xs text-slate-500 font-medium py-1">
                      No additional scorekeepers assigned yet. You (the tournament creator) can already score all matches.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                      {scorekeepers.map((sk) => (
                        <div
                          key={sk.email}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-white text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">
                              {sk.name || sk.email}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">{sk.email}</div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-md font-black text-[10px] uppercase tracking-wider text-slate-700">
                              {sk.assignedCourt}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveScorekeeper(sk.email)}
                              className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              aria-label={`Remove scorekeeper ${sk.email}`}
                              title="Remove scorekeeper"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default LiveTournamentControlBar;
