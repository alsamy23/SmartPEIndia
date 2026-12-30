import React from 'react';
import { Gift, MessageCircle, Save, X } from 'lucide-react';
import { whatsappUrl } from '../utils/socialLinks.ts';

export type SoftGateReason = 'generate' | 'save';

interface SoftLoginGateProps {
  open: boolean;
  reason: SoftGateReason;
  onClose: () => void;
  onLogin: () => void;
}

/**
 * Friendly login gate shown only at the 6th free lesson plan or when
 * saving. Never shown on entry — teachers feel value first.
 */
export const SoftLoginGate: React.FC<SoftLoginGateProps> = ({ open, reason, onClose, onLogin }) => {
  if (!open) return null;

  const heading =
    reason === 'save'
      ? 'Save this plan free — just log in with Google'
      : 'You have used your 5 free lesson plans!';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Continue free with Google login"
    >
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border-2 border-[#D4A017] shadow-2xl relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 min-h-[44px] min-w-[44px] p-2 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-700 flex items-center justify-center cursor-pointer"
        >
          <X size={20} />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 bg-[#0D2B52] rounded-2xl text-[#D4A017]">
            <Gift size={24} />
          </div>
          <h3 className="text-lg sm:text-xl font-black text-[#0D2B52] leading-snug pr-8">{heading}</h3>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed">
          Continue with Google and your <strong className="text-slate-800">Founding Educator Pass</strong> starts
          free for <strong className="text-slate-800">1 full year</strong> — unlimited lesson plans, save your
          plans and classes, all in one place. No card, no payment, no auto-charge. You can stop anytime,
          and your data stays yours.
        </p>

        <div className="space-y-3 mt-6">
          <button
            type="button"
            onClick={onLogin}
            className="w-full min-h-[52px] py-3.5 bg-[#D4A017] text-[#0D2B52] rounded-2xl font-black text-sm uppercase tracking-wider hover:bg-amber-400 transition-all cursor-pointer"
          >
            Continue with Google — Free
          </button>
          <a
            href={whatsappUrl('Hello SmartPE India, I am a PE teacher. I need help with login / free Founding Pass.')}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[52px] py-3.5 bg-white text-[#0D2B52] border-2 border-[#0D2B52] rounded-2xl font-black text-sm uppercase tracking-wider hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
          >
            <MessageCircle size={18} />
            <span>Continue with WhatsApp help</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] py-2 text-slate-500 hover:text-slate-800 font-bold text-sm cursor-pointer"
          >
            Not now, maybe later
          </button>
        </div>
      </div>
    </div>
  );
};

interface SoftSavePromptProps {
  onLogin: () => void;
  onDismiss: () => void;
}

/** Dismissible one-time nudge after the first successful free plan. */
export const SoftSavePrompt: React.FC<SoftSavePromptProps> = ({ onLogin, onDismiss }) => (
  <div className="mb-6 p-4 rounded-2xl bg-[#0D2B52] text-white border-2 border-[#D4A017] flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
    <div className="flex items-start gap-3">
      <Save size={20} className="text-[#D4A017] shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-black">Save this lesson plan free — continue with Google</p>
        <p className="text-xs text-slate-200 mt-0.5">
          Founding Educator Pass: 1 year free, no card. Your plans will always stay safe.
        </p>
      </div>
    </div>
    <div className="flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={onLogin}
        className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D4A017] text-[#0D2B52] font-black text-xs uppercase tracking-wider hover:bg-amber-400 transition-colors cursor-pointer"
      >
        Continue with Google
      </button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="min-h-[44px] min-w-[44px] p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
      >
        <X size={18} />
      </button>
    </div>
  </div>
);
