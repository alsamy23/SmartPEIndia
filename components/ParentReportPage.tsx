import React, { useEffect, useState } from 'react';
import { Activity, CalendarClock, Home, Loader2, ShieldCheck } from 'lucide-react';
import { fetchParentReport, type ParentReportFetch } from '../services/parentReportService.ts';
import { PARENT_STATUS_LABEL, practiceTips } from '../utils/parentReport.ts';
import Logo from './Logo.tsx';

/**
 * Public parent view: /parent-report/<token>
 * No login. Shows only this child's baseline vs latest fitness results.
 * Revoked / expired / unknown links get an honest inactive state.
 */
export const ParentReportPage: React.FC<{ token: string }> = ({ token }) => {
  const [result, setResult] = useState<ParentReportFetch | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchParentReport(token)
      .then((r) => { if (alive) setResult(r); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [token]);

  const shell = (children: React.ReactNode) => (
    <div className="min-h-[100dvh] bg-[#F5F7FA] font-sans px-4 py-8">
      <div className="max-w-2xl mx-auto space-y-5">
        <header className="flex items-center gap-3">
          <Logo showText={false} showTagline={false} size="lg" />
          <div>
            <div className="font-black text-[#0D2B52] text-lg leading-tight">SmartPE India</div>
            <div className="text-xs font-bold text-[#D4A017]">Plan Smarter. Teach Better.</div>
          </div>
        </header>
        {children}
        <footer className="text-center text-xs font-semibold text-slate-500 pt-2">
          Powered by SmartPE India · This report is only for your child. Please do not share it.
        </footer>
      </div>
    </div>
  );

  if (!result && !failed) {
    return shell(
      <div className="bg-white border-2 border-slate-900 rounded-[2rem] p-10 text-center">
        <Loader2 className="animate-spin mx-auto text-[#0D2B52]" size={36} />
        <p className="mt-3 text-sm font-bold text-slate-600">Loading report…</p>
      </div>,
    );
  }

  if (failed || !result || result.state !== 'active' || !result.snapshot) {
    const message = failed
      ? 'The report could not load. Please check your internet and try again, or contact the school PE teacher.'
      : result?.state === 'expired'
        ? 'This report link has expired. Please contact the school PE teacher for a new report link.'
        : 'This report link is no longer active. The school may have closed (revoked) this link, or the link may be incorrect. Please contact the school PE teacher for a new report link.';
    return shell(
      <div className="bg-white border-2 border-slate-900 rounded-[2rem] p-8 text-center space-y-3">
        <ShieldCheck className="mx-auto text-[#0D2B52]" size={40} />
        <h1 className="text-xl font-black uppercase tracking-tight">Report Link Is Not Active</h1>
        <p className="text-sm font-semibold text-slate-600 leading-relaxed">{message}</p>
      </div>,
    );
  }

  const s = result.snapshot;
  const tips = practiceTips(s.results);
  const expiryLabel = new Date(s.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  return shell(
    <>
      <section className="bg-[#0D2B52] text-white rounded-[2rem] p-6 sm:p-8 space-y-2">
        <div className="text-[10px] font-black uppercase tracking-widest text-[#D4A017]">Physical Fitness Report · {s.academicYear}</div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{s.studentName}</h1>
        <p className="text-sm font-semibold text-slate-200">
          Class {s.grade}{s.section ? `-${s.section}` : ''} · {s.schoolName}
        </p>
        <p className="text-sm text-slate-300 leading-relaxed pt-1">
          Hello! This is your child's school fitness test report — the first test (Baseline)
          and the latest test, so you can clearly see the improvement. This is real test data,
          not estimated marks.
        </p>
        <div className="flex flex-wrap gap-2 pt-2 text-xs font-black">
          <span className="bg-emerald-500/20 text-emerald-200 rounded-full px-3 py-1">Improved: {s.summary.improved} test</span>
          <span className="bg-white/10 text-slate-100 rounded-full px-3 py-1">Same: {s.summary.same}</span>
          <span className="bg-amber-500/20 text-amber-200 rounded-full px-3 py-1">Needs attention: {s.summary.needsAttention}</span>
        </div>
      </section>

      <section className="bg-white border-2 border-slate-900 rounded-[2rem] p-5 sm:p-6 space-y-3">
        <h2 className="font-black uppercase tracking-tight flex items-center gap-2"><Activity size={18} /> Test Results</h2>
        {s.results.length === 0 ? (
          <p className="text-sm font-semibold text-slate-600">
            No fitness test has been recorded yet. The report will appear here after
            the first (Baseline) test.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {s.results.map((r, i) => (
              <div key={`${r.testName}-${i}`} className="py-3 space-y-1">
                <div className="flex items-center justify-between gap-3">
                  <div className="font-black text-sm">{r.testName}</div>
                  <span className={`px-2 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                    r.status === 'improved' ? 'bg-emerald-100 text-emerald-800'
                      : r.status === 'needs_attention' ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-700'
                  }`}>{PARENT_STATUS_LABEL[r.status]}</span>
                </div>
                <div className="text-sm font-semibold text-slate-600">
                  First test{r.baselineTerm ? ` (${r.baselineTerm})` : ''}:{' '}
                  <strong className="text-slate-900">{r.baselineValue ?? 'Not tested'}{r.baselineValue ? ` ${r.unit}` : ''}</strong>
                  {'  →  '}
                  Latest{r.latestTerm ? ` (${r.latestTerm})` : ''}:{' '}
                  <strong className="text-slate-900">{r.latestValue ?? 'Not tested'}{r.latestValue ? ` ${r.unit}` : ''}</strong>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white border-2 border-slate-900 rounded-[2rem] p-5 sm:p-6 space-y-2">
        <h2 className="font-black uppercase tracking-tight flex items-center gap-2"><Home size={18} /> Practice at Home</h2>
        <ul className="list-disc list-inside space-y-1 text-sm font-semibold text-slate-700 leading-relaxed">
          {tips.map((tip) => <li key={tip}>{tip}</li>)}
        </ul>
      </section>

      <p className="text-center text-xs font-semibold text-slate-500 flex items-center justify-center gap-1">
        <CalendarClock size={14} /> This link is active until {expiryLabel}. The school can close it earlier if needed.
      </p>
    </>,
  );
};
