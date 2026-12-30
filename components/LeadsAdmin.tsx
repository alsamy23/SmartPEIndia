import React, { useEffect, useState } from 'react';
import { collection, deleteDoc, doc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { Inbox, Trash2 } from 'lucide-react';
import { auth, db } from '../services/firebase.ts';
import { isBrandSuperAdmin } from '../types.ts';

/** Admin-only contact/pilot leads saved by the contact form (Firestore `leads`). */
export const LeadsAdmin: React.FC = () => {
  const [leads, setLeads] = useState<any[]>([]);
  const [error, setError] = useState('');
  const isAdmin = Boolean(auth.currentUser?.emailVerified && isBrandSuperAdmin(auth.currentUser?.email));

  useEffect(() => {
    if (!isAdmin) return;
    const q = query(collection(db, 'leads'), orderBy('createdAt', 'desc'), limit(100));
    return onSnapshot(q,
      (snap) => setLeads(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => setError(err?.message || 'Could not load leads'));
  }, [isAdmin]);

  if (!isAdmin) return null;
  const pilots = leads.filter((l) => l.topic === 'pilot').length;
  return (
    <section aria-label="Contact and pilot leads" className="bg-white border-2 border-[#0D2B52] rounded-3xl p-5 space-y-3">
      <h3 className="text-lg font-black text-[#0D2B52] flex items-center gap-2">
        <Inbox size={20} /> Contact &amp; Pilot Leads
        <span className="bg-[#0D2B52] text-white text-xs font-black px-2.5 py-1 rounded-full">{leads.length}</span>
        {pilots > 0 && <span className="bg-[#D4A017] text-[#0D2B52] text-xs font-black px-2.5 py-1 rounded-full">{pilots} pilot</span>}
      </h3>
      <p className="text-xs font-semibold text-slate-600">
        Every contact-form and free-pilot enquiry is saved here, even if email delivery fails. Only you (admin) can see this.
      </p>
      {error && <p className="text-sm font-bold text-red-700">{error}</p>}
      {leads.length === 0 && !error && <p className="text-sm font-bold text-slate-600">No enquiries yet.</p>}
      <div className="space-y-2 max-h-[420px] overflow-y-auto">
        {leads.map((l) => (
          <div key={l.id} className="border border-slate-200 rounded-2xl p-3 bg-[#F5F7FA]">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-black text-slate-900 break-words">
                {l.topic === 'pilot' ? '🎓 Free School Pilot — ' : ''}{l.name}
                {l.schoolName ? ` · ${l.schoolName}` : ''}
              </p>
              <button type="button" aria-label="Delete lead"
                onClick={() => void deleteDoc(doc(db, 'leads', l.id)).catch(() => {})}
                className="shrink-0 p-2 rounded-lg border border-slate-300 cursor-pointer">
                <Trash2 size={14} />
              </button>
            </div>
            <p className="text-xs font-semibold text-slate-600 mt-1 break-words">{l.message}</p>
            <p className="text-xs font-bold text-[#0D2B52] mt-1">
              <a className="underline" href={`mailto:${l.email}`}>{l.email}</a>
              {` · ${l.topic} · ${l.source}`}
              {l.createdAt?.toDate ? ` · ${l.createdAt.toDate().toLocaleString('en-IN')}` : ''}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};
