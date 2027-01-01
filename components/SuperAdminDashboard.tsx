import React, { useState, useEffect, useMemo } from 'react';
import {
  Shield,
  Building,
  Users,
  Trophy,
  Download,
  MessageSquareHeart,
  RefreshCw,
  Search,
  Mail,
  Trash2,
  Loader2,
  Star,
  ShieldCheck,
  X,
  BarChart3,
  School,
  Terminal,
  Sparkles
} from 'lucide-react';
import { auth } from '../services/firebase.ts';
import { isBrandSuperAdmin } from '../types.ts';
import {
  fetchSuperAdminOverview,
  SuperAdminOverviewData,
  RegisteredInstitutionSummary,
  TeacherFeedbackRecord,
  updateTeacherFeedbackStatus,
  deleteTeacherFeedback
} from '../services/superAdminService.ts';
import { FounderCrmPanel } from './FounderCrmPanel.tsx';
import { privacyAuditService } from '../services/privacyAuditService.ts';
import { toast } from '../services/toast.ts';
import { downloadCsvFile, safeOpenExternal } from '../utils/safeBrowser.ts';
import { getGaRuntimeDiagnostics, setAnalyticsSelfExclude } from '../services/analytics.ts';

type SuperAdminTab = 'crm' | 'institutions' | 'feedback' | 'analytics';

interface SuperAdminDashboardProps {
  onNavigate?: (tab: any) => void;
}

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({ onNavigate }) => {
  const [activeTab, setActiveTab] = useState<SuperAdminTab>(() => new URLSearchParams(window.location.search).get('tab') === 'institutions' ? 'institutions' : 'crm');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState<SuperAdminOverviewData>({
    institutions: [],
    totalSchools: 0,
    totalAcademies: 0,
    totalRegisteredStudents: 0,
    syncedInstitutionsCount: 0,
    feedbackList: []
  });

  // Filters & Action States
  const [institutionSearch, setInstitutionSearch] = useState('');
  const [institutionFilter, setInstitutionFilter] = useState<'all' | 'school' | 'academy'>('all');
  const [feedbackFilter, setFeedbackFilter] = useState<'all' | 'new' | 'reviewed' | 'resolved'>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingFeedbackId, setUpdatingFeedbackId] = useState<string | null>(null);
  const [gaDiag, setGaDiag] = useState(() => getGaRuntimeDiagnostics());

  const isSuperAdmin = Boolean(
    auth.currentUser &&
    auth.currentUser.emailVerified === true &&
    isBrandSuperAdmin(auth.currentUser.email)
  );

  const handleToggleGaSelfExclude = () => {
    const next = !gaDiag.selfExcluded;
    setAnalyticsSelfExclude(next);
    setGaDiag(getGaRuntimeDiagnostics());
    toast.success(
      next
        ? 'This browser is now excluded from Google Analytics (G-TYN05R4X9Q).'
        : 'Browser exclusion removed. Production traffic rules still apply.'
    );
  };

  const loadData = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const overview = await fetchSuperAdminOverview();
      setData(overview);
      if (isManualRefresh) {
        toast.success('Institution registry refreshed!');
      }
    } catch (err: any) {
      console.error('Failed to load Super Admin overview:', err);
      toast.error(err?.message || 'Unable to load platform overview.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!isSuperAdmin) {
      setLoading(false);
      return;
    }
    loadData(false);
  }, [isSuperAdmin]);

  const filteredInstitutions = useMemo(() => {
    return data.institutions.filter((inst) => {
      if (institutionFilter !== 'all' && inst.workspaceType !== institutionFilter) return false;
      if (!institutionSearch.trim()) return true;
      const q = institutionSearch.toLowerCase();
      return (
        (inst.name || '').toLowerCase().includes(q) ||
        (inst.sport || '').toLowerCase().includes(q)
      );
    });
  }, [data.institutions, institutionFilter, institutionSearch]);

  const newFeedbackCount = useMemo(
    () => data.feedbackList.filter((f) => f.status === 'new').length,
    [data.feedbackList]
  );

  const handleDeleteInstitution = (inst: RegisteredInstitutionSummary) => {
    const label = inst.workspaceType === 'academy' ? 'coaching academy' : 'school';
    toast.confirm(
      `Permanently delete ${label} "${inst.name}" and all of its workspace data?`,
      async () => {
        setDeletingId(inst.id);
        try {
          const res =
            inst.workspaceType === 'academy'
              ? await privacyAuditService.deleteAcademyProgramData(inst.id)
              : await privacyAuditService.deleteSchoolWorkspaceData(inst.id, {
                  deleteSchoolRecord: true,
                  deleteCurrentUserAccount: false,
                  reason: 'Super Admin oversight deletion'
                });

          setData((prev) => {
            const nextList = prev.institutions.filter((item) => item.id !== inst.id);
            let totalSchools = 0;
            let totalAcademies = 0;
            let totalRegisteredStudents = 0;
            let syncedInstitutionsCount = 0;
            nextList.forEach((row) => {
              if (row.workspaceType === 'academy') totalAcademies += 1;
              else totalSchools += 1;
              if (row.statsSynced && row.studentCount !== null) {
                totalRegisteredStudents += row.studentCount;
                syncedInstitutionsCount += 1;
              }
            });
            return {
              ...prev,
              institutions: nextList,
              totalSchools,
              totalAcademies,
              totalRegisteredStudents,
              syncedInstitutionsCount
            };
          });
          toast.success(`Deleted "${inst.name}" (${res.deletedRecordsCount} records cleared).`);
        } catch {
          toast.error(`Failed to delete ${label}.`);
        } finally {
          setDeletingId(null);
        }
      }
    );
  };

  const handleFeedbackStatus = async (fb: TeacherFeedbackRecord, nextStatus: 'new' | 'reviewed' | 'resolved') => {
    if (fb.source === 'support_log') {
      toast.info('Contact support logs are archived automatically.');
      return;
    }
    setUpdatingFeedbackId(fb.id);
    try {
      await updateTeacherFeedbackStatus(fb, nextStatus);
      setData((prev) => ({
        ...prev,
        feedbackList: prev.feedbackList.map((item) =>
          item.id === fb.id ? { ...item, status: nextStatus, updatedAt: new Date().toISOString() } : item
        )
      }));
      toast.success(`Marked feedback as ${nextStatus}.`);
    } catch {
      toast.error('Could not update feedback status.');
    } finally {
      setUpdatingFeedbackId(null);
    }
  };

  const handleDeleteFeedback = (fb: TeacherFeedbackRecord) => {
    if (fb.source === 'support_log') return;
    toast.confirm('Delete this teacher feedback entry?', async () => {
      setUpdatingFeedbackId(fb.id);
      try {
        await deleteTeacherFeedback(fb.id);
        setData((prev) => ({
          ...prev,
          feedbackList: prev.feedbackList.filter((item) => item.id !== fb.id)
        }));
        toast.success('Feedback entry deleted.');
      } catch {
        toast.error('Failed to delete feedback.');
      } finally {
        setUpdatingFeedbackId(null);
      }
    });
  };

  const handleExportRegistryCsv = () => {
    const headers = ['Institution Name', 'Type', 'Students Registered', 'Registered Date'];
    const rows = data.institutions.map((inst) => [
      inst.name,
      inst.workspaceType === 'academy' ? 'Sports Academy' : 'School',
      inst.statsSynced && inst.studentCount !== null ? inst.studentCount : 'Pending next school login',
      inst.createdAt ? new Date(inst.createdAt).toLocaleDateString() : ''
    ]);
    downloadCsvFile(`smartpe_institution_registry_${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
    toast.success('Registered schools & student count summary exported (zero PII).');
  };

  if (!isSuperAdmin) {
    return (
      <div className="p-16 text-center space-y-4">
        <Shield size={42} className="mx-auto text-rose-500" />
        <h2 className="text-2xl font-black text-slate-900 uppercase">Super Admin Access Only</h2>
        <p className="text-sm text-slate-500">This command center is restricted to verified platform administrators.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="animate-spin text-indigo-600" size={44} />
        <p className="text-xs font-black uppercase tracking-widest text-slate-500">
          Loading Super Admin Registry...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20 animate-in fade-in">
      {/* Top Dark Command Header */}
      <div className="bg-gradient-to-br from-slate-950 via-[#0D2B52] to-slate-900 text-white p-6 sm:p-8 rounded-[2.5rem] border-2 border-slate-900 shadow-xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 rounded-full text-[10px] font-black uppercase tracking-widest">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Super Admin Command Center</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 border border-white/15 text-slate-200 rounded-full text-[10px] font-bold">
                <ShieldCheck size={12} className="text-emerald-300" />
                <span>Institution &amp; Student Count Registry Only (Zero Student/Staff PII)</span>
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-tight">
              SmartPE India Founder CRM
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm max-w-2xl">
              Registered users, schools, academies, contact/pilot leads with follow-up, error reports, email counts and health — founder only, no student private data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => loadData(true)}
              disabled={refreshing}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
            >
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleExportRegistryCsv}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-md transition-all cursor-pointer"
            >
              <Download size={14} />
              <span>Export Registry CSV</span>
            </button>
            {onNavigate && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('school-admin')}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-md transition-all cursor-pointer"
                >
                  <Shield size={14} />
                  <span>Platform Registry</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('logs')}
                  className="px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Terminal size={14} />
                  <span>System Logs</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('brand-welcome')}
                  className="px-4 py-2.5 bg-indigo-500/30 hover:bg-indigo-500/45 border border-indigo-400/40 text-indigo-100 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Sparkles size={14} />
                  <span>Brand &amp; Email Console</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* 4 Clean KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              setActiveTab('institutions');
              setInstitutionFilter('school');
            }}
            className="text-left bg-white/5 hover:bg-white/10 border border-white/10 p-4 rounded-2xl transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between text-indigo-300">
              <span className="text-[10px] font-black uppercase tracking-wider">Registered Schools</span>
              <Building size={15} />
            </div>
            <div className="text-2xl font-black mt-1">{data.totalSchools}</div>
            <div className="text-[10px] text-slate-300 font-semibold mt-0.5">School Workspaces</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('institutions');
              setInstitutionFilter('academy');
            }}
            className="text-left bg-white/5 hover:bg-white/10 border border-white/10 p-4 rounded-2xl transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between text-amber-300">
              <span className="text-[10px] font-black uppercase tracking-wider">Sports Academies</span>
              <Trophy size={15} />
            </div>
            <div className="text-2xl font-black mt-1">{data.totalAcademies}</div>
            <div className="text-[10px] text-slate-300 font-semibold mt-0.5">Coaching Academies</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('institutions');
              setInstitutionFilter('all');
            }}
            className="text-left bg-white/5 hover:bg-white/10 border border-white/10 p-4 rounded-2xl transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between text-emerald-300">
              <span className="text-[10px] font-black uppercase tracking-wider">Students Registered</span>
              <Users size={15} />
            </div>
            <div className="text-2xl font-black mt-1">{data.totalRegisteredStudents}</div>
            <div className="text-[10px] text-emerald-300 font-bold mt-0.5">
              {data.syncedInstitutionsCount} of {data.institutions.length} institutions synced
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('feedback')}
            className="text-left bg-white/5 hover:bg-white/10 border border-white/10 p-4 rounded-2xl transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between text-rose-300">
              <span className="text-[10px] font-black uppercase tracking-wider">Platform Feedback</span>
              <MessageSquareHeart size={15} />
            </div>
            <div className="text-2xl font-black mt-1">{data.feedbackList.length}</div>
            <div className="text-[10px] text-amber-300 font-bold mt-0.5">
              {newFeedbackCount} new unread
            </div>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
        {[
          { id: 'crm', label: 'Founder CRM', icon: Shield },
          { id: 'institutions', label: `Registered Schools & Academies (${data.institutions.length})`, icon: Building },
          { id: 'feedback', label: `Teacher Feedback (${data.feedbackList.length})`, icon: MessageSquareHeart },
          { id: 'analytics', label: 'Platform Analytics', icon: BarChart3 }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as SuperAdminTab)}
              className={`flex-1 min-w-[180px] py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                active ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'crm' && <FounderCrmPanel />}

      {/* TAB 1: REGISTERED SCHOOLS & ACADEMIES (ZERO STUDENT/STAFF PII) */}
      {activeTab === 'institutions' && (
        <div className="bg-white border-2 border-slate-900 p-6 rounded-[2rem] shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                type="text"
                value={institutionSearch}
                onChange={(e) => setInstitutionSearch(e.target.value)}
                placeholder="Search registered school or sports academy name..."
                className="w-full pl-11 pr-8 py-3 bg-slate-50 border-2 border-slate-200 focus:border-indigo-600 rounded-xl text-xs font-bold outline-none"
              />
              {institutionSearch && (
                <button
                  type="button"
                  onClick={() => setInstitutionSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: `All (${data.institutions.length})` },
                { id: 'school', label: `Schools (${data.totalSchools})` },
                { id: 'academy', label: `Sports Academies (${data.totalAcademies})` }
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setInstitutionFilter(f.id as any)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider border cursor-pointer transition-all ${
                    institutionFilter === f.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredInstitutions.length === 0 ? (
            <div className="p-12 text-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 text-slate-400 font-bold text-sm">
              No registered schools or academies match this filter.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border-2 border-slate-900">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white text-[10px] font-black uppercase tracking-wider">
                    <th className="p-4">School / Academy Name</th>
                    <th className="p-4">Type</th>
                    <th className="p-4">Students Registered</th>
                    <th className="p-4">Registered Date</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-semibold text-slate-700 bg-white">
                  {filteredInstitutions.map((inst) => (
                    <tr key={inst.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-4">
                        <div className="font-black text-slate-900 text-sm">{inst.name}</div>
                        {inst.sport && (
                          <div className="text-[10px] text-amber-700 font-bold uppercase mt-0.5">
                            {inst.sport}
                          </div>
                        )}
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${
                          inst.workspaceType === 'academy'
                            ? 'bg-amber-50 border-amber-300 text-amber-800'
                            : 'bg-indigo-50 border-indigo-300 text-indigo-800'
                        }`}>
                          {inst.workspaceType === 'academy' ? <Trophy size={11} /> : <School size={11} />}
                          <span>{inst.workspaceType === 'academy' ? 'Sports Academy' : 'School'}</span>
                        </span>
                      </td>
                      <td className="p-4">
                        {inst.statsSynced && inst.studentCount !== null ? (
                          <span className="inline-flex items-center px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-black">
                            {inst.studentCount} {inst.studentCount === 1 ? 'Student' : 'Students'}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-slate-400">
                            Pending next school login
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-slate-500 text-[11px] whitespace-nowrap">
                        {inst.createdAt
                          ? new Date(inst.createdAt).toLocaleDateString(undefined, {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })
                          : '—'}
                      </td>
                      <td className="p-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteInstitution(inst)}
                          disabled={deletingId === inst.id}
                          className="px-3 py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 rounded-lg text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40"
                        >
                          {deletingId === inst.id ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                          <span>Delete</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: TEACHER FEEDBACK */}
      {activeTab === 'feedback' && (
        <div className="bg-white border-2 border-slate-900 p-6 rounded-[2rem] shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                Teacher Feedback &amp; Feature Requests ({data.feedbackList.length})
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Direct feedback, ratings, and suggestions submitted by PE teachers and coaches.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(['all', 'new', 'reviewed', 'resolved'] as const).map((statusKey) => (
                <button
                  key={statusKey}
                  type="button"
                  onClick={() => setFeedbackFilter(statusKey)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase border cursor-pointer ${
                    feedbackFilter === statusKey
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {statusKey}
                </button>
              ))}
            </div>
          </div>

          {data.feedbackList.length === 0 ? (
            <div className="p-12 text-center bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl space-y-2">
              <MessageSquareHeart size={36} className="mx-auto text-slate-300" />
              <p className="font-black text-sm text-slate-600">No teacher feedback submitted yet.</p>
              <p className="text-xs text-slate-400">
                Teachers can submit ratings &amp; notes anytime from the &ldquo;Give Feedback&rdquo; button or Contact page.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {data.feedbackList
                .filter((fb) => feedbackFilter === 'all' || fb.status === feedbackFilter)
                .map((fb) => (
                  <div
                    key={fb.id}
                    className="p-5 bg-slate-50 border-2 border-slate-200 rounded-2xl flex flex-col md:flex-row justify-between gap-4"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-black text-sm text-slate-900">{fb.teacherName}</span>
                        <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded text-[10px] font-black uppercase">
                          {fb.category}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                          fb.status === 'resolved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : fb.status === 'reviewed'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {fb.status}
                        </span>
                        <div className="flex items-center gap-0.5 text-amber-500">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star key={s} size={13} fill={fb.rating >= s ? 'currentColor' : 'none'} />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-slate-700 font-semibold leading-relaxed bg-white p-3.5 rounded-xl border border-slate-200">
                        {fb.message}
                      </p>
                      <div className="text-[11px] text-slate-500 font-medium flex flex-wrap items-center gap-3">
                        <span>{fb.schoolName || 'School'}</span>
                        {fb.teacherEmail && <span className="font-mono">{fb.teacherEmail}</span>}
                        <span>
                          {fb.createdAt ? new Date(fb.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex md:flex-col items-end justify-between gap-2 shrink-0">
                      {fb.source !== 'support_log' && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={updatingFeedbackId === fb.id}
                            onClick={() => handleFeedbackStatus(fb, 'reviewed')}
                            className="px-2.5 py-1.5 bg-white hover:bg-sky-50 border border-slate-300 text-sky-700 rounded-lg text-[10px] font-black uppercase cursor-pointer"
                          >
                            Reviewed
                          </button>
                          <button
                            type="button"
                            disabled={updatingFeedbackId === fb.id}
                            onClick={() => handleFeedbackStatus(fb, 'resolved')}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-black uppercase cursor-pointer"
                          >
                            Resolve
                          </button>
                          <button
                            type="button"
                            disabled={updatingFeedbackId === fb.id}
                            onClick={() => handleDeleteFeedback(fb)}
                            className="p-1.5 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 rounded-lg cursor-pointer"
                            title="Delete Feedback"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                      {fb.teacherEmail && (
                        <a
                          href={`mailto:${fb.teacherEmail}?subject=Re: Your SmartPE Feedback (${fb.category})`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[10px] font-black uppercase"
                        >
                          <Mail size={12} />
                          <span>Reply</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PLATFORM ANALYTICS (GA4 & SEARCH CONSOLE DIAGNOSTICS ONLY) */}
      {activeTab === 'analytics' && (
        <div className="bg-sky-50 border-2 border-slate-900 rounded-[2rem] p-6 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 bg-slate-900 text-white rounded-lg text-[10px] font-black uppercase tracking-wider">
                  Google Analytics &amp; Platform Diagnostics
                </span>
                <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider border ${
                  gaDiag.collectionActive
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                    : 'bg-amber-100 text-amber-900 border-amber-300'
                }`}>
                  {gaDiag.collectionActive
                    ? `GA4 Live (${gaDiag.currentHostname})`
                    : `GA4 Filtered (${gaDiag.skipReason || 'internal'})`}
                </span>
              </div>
              <p className="text-xs text-slate-700 font-medium leading-relaxed">
                <strong>Google Analytics (G-TYN05R4X9Q)</strong> filters out localhost, preview builds, bots, and Super Admin sessions so only real <code>smartpeindia.app</code> traffic is measured without exposing school or student details.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleToggleGaSelfExclude}
                className={`px-3.5 py-2.5 border-2 border-slate-900 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                  gaDiag.selfExcluded
                    ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-950'
                    : 'bg-amber-100 hover:bg-amber-200 text-amber-950'
                }`}
              >
                {gaDiag.selfExcluded ? 'Browser Excluded from GA4 ✓' : 'Exclude My Browser from GA4'}
              </button>
              <button
                type="button"
                onClick={() => safeOpenExternal('https://console.firebase.google.com/project/project-afbef9ac-2800-4c65-a90/authentication/users')}
                className="px-3.5 py-2.5 bg-white hover:bg-slate-100 border-2 border-slate-900 rounded-xl text-[11px] font-black uppercase tracking-wider text-slate-900 transition-all cursor-pointer"
              >
                Firebase Auth Users →
              </button>
              <button
                type="button"
                onClick={() => safeOpenExternal('https://analytics.google.com/')}
                className="px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 border-2 border-slate-900 rounded-xl text-[11px] font-black uppercase tracking-wider text-white transition-all cursor-pointer"
              >
                GA4 Realtime →
              </button>
              <button
                type="button"
                onClick={() => safeOpenExternal('https://search.google.com/search-console')}
                className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 border-2 border-slate-900 rounded-xl text-[11px] font-black uppercase tracking-wider text-white transition-all cursor-pointer"
              >
                Search Console →
              </button>
            </div>
          </div>
          <div className="pt-3 border-t border-sky-200 text-[11px] text-slate-700 font-medium flex flex-wrap gap-x-6 gap-y-1">
            <span><strong>Recommended GA4 Key Events:</strong> Keep only <code>sign_up</code>, <code>lesson_planner_click</code>, <code>fitness_assessment_click</code>, and <code>resource_downloaded</code> starred in GA4 Admin &rarr; Events.</span>
            <span><strong>Clean Page Paths:</strong> Dynamic live links (<code>/live/trn_*</code>) are grouped under <code>/live/tournament</code>. In GA4 Admin &rarr; Data Streams &rarr; Enhanced measurement &rarr; Page views, turn off <em>Page changes based on browser history events</em> to avoid double-counting or raw IDs.</span>
            <span><strong>Completed weeks:</strong> Exclude partial current-day windows in GA4 for accurate week-over-week comparisons.</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminDashboard;
