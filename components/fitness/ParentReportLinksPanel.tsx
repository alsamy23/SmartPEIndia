import React, { useCallback, useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Link2, Loader2, MessageCircle, Printer, QrCode, RefreshCw, ShieldOff } from 'lucide-react';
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
  const classes = useMemo(
    () => [...new Set(students.map((s) => `${s.grade}|${s.section || ''}`))].sort(),
    [students],
  );
  const [classKey, setClassKey] = useState('');
  const activeClass = classKey || classes[0] || '';
  const classStudents = useMemo(
    () => students
      .filter((s) => `${s.grade}|${s.section || ''}` === activeClass)
      .sort((a, b) => String(a.rollNumber).localeCompare(String(b.rollNumber), undefined, { numeric: true })),
    [students, activeClass],
  );
  const [links, setLinks] = useState<Record<string, ParentReportLink>>({});
  const [qrImages, setQrImages] = useState<Record<string, string>>({});
  const [expiryDays, setExpiryDays] = useState<number>(PARENT_REPORT_DEFAULT_EXPIRY_DAYS);
  const [busy, setBusy] = useState<string | null>(null);
  const [rulesPending, setRulesPending] = useState(false);
  const [showSlips, setShowSlips] = useState(false);
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://smartpeindia.app';
  const academicYear = getAcademicYearLabel();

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

  const generateClass = async () => {
    setBusy('class');
    const next = { ...links };
    let created = 0;
    try {
      for (const student of classStudents) {
        next[student.id] = await createParentReportLink({
          student, results, schoolName, schoolId, academicYear,
          createdByUid: teacherUid, expiryDays,
          previousToken: links[student.id]?.token ?? null,
        });
        created++;
      }
      applyLinks(next);
      toast.success(`Parent report links created for ${created} students. Share each link only with that student's parent.`);
    } catch (err) {
      if (created > 0) applyLinks(next);
      handleError(err);
    } finally {
      setBusy(null);
    }
  };

  const generateOne = async (student: Student) => {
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

  if (students.length === 0) return null;
  const classLabel = activeClass ? `Class ${activeClass.replace('|', '-')}` : 'Class';
  const activeSlips = classStudents.filter((s) => links[s.id] && parentReportState(links[s.id]) === 'active');

  return (
    <div className="bg-white border-2 border-slate-900 rounded-[2rem] p-6 sm:p-8 space-y-5 print:border-0 print:p-0">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h3 className="text-2xl font-black uppercase tracking-tight flex items-center gap-2"><QrCode /> Parent QR Fitness Report</h3>
          <p className="text-sm text-slate-500 font-medium">
            Har student ke liye alag secure link/QR. Parent bina login ke sirf apne bacche ki
            baseline vs latest fitness report dekhega. Link expiry aur revoke aapke control mein hai.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Class" className="p-3 border border-slate-300 rounded-xl font-bold text-sm" value={activeClass} onChange={(e) => setClassKey(e.target.value)}>
            {classes.map((c) => <option key={c} value={c}>Class {c.replace('|', '-')}</option>)}
          </select>
          <select aria-label="Link expiry" className="p-3 border border-slate-300 rounded-xl font-bold text-sm" value={expiryDays} onChange={(e) => setExpiryDays(Number(e.target.value))}>
            {PARENT_REPORT_EXPIRY_OPTIONS.map((d) => <option key={d} value={d}>Expiry {d} days</option>)}
          </select>
          <button
            className="p-3 bg-[#0D2B52] text-white rounded-xl font-bold text-sm flex items-center gap-1 disabled:opacity-50"
            disabled={busy !== null || classStudents.length === 0}
            onClick={generateClass}
          >
            {busy === 'class' ? <Loader2 size={16} className="animate-spin" /> : <Link2 size={16} />}
            Generate links for {classLabel}
          </button>
          <button
            className="p-3 border-2 border-slate-900 rounded-xl font-bold text-sm flex items-center gap-1 disabled:opacity-50"
            disabled={activeSlips.length === 0}
            onClick={() => { setShowSlips(true); setTimeout(() => window.print(), 150); }}
          >
            <Printer size={16} /> Print QR slips
          </button>
        </div>
      </div>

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
                <div className="font-black text-sm">{student.rollNumber ? `${student.rollNumber}. ` : ''}{student.name}</div>
                {link ? (
                  <>
                    <div className="text-xs font-semibold text-slate-500 break-all">{url}</div>
                    <div className="text-xs font-bold mt-1">
                      {state === 'active'
                        ? <span className="text-emerald-700">Active · expires {new Date(link.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                        : state === 'revoked'
                          ? <span className="text-rose-600">Revoked — link band hai</span>
                          : <span className="text-amber-700">Expired — naya link banayein</span>}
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
        <div className="hidden print:grid grid-cols-3 gap-4">
          {activeSlips.map((student) => (
            <div key={student.id} className="border-2 border-slate-900 rounded-2xl p-4 text-center break-inside-avoid">
              <div className="font-black text-sm">{schoolName}</div>
              <div className="text-xs font-bold text-slate-600">Physical Fitness Report</div>
              {qrImages[student.id] && <img src={qrImages[student.id]} alt="" className="w-32 h-32 mx-auto my-2" />}
              <div className="font-black">{student.name}</div>
              <div className="text-xs font-semibold text-slate-600">{classLabel} · Scan karke apne bacche ki fitness report dekhein</div>
              <div className="text-[10px] font-bold text-slate-400 mt-1">Powered by SmartPE India · Plan Smarter. Teach Better.</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
