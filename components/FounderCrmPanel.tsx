import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Users, Building, Trophy, Inbox, AlertTriangle, Mail, HeartPulse, Search, RefreshCw, Loader2, ShieldCheck, Eye, Download, Share2, BookOpen, TrendingUp } from 'lucide-react';
import { auth } from '../services/firebase.ts';
import { isBrandSuperAdmin } from '../types.ts';
import { LEAD_STATUSES, leadStatusLabel, matchesSearch } from '../utils/founderCrm.ts';
import { toast } from '../services/toast.ts';
import { recordCrmActivity } from '../services/analytics.ts';

type View = 'all' | 'users' | 'leads' | 'errors';
const fmt = (iso?: string) => iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const fmtTime = (iso?: string) => iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

export const FounderCrmPanel: React.FC = () => {
  const isAdmin = Boolean(auth.currentUser?.emailVerified && isBrandSuperAdmin(auth.currentUser?.email));
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [view, setView] = useState<View>('all');
  const [leadFilter, setLeadFilter] = useState('all');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState('');

  const load = useCallback(async () => {
    if (!isAdmin) { setLoading(false); return; }
    setLoading(true); setError('');
    try {
      const token = await auth.currentUser!.getIdToken();
      const res = await fetch('/api/admin/crm', { headers: { Authorization: `Bearer ${token}` } });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.success) throw new Error(body.error || `CRM load failed (${res.status})`);
      setData(body);
    } catch (e: any) { setError(e?.message || 'CRM data unavailable.'); }
    finally { setLoading(false); }
  }, [isAdmin]);

  useEffect(() => { void load(); }, [load]);

  const users = useMemo(() => (data?.users || []).filter((u: any) => matchesSearch(search, [u.name, u.email, u.organisation, u.plan, u.role])), [data, search]);
  const leads = useMemo(() => (data?.leads || []).filter((l: any) =>
    (leadFilter === 'all' || l.status === leadFilter || (leadFilter === 'pilot' && l.topic === 'pilot')) &&
    matchesSearch(search, [l.name, l.email, l.schoolName, l.topic, l.message])), [data, search, leadFilter]);
  const errors = useMemo(() => (data?.errors || []).filter((e: any) => matchesSearch(search, [e.message, e.page, e.type, e.userNote])), [data, search]);

  const saveLead = async (lead: any, status: string) => {
    setSavingId(lead.id);
    try {
      const token = await auth.currentUser!.getIdToken();
      const res = await fetch(`/api/admin/crm/leads/${encodeURIComponent(lead.id)}/status`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, followUpNote: notes[lead.id] ?? lead.followUpNote ?? '' }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.success) throw new Error(body.error || 'Update failed');
      setData((prev: any) => ({ ...prev, leads: prev.leads.map((l: any) => l.id === lead.id ? { ...l, status, followUpNote: notes[lead.id] ?? l.followUpNote } : l),
        counts: { ...prev.counts, newLeads: prev.leads.filter((l: any) => (l.id === lead.id ? status : l.status) === 'new').length } }));
      toast.success(`Lead marked ${leadStatusLabel(status)}.`);
    } catch (e: any) { toast.error(e?.message || 'Could not update lead.'); }
    finally { setSavingId(''); }
  };

  if (!isAdmin) return null;
  if (loading) return <div className="py-16 text-center"><Loader2 className="animate-spin mx-auto text-[#0D2B52]" size={36} /><p className="text-xs font-black uppercase tracking-widest text-slate-500 mt-3">Loading Founder CRM…</p></div>;
  if (error) return <div className="bg-white border-2 border-red-600 rounded-3xl p-5"><p className="font-black text-red-700">CRM could not load</p><p className="text-sm font-semibold text-slate-600 mt-1">{error}</p><button type="button" onClick={() => void load()} className="mt-3 px-4 py-2.5 bg-[#0D2B52] text-white rounded-xl text-xs font-black uppercase cursor-pointer">Try again</button></div>;

  const c = data.counts;
  const kpis = [
    { label: 'Registered Users', value: c.smartpeUsers, sub: `${c.verifiedUsers} email verified`, icon: Users, view: 'users' as View },
    { label: 'Schools', value: c.schools ?? '—', sub: 'School workspaces', icon: Building, view: 'all' as View },
    { label: 'Academies', value: c.academies ?? '—', sub: 'Coaching academies', icon: Trophy, view: 'all' as View },
    { label: 'New Leads', value: c.newLeads, sub: `${c.leads} total · ${c.pilotLeads} pilot`, icon: Inbox, view: 'leads' as View },
    { label: 'Errors 24h', value: c.errorsLast24h, sub: `${c.errors} recent reports`, icon: AlertTriangle, view: 'errors' as View },
    { label: 'Emails Sent', value: c.emailCampaignSent, sub: `${c.emailOptOuts ?? '—'} opted out`, icon: Mail, view: 'all' as View },
  ];

  return (
    <div className="space-y-5">
      <section className="bg-gradient-to-br from-[#0D2B52] to-slate-900 text-white rounded-[2rem] p-5 sm:p-7 border-b-4 border-[#D4A017] shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#D4A017] flex items-center gap-1.5"><ShieldCheck size={13} /> Founder only · No student private data</p>
            <h2 className="text-2xl sm:text-3xl font-black mt-1">Founder CRM</h2>
            <p className="text-sm text-slate-300 font-medium mt-1">Users, schools, leads, errors, emails and health — one screen. Updated {fmtTime(data.generatedAt)}.</p>
          </div>
          <button type="button" onClick={() => void load()} className="min-h-[44px] px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/25 rounded-xl text-xs font-black uppercase flex items-center gap-2 cursor-pointer"><RefreshCw size={14} /> Refresh</button>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-2.5 mt-5">
          {kpis.map((k) => { const Icon = k.icon; return (
            <button key={k.label} type="button" onClick={() => setView(k.view)} className="text-left bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-3.5 cursor-pointer min-h-[92px]">
              <span className="flex items-center justify-between text-[#D4A017]"><span className="text-[10px] font-black uppercase tracking-wider">{k.label}</span><Icon size={15} /></span>
              <span className="block text-2xl font-black mt-1">{k.value}</span>
              <span className="block text-[11px] text-slate-300 font-semibold">{k.sub}</span>
            </button> ); })}
        </div>
        <p className="text-xs font-semibold text-slate-300 mt-4 flex items-center gap-2"><HeartPulse size={15} className="text-emerald-300" />
          Health: API {data.health.api} · Email {data.health.emailConfigured ? 'configured' : 'not configured'} · AI {data.health.aiConfigured ? 'configured' : 'not configured'} · Shared Auth accounts {c.authAccountsSharedProject} ({c.authOnlyNoSmartpeProfile} without SmartPE profile)
        </p>
      </section>


      {data.activity && (
        <section className="bg-white border-2 border-[#D4A017] rounded-[1.75rem] p-4 sm:p-5 space-y-4">
          <div>
            <h3 className="text-lg font-black text-[#0D2B52] flex items-center gap-2"><Eye size={19} /> Visitor & Teacher Activity</h3>
            <p className="text-xs font-semibold text-slate-500 mt-1">
              {data.activity.trackingSince ? `Tracking since ${fmtTime(data.activity.trackingSince)} · ` : 'Tracking starts now — activity will appear as teachers visit. '}
              Teacher/visitor usage only, hashed device IDs, no student data.
            </p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {[
              { label: 'Visitors today', value: data.activity.visitorsToday, sub: `${data.activity.newVisitorsToday} new · ${data.activity.returningVisitorsToday} returning`, icon: Eye },
              { label: 'Visitors 7 days', value: data.activity.visitors7d, sub: `${data.activity.pageViewsToday} page views today`, icon: TrendingUp },
              { label: 'Lesson plans 30d', value: data.activity.lessonPlans30d, sub: `${data.activity.downloads30d} downloads · ${data.activity.shares30d} shares`, icon: BookOpen },
              { label: 'Active teachers 30d', value: data.activity.activeTeachers30d, sub: `${data.activity.inactiveTeachers30d} inactive · ${data.followUpDue ?? 0} leads to follow up`, icon: Users },
            ].map((k) => { const Icon = k.icon; return (
              <div key={k.label} className="bg-[#F5F7FA] border border-slate-200 rounded-2xl p-3.5 min-h-[92px]">
                <span className="flex items-center justify-between text-[#0D2B52]"><span className="text-[10px] font-black uppercase tracking-wider">{k.label}</span><Icon size={15} className="text-[#D4A017]" /></span>
                <span className="block text-2xl font-black text-[#0D2B52] mt-1">{k.value}</span>
                <span className="block text-[11px] text-slate-600 font-semibold">{k.sub}</span>
              </div> ); })}
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Visitors — last 14 days</p>
            <div className="flex items-end gap-1 h-20" role="img" aria-label="Daily visitors chart">
              {data.activity.daily14.map((d: any) => {
                const max = Math.max(1, ...data.activity.daily14.map((x: any) => x.visitors));
                return <div key={d.day} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                  <span className="text-[9px] font-black text-[#0D2B52]">{d.visitors || ''}</span>
                  <div className="w-full bg-[#0D2B52] rounded-t" style={{ height: `${Math.max(4, (d.visitors / max) * 52)}px` }} title={`${d.day}: ${d.visitors} visitors`} />
                  <span className="text-[8px] font-bold text-slate-400">{d.day.slice(8)}</span>
                </div>;
              })}
            </div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
            {[
              ['Top pages', data.activity.topPages], ['Top tools', data.activity.topTools],
              ['Lesson topics', data.activity.topLessonTopics], ['Top downloads', data.activity.topDownloads],
              ['Searches', data.activity.topSearches], ['Failed searches', data.activity.failedSearches],
            ].map(([title, rows]: any) => (
              <div key={title} className="bg-[#F5F7FA] border border-slate-200 rounded-2xl p-3.5">
                <p className="text-[10px] font-black uppercase tracking-widest text-[#0D2B52]">{title}</p>
                {rows.length === 0 ? <p className="text-xs font-semibold text-slate-500 mt-2">No data yet.</p> :
                  <ul className="mt-2 space-y-1">{rows.map((r: any) => (
                    <li key={r.label} className="flex justify-between gap-2 text-xs font-semibold text-slate-700"><span className="break-words">{r.label}</span><span className="font-black text-[#0D2B52]">{r.count}</span></li>
                  ))}</ul>}
              </div>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="bg-[#0D2B52] text-white rounded-2xl p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-[#D4A017]">Free → Login → Pilot (30 days)</p>
              <p className="text-sm font-bold mt-2">{data.activity.funnel30d.visitors} visitors → {data.activity.funnel30d.freePlans} lesson plans → {data.activity.funnel30d.logins} logins → {data.activity.funnel30d.signups} signups → {data.activity.funnel30d.pilotEnquiries} pilot enquiries</p>
              <p className="text-xs text-slate-300 font-semibold mt-2">Tools 30d: Lesson Planner {data.activity.toolBuckets30d.lessonPlanner} · Khelo {data.activity.toolBuckets30d.khelo} · Examiner {data.activity.toolBuckets30d.examiner} · Tournament {data.activity.toolBuckets30d.tournament} · Reports {data.activity.toolBuckets30d.reports}</p>
            </div>
            <div className="bg-[#F5F7FA] border border-slate-200 rounded-2xl p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-[#0D2B52] flex items-center gap-1.5"><Share2 size={12} /> Latest activity</p>
              {data.activity.recent.length === 0 ? <p className="text-xs font-semibold text-slate-500 mt-2">No activity recorded yet.</p> :
                <ul className="mt-2 space-y-1">{data.activity.recent.slice(0, 8).map((e: any, i: number) => (
                  <li key={i} className="text-xs font-semibold text-slate-700 break-words">{e.event.replace(/_/g, ' ')}{e.tool ? ` · ${e.tool}` : ''}{e.topic ? ` · ${e.topic}` : ''}{e.query ? ` · “${e.query}”` : ''} · {fmtTime(e.createdAt)}</li>
                ))}</ul>}
            </div>
          </div>
        </section>
      )}

      <div className="flex flex-col sm:flex-row gap-2.5">
        <label className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, school, lead, error…" className="w-full min-h-[48px] pl-11 pr-4 bg-white border-2 border-slate-200 focus:border-[#D4A017] rounded-2xl text-sm font-bold outline-none" />
        </label>
        <div className="flex gap-1.5 overflow-x-auto">
          {(['all', 'users', 'leads', 'errors'] as View[]).map((v) => (
            <button key={v} type="button" onClick={() => setView(v)} className={`min-h-[48px] px-4 rounded-2xl text-xs font-black uppercase border-2 cursor-pointer whitespace-nowrap ${view === v ? 'bg-[#0D2B52] text-white border-[#0D2B52]' : 'bg-white text-slate-600 border-slate-200'}`}>{v}</button>
          ))}
        </div>
      </div>

      {(view === 'all' || view === 'leads') && (
        <section className="bg-white border-2 border-[#0D2B52] rounded-[1.75rem] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-black text-[#0D2B52] flex items-center gap-2"><Inbox size={19} /> Contact & Pilot Leads <span className="bg-[#D4A017] text-[#0D2B52] text-xs px-2.5 py-1 rounded-full">{leads.length}</span></h3>
            <select aria-label="Filter leads" value={leadFilter} onChange={(e) => setLeadFilter(e.target.value)} className="min-h-[44px] px-3 rounded-xl border-2 border-slate-200 text-xs font-black uppercase bg-white">
              <option value="all">All leads</option><option value="pilot">Pilot only</option>
              {LEAD_STATUSES.map((s) => <option key={s} value={s}>{leadStatusLabel(s)}</option>)}
            </select>
          </div>
          {leads.length === 0 && <p className="text-sm font-bold text-slate-500">No leads match. New contact/pilot enquiries will appear here.</p>}
          {leads.map((l: any) => (
            <article key={l.id} className="border border-slate-200 rounded-2xl p-3.5 bg-[#F5F7FA] space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-black text-slate-900 break-words">{l.topic === 'pilot' ? 'Free School Pilot — ' : ''}{l.name || 'Enquiry'}{l.schoolName ? ` · ${l.schoolName}` : ''}</p>
                <span className="text-[10px] font-black uppercase px-2 py-1 rounded-full bg-[#0D2B52] text-white">{leadStatusLabel(l.status)}</span>
              </div>
              <p className="text-xs font-semibold text-slate-600 break-words">{l.message}</p>
              <p className="text-xs font-bold text-[#0D2B52] break-all"><a className="underline" href={`mailto:${l.email}`} onClick={() => recordCrmActivity('lead_click', { source: 'crm_lead_email' })}>{l.email}</a> · {l.topic} · {fmtTime(l.createdAt)}</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input aria-label="Follow-up note" value={notes[l.id] ?? l.followUpNote ?? ''} onChange={(e) => setNotes((p) => ({ ...p, [l.id]: e.target.value }))} placeholder="Follow-up note (e.g. Called, pilot next week)" className="flex-1 min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold outline-none" />
                <select aria-label="Lead status" value={l.status} disabled={savingId === l.id} onChange={(e) => void saveLead(l, e.target.value)} className="min-h-[44px] px-3 rounded-xl border-2 border-[#0D2B52] bg-white text-xs font-black uppercase">
                  {LEAD_STATUSES.map((s) => <option key={s} value={s}>{leadStatusLabel(s)}</option>)}
                </select>
                <button type="button" disabled={savingId === l.id} onClick={() => void saveLead(l, l.status)} className="min-h-[44px] px-4 rounded-xl bg-[#D4A017] text-[#0D2B52] text-xs font-black uppercase cursor-pointer disabled:opacity-50">{savingId === l.id ? 'Saving…' : 'Save note'}</button>
              </div>
            </article>
          ))}
        </section>
      )}

      {(view === 'all' || view === 'users') && (
        <section className="bg-white border-2 border-slate-200 rounded-[1.75rem] p-4 sm:p-5 space-y-3">
          <h3 className="text-lg font-black text-[#0D2B52] flex items-center gap-2"><Users size={19} /> Registered Users <span className="bg-[#0D2B52] text-white text-xs px-2.5 py-1 rounded-full">{users.length}</span></h3>
          {data.usersTruncated && <p className="text-xs font-bold text-amber-700">Showing latest 500 users.</p>}
          {users.length === 0 && <p className="text-sm font-bold text-slate-500">No SmartPE user profiles match.</p>}
          <div className="grid sm:grid-cols-2 gap-2.5">
            {users.map((u: any) => (
              <article key={u.uid} className="border border-slate-200 rounded-2xl p-3.5 bg-[#F5F7FA]">
                <p className="font-black text-slate-900 break-words">{u.name || 'Teacher'} {u.emailVerified ? <span className="text-[10px] text-emerald-700 uppercase">Verified</span> : <span className="text-[10px] text-amber-700 uppercase">Unverified</span>}</p>
                <p className="text-xs font-bold text-[#0D2B52] break-all"><a className="underline" href={`mailto:${u.email}`}>{u.email}</a></p>
                <p className="text-xs font-semibold text-slate-600 mt-1">{u.organisation || 'Organisation not recorded'} · {u.workspaceType} · {u.role}</p>
                <p className="text-xs font-semibold text-slate-600">{u.plan}{u.planExpiresAt ? ` · until ${fmt(u.planExpiresAt)}` : ''}</p>
                <p className="text-[11px] font-semibold text-slate-500">Joined {fmt(u.signupAt)} · Last login {fmt(u.lastLoginAt)}{u.loginCount ? ` · ${u.loginCount} logins` : ''}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {(view === 'all' || view === 'errors') && (
        <section className="bg-white border-2 border-red-200 rounded-[1.75rem] p-4 sm:p-5 space-y-3">
          <h3 className="text-lg font-black text-red-700 flex items-center gap-2"><AlertTriangle size={19} /> Error Reports <span className="bg-red-600 text-white text-xs px-2.5 py-1 rounded-full">{errors.length}</span></h3>
          {errors.length === 0 && <p className="text-sm font-bold text-emerald-700">No error reports match. All good.</p>}
          {errors.map((e: any) => (
            <article key={e.id} className="border border-slate-200 rounded-2xl p-3.5 bg-[#F5F7FA]">
              <p className="text-sm font-black text-slate-900 break-words">{e.message}</p>
              <p className="text-xs font-semibold text-slate-600 mt-1">{e.type} · {e.page} · {e.device} · {fmtTime(e.createdAt)}</p>
              {e.userNote && <p className="text-xs font-semibold text-slate-800 mt-1">Teacher note: {e.userNote}</p>}
            </article>
          ))}
          <p className="text-xs font-semibold text-slate-500">Email campaigns: {Object.entries(data.campaignCounts || {}).map(([k, v]: any) => `${k}: ${v} sent`).join(' · ') || 'none recorded yet'}</p>
        </section>
      )}

      <section className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
        <p className="text-xs font-black uppercase text-amber-900">Honest data gaps</p>
        <ul className="text-xs font-semibold text-amber-900 mt-1 space-y-1 list-disc pl-4">{(data.gaps || []).map((g: string) => <li key={g}>{g}</li>)}</ul>
      </section>
    </div>
  );
};
export default FounderCrmPanel;
