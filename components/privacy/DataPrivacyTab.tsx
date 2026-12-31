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
import { SUB_PROCESSORS } from '../../utils/legalCopy.ts';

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
          toast.success(`Deleted ${summary.deletedRecordsCount} school & profile records. Please verify nothing remains; contact support if it does.`);
        } else {
          toast.success(`Deleted ${summary.deletedRecordsCount} records and closed your account. Please verify nothing remains.`);
        }
      } else {
        toast.success(`Deleted ${summary.deletedRecordsCount} school records. Please verify the workspace and clear local browser data on shared devices.`);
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
                Manage your institution's Data Processing Agreement (DPA), download student assessment archives, and review the sub-processors listed in the Privacy Policy.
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
              <p className="text-[11px] text-slate-300 mt-1 font-medium">No advertising tracking or advertising profiles built from student data. GA4 and usage logs measure adult educator use, as described in the Privacy Policy, and must not be used to track a child.</p>
            </div>

            <div className="p-3 bg-white/5 border border-white/10 rounded-2xl">
              <div className="font-black text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 size={16} /> Strict Tenant Isolation
              </div>
              <p className="text-[11px] text-slate-300 mt-1 font-medium">Database security rules are designed to isolate student data to your school workspace.</p>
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
            Some active-session rosters, results, and profiles are kept in browser <code className="font-bold">sessionStorage</code>, but other records persist in <code className="font-bold">localStorage</code> / IndexedDB on this device (for example academy records, practicals, AI-camera results, and video clips) and may remain after sign-out. Choose an idle sign-out time, clear the cache below, and clear browser site data on shared computers.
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
              toast.success('Session cache cleared from this browser. Persistent localStorage/IndexedDB records may remain — clear browser site data on shared devices.');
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
                ? 'As Administrator, you can run workspace deletion now; afterwards verify the records are gone.'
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
                {dpaStatus.accepted ? 'DPA Accepted' : 'Action Required'}
              </span>
            </div>

            <div>
              <h4 className="text-xl font-black uppercase tracking-tight text-slate-900">
                School Data Processing Agreement (DPA)
              </h4>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Agreement text governing data fiduciary (School) and data processor (SmartPE India) obligations, DPDP Act alignment, and student data safeguards. Schools should take their own legal advice.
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
                Download an archive of student rosters, fitness test scores, practical records, teams, and workloads. It may not include composites, interventions, academy/coaching records, tournaments, logs, or on-device clips — check it before deleting anything.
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
              JSON includes: student profiles, fitness results, practical assessments, teams, and workloads. CSV includes students only.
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
                  <span>Download School Archive</span>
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
                Review the Privacy Policy and Terms of Service, including AI, analytics, device-storage, export, and deletion details.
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
              Privacy & Grievance Contact:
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
                Providers the platform actually calls or loads, as listed in the Privacy Policy. Conditional providers are used only when that feature/configuration is active.
              </p>
            </div>

            <ul className="space-y-2 text-xs">
              {SUB_PROCESSORS.map((provider) => (
                <li key={provider.name} className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="font-black text-slate-900">{provider.name}</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">{provider.purpose}</div>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-2 text-[11px] text-slate-500 font-medium">
            Names are kept out of AI prompts and redacted again on our server, but coaching insights may send age, gender, scores, rubrics, and camera metrics to Gemini. Some records persist on this device after sign-out — see the Privacy Policy.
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
                ? 'School Administrators can delete the main school workspace records or close the workspace without a waiting period. Deletion can partially fail and does not remove downloads, shared copies, or records on other devices — verify afterwards.'
                : 'If you do not wish to continue using this platform, you can delete your educator profile and personal records. Verify afterwards and contact support if anything remains.'}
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
                  <p className="text-xs font-bold text-rose-600">Self-Service Deletion • No Waiting Period • Verify Afterwards</p>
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
                <AlertTriangle size={16} /> Please read before deleting:
              </p>
              <ul className="list-disc list-inside space-y-1 text-[11px] text-rose-900/90 font-medium">
                {isAdmin ? (
                  <>
                    <li>Deletion is designed to remove students, fitness results, teams, practicals, composite evaluations, interventions, workloads, and sports-day data for <strong>{schoolName}</strong> (and members/school record if closing the workspace). It can partially fail.</li>
                    <li>Some local caches are cleared, but persistent localStorage/IndexedDB records and copies on other devices, downloads, and shared messages may remain. Clear browser site data on shared devices.</li>
                    <li>Deleted records cannot be restored by SmartPE India. Export first if needed, then verify deletion and contact support if anything remains.</li>
                  </>
                ) : (
                  <>
                    <li>Deletion is designed to remove your user profile, school membership link, and personal records in scope. It can partially fail and may not remove logs, downloads, shared copies, or on-device records.</li>
                    <li>You will be signed out. Clear browser site data on shared devices, verify deletion, and contact support if anything remains.</li>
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
