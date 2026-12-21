import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  Eye,
  Loader2,
  Lock,
  Printer,
  Share2,
  X
} from 'lucide-react';
import { trackEvent } from '../../services/analytics.ts';

export const TOOL_DRAFT_PREFIX = 'smartpe_draft_';

const getDraftStorage = (): Storage | null => {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    // Ignore restricted storage access (e.g. private browsing)
  }
  return null;
};

export function loadToolDraft<T>(key: string): T | null {
  try {
    const store = getDraftStorage();
    if (!store) return null;
    const raw = store.getItem(`${TOOL_DRAFT_PREFIX}${key}`);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function saveToolDraft<T>(key: string, value: T): boolean {
  try {
    const store = getDraftStorage();
    if (!store) return false;
    store.setItem(`${TOOL_DRAFT_PREFIX}${key}`, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function clearToolDraft(key: string): void {
  try {
    const store = getDraftStorage();
    store?.removeItem(`${TOOL_DRAFT_PREFIX}${key}`);
  } catch {
    // Ignore storage access errors
  }
}

export type FitnessMeasurementKind =
  | 'height'
  | 'weight'
  | 'sprint_50m'
  | 'sprint_30m'
  | 'sprint_25m'
  | 'run_600m'
  | 'sit_reach'
  | 'curlups'
  | 'pushups'
  | 'age';

const parseTimeToSeconds = (raw: string): number | null => {
  const clean = raw.trim().toLowerCase().replace(/\s+/g, '');
  if (!clean) return null;
  if (clean.includes(':')) {
    const parts = clean.split(':');
    if (parts.length !== 2) return NaN;
    const mins = Number(parts[0]);
    const secs = Number(parts[1].replace(/[a-z]+$/, ''));
    if (Number.isNaN(mins) || Number.isNaN(secs) || secs < 0 || secs >= 60) return NaN;
    return mins * 60 + secs;
  }
  const numeric = Number(clean.replace(/[a-z]+$/, ''));
  if (Number.isNaN(numeric)) return NaN;
  if (clean.endsWith('m') || clean.endsWith('min')) return numeric * 60;
  return numeric;
};

/**
 * Returns a plain-English warning/error if a fitness measurement looks out of range.
 * Returns null when empty or within a reasonable school range.
 */
export function validateFitnessMeasurement(
  kind: FitnessMeasurementKind,
  rawValue: string | number
): string | null {
  const text = String(rawValue ?? '').trim();
  if (!text) return null;

  if (kind === 'run_600m') {
    const secs = parseTimeToSeconds(text);
    if (secs === null) return null;
    if (Number.isNaN(secs)) return 'Please enter time as seconds (e.g. 165) or min:sec (e.g. 2:45).';
    if (secs <= 0) return '600m run time must be greater than 0. Please check.';
    if (secs < 75) return '600m run time looks too fast. Please check.';
    if (secs > 900) return '600m run time looks high. Please check.';
    return null;
  }

  const num = Number(text.replace(/[^0-9.\-]/g, ''));
  if (Number.isNaN(num)) {
    return 'Please enter numbers only.';
  }

  switch (kind) {
    case 'pushups':
      if (num < 0) return 'Push-ups number cannot be below 0. Please check.';
      if (num > 120) return 'Push-ups number looks high. Please check.';
      return null;
    case 'curlups':
      if (num < 0) return 'Sit-ups number cannot be below 0. Please check.';
      if (num > 120) return 'Sit-ups number looks high. Please check.';
      return null;
    case 'sprint_50m':
      if (num < 5) return '50m time looks too fast. Please check seconds.';
      if (num > 30) return '50m time looks high. Please check seconds.';
      return null;
    case 'sprint_30m':
      if (num < 3) return '30m time looks too fast. Please check seconds.';
      if (num > 20) return '30m time looks high. Please check seconds.';
      return null;
    case 'sprint_25m':
      if (num < 2.5) return '25m time looks too fast. Please check seconds.';
      if (num > 18) return '25m time looks high. Please check seconds.';
      return null;
    case 'sit_reach':
      if (num < -25) return 'Sit & Reach looks too low. Please check cm.';
      if (num > 65) return 'Sit & Reach number looks high. Please check cm.';
      return null;
    case 'height':
      if (num < 70) return 'Height looks too low. Please check cm.';
      if (num > 230) return 'Height looks high. Please check cm.';
      return null;
    case 'weight':
      if (num < 10) return 'Weight looks too low. Please check kg.';
      if (num > 180) return 'Weight looks high. Please check kg.';
      return null;
    case 'age':
      if (num < 4) return 'Age looks too low. Please check.';
      if (num > 25) return 'Age looks high. Please check.';
      return null;
    default:
      return null;
  }
}

export function validateUnitMeasurement(
  rawValue: string | number,
  unit: string,
  testName?: string
): string | null {
  const text = String(rawValue ?? '').trim();
  if (!text) return null;
  const num = Number(text);
  if (Number.isNaN(num)) return 'Please enter a valid number.';
  const u = (unit || '').toLowerCase();
  const n = (testName || '').toLowerCase();
  if (n.includes('push-up') || n.includes('push up') || n.includes('pushup')) {
    return validateFitnessMeasurement('pushups', num);
  }
  if (u.includes('rep')) {
    if (num < 0) return 'Repetitions cannot be below 0. Please check.';
    if (num > 150) return 'Repetitions number looks high. Please check.';
  } else if (u === 'cm' || u.includes('centim')) {
    if (num < 0) return 'Distance in cm cannot be below 0. Please check.';
    if (num > 500) return 'Measurement in cm looks high. Please check.';
  } else if (u === 'kg' || u.includes('kilog')) {
    if (num <= 0) return 'Weight in kg must be above 0. Please check.';
    if (num > 250) return 'Weight in kg looks high. Please check.';
  } else if (u.includes('sec')) {
    if (num <= 0) return 'Time in seconds must be above 0. Please check.';
    if (num > 3600) return 'Time in seconds looks high. Please check.';
  } else if (num < 0) {
    return 'Number cannot be below 0. Please check.';
  }
  return null;
}

interface ToolUsabilityBarProps {
  steps: [string, string, string];
  currentStep: 1 | 2 | 3;
  onStepClick?: (step: 1 | 2 | 3) => void;
  isExample?: boolean;
  onToggleExample?: () => void;
  exampleLabel?: string;
  exitExampleLabel?: string;
  draftSaved?: boolean;
  onClearDraft?: () => void;
  className?: string;
}

export const ToolUsabilityBar: React.FC<ToolUsabilityBarProps> = ({
  steps,
  currentStep,
  onStepClick,
  isExample = false,
  onToggleExample,
  exampleLabel = 'See Example',
  exitExampleLabel = 'Exit Example',
  draftSaved = false,
  onClearDraft,
  className = ''
}) => {
  return (
    <div
      className={`bg-white border-2 border-[#0D2B52] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 print:hidden ${className}`}
    >
      {/* Step 1, Step 2, Step 3 Progress */}
      <ol aria-label="Tool steps" className="grid grid-cols-3 gap-2 sm:gap-3">
        {steps.map((label, index) => {
          const stepNum = (index + 1) as 1 | 2 | 3;
          const isCompleted = stepNum < currentStep;
          const isCurrent = stepNum === currentStep;
          const interactive = Boolean(onStepClick);

          const inner = (
            <div
              className={`w-full rounded-xl border-2 px-2.5 py-2.5 sm:px-3.5 sm:py-3 flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2.5 text-left transition-colors ${
                isCurrent
                  ? 'bg-[#0D2B52] border-[#D4A017] text-white'
                  : isCompleted
                  ? 'bg-emerald-50 border-emerald-600 text-[#0D2B52]'
                  : 'bg-[#F5F7FA] border-slate-200 text-slate-600'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-lg text-xs font-black flex items-center justify-center shrink-0 tabular-nums ${
                  isCurrent
                    ? 'bg-[#D4A017] text-[#0D2B52]'
                    : isCompleted
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white border border-slate-300 text-slate-600'
                }`}
              >
                {isCompleted ? <Check size={14} strokeWidth={3} /> : stepNum}
              </span>
              <span className="min-w-0 leading-tight">
                <span
                  className={`block text-[10px] font-black uppercase tracking-wider ${
                    isCurrent ? 'text-[#D4A017]' : isCompleted ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  Step {stepNum}
                </span>
                <span className="block text-xs sm:text-sm font-extrabold break-words">
                  {label}
                </span>
              </span>
            </div>
          );

          return (
            <li key={stepNum} aria-current={isCurrent ? 'step' : undefined}>
              {interactive ? (
                <button
                  type="button"
                  onClick={() => onStepClick?.(stepNum)}
                  className="w-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#D4A017] rounded-xl"
                >
                  {inner}
                </button>
              ) : (
                inner
              )}
            </li>
          );
        })}
      </ol>

      {/* Free-to-try line + Draft badge + See Example button */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-200">
        <p className="text-xs sm:text-sm font-extrabold text-[#0D2B52] flex items-center gap-2">
          <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
          <span>Free to try. Login only to save.</span>
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          {draftSaved && !isExample && (
            <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 bg-[#F5F7FA] border border-slate-200 rounded-lg px-2.5 py-1.5">
              <span>Draft saved</span>
              {onClearDraft && (
                <button
                  type="button"
                  onClick={onClearDraft}
                  className="text-[#0D2B52] underline hover:text-rose-700 font-extrabold cursor-pointer"
                >
                  Clear
                </button>
              )}
            </span>
          )}

          {onToggleExample && (
            <button
              type="button"
              onClick={onToggleExample}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition-colors cursor-pointer border-2 ${
                isExample
                  ? 'bg-[#FFF9E6] text-[#0D2B52] border-[#D4A017] hover:bg-amber-100'
                  : 'bg-[#D4A017] text-[#0D2B52] border-[#D4A017] hover:bg-[#BE8E14]'
              }`}
            >
              {isExample ? <X size={16} /> : <Eye size={16} />}
              <span>{isExample ? exitExampleLabel : exampleLabel}</span>
            </button>
          )}
        </div>
      </div>

      {isExample && (
        <div
          role="status"
          className="bg-[#FFF9E6] border-2 border-[#D4A017] text-[#0D2B52] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold"
        >
          <span>
            Showing example data for preview only. This will not be saved as real student or player data.
          </span>
          {onToggleExample && (
            <button
              type="button"
              onClick={onToggleExample}
              className="underline font-black text-[#0D2B52] cursor-pointer"
            >
              {exitExampleLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

interface StudentPrivacyNoticeProps {
  className?: string;
}

export const StudentPrivacyNotice: React.FC<StudentPrivacyNoticeProps> = ({ className = '' }) => (
  <div
    className={`bg-[#F5F7FA] border border-[#0D2B52]/25 rounded-xl px-4 py-3 text-xs sm:text-sm font-semibold text-[#0D2B52] flex items-start sm:items-center gap-2.5 print:hidden ${className}`}
  >
    <Lock size={16} className="text-[#0D2B52] shrink-0 mt-0.5 sm:mt-0" />
    <span>Student data is private. School uploads final data to government portal itself.</span>
  </div>
);

interface ToolFinalActionsBarProps {
  onPrint: () => void;
  onDownloadPdf: () => void;
  onShareWhatsApp: () => void;
  toolName?: string;
  routePath?: string;
  pdfLoading?: boolean;
  missingItems?: string[];
  isExample?: boolean;
  title?: string;
  subtitle?: string;
  extraActions?: React.ReactNode;
  className?: string;
}

type PendingFinalAction = 'print' | 'pdf' | 'whatsapp' | null;

export const ToolFinalActionsBar: React.FC<ToolFinalActionsBarProps> = ({
  onPrint,
  onDownloadPdf,
  onShareWhatsApp,
  toolName,
  routePath,
  pdfLoading = false,
  missingItems = [],
  isExample = false,
  title = 'Ready to finish',
  subtitle,
  extraActions,
  className = ''
}) => {
  const [pendingAction, setPendingAction] = useState<PendingFinalAction>(null);

  const runAction = (action: Exclude<PendingFinalAction, null>) => {
    setPendingAction(null);
    const resolvedTool = toolName || 'pe_tool';
    if (action === 'print') {
      trackEvent('print_click', { tool_name: resolvedTool, route_path: routePath });
      onPrint();
    } else if (action === 'pdf') {
      trackEvent('pdf_download', { tool_name: resolvedTool, route_path: routePath });
      onDownloadPdf();
    } else {
      trackEvent('whatsapp_click', { source: 'tool_final_actions', tool_name: resolvedTool, route_path: routePath });
      onShareWhatsApp();
    }
  };

  const requestAction = (action: Exclude<PendingFinalAction, null>) => {
    if (missingItems.length > 0) {
      setPendingAction(action);
      return;
    }
    runAction(action);
  };

  const actionLabelMap: Record<Exclude<PendingFinalAction, null>, string> = {
    print: 'Print',
    pdf: 'Download PDF',
    whatsapp: 'Share on WhatsApp'
  };

  return (
    <div
      className={`bg-[#F5F7FA] border-2 border-[#0D2B52] rounded-2xl p-4 sm:p-5 space-y-3 print:hidden ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm sm:text-base font-black text-[#0D2B52]">{title}</h4>
          {subtitle && <p className="text-xs text-slate-600 font-medium">{subtitle}</p>}
        </div>
        {missingItems.length > 0 && !pendingAction && (
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-900 bg-[#FFF9E6] border border-[#D4A017] rounded-lg px-3 py-1.5">
            <AlertTriangle size={14} className="text-amber-700 shrink-0" />
            <span>
              {missingItems.length} {missingItems.length === 1 ? 'item' : 'items'} missing
            </span>
          </span>
        )}
      </div>

      {isExample && (
        <p className="text-xs font-bold text-amber-900 bg-[#FFF9E6] border border-[#D4A017] rounded-xl px-3 py-2">
          Note: Example data is currently shown. It will not save to My school records.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => requestAction('print')}
          className="min-h-[48px] px-5 py-2.5 bg-white hover:bg-slate-100 text-[#0D2B52] border-2 border-[#0D2B52] rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Printer size={17} />
          <span>Print</span>
        </button>

        <button
          type="button"
          onClick={() => requestAction('pdf')}
          disabled={pdfLoading}
          className="min-h-[48px] px-5 py-2.5 bg-[#0D2B52] hover:bg-[#164077] text-white border-2 border-[#0D2B52] rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
        >
          {pdfLoading ? <Loader2 size={17} className="animate-spin text-[#D4A017]" /> : <Download size={17} className="text-[#D4A017]" />}
          <span>{pdfLoading ? 'Preparing PDF...' : 'Download PDF'}</span>
        </button>

        <button
          type="button"
          onClick={() => requestAction('whatsapp')}
          className="min-h-[48px] px-5 py-2.5 bg-[#25D366] hover:bg-[#20bd5a] text-white border-2 border-[#20bd5a] rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Share2 size={17} />
          <span>Share on WhatsApp</span>
        </button>

        {extraActions}
      </div>

      {pendingAction && missingItems.length > 0 && (
        <div
          role="alert"
          className="bg-[#FFF9E6] border-2 border-[#D4A017] rounded-xl p-4 space-y-3 text-[#0D2B52]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle size={18} className="text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-black">Some details are still missing:</p>
              <ul className="list-disc list-inside text-xs sm:text-sm font-semibold space-y-0.5 text-slate-800">
                {missingItems.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPendingAction(null)}
              className="min-h-[44px] px-4 py-2 bg-[#0D2B52] hover:bg-[#164077] text-white rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
            >
              Go Back &amp; Fix
            </button>
            <button
              type="button"
              onClick={() => runAction(pendingAction)}
              className="min-h-[44px] px-4 py-2 bg-white hover:bg-amber-100 text-[#0D2B52] border-2 border-[#0D2B52] rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
            >
              {actionLabelMap[pendingAction]} Anyway
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

interface ToolEmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  steps: [string, string, string];
  actionLabel: string;
  onAction: () => void;
  actionDisabled?: boolean;
  className?: string;
}

export const ToolEmptyState: React.FC<ToolEmptyStateProps> = ({
  icon,
  title,
  description,
  steps,
  actionLabel,
  onAction,
  actionDisabled = false,
  className = ''
}) => (
  <div
    className={`bg-white border-2 border-dashed border-slate-300 rounded-2xl p-8 sm:p-10 text-center flex flex-col items-center justify-center ${className}`}
  >
    <div className="max-w-md mx-auto space-y-5">
      {icon && (
        <div className="w-16 h-16 bg-[#0D2B52]/5 rounded-2xl flex items-center justify-center border border-[#0D2B52]/15 mx-auto text-[#0D2B52]">
          {icon}
        </div>
      )}
      <div className="space-y-2">
        <h3 className="text-xl font-black text-[#0D2B52] tracking-tight font-display">{title}</h3>
        {description && (
          <p className="text-sm font-medium text-slate-600 leading-relaxed">{description}</p>
        )}
      </div>

      <ol className="text-left bg-[#F5F7FA] border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2.5 text-sm font-semibold text-slate-800">
        {steps.map((text, idx) => (
          <li key={idx} className="flex items-start gap-3">
            <span className="w-6 h-6 rounded-lg bg-[#0D2B52] text-[#D4A017] text-xs font-black flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
              {idx + 1}
            </span>
            <span>{text}</span>
          </li>
        ))}
      </ol>

      <div className="pt-1">
        <button
          type="button"
          onClick={onAction}
          disabled={actionDisabled}
          className="min-h-[48px] px-6 py-3 bg-[#0D2B52] hover:bg-[#164077] text-white rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer disabled:opacity-50"
        >
          <span>{actionLabel}</span>
        </button>
      </div>
    </div>
  </div>
);
