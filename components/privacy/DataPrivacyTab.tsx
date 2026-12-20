import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  FileText, 
  Download, 
  Trash2, 
  CheckCircle2, 
  AlertTriangle, 
  Lock, 
  Mail, 
  Printer, 
  Building, 
  ExternalLink, 
  RefreshCw, 
  Database,
  Cloud,
  Server,
  KeyRound,
  FileSpreadsheet,
  FileCode,
  Check,
  AlertCircle,
  Clock
} from 'lucide-react';
import { auth } from '../../services/firebase';
import { toast } from '../../services/toast';
import { 
  privacyAuditService, 
  DPAStatus, 
  DPA_VERSION, 
  DeletionRequest 
} from '../../services/privacyAuditService';
import { offlineCacheService, type IdleTimeoutMinutes } from '../../services/offlineCacheService';
import { SchoolDPAModal } from './SchoolDPAModal';
import { PrivacyNoticeModal } from './PrivacyNoticeModal';
import { downloadBlobFile } from '../../utils/safeBrowser';

interface DataPrivacyTabProps {
  schoolId: string;
  schoolName: string;
  isAdmin: boolean;
}

export const DataPrivacyTab: React.FC<DataPrivacyTabProps> = ({
  schoolId,
  schoolName = 'Partner School',
  isAdmin
}) => {
  const [dpaStatus, setDpaStatus] = useState<DPAStatus>({ accepted: false, version: DPA_VERSION });
  const [deletionRequest, setDeletionRequest] = useState<DeletionRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<'json' | 'csv'>('json');

  // Modals
  const [isDPAModalOpen, setIsDPAModalOpen] = useState(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [privacyModalTab, setPrivacyModalTab] = useState<'privacy' | 'terms'>('privacy');
  
  // Safe Deletion Workflow Modal
  const [isDeletionModalOpen, setIsDeletionModalOpen] = useState(false);
  const [deletionConfirmText, setDeletionConfirmText] = useState('');
  const [deletionReason, setDeletionReason] = useState('');
  const [submittingDeletion, setSubmittingDeletion] = useState(false);
  const [idleTimeoutMinutes, setIdleTimeoutMinutes] = useState<IdleTimeoutMinutes>(() =>
    offlineCacheService.getIdleTimeoutMinutes()
  );

  useEffect(() => {
    loadPrivacyStatus();
  }, [schoolId]);

  useEffect(() => {
    const syncTimeout = () => setIdleTimeoutMinutes(offlineCacheService.getIdleTimeoutMinutes());
    window.addEventListener('smartpe:idle_timeout_changed', syncTimeout);
    return () => window.removeEventListener('smartpe:idle_timeout_changed', syncTimeout);
  }, []);

  const loadPrivacyStatus = async () => {
    setLoading(true);
    try {
      const [dpa, delReq] = await Promise.all([
        privacyAuditService.getDPAStatus(schoolId),
        privacyAuditService.getActiveDeletionRequest(schoolId)
      ]);
      setDpaStatus(dpa);
      setDeletionRequest(delReq);
    } catch (err) {
      console.warn('Error loading privacy status:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptDPA = async () => {
    const user = auth.currentUser;
    if (!user) return;
    try {
      const updated = await privacyAuditService.acceptDPA(
        schoolId,
        user.email || 'admin@school.edu',
        user.displayName || 'School Administrator'
      );
      setDpaStatus(updated);
      toast.success('School Data Processing Agreement successfully signed & recorded!');
    } catch (err) {
      toast.error('Could not save DPA acceptance.');
    }
  };

  const handleExportData = async () => {
    setIsExporting(true);
    try {
      const data = await privacyAuditService.exportSchoolData(schoolId, auth.currentUser?.uid);
      const timestamp = new Date().toISOString().split('T')[0];

      if (exportFormat === 'json') {
        const jsonStr = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        downloadBlobFile(blob, `smartpe_school_export_${schoolId}_${timestamp}.json`);
      } else {
        // Structured CSV Export of Students & Results
        const studentsHeader = "\uFEFFName,RollNumber,Grade,Section,Gender,Age\n";
        const studentRows = (data.students || []).map((s: any) => 
          `"${(s.name || '').replace(/"/g, '""')}","${(s.rollNumber || '').replace(/"/g, '""')}","${(s.grade || '').replace(/"/g, '""')}","${(s.section || '').replace(/"/g, '""')}","${(s.gender || '').replace(/"/g, '""')}",${s.age || ''}`
        ).join('\n');
        
        const blob = new Blob([studentsHeader + studentRows], { type: 'text/csv;charset=utf-8;' });
        downloadBlobFile(blob, `smartpe_students_export_${schoolId}_${timestamp}.csv`);
      }

      toast.success('School data package exported successfully.');
    } catch (err) {
      console.error('Data export error:', err);
      toast.error('Failed to export school data.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleImmediateSchoolDataDelete = async (closeAccount: boolean) => {
    const expected = (schoolName || 'CONFIRM').trim().toUpperCase();
    if (deletionConfirmText.trim().toUpperCase() !== expected && deletionConfirmText.trim().toUpperCase() !== 'DELETE') {
      toast.error(`Please type "${schoolName}" or "DELETE" to confirm.`);
      return;
    }

    setSubmittingDeletion(true);
    try {
      const summary = await privacyAuditService.deleteSchoolWorkspaceData(schoolId, {
        deleteSchoolRecord: closeAccount,
        deleteCurrentUserAccount: closeAccount,
        reason: deletionReason || 'Immediate deletion initiated by School Administrator'
      });

      setDeletionRequest(null);
      setIsDeletionModalOpen(false);
      setDeletionConfirmText('');
      setDeletionReason('');

      if (closeAccount) {
        if (summary.requiresRecentLogin) {
          toast.success(`All ${summary.deletedRecordsCount} school & profile records were permanently deleted. Signed out cleanly.`);
        } else {
          toast.success(`All ${summary.deletedRecordsCount} records and your account were permanently deleted.`);
        }
      } else {
        toast.success(`Deleted ${summary.deletedRecordsCount} school records immediately. Your workspace is now clean.`);
      }
    } catch (err) {
      console.error('Immediate deletion error:', err);
      toast.error('Failed to delete workspace data. Please try again.');
    } finally {
      setSubmittingDeletion(false);
    }
  };

  const handleDeletePersonalAccount = async () => {
    if (deletionConfirmText.trim().toUpperCase() !== 'DELETE') {
      toast.error('Please type "DELETE" to confirm permanent account deletion.');
      return;
    }

    setSubmittingDeletion(true);
    try {
      const summary = await privacyAuditService.deletePersonalAccountData(
        deletionReason || 'Educator chose to discontinue using SmartPE India'
      );
      setIsDeletionModalOpen(false);
      setDeletionConfirmText('');
      setDeletionReason('');
      toast.success(`Deleted ${summary.deletedRecordsCount} personal records and closed your account.`);
    } catch (err) {
      console.error('Personal account deletion error:', err);
      toast.error('Failed to delete personal account.');
    } finally {
      setSubmittingDeletion(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border-4 border-slate-900 p-8 rounded-[2.5rem] text-white shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] relative overflow-hidden">
        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex px-3 py-1 border border-indigo-400/40 bg-indigo-950/80 text-indigo-300 rounded-lg text-[9px] font-black uppercase tracking-widest mb-2">
                Data Protection & Privacy Architecture
              </span>
              <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter">
                School Data Governance & Privacy Center
              </h3>
              <p className="text-slate-400 text-xs sm:text-sm max-w-2xl mt-1">
                Manage your institution's Data Processing Agreement (DPA), download full student assessment archives, and review sub-processor safeguards.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={loadPrivacyStatus}
                disabled={loading}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                <span>Refresh Status</span>
              </button>
            </div>
          </div>

          {/* Key Privacy Promises Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/10 text-xs">
            <div className="p-3 bg-white/5 border border-white/10 rounded-2xl">
              <div className="font-black text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 size={16} /> Zero Sale of Data
              </div>
              <p className="text-[11px] text-slate-300 mt-1 font-medium">SmartPE India never sells, leases, or trades student or school information.</p>
            </div>

            <div className="p-3 bg-white/5 border border-white/10 rounded-2xl">
              <div className="font-black text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 size={16} /> No Targeted Ads
              </div>
              <p className="text-[11px] text-slate-300 mt-1 font-medium">No behavioral tracking or advertising profiles built from student scores.</p>
            </div>

            <div className="p-3 bg-white/5 border border-white/10 rounded-2xl">
              <div className="font-black text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 size={16} /> Strict Tenant Isolation
              </div>
              <p className="text-[11px] text-slate-300 mt-1 font-medium">Student data is cryptographically and server-side isolated to your school.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Shared School Device & Session Safety Card */}
      <div className="bg-white border-2 border-[#0D2B52] rounded-[2rem] p-6 sm:p-7 shadow-[4px_4px_0px_0px_rgba(13,43,82,1)] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#D4A017]">
            <Clock size={14} />
            <span>Shared School Device &amp; Session Safety</span>
          </div>
          <h4 className="text-base sm:text-lg font-black uppercase tracking-tight text-[#0D2B52]">
            Automatic Idle Sign-Out &amp; Local Cache Control
          </h4>
          <p className="text-xs text-slate-600 font-medium leading-relaxed">
            Active-session student rosters, fitness results, and member profiles are kept in browser <code className="font-bold">sessionStorage</code> and cleared automatically when you close the tab/browser or sign out. Choose how quickly idle sessions sign out automatically, or wipe local browser caches right now.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="idle-timeout-select"
              className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-1"
            >
              Auto Sign-Out
            </label>
            <select
              id="idle-timeout-select"
              value={idleTimeoutMinutes}
              onChange={(e) => {
                const next = Number(e.target.value) as IdleTimeoutMinutes;
                setIdleTimeoutMinutes(next);
                offlineCacheService.setIdleTimeoutMinutes(next);
                toast.success(
                  next === 0
                    ? 'Automatic idle sign-out disabled.'
                    : `Automatic idle sign-out set to ${next} minutes.`
                );
              }}
              className="px-3.5 py-2.5 bg-slate-50 border-2 border-[#0D2B52] rounded-xl text-xs font-black text-[#0D2B52] outline-none cursor-pointer"
            >
              <option value={15}>15 min (Shared PC)</option>
              <option value={30}>30 min (Default)</option>
              <option value={60}>60 min</option>
              <option value={0}>Off</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              offlineCacheService.clearSensitiveCacheOnLogout();
              toast.success('Local cached student, assessment, and school records cleared from this browser.');
            }}
            className="sm:mt-4 px-4 py-2.5 bg-[#0D2B52] hover:bg-[#164077] text-white rounded-xl text-xs font-black uppercase tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Trash2 size={14} className="text-[#D4A017]" />
            <span>Clear Local Cache Now</span>
          </button>
        </div>
      </div>

      {/* Legacy Pending Deletion Alert if present */}
      {deletionRequest && deletionRequest.status === 'pending_verification' && (
        <div className="p-6 bg-rose-50 border-4 border-rose-500 rounded-[2rem] shadow-[4px_4px_0px_0px_rgba(225,29,72,1)] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <AlertTriangle className="text-rose-600" size={24} />
              <div>
                <h4 className="font-black text-rose-950 uppercase tracking-tight text-sm sm:text-base">
                  Pending Deletion Record Found
                </h4>
                <p className="text-xs text-rose-800 font-semibold">
                  Recorded on {new Date(deletionRequest.requestedAt).toLocaleDateString()} by {deletionRequest.requestedByEmail}.
                </p>
              </div>
            </div>
            <p className="text-xs text-rose-900/90 font-medium pl-9">
              {isAdmin
                ? 'As Administrator, you have direct privilege to purge all workspace data immediately without waiting.'
                : 'Contact your School Administrator or delete your personal account anytime below.'}
            </p>
          </div>
          {isAdmin && (
            <button
              onClick={() => setIsDeletionModalOpen(true)}
              className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black text-xs uppercase tracking-wider cursor-pointer"
            >
              Delete Immediately Now
            </button>
          )}
        </div>
      )}

      {/* Main Governance Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Card 1: School Data Processing Agreement (DPA) */}
        <div className="bg-white border-4 border-slate-900 rounded-[2.5rem] p-6 sm:p-8 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 border-2 border-indigo-200 flex items-center justify-center text-indigo-600">
                <FileText size={24} />
              </div>
              <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                dpaStatus.accepted 
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800' 
                  : 'bg-amber-50 border-amber-300 text-amber-800'
              }`}>
                {dpaStatus.accepted ? 'DPA Executed' : 'Action Required'}
              </span>
            </div>

            <div>
              <h4 className="text-xl font-black uppercase tracking-tight text-slate-900">
                School Data Processing Agreement (DPA)
              </h4>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Formal legal agreement governing data fiduciary (School) and data processor (SmartPE India) obligations, DPDP Act alignment, and student data safeguards.
              </p>
            </div>

            {/* DPA Live Status Details */}
            <div className="p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Agreement Version</span>
                <span className="font-bold text-slate-900">{dpaStatus.version || DPA_VERSION}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Status</span>
                <span className={`font-black ${dpaStatus.accepted ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {dpaStatus.accepted ? '✓ Formally Accepted' : '⚠ Pending Review & Acceptance'}
                </span>
              </div>
              {dpaStatus.accepted && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Accepted On</span>
                    <span className="font-bold text-slate-800">
                      {dpaStatus.acceptedAt ? new Date(dpaStatus.acceptedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'On Record'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Accepted By</span>
                    <span className="font-bold text-slate-800 truncate max-w-[200px]">{dpaStatus.acceptedBy || 'School Administrator'}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100">
            <button
              onClick={() => setIsDPAModalOpen(true)}
              className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] flex items-center gap-2 cursor-pointer"
            >
              <FileText size={16} />
              <span>{dpaStatus.accepted ? 'View / Print DPA' : 'Review & Sign DPA'}</span>
            </button>
            <button
              onClick={() => {
                setIsDPAModalOpen(true);
                setTimeout(() => window.print(), 300);
              }}
              className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Printer size={16} />
              <span>Printable PDF</span>
            </button>
          </div>
        </div>

        {/* Card 2: Export School Data Archive */}
        <div className="bg-white border-4 border-slate-900 rounded-[2.5rem] p-6 sm:p-8 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center text-emerald-600">
              <Download size={24} />
            </div>

            <div>
              <h4 className="text-xl font-black uppercase tracking-tight text-slate-900">
                Export School Data Archive
              </h4>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Download an unencumbered, complete archive of all student rosters, Khelo India fitness test scores, and CBSE 30M practical records.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
                Choose Archive Format:
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setExportFormat('json')}
                  className={`p-3 rounded-xl border-2 flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer ${
                    exportFormat === 'json'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-black'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <FileCode size={16} />
                  <span>Structured JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExportFormat('csv')}
                  className={`p-3 rounded-xl border-2 flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer ${
                    exportFormat === 'csv'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-black'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <FileSpreadsheet size={16} />
                  <span>Students CSV</span>
                </button>
              </div>
            </div>

            <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-medium">
              ✓ Includes: Student Profiles, Fitness Battery Scores, Practical Assessments, and Department Timetables.
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <button
              onClick={handleExportData}
              disabled={isExporting}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isExporting ? (
                <span>Compiling Archive...</span>
              ) : (
                <>
                  <Download size={16} />
                  <span>Download Complete School Archive</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Card 3: Terms, Policies & Privacy Contact */}
        <div className="bg-white border-4 border-slate-900 rounded-[2.5rem] p-6 sm:p-8 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border-2 border-amber-200 flex items-center justify-center text-amber-600">
              <ShieldCheck size={24} />
            </div>

            <div>
              <h4 className="text-xl font-black uppercase tracking-tight text-slate-900">
                Terms of Service & Privacy Notice
              </h4>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Review transparent operational notices, permitted educational use, and data protection officer contact channels.
              </p>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => {
                  setPrivacyModalTab('privacy');
                  setIsPrivacyModalOpen(true);
                }}
                className="w-full p-3.5 bg-slate-50 hover:bg-slate-100 border-2 border-slate-200 rounded-xl text-xs font-black uppercase tracking-wider text-slate-800 flex items-center justify-between transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-indigo-600" />
                  <span>Read Full Privacy Notice</span>
                </div>
                <ExternalLink size={14} className="text-slate-400" />
              </button>

              <button
                onClick={() => {
                  setPrivacyModalTab('terms');
                  setIsPrivacyModalOpen(true);
                }}
                className="w-full p-3.5 bg-slate-50 hover:bg-slate-100 border-2 border-slate-200 rounded-xl text-xs font-black uppercase tracking-wider text-slate-800 flex items-center justify-between transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <FileText size={16} className="text-indigo-600" />
                  <span>Read Terms of Service</span>
                </div>
                <ExternalLink size={14} className="text-slate-400" />
              </button>
            </div>
          </div>

          <div className="p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-xs space-y-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
              Official Privacy & DPO Contact:
            </span>
            <div className="font-bold text-slate-800 flex items-center gap-2">
              <Mail size={14} className="text-indigo-600" />
              <a href="mailto:contact@smartpeindia.app" className="hover:underline text-indigo-600">
                contact@smartpeindia.app
              </a>
            </div>
          </div>
        </div>

        {/* Card 4: Sub-Processors & Infrastructure Disclosure */}
        <div className="bg-white border-4 border-slate-900 rounded-[2.5rem] p-6 sm:p-8 shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-sky-50 border-2 border-sky-200 flex items-center justify-center text-sky-600">
              <Server size={24} />
            </div>

            <div>
              <h4 className="text-xl font-black uppercase tracking-tight text-slate-900">
                Sub-Processors & Security Architecture
              </h4>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Verified cloud infrastructure providers processing application data under strict processor agreements.
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <div>
                  <div className="font-black text-slate-900">Google Cloud / Firebase</div>
                  <div className="text-[10px] text-slate-500">Database & Identity • AES-256 at rest</div>
                </div>
                <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Primary DB
                </span>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <div>
                  <div className="font-black text-slate-900">Google Gemini AI Engine</div>
                  <div className="text-[10px] text-slate-500">Curriculum & Pedagogy • Zero Student PII</div>
                </div>
                <span className="text-[10px] font-black text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                  AI Assisting
                </span>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <div>
                  <div className="font-black text-slate-900">Brevo Transactional Email Engine</div>
                  <div className="text-[10px] text-slate-500">Transactional Alerts &amp; Educator Onboarding</div>
                </div>
                <span className="text-[10px] font-black text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                  Transactional
                </span>
              </div>
            </div>
          </div>

          <div className="pt-2 text-[11px] text-slate-500 font-medium">
            🔒 Google Cloud &amp; Firebase infrastructure maintains SOC 2 Type II and ISO 27001 certifications; Gemini AI receives zero student PII; offline browser cache clears upon sign-out.
          </div>
        </div>
      </div>

      {/* Card 5: Direct Anytime Data & Account Deletion */}
      <div className="bg-rose-50/50 border-4 border-rose-900/40 rounded-[2.5rem] p-6 sm:p-8 shadow-[6px_6px_0px_0px_rgba(159,18,57,0.2)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h4 className="text-xl font-black uppercase tracking-tight text-rose-950 flex items-center gap-2">
              <Trash2 size={20} className="text-rose-600" />
              {isAdmin ? 'Delete School / Account Data Anytime' : 'Delete My Account & Data Anytime'}
            </h4>
            <p className="text-xs text-rose-900/80 font-medium max-w-2xl">
              {isAdmin
                ? 'School Administrators have direct privilege to permanently delete all school records or close the entire workspace immediately—no approval request or waiting period required.'
                : 'If you do not wish to continue using this platform, you can permanently delete your educator profile and personal records anytime immediately.'}
            </p>
          </div>

          <button
            onClick={() => setIsDeletionModalOpen(true)}
            className="px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-[2px_2px_0px_0px_rgba(159,18,57,1)] flex items-center gap-2 cursor-pointer"
          >
            <Trash2 size={16} />
            <span>{isAdmin ? 'Delete Data Immediately' : 'Delete My Account'}</span>
          </button>
        </div>
      </div>

      {/* DPA Modal */}
      <SchoolDPAModal
        isOpen={isDPAModalOpen}
        onClose={() => setIsDPAModalOpen(false)}
        schoolName={schoolName}
        isAccepted={dpaStatus.accepted}
        acceptedAt={dpaStatus.acceptedAt}
        acceptedBy={dpaStatus.acceptedBy}
        onAccept={handleAcceptDPA}
      />

      {/* Privacy Notice / Terms Modal */}
      <PrivacyNoticeModal
        isOpen={isPrivacyModalOpen}
        onClose={() => setIsPrivacyModalOpen(false)}
        defaultTab={privacyModalTab}
      />

      {/* Direct Immediate Deletion Modal */}
      {isDeletionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-[2.5rem] border-4 border-slate-900 max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-5 my-auto">
            <div className="flex items-center justify-between border-b-2 border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-rose-100 text-rose-600 rounded-2xl border-2 border-rose-300">
                  <Trash2 size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                    {isAdmin ? 'Delete Data Immediately' : 'Delete My Account'}
                  </h3>
                  <p className="text-xs font-bold text-rose-600">Direct Permanent Deletion • No Waiting Period</p>
                </div>
              </div>
              <button
                onClick={() => setIsDeletionModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="bg-rose-50 border-2 border-rose-200 rounded-2xl p-4 text-xs font-medium text-rose-900 space-y-2">
              <p className="font-black uppercase tracking-wider text-rose-700 flex items-center gap-1.5">
                <AlertTriangle size={16} /> Immediate &amp; Permanent Action:
              </p>
              <ul className="list-disc list-inside space-y-1 text-[11px] text-rose-900/90 font-medium">
                {isAdmin ? (
                  <>
                    <li>All students, fitness test results, teams, CBSE practicals, term marks, interventions, and timetables for <strong>{schoolName}</strong> are deleted immediately.</li>
                    <li>Local browser offline caches are wiped at the same time.</li>
                    <li>This action cannot be undone. Export a backup below first if needed.</li>
                  </>
                ) : (
                  <>
                    <li>Your user profile, school membership link, and any personal records you created will be permanently erased immediately.</li>
                    <li>You will be signed out right away and local offline caches will be cleared.</li>
                  </>
                )}
              </ul>
              <button
                type="button"
                onClick={handleExportData}
                disabled={isExporting}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-rose-300 text-rose-800 rounded-lg text-[11px] font-black uppercase tracking-wider hover:bg-rose-100 cursor-pointer"
              >
                <Download size={13} />
                <span>{isExporting ? 'Exporting...' : 'Download JSON/CSV Backup First'}</span>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1 block">
                  Optional Reason (e.g. Discontinuing Platform):
                </label>
                <input
                  type="text"
                  placeholder="Optional feedback or reason..."
                  value={deletionReason}
                  onChange={(e) => setDeletionReason(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-rose-600"
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-700 mb-1 block">
                  {isAdmin ? (
                    <>Type <span className="font-black text-rose-600 select-all">"{schoolName}"</span> or <span className="font-black text-rose-600">"DELETE"</span> to confirm:</>
                  ) : (
                    <>Type <span className="font-black text-rose-600">"DELETE"</span> to confirm:</>
                  )}
                </label>
                <input
                  type="text"
                  placeholder={isAdmin ? 'Type DELETE or school name...' : 'Type DELETE...'}
                  value={deletionConfirmText}
                  onChange={(e) => setDeletionConfirmText(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs font-black outline-none focus:border-rose-600 uppercase"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsDeletionModalOpen(false)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Cancel
              </button>

              {isAdmin ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleImmediateSchoolDataDelete(false)}
                    disabled={
                      submittingDeletion ||
                      (deletionConfirmText.trim().toUpperCase() !== (schoolName || '').trim().toUpperCase() &&
                       deletionConfirmText.trim().toUpperCase() !== 'DELETE')
                    }
                    className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {submittingDeletion ? 'Deleting...' : 'Delete School Data Only'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleImmediateSchoolDataDelete(true)}
                    disabled={
                      submittingDeletion ||
                      (deletionConfirmText.trim().toUpperCase() !== (schoolName || '').trim().toUpperCase() &&
                       deletionConfirmText.trim().toUpperCase() !== 'DELETE')
                    }
                    className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-[2px_2px_0px_0px_rgba(159,18,57,1)] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 size={14} />
                    <span>{submittingDeletion ? 'Deleting...' : 'Delete All & Close Account'}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleDeletePersonalAccount}
                  disabled={submittingDeletion || deletionConfirmText.trim().toUpperCase() !== 'DELETE'}
                  className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-[2px_2px_0px_0px_rgba(159,18,57,1)] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Trash2 size={14} />
                  <span>{submittingDeletion ? 'Deleting...' : 'Delete Account Permanently'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
