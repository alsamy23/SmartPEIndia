import React, { useState } from 'react';
import { reportError } from '../services/errorReportService.ts';

export const ReportProblemButton: React.FC<{ variant?: 'footer' | 'error' }> = ({ variant = 'footer' }) => {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(''); const [code,setCode]=useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'failed'>('idle');
  const send = async () => {
    setState('sending');
    const r = await reportError({ type: 'manual', message: 'Teacher reported a problem', userNote: note }); setCode(r.code); setState(r.ok ? 'done' : 'failed');
  };
  if (!open) return (
    <button onClick={() => setOpen(true)} className={variant === 'error'
      ? 'w-full py-3 rounded-2xl border-2 border-amber-200 bg-amber-50 text-amber-800 font-black text-xs uppercase tracking-widest'
      : 'text-white/90 hover:text-[#D4A017] underline-offset-4 hover:underline font-medium py-1'}>
      Report a problem
    </button>
  );
  return (
    <div className="bg-white text-slate-800 rounded-2xl p-4 text-left shadow-xl max-w-md w-full">
      <p className="font-black text-sm mb-1">Report a problem</p>
      <p className="text-xs text-slate-500 mb-3">Page and device details are sent automatically. Please do not write any student name.</p>
      {state === 'done' ? <p className="text-sm font-bold text-emerald-700">Thank you! Your report has been sent. Code: {code}. We will check and fix it.</p> : (<>{state==='failed' && <p className="text-sm font-bold text-rose-700 mb-2">Report could not be sent (network). Code: {code}. Please try again.</p>}
        <textarea value={note} onChange={e => setNote(e.target.value.slice(0, 300))} rows={3}
          placeholder="What went wrong? (optional)" className="w-full border rounded-xl p-3 text-sm mb-3" />
        <div className="flex gap-2">
          <button onClick={send} disabled={state === 'sending'} className="flex-1 py-3 bg-[#0D2B52] text-white rounded-xl font-black text-xs uppercase disabled:opacity-50">
            {state === 'sending' ? 'Sending…' : 'Send report'}</button>
          <button onClick={() => setOpen(false)} className="px-4 py-3 border rounded-xl font-bold text-xs">Cancel</button>
        </div></>)}
    </div>
  );
};
export default ReportProblemButton;
