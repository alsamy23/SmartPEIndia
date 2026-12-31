import React, { useState, useEffect } from 'react';
import {
  MessageCircle,
  AlertTriangle,
  Send,
  X,
  CheckCircle,
  Copy,
  Check,
  Cpu,
  Lock
} from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../services/firebase';
import { isBrandSuperAdmin } from '../types';
import {
  reportUserFeedback,
  sendPrivateSupportMessage,
  formatAIStudioPrompt,
  getLocalIncidents,
  IncidentReport
} from '../services/telemetryService';
import { motion, AnimatePresence } from 'motion/react';
import { safeCopyToClipboard } from '../utils/safeBrowser';
const SUPPORT_EMAIL_URL = 'mailto:contact@smartpeindia.app';

export const UserSupportModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'whatsapp' | 'report' | 'diagnostics'>('whatsapp');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  const [recentIncident, setRecentIncident] = useState<IncidentReport | null>(null);
  const [userNote, setUserNote] = useState('');
  const [userContact, setUserContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      const verifiedAdmin = Boolean(
        user && user.emailVerified === true && isBrandSuperAdmin(user.email)
      );
      setIsSuperAdmin(verifiedAdmin);
      if (!verifiedAdmin) {
        setActiveTab((prev) => (prev === 'diagnostics' ? 'whatsapp' : prev));
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const checkLocal = () => {
      const logs = getLocalIncidents();
      if (logs.length > 0) {
        setRecentIncident(logs[0]);
      }
    };
    checkLocal();

    const handleIncidentEvent = (e: any) => {
      const detail = e.detail as IncidentReport;
      if (detail && detail.category !== 'USER_FEEDBACK') {
        setRecentIncident(detail);
      }
    };

    const handleOpenSupportEvent = (e: any) => {
      const detail = e?.detail;
      if (detail?.tab === 'report') {
        setActiveTab('report');
      } else {
        setActiveTab('whatsapp');
      }
      if (typeof detail?.prefill === 'string' && detail.prefill.trim()) {
        setUserNote(detail.prefill.trim());
      }
      setSubmitted(false);
      setSubmitError(null);
      setIsOpen(true);
    };

    window.addEventListener('smartpe:incident_reported', handleIncidentEvent);
    window.addEventListener('smartpe:open_support', handleOpenSupportEvent);
    return () => {
      window.removeEventListener('smartpe:incident_reported', handleIncidentEvent);
      window.removeEventListener('smartpe:open_support', handleOpenSupportEvent);
    };
  }, []);

  const handleSendSupport = async (e: React.FormEvent, channel: 'whatsapp' | 'report') => {
    e.preventDefault();
    if (!userNote.trim()) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      if (channel === 'report') {
        await Promise.all([
          sendPrivateSupportMessage({
            message: userNote,
            senderContact: userContact,
            topic: 'Issue Report',
            channel: 'report',
            recentIncident
          }),
          reportUserFeedback(userNote, userContact, {
            recentIncident,
            pageUrl: window.location.href
          }).catch(() => null)
        ]);
      } else {
        // Official WhatsApp is disabled until the owner confirms the
        // correct public number, so save the message through the same
        // support channel as issue reports instead of opening a chat
        // to an unconfirmed number. Success shows only after saving.
        await Promise.all([
          sendPrivateSupportMessage({
            message: userNote,
            senderContact: userContact,
            topic: 'Support',
            channel: 'contact',
            recentIncident
          }),
          reportUserFeedback(userNote, userContact, {
            recentIncident,
            pageUrl: window.location.href
          }).catch(() => null)
        ]);
      }

      setSubmitted(true);
      setUserNote('');
      setTimeout(() => {
        setSubmitted(false);
        setIsOpen(false);
      }, 2800);
    } catch (err: any) {
      setSubmitError(err?.message || 'Unable to send right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyPrompt = async () => {
    if (!isSuperAdmin || !recentIncident) return;
    const prompt = formatAIStudioPrompt(recentIncident);
    const ok = await safeCopyToClipboard(prompt, 'Diagnostics prompt copied!');
    if (ok) {
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2500);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="bg-[#0D2B52] text-white p-5 relative">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close Support Modal"
                className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full text-slate-300 hover:text-white transition-colors"
              >
                <X size={18} />
              </button>

              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-2xl border border-emerald-500/30">
                  <MessageCircle size={22} />
                </div>
                <div>
                  <h2 className="text-lg font-black uppercase tracking-tight text-white font-display">
                    SmartPE India Support
                  </h2>
                  <p className="text-xs text-slate-300 font-medium">
                    Message us &amp; issue reporting
                  </p>
                </div>
              </div>

              {/* Tabs: Message Us + Report Issue (AI Prompt shown strictly to verified Super Admin) */}
              <div className="flex bg-black/30 p-1 rounded-xl mt-4 gap-1 border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('whatsapp');
                    setSubmitted(false);
                    setSubmitError(null);
                  }}
                  className={`flex-1 py-2 text-xs font-black uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    activeTab === 'whatsapp'
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <MessageCircle size={14} />
                  <span>Message Us</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('report');
                    setSubmitted(false);
                    setSubmitError(null);
                  }}
                  className={`flex-1 py-2 text-xs font-black uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    activeTab === 'report'
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <AlertTriangle size={14} />
                  <span>Report Issue</span>
                </button>
                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('diagnostics')}
                    className={`flex-1 py-2 text-xs font-black uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                      activeTab === 'diagnostics'
                        ? 'bg-slate-800 text-white shadow-md'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Cpu size={14} />
                    <span>AI Prompt</span>
                  </button>
                )}
              </div>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto space-y-4">
              {submitted ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-2">
                  <CheckCircle size={36} className="text-emerald-600 mx-auto" />
                  <h3 className="text-base font-black text-emerald-900">Message Sent!</h3>
                  <p className="text-xs text-emerald-700 font-medium">
                    Your message was delivered directly to our support team. We will reply shortly.
                  </p>
                </div>
              ) : (
                <>
                  {/* TAB 1: Support message (saved, not WhatsApp) */}
                  {activeTab === 'whatsapp' && (
                    <form onSubmit={(e) => handleSendSupport(e, 'whatsapp')} className="space-y-4">
                      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 text-emerald-950">
                        <p className="text-xs text-emerald-900 font-semibold leading-relaxed">
                          Send a message to our support team. Share your number or email below if you want a direct reply.
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-black uppercase text-slate-700 block">
                          Your Message *
                        </label>
                        <textarea
                          required
                          rows={3}
                          value={userNote}
                          onChange={(e) => setUserNote(e.target.value)}
                          placeholder="How can we help your school PE department today?"
                          className="w-full p-3 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-black uppercase text-slate-700 block">
                          Your WhatsApp / Email (for reply)
                        </label>
                        <input
                          type="text"
                          value={userContact}
                          onChange={(e) => setUserContact(e.target.value)}
                          placeholder="e.g. +91 98XXX XXXXX or name@school.edu"
                          className="w-full px-3 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                        />
                      </div>

                      {submitError && (
                        <p className="text-xs font-bold text-rose-600">
                          {submitError}{' '}
                          <a href={SUPPORT_EMAIL_URL} className="underline">
                            Email contact@smartpeindia.app instead
                          </a>
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={submitting || !userNote.trim()}
                        className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all"
                      >
                        <MessageCircle size={16} />
                        <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                      </button>

                      <p className="text-[11px] text-center text-slate-400 flex items-center justify-center gap-1 font-medium">
                        <Lock size={11} />
                        <span>Your message is saved for our support team — we reply to your contact above</span>
                      </p>
                    </form>
                  )}

                  {/* TAB 2: Report Issue */}
                  {activeTab === 'report' && (
                    <form onSubmit={(e) => handleSendSupport(e, 'report')} className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-black uppercase text-slate-700 block">
                          Describe the Issue *
                        </label>
                        <textarea
                          required
                          rows={3}
                          value={userNote}
                          onChange={(e) => setUserNote(e.target.value)}
                          placeholder="Tell us what happened (e.g. Lesson Planner, Login, or Fitness Test)..."
                          className="w-full p-3 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-black uppercase text-slate-700 block">
                          Your WhatsApp / Email (Optional)
                        </label>
                        <input
                          type="text"
                          value={userContact}
                          onChange={(e) => setUserContact(e.target.value)}
                          placeholder="e.g. +91 98XXX XXXXX or name@school.edu"
                          className="w-full px-3 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                        />
                      </div>

                      {submitError && (
                        <p className="text-xs font-bold text-rose-600">
                          {submitError}{' '}
                          <a href={SUPPORT_EMAIL_URL} className="underline">
                            Email contact@smartpeindia.app instead
                          </a>
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={submitting || !userNote.trim()}
                        className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 transition-all"
                      >
                        <Send size={15} />
                        <span>{submitting ? 'Submitting...' : 'Submit Issue Report'}</span>
                      </button>
                    </form>
                  )}

                  {/* TAB 3: Admin-Only AI Prompt */}
                  {activeTab === 'diagnostics' && isSuperAdmin && (
                    <div className="space-y-4">
                      <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-3.5 text-indigo-950">
                        <div className="flex items-center gap-2 mb-1">
                          <Cpu size={16} className="text-indigo-600 flex-shrink-0" />
                          <h3 className="text-xs font-black uppercase text-indigo-900">
                            Admin AI Fix Prompt
                          </h3>
                        </div>
                        <p className="text-[11px] text-indigo-800 leading-relaxed">
                          Restricted to Super Admin. Copy recent diagnostics to fix issues quickly.
                        </p>
                      </div>

                      {recentIncident ? (
                        <div className="space-y-2">
                          <div className="bg-slate-900 text-emerald-400 p-3 rounded-xl font-mono text-[11px] overflow-x-auto max-h-48 border border-slate-800">
                            <pre className="whitespace-pre-wrap">{formatAIStudioPrompt(recentIncident)}</pre>
                          </div>

                          <button
                            type="button"
                            onClick={handleCopyPrompt}
                            className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 shadow-md transition-all"
                          >
                            {copiedPrompt ? (
                              <>
                                <Check size={16} className="text-emerald-400" />
                                <span className="text-emerald-400">Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy size={16} />
                                <span>Copy AI Prompt</span>
                              </>
                            )}
                          </button>
                        </div>
                      ) : (
                        <div className="p-6 bg-slate-50 border border-dashed border-slate-300 rounded-2xl text-center text-slate-500 text-xs">
                          No recent incidents recorded.
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
