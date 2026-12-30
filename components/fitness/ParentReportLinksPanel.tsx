import React, { useCallback, useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { AlertTriangle, Copy, Download, Eye, Link2, Loader2, MessageCircle, Printer, QrCode, RefreshCw, ShieldOff } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { bulkProgressPercent, chunkSlips, resultCountByStudent, sortStudentsForSlips, type SlipSort } from '../../utils/parentReportDelivery.ts';
import type { FitnessResult, Student } from '../../types.ts';
import { getAcademicYearLabel } from '../../utils/academicYear.ts';
import {
  PARENT_REPORT_DEFAULT_EXPIRY_DAYS, PARENT_REPORT_EXPIRY_OPTIONS,
  parentReportState, parentReportUrl, parentReportWhatsAppUrl,
} from '../../utils/parentReport.ts';
import {
  createParentReportLink, isPermissionDenied, loadParentReportLinks,
  revokeParentReportLink, RULES_PENDING_MESSAGE, type ParentReportLink,
} from '../../services/parentReportService.ts';
import { toast } from '../../services/toast.ts';
import { normalizedClassKey } from '../../utils/teacherFlow.ts';
import { registerSummary } from '../../utils/registerView.ts';

/**
 * Teacher UI: generate per-student parent QR report links for a class.
 * Copy link, WhatsApp share (teacher picks the chat — no parent number is
 * stored), QR display + printable diary slips, revoke / regenerate.
 */
export const ParentReportLinksPanel: React.FC<{
  students: Student[];
  results: FitnessResult[];
  schoolName: string;
  schoolId: string;
  teacherUid: string;
}> = ({ students, results, schoolName, schoolId, teacherUid }) => {
  const summary = useMemo(() => registerSummary(students, results), [students, results]);
  const classes = summary.classes;
  const [classKey, setClassKey] = useState('');
  const activeClass = classKey || summary.defaultClassKey;
  const classStudentsRaw = useMemo(
    () => students.filter((s) => normalizedClassKey(s.grade, s.section) === activeClass),
    [students, activeClass],
  );
  const [links, setLinks] = useState<Record<string, ParentReportLink>>({});
  const [qrImages, setQrImages] = useState<Record<string, string>>({});
  const [expiryDays, setExpiryDays] = useState<number>(PARENT_REPORT_DEFAULT_EXPIRY_DAYS);
  const [busy, setBusy] = useState<string | null>(null);
  const [rulesPending, setRulesPending] = useState(false);
  const [showSlips, setShowSlips] = useState(false);
  const [sort, setSort] = useState<SlipSort>('roll');
  const [progress, setProgress] = useState<{done:number;total:number;success:number;failedIds:string[]}|null>(null);
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://smartpeindia.app';
  const academicYear = getAcademicYearLabel();
  const classStudents = useMemo(() => sortStudentsForSlips(classStudentsRaw, sort), [classStudentsRaw, sort]);
  const resultCounts = useMemo(() => resultCountByStudent(results), [results]);
  const noTestCount = classStudents.filter((s) => !resultCounts[s.id]).length;

  const refreshQr = useCallback(async (next: Record<string, ParentReportLink>) => {
    const images: Record<string, string> = {};
    await Promise.all(Object.values(next)
      .filter((l) => parentReportState(l) === 'active')
      .map(async (l) => {
        images[l.studentId] = await QRCode.toDataURL(parentReportUrl(l.token, origin), {
          width: 220, margin: 1, color: { dark: '#0D2B52', light: '#FFFFFF' },
        });
      }));
    setQrImages(images);
  }, [origin]);

  useEffect(() => {
    if (!schoolId) return;
    let alive = true;
    loadParentReportLinks(schoolId)
      .then((loaded) => { if (alive) { setLinks(loaded); void refreshQr(loaded); } })
      .catch((err) => { if (alive && isPermissionDenied(err)) setRulesPending(true); });
    return () => { alive = false; };
  }, [schoolId, refreshQr]);

  const applyLinks = (next: Record<string, ParentReportLink>) => {
    setLinks(next);
    void refreshQr(next);
  };

  const handleError = (err: unknown) => {
    if (isPermissionDenied(err)) {
      setRulesPending(true);
      toast.error(RULES_PENDING_MESSAGE, 8000);
    } else {
      toast.error('Parent link could not be created. Please check internet and try again.', 6000);
    }
  };

  const generateFor = async (student: Student): Promise<ParentReportLink> =>
    createParentReportLink({
      student, results, schoolName, schoolId, academicYear,
      createdByUid: teacherUid, expiryDays,
      previousToken: links[student.id]?.token ?? null,
    });

  const generateMany = async (targets: Student[]) => {
    if (targets.length === 0) return;
    // Active links are refreshed on the SAME token, so QR slips and WhatsApp
    // links already shared with parents keep working. Only missing, revoked
    // or expired links get a new token.
    setBusy('class');
    const next = { ...links };
    const failedIds: string[] = [];
    let success = 0; let firstError: unknown = null;
    setProgress({ done: 0, total: targets.length, success: 0, failedIds: [] });
    for (const student of targets) {
      try {
        const existing = links[student.id];
        next[student.id] = await createParentReportLink({
          student, results, schoolName, schoolId, academicYear,
          createdByUid: teacherUid, expiryDays,
          previousToken: existing && parentReportState(existing) !== 'active' ? existing.token : null,
          reuseToken: existing && parentReportState(existing) === 'active' ? existing.token : null,
        });
        success++;
      } catch (err) { failedIds.push(student.id); firstError ??= err; }
      applyLinks({ ...next });
      setProgress({ done: success + failedIds.length, total: targets.length, success, failedIds: [...failedIds] });
    }
    setBusy(null);
    if (failedIds.length === 0) toast.success(`${success} parent links ready. Links already shared stay active. Now print QR slips and paste them in the diary.`);
    else { toast.error(`${success} ready, ${failedIds.length} failed. Tap Retry failed below.`, 8000); if (firstError && isPermissionDenied(firstError)) setRulesPending(true); }
  };
  const generateClass = () => generateMany(classStudents);
  const retryFailed = () => generateMany(classStudents.filter((s) => progress?.failedIds.includes(s.id)));

  const downloadSlipsPdf = () => {
    const slips = classStudents.filter((s) => links[s.id] && parentReportState(links[s.id]) === 'active' && qrImages[s.id]);
    if (!slips.length) return;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    chunkSlips(slips).forEach((page, pi) => {
      if (pi > 0) pdf.addPage();
      page.forEach((student, i) => {
        const x = 10 + (i % 3) * 65; const y = 10 + Math.floor(i / 3) * 70;
        pdf.setDrawColor(120); pdf.setLineDashPattern([2, 2], 0); pdf.rect(x, y, 62, 67); pdf.setLineDashPattern([], 0);
        pdf.setFontSize(9); pdf.setFont('helvetica', 'bold');
        pdf.text(pdf.splitTextToSize(schoolName, 58), x + 31, y + 6, { align: 'center' });
        pdf.setFontSize(8); pdf.text('Physical Fitness Report', x + 31, y + 12, { align: 'center' });
        pdf.addImage(qrImages[student.id], 'PNG', x + 16, y + 14, 30, 30);
        pdf.setFontSize(10); pdf.text(pdf.splitTextToSize(student.name, 58), x + 31, y + 48, { align: 'center' });
        pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8);
        pdf.text(`${classLabel} | Roll ${student.rollNumber || '-'}`, x + 31, y + 53, { align: 'center' });
        pdf.text('Scan the QR code to view', x + 31, y + 57, { align: 'center' });
        pdf.text('your child fitness report', x + 31, y + 61, { align: 'center' });
        pdf.setFontSize(6); pdf.text('SmartPE India - Plan Smarter. Teach Better.', x + 31, y + 65, { align: 'center' });
      });
    });
    pdf.save(`parent-qr-slips-${classLabel.replace(/\s+/g, '-')}.pdf`);
  };

  const generateOne = async (student: Student) => {
    const existing = links[student.id];
    if (existing && parentReportState(existing) === 'active'
      && !window.confirm(`Regenerate link for ${student.name}? The old QR slip and WhatsApp link already shared will stop working. To only update the report data, use "Generate links for class" — shared links stay active.`)) return;
    setBusy(student.id);
    try {
      const link = await generateFor(student);
      applyLinks({ ...links, [student.id]: link });
      toast.success(`New parent link created for ${student.name}. Old link (if any) is now inactive.`);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(null);
    }
  };

  const revokeOne = async (student: Student) => {
    const link = links[student.id];
    if (!link) return;
    setBusy(student.id);
    try {
      const updated = await revokeParentReportLink(link);
      applyLinks({ ...links, [student.id]: updated });
      toast.success(`Parent link for ${student.name} revoked. It will no longer open.`);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(null);
    }
  };

  const copyLink = async (student: Student, link: ParentReportLink) => {
    try {
      await navigator.clipboard.writeText(parentReportUrl(link.token, origin));
      toast.success(`Link copied for ${student.name}.`);
    } catch {
      toast.error('Copy failed — long-press the link to copy it manually.');
    }
  };

  if (students.length === 0) return (
    <div className="bg-white border-2 border-slate-900 rounded-[2rem] p-6 print:hidden">
      <h3 className="text-xl font-black uppercase flex items-center gap-2"><QrCode /> Parent QR Fitness Report</h3>
      <p className="text-sm font-semibold text-slate-600 mt-2">First add class names in the Student Register, then take the Baseline test. After that, one tap here creates a separate QR slip for every parent.</p>
    </div>
  );
  const classLabel = activeClass ? `Class ${activeClass}` : 'Class';
  const activeSlips = classStudents.filter((s) => links[s.id] && parentReportState(links[s.id]) === 'active');

  return (
    <div className="bg-white border-2 border-slate-900 rounded-[2rem] p-6 sm:p-8 space-y-5 print:border-0 print:p-0">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h3 className="text-2xl font-black uppercase tracking-tight flex items-center gap-2"><QrCode /> Parent QR Fitness Report</h3>
          <p className="text-sm text-slate-500 font-medium">
            A separate secure link/QR for every student. Parents see only their own child's
            baseline vs latest fitness report, without login. Link expiry and revoke stay in your control.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Class" className="p-3 border border-slate-300 rounded-xl font-bold text-sm" value={activeClass} onChange={(e) => setClassKey(e.target.value)}>
            {classes.map((c) => <option key={c.key} value={c.key}>{c.label} ({c.count})</option>)}
          </select>
          <select aria-label="Link expiry" className="p-3 border border-slate-300 rounded-xl font-bold text-sm" value={expiryDays} onChange={(e) => setExpiryDays(Number(e.target.value))}>
            {PARENT_REPORT_EXPIRY_OPTIONS.map((d) => <option key={d} value={d}>Expiry {d} days</option>)}
          </select>
          <select aria-label="Sort slips" className="p-3 border border-slate-300 rounded-xl font-bold text-sm" value={sort} onChange={(e) => setSort(e.target.value as SlipSort)}>
            <option value="roll">Roll number order</option><option value="name">Name order</option>
          </select>
          <button
            className="p-3 bg-[#0D2B52] text-white rounded-xl font-bold text-sm flex items-center gap-1 disabled:opacity-50"
            disabled={busy !== null || classStudents.length === 0}
            onClick={generateClass}
          >
            {busy === 'class' ? <Loader2 size={16} className="animate-spin" /> : <Link2 size={16} />}
            Generate links for {classLabel}
          </button>
          <button className="p-3 bg-[#D4A017] text-slate-900 rounded-xl font-black text-sm flex items-center gap-1 disabled:opacity-50" disabled={activeSlips.length === 0} onClick={() => { setShowSlips(true); setTimeout(() => window.print(), 200); }}>
            <Printer size={16} /> Print QR slips ({activeSlips.length})
          </button>
          <button className="p-3 border-2 border-slate-900 rounded-xl font-bold text-sm flex items-center gap-1 disabled:opacity-50" disabled={activeSlips.length === 0} onClick={() => setShowSlips((v) => !v)}>
            <Eye size={16} /> {showSlips ? 'Hide preview' : 'Preview slips'}
          </button>
          <button className="p-3 border-2 border-slate-900 rounded-xl font-bold text-sm flex items-center gap-1 disabled:opacity-50" disabled={activeSlips.length === 0} onClick={downloadSlipsPdf}>
            <Download size={16} /> PDF slips
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-3 print:hidden text-sm font-semibold">
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3"><b>Step 1:</b> Generate links for class (one tap, separate QR for each student)</div>
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3"><b>Step 2 (best):</b> Print QR slips, cut and paste in diary/report card. No need for WhatsApp one by one.</div>
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 flex gap-2"><AlertTriangle className="shrink-0 text-rose-600" size={18} /><span><b>Privacy:</b> Never send in a WhatsApp group/bulk — other parents could see another child's report. WhatsApp only to one parent separately.</span></div>
      </div>
      {noTestCount > 0 && <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3 text-sm font-semibold print:hidden">⚠️ {noTestCount} students have no fitness test record yet. Take the Baseline test first, then give the QR — otherwise parents will see “Not tested”.</div>}
      {progress && (
        <div className="print:hidden border border-slate-200 rounded-2xl p-3">
          <div className="flex justify-between text-sm font-black"><span>Generating {progress.done}/{progress.total}</span><span>{progress.success} ready{progress.failedIds.length ? ` · ${progress.failedIds.length} fail` : ''}</span></div>
          <div className="h-3 bg-slate-100 rounded-full mt-2 overflow-hidden"><div className="h-full bg-[#0D2B52] transition-all" style={{ width: `${bulkProgressPercent(progress.done, progress.total)}%` }} /></div>
          {progress.failedIds.length > 0 && busy === null && <button className="mt-3 p-2 bg-rose-600 text-white rounded-lg text-sm font-bold" onClick={retryFailed}>Retry failed only ({progress.failedIds.length})</button>}
        </div>
      )}
      {rulesPending && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 text-sm font-semibold text-amber-900 print:hidden">
          ⚠️ {RULES_PENDING_MESSAGE} (Firebase Console → Firestore → Rules → publish updated
          firestore.rules, then reload this page.)
        </div>
      )}

      <div className="space-y-2 print:hidden">
        {classStudents.map((student) => {
          const link = links[student.id];
          const state = link ? parentReportState(link) : 'missing';
          const url = link ? parentReportUrl(link.token, origin) : '';
          return (
            <div key={student.id} className="flex flex-col sm:flex-row sm:items-center gap-3 border border-slate-200 rounded-2xl p-3">
              {link && state === 'active' && qrImages[student.id] ? (
                <img src={qrImages[student.id]} alt={`QR code for ${student.name} parent report`} className="w-20 h-20 shrink-0" />
              ) : (
                <div className="w-20 h-20 shrink-0 bg-slate-50 border border-dashed border-slate-300 rounded-xl flex items-center justify-center text-slate-400"><QrCode size={28} /></div>
              )}
              <div className="flex-1 min-w-0">
                <div className="font-black text-sm">{student.rollNumber ? `${student.rollNumber}. ` : ''}{student.name}{!resultCounts[student.id] && <span className="ml-2 text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">NO TEST YET</span>}</div>
                {link ? (
                  <>
                    <div className="text-xs font-semibold text-slate-500 break-all">{url}</div>
                    <div className="text-xs font-bold mt-1">
                      {state === 'active'
                        ? <span className="text-emerald-700">Active · expires {new Date(link.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                        : state === 'revoked'
                          ? <span className="text-rose-600">Revoked — link is closed</span>
                          : <span className="text-amber-700">Expired — generate a new link</span>}
                    </div>
                  </>
                ) : (
                  <div className="text-xs font-semibold text-slate-500">No parent link yet.</div>
                )}
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                {link && state === 'active' && (
                  <>
                    <button className="p-2 border border-slate-300 rounded-lg text-xs font-bold flex items-center gap-1" onClick={() => copyLink(student, link)}><Copy size={14} /> Copy</button>
                    <a
                      className="p-2 bg-emerald-600 text-white rounded-lg text-xs font-bold flex items-center gap-1"
                      href={parentReportWhatsAppUrl({ studentName: student.name, schoolName, url })}
                      target="_blank" rel="noreferrer"
                    ><MessageCircle size={14} /> WhatsApp</a>
                    <button className="p-2 border border-rose-300 text-rose-700 rounded-lg text-xs font-bold flex items-center gap-1 disabled:opacity-50" disabled={busy !== null} onClick={() => revokeOne(student)}><ShieldOff size={14} /> Revoke</button>
                  </>
                )}
                <button className="p-2 bg-slate-900 text-white rounded-lg text-xs font-bold flex items-center gap-1 disabled:opacity-50" disabled={busy !== null} onClick={() => generateOne(student)}>
                  {busy === student.id ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                  {link ? 'Regenerate' : 'Generate'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {showSlips && activeSlips.length > 0 && (
        <div className="space-y-4">
          <p className="text-sm font-bold print:hidden">A4 preview — 12 slips per page ({chunkSlips(activeSlips).length} page). Cut on the dashed line and paste in the diary.</p>
          {chunkSlips(activeSlips).map((page, pi) => (
            <div key={pi} className="grid grid-cols-2 sm:grid-cols-3 gap-0 border border-slate-300 print:border-0" style={{ pageBreakAfter: pi < chunkSlips(activeSlips).length - 1 ? 'always' : 'auto' }}>
              {page.map((student) => (
                <div key={student.id} className="border border-dashed border-slate-400 p-3 text-center break-inside-avoid">
                  <div className="font-black text-xs">{schoolName}</div>
                  <div className="text-[11px] font-bold text-slate-600">Physical Fitness Report</div>
                  {qrImages[student.id] && <img src={qrImages[student.id]} alt="" className="w-28 h-28 mx-auto my-1" />}
                  <div className="font-black text-sm">{student.name}</div>
                  <div className="text-[11px] font-semibold text-slate-600">{classLabel} · Roll {student.rollNumber || '-'}</div>
                  <div className="text-[11px] font-bold">Scan the QR code to view your child's fitness report</div>
                  <div className="text-[10px] font-semibold text-slate-500">This link is only for your child · Expires {new Date(links[student.id].expiresAt).toLocaleDateString('en-IN')}</div>
                  <div className="text-[9px] font-bold text-slate-400">Powered by SmartPE India · Plan Smarter. Teach Better.</div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
