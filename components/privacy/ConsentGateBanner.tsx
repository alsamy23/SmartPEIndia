import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import {
  ConsentAction,
  ConsentConfirmation,
  ConsentDecision,
  ConsentScope,
  CONSENT_SCOPES,
  evaluateConsent,
  SCOPE_LABELS,
} from '../../utils/consentGate';
import {
  consentGateService,
  CONSENT_GATE_CHANGED_EVENT,
  LOCAL_DEVICE_SCHOOL_ID,
} from '../../services/consentGateService';
import { toast } from '../../services/toast';

export interface ConsentIdentity {
  uid: string;
  name?: string;
  email?: string;
}

export interface UseConsentGate {
  record: ConsentConfirmation | null;
  /** False until the first load finishes; viewing existing data never waits on this. */
  ready: boolean;
  can: (action: ConsentAction, classKey?: string) => ConsentDecision;
  /** Toasts the block reason and returns false when the action is gated. */
  guard: (action: ConsentAction, classKey?: string) => boolean;
  confirm: (scopes: ConsentScope[]) => Promise<void>;
  revoke: () => Promise<void>;
  reload: () => Promise<void>;
}

export function useConsentGate(
  schoolId: string | null | undefined,
  identity: ConsentIdentity | null | undefined,
): UseConsentGate {
  const [record, setRecord] = useState<ConsentConfirmation | null>(null);
  const [ready, setReady] = useState(false);
  const schoolIdRef = useRef(schoolId);
  schoolIdRef.current = schoolId;

  const reload = useCallback(async () => {
    const id = schoolIdRef.current;
    if (!id) {
      setRecord(null);
      setReady(false);
      return;
    }
    const loaded = await consentGateService.load(id);
    if (schoolIdRef.current === id) {
      setRecord(loaded);
      setReady(true);
    }
  }, []);

  useEffect(() => {
    setReady(false);
    void reload();
  }, [schoolId, reload]);

  // Keep simultaneously mounted surfaces (e.g. FitnessTests + camera modal)
  // in sync after a confirm/revoke in one of them.
  useEffect(() => {
    const onChanged = (e: Event) => {
      const detail = (e as CustomEvent).detail as { schoolId?: string } | undefined;
      if (detail?.schoolId && detail.schoolId === schoolIdRef.current) void reload();
    };
    window.addEventListener(CONSENT_GATE_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(CONSENT_GATE_CHANGED_EVENT, onChanged);
  }, [reload]);

  const can = useCallback(
    (action: ConsentAction, classKey?: string): ConsentDecision => {
      if (!ready) {
        return {
          allowed: false,
          reason: 'missing',
          message: 'Checking the consent confirmation on record — please try again in a moment.',
        };
      }
      return evaluateConsent(record, action, { classKey });
    },
    [ready, record],
  );

  const guard = useCallback(
    (action: ConsentAction, classKey?: string): boolean => {
      const decision = can(action, classKey);
      if (!decision.allowed) toast.error(decision.message);
      return decision.allowed;
    },
    [can],
  );

  const confirm = useCallback(
    async (scopes: ConsentScope[]) => {
      const id = schoolIdRef.current;
      if (!id) return;
      const { record: saved, storedIn } = await consentGateService.confirm({
        schoolId: id,
        scopes,
        uid: identity?.uid || 'not_signed_in',
        name: identity?.name,
        email: identity?.email,
      });
      setRecord(saved);
      setReady(true);
      toast.success(`Consent confirmation recorded (${storedIn.join(' + ')}).`);
    },
    [identity?.uid, identity?.name, identity?.email],
  );

  const revoke = useCallback(async () => {
    if (!record) return;
    const { record: saved } = await consentGateService.revoke(record, {
      uid: identity?.uid || 'not_signed_in',
      name: identity?.name,
    });
    setRecord(saved);
    toast.success(
      'Consent confirmation withdrawn. New student/fitness/camera recording is paused; existing records are kept.',
    );
  }, [record, identity?.uid, identity?.name]);

  return { record, ready, can, guard, confirm, revoke, reload };
}

interface ConsentGateBannerProps {
  gate: UseConsentGate;
  /** Scopes this surface needs; shown pre-ticked. Others stay opt-in. */
  requiredScopes: ConsentScope[];
  /** Existing student count, for the grandfathering note. */
  existingStudentCount?: number;
  dark?: boolean;
}

const formatDate = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso.slice(0, 10)
    : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const ConsentGateBanner: React.FC<ConsentGateBannerProps> = ({
  gate,
  requiredScopes,
  existingStudentCount = 0,
  dark = false,
}) => {
  const [selected, setSelected] = useState<ConsentScope[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirmingRevoke, setConfirmingRevoke] = useState(false);
  const [showExtend, setShowExtend] = useState(false);

  const { record, ready } = gate;
  const covered = requiredScopes.every(
    (scope) =>
      record?.status === 'confirmed' &&
      evaluateConsent(record, scope === 'camera' ? 'camera' : scope === 'fitness_recording' ? 'record_fitness' : 'add_student').allowed,
  );

  const toggle = (scope: ConsentScope) =>
    setSelected((prev) => (prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]));

  const handleConfirm = async () => {
    // Extending a partial confirmation keeps already-confirmed scopes.
    const scopes = Array.from(
      new Set([...(record?.status === 'confirmed' ? record.scopes : []), ...selected]),
    );
    setBusy(true);
    try {
      await gate.confirm(scopes);
      setShowExtend(false);
    } catch (err: any) {
      toast.error(err?.message || 'Could not record the consent confirmation.');
    } finally {
      setBusy(false);
    }
  };

  const handleRevoke = async () => {
    setBusy(true);
    try {
      await gate.revoke();
      setConfirmingRevoke(false);
    } finally {
      setBusy(false);
    }
  };

  const shell = dark
    ? 'bg-slate-800/80 border-slate-700 text-slate-100'
    : 'bg-white border-slate-900 text-slate-900';
  const subText = dark ? 'text-slate-300' : 'text-slate-600';

  if (!ready) {
    return (
      <div className={`border-2 rounded-2xl px-4 py-3 flex items-center gap-2 text-xs font-bold ${shell}`}>
        <Loader2 size={16} className="animate-spin" />
        Checking consent confirmation on record…
      </div>
    );
  }

  if (covered && record && !showExtend) {
    return (
      <div className={`border-2 rounded-2xl px-4 py-3 ${dark ? 'bg-emerald-950/60 border-emerald-700 text-emerald-100' : 'bg-emerald-50 border-emerald-600 text-emerald-950'}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold flex items-start gap-2">
            <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
            <span>
              School consent declaration on record by{' '}
              {record.confirmedByName || record.confirmedByEmail || 'school staff'} on{' '}
              {formatDate(record.confirmedAt)} ({record.version}) — covers{' '}
              {record.scopes.map((s) => SCOPE_LABELS[s].toLowerCase()).join('; ')}
              {record.classKeys === 'all' ? ', all classes in this workspace' : `, classes ${record.classKeys.join(', ')}`}.
            </span>
          </p>
          <div className="flex items-center gap-2 shrink-0">
            {record.scopes.length < CONSENT_SCOPES.length && (
              <button
                type="button"
                onClick={() => setShowExtend(true)}
                className="min-h-[44px] px-3 py-2 rounded-xl border-2 border-current text-[11px] font-black uppercase tracking-wider cursor-pointer"
              >
                Add scope
              </button>
            )}
            {confirmingRevoke ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRevoke()}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-rose-600 text-white text-[11px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
                >
                  Yes, withdraw
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingRevoke(false)}
                  className="min-h-[44px] px-3 py-2 rounded-xl border-2 border-current text-[11px] font-black uppercase tracking-wider cursor-pointer"
                >
                  Keep
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingRevoke(true)}
                className="min-h-[44px] px-3 py-2 rounded-xl border-2 border-current text-[11px] font-black uppercase tracking-wider cursor-pointer"
                title="Withdraw this confirmation. Existing records are kept; new recording pauses."
              >
                Withdraw
              </button>
            )}
          </div>
        </div>
        {confirmingRevoke && (
          <p className="text-[11px] font-medium mt-2">
            Withdrawing pauses adding students and recording fitness/camera data. Existing records
            stay visible and are <strong>not</strong> deleted.
          </p>
        )}
      </div>
    );
  }

  const isRevoked = record?.status === 'revoked';
  const isPartial = record?.status === 'confirmed' && !covered;
  return (
    <div className={`border-2 rounded-2xl px-4 py-4 ${dark ? 'bg-amber-950/60 border-amber-600 text-amber-50' : 'bg-amber-50 border-amber-500 text-amber-950'}`}>
      <p className="text-sm font-black flex items-start gap-2">
        <AlertTriangle size={18} className="shrink-0 mt-0.5" />
        <span>
          {isRevoked
            ? 'Consent confirmation withdrawn — recording paused'
            : isPartial
              ? 'Consent confirmation does not cover this yet'
              : 'One school declaration before recording student data'}
        </span>
      </p>
      <p className={`text-xs font-medium mt-2 leading-relaxed ${dark ? 'text-amber-100/90' : 'text-amber-900'}`}>
        {existingStudentCount > 0 && (
          <>
            Your existing {existingStudentCount} student record{existingStudentCount === 1 ? '' : 's'}{' '}
            stay visible and are not deleted. Before adding or importing more students, or recording
            new fitness/camera data, please confirm below.{' '}
          </>
        )}
        This declaration is <strong>not parent consent</strong> and does not create consent. Tick
        a scope only if your school/academy has already given parents/lawful guardians a clear,
        specific notice and obtained and recorded their verifiable consent (DPDP Act, Section 9)
        for that exact purpose, and you are authorised to declare this. A general admission form
        or school policy is not enough unless it clearly covers that purpose. Do not enter a
        child who is not covered for a ticked scope. Only minimal student data is needed (name,
        class, test results; no exact date of birth or medical details). SmartPE India records
        who declared, when, which scopes, and the declaration version — it does not collect or
        verify consent from parents directly. If consent is refused or withdrawn for a child,
        stop new recording for that child and purpose.
      </p>
      {isRevoked && record && (
        <p className="text-[11px] font-bold mt-2">
          Withdrawn by {record.revokedByName || record.revokedByUid} on {formatDate(record.revokedAt)}.
          Confirm again only when parent/guardian consent is back in place.
        </p>
      )}
      <div className="mt-3 space-y-2">
        {CONSENT_SCOPES.map((scope) => {
          const already = record?.status === 'confirmed' && record.scopes.includes(scope);
          return (
            <label key={scope} className="flex items-start gap-2 text-xs font-bold cursor-pointer min-h-[32px]">
              <input
                type="checkbox"
                className="mt-0.5 w-4 h-4 shrink-0"
                checked={already || selected.includes(scope)}
                disabled={already}
                onChange={() => toggle(scope)}
              />
              <span>
                {SCOPE_LABELS[scope]}
                {already ? ' (already confirmed)' : requiredScopes.includes(scope) ? ' (needed here)' : ' (optional)'}
              </span>
            </label>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy || selected.length === 0}
          onClick={() => void handleConfirm()}
          className="min-h-[48px] px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white border-2 border-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest cursor-pointer disabled:opacity-50 flex items-center gap-2"
        >
          <ShieldCheck size={16} />
          {busy ? 'Recording…' : 'I declare — record this'}
        </button>
        {showExtend && (
          <button
            type="button"
            onClick={() => setShowExtend(false)}
            className="min-h-[48px] px-4 py-3 rounded-2xl border-2 border-current font-black text-xs uppercase tracking-widest cursor-pointer"
          >
            Cancel
          </button>
        )}
        <span className={`text-[11px] font-medium ${subText}`}>
          This covers all classes in this workspace, so tick only if every child you will enter is covered. You can withdraw it any time; existing records are kept.
        </span>
      </div>
    </div>
  );
};

export { LOCAL_DEVICE_SCHOOL_ID };
