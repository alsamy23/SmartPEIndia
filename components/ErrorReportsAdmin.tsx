import React, { useEffect, useState } from 'react';
import { collection, deleteDoc, doc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { auth, db } from '../services/firebase.ts';
import { isBrandSuperAdmin } from '../types.ts';

/**
 * Admin-only Error Reports panel. "Report a problem" + auto error capture
 * write to Firestore errorReports; rules allow read/delete only for the
 * verified super-admin (alsamy36@gmail.com / admin@smartpeindia.app).
 * Hourly Muse health monitor also checks for new reports and alerts owner.
 */
export const ErrorReportsAdmin: React.FC = () => {
  const [reports, setReports] = useState<any[]>([]);
  const [error, setError] = useState('');
  const isAdmin = Boolean(auth.currentUser?.emailVerified && isBrandSuperAdmin(auth.currentUser?.email));

  useEffect(() => {
    if (!isAdmin) return;
    const q = query(collection(db, 'errorReports'), orderBy('createdAt', 'desc'), limit(50));
    return onSnapshot(q,
      (snap) => setReports(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => setError(err?.message || 'Could not load error reports'),
    );
  }, [isAdmin]);

  if (!isAdmin) return null;
  const last24h = reports.filter((r) => {
    const t = r.createdAt?.toDate?.()?.getTime?.() || 0;
    return Date.now() - t < 86400000;
  }).length;

  return (
    <section aria-label="Error reports" className="bg-white border-2 border-red-600 rounded-3xl p-5 space-y-3">
      <h3 className="text-lg font-black text-red-700 flex items-center gap-2">
        <AlertTriangle size={20} /> Error Reports
        <span className="bg-red-600 text-white text-xs font-black px-2.5 py-1 rounded-full">{reports.length}</span>
        {last24h > 0 && <span className="bg-amber-100 text-amber-900 text-xs font-black px-2.5 py-1 rounded-full">{last24h} in last 24h</span>}
      </h3>
      <p className="text-xs font-semibold text-slate-600">
        Teacher “Report a problem” + auto errors come here. Only you (admin) can see this.
        Muse health monitor checks hourly and alerts you on WhatsApp for new reports.
      </p>
      {error && <p className="text-sm font-bold text-red-700">{error}</p>}
      {reports.length === 0 && !error && <p className="text-sm font-bold text-emerald-700">No error reports. All good.</p>}
      <div className="space-y-2 max-h-[420px] overflow-y-auto">
        {reports.map((r) => (
          <div key={r.id} className="border border-slate-200 rounded-2xl p-3 bg-[#F5F7FA]">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-black text-slate-900 break-words">{r.message}</p>
              <button
                type="button" aria-label="Delete report"
                onClick={() => void deleteDoc(doc(db, 'errorReports', r.id)).catch(() => {})}
                className="shrink-0 p-2 rounded-lg border border-slate-300 cursor-pointer"
              ><Trash2 size={14} /></button>
            </div>
            <p className="text-xs font-semibold text-slate-600 mt-1">
              {r.type} · {r.page} · {r.browser}/{r.device}
              {r.chunk ? ` · ${r.chunk}` : ''}
              {r.createdAt?.toDate ? ` · ${r.createdAt.toDate().toLocaleString('en-IN')}` : ''}
            </p>
            {r.userNote && <p className="text-xs font-semibold text-slate-800 mt-1">Teacher note: {r.userNote}</p>}
          </div>
        ))}
      </div>
    </section>
  );
};
export default ErrorReportsAdmin;
