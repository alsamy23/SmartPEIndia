import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  CheckCircle2, Copy, Eye, Globe, Loader2, Printer, Share2, X,
} from 'lucide-react';
import { auth } from '../../services/firebase';
import { toast } from '../../services/toast';
import { academicCoachingCloudService } from '../../services/academicCoachingCloudService';
import { academyService, SPORT_TEMPLATES } from '../../services/academyService';
import {
  checkAcademySlug, loadAcademyProfileDraft, publishAcademyProfile,
  saveAcademyProfileDraft, unpublishAcademyProfile,
} from '../../services/academyProfileService';
import {
  academyProfileUrl, academyShareWhatsAppUrl, academySlugError, batchLines,
  parseBatchLines, slugifyAcademyName, validateAcademyProfileDraft,
  type AcademyProfileDraft,
} from '../../utils/academyProfile';
import { AcademyProfileCard } from '../AcademyProfilePage';

/**
 * Coach setup for the public academy profile + QR poster.
 * Draft + preview work locally (even before login / rules deploy);
 * publish writes the minimal snapshot to academyProfiles/{slug}.
 */

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c] as string));

function defaultsFromWorkspace(): Partial<AcademyProfileDraft> {
  const prog = academicCoachingCloudService.getLocalProgram();
  const batches = academyService.getBatches();
  const sportName = prog?.sport
    ? (SPORT_TEMPLATES[prog.sport as keyof typeof SPORT_TEMPLATES]?.name || prog.sport)
    : '';
  return {
    academyName: prog?.programName || '',
    sport: sportName,
    area: '',
    city: prog?.location || '',
    coachName: prog?.headCoachName || auth.currentUser?.displayName || '',
    whatsappNumber: prog?.contactNumber || '',
    logoUrl: prog?.logoUrl?.startsWith('https://') ? prog.logoUrl : '',
    batches: batches.map((b) => ({
      name: b.name, timing: b.trainingSchedule || '', ageGroup: b.ageGroup || '',
    })),
  };
}

export const AcademyProfilePanel: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [draft, setDraft] = useState<AcademyProfileDraft>(() => {
    const saved = loadAcademyProfileDraft();
    const defaults = defaultsFromWorkspace();
    const merged = { ...saved };
    (Object.keys(defaults) as Array<keyof AcademyProfileDraft>).forEach((k) => {
      const cur = merged[k];
      if ((cur === '' || (Array.isArray(cur) && cur.length === 0)) && defaults[k]) {
        (merged as Record<string, unknown>)[k] = defaults[k];
      }
    });
    if (!merged.slug && merged.academyName) merged.slug = slugifyAcademyName(merged.academyName);
    return merged;
  });
  const [batchText, setBatchText] = useState(() => batchLines(draft.batches));
  const [slugStatus, setSlugStatus] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const publishedSlugRef = useRef(draft.published ? draft.slug : '');

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://smartpeindia.app';
  const profileUrl = draft.slug ? academyProfileUrl(draft.slug, origin) : '';
  const errors = useMemo(
    () => validateAcademyProfileDraft({ ...draft, batches: parseBatchLines(batchText) }),
    [draft, batchText],
  );

  const update = (patch: Partial<AcademyProfileDraft>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      saveAcademyProfileDraft({ ...next, batches: parseBatchLines(batchText) });
      return next;
    });
  };

  useEffect(() => {
    if (!profileUrl || academySlugError(draft.slug)) { setQrDataUrl(''); return; }
    let alive = true;
    QRCode.toDataURL(profileUrl, { width: 640, margin: 2, color: { dark: '#0D2B52', light: '#FFFFFF' } })
      .then((url) => { if (alive) setQrDataUrl(url); })
      .catch(() => { if (alive) setQrDataUrl(''); });
    return () => { alive = false; };
  }, [profileUrl, draft.slug]);

  const checkSlug = async () => {
    const err = academySlugError(draft.slug);
    if (err) { setSlugStatus(err); return; }
    setSlugStatus('Check ho raha hai…');
    try {
      const result = await checkAcademySlug(draft.slug);
      setSlugStatus(
        result === 'available' ? '✅ Ye link available hai.'
          : result === 'mine' ? '✅ Ye aapka apna profile link hai.'
            : result === 'taken' ? '❌ Ye link kisi aur academy ka hai, doosra chuno.'
              : 'Abhi check nahi ho paya (rules activation pending ho sakta hai).',
      );
    } catch {
      setSlugStatus('Check fail hua, internet dekho.');
    }
  };

  const publish = async (published: boolean) => {
    const next: AcademyProfileDraft = { ...draft, batches: parseBatchLines(batchText), published };
    saveAcademyProfileDraft(next);
    setBusy(true);
    try {
      const { snapshot } = await publishAcademyProfile({
        draft: next, previousSlug: publishedSlugRef.current || undefined,
      });
      publishedSlugRef.current = snapshot.slug;
      setDraft(next);
      toast.success(published
        ? `Profile live hai: ${academyProfileUrl(snapshot.slug, origin)}`
        : 'Profile band (unpublish) kar diya. Link ab kaam nahi karega.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Publish nahi ho paya.');
    } finally {
      setBusy(false);
    }
  };

  const unpublishOnly = async () => {
    setBusy(true);
    try {
      await unpublishAcademyProfile(draft.slug);
      const next = { ...draft, published: false };
      setDraft(next);
      saveAcademyProfileDraft(next);
      toast.success('Profile band kar diya. Dobara publish kar sakte ho, link wahi rahega.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unpublish nahi ho paya.');
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      toast.success('Profile link copy ho gaya.');
    } catch {
      toast.error('Copy nahi hua, link manually copy karo.');
    }
  };

  const shareLink = async () => {
    const text = `${draft.academyName} — ${draft.sport} academy, ${draft.city}`;
    if (navigator.share) {
      try { await navigator.share({ title: text, text, url: profileUrl }); return; } catch { /* cancelled */ }
    }
    await copyLink();
  };

  const printPoster = () => {
    if (!qrDataUrl) { toast.error('QR ready nahi hai, slug pehle sahi karo.'); return; }
    const w = window.open('', '_blank', 'width=800,height=1000');
    if (!w) { toast.error('Popup blocked hai, browser mein popup allow karo.'); return; }
    const batchRows = parseBatchLines(batchText)
      .map((b) => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #e2e8f0"><strong>${escapeHtml(b.name)}${b.ageGroup ? ` · ${escapeHtml(b.ageGroup)}` : ''}</strong><span>${escapeHtml(b.timing)}</span></div>`)
      .join('');
    w.document.write(`<!DOCTYPE html><html><head><title>${escapeHtml(draft.academyName)} QR Poster</title></head>
<body style="font-family:Arial,sans-serif;margin:0;padding:32px;color:#0D2B52;text-align:center">
<div style="border:6px solid #0D2B52;border-radius:24px;padding:32px">
<div style="color:#D4A017;font-weight:900;letter-spacing:2px;text-transform:uppercase">${escapeHtml(draft.sport)} Academy · ${escapeHtml([draft.area, draft.city].filter(Boolean).join(', '))}</div>
<h1 style="font-size:40px;margin:10px 0">${escapeHtml(draft.academyName)}</h1>
<p style="font-size:18px">Coach ${escapeHtml(draft.coachName)}</p>
<img src="${qrDataUrl}" alt="QR code" style="width:320px;height:320px" />
<p style="font-size:20px;font-weight:900">Scan karo — batch timing dekho,<br/>WhatsApp par admission enquiry karo</p>
<p style="font-size:15px;word-break:break-all">${escapeHtml(profileUrl)}</p>
<div style="text-align:left;max-width:520px;margin:16px auto">${batchRows}</div>
<p style="color:#64748b;font-size:13px;font-weight:700">Powered by SmartPE India · Plan Smarter. Teach Better.</p>
</div>
<script>window.onload=function(){window.print()}</script>
</body></html>`);
    w.document.close();
  };

  const inputCls = 'mt-1 w-full min-h-[48px] border-2 border-slate-300 rounded-xl px-3 font-bold';
  const labelCls = 'text-sm font-bold text-slate-700 block';

  return (
    <div className="border-2 border-[#D4A017] rounded-2xl p-4 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-black text-slate-900 flex items-center gap-2">
            <Globe size={18} className="text-[#0D2B52]" /> Public Academy Profile + QR
          </h3>
          <p className="text-sm text-slate-600">
            Parents ko ek link/QR do — batch timing dekhenge, WhatsApp par admission enquiry
            seedha aapke number par aayegi. Koi player/child data public nahi hoga.
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Band karo"
          className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 flex items-center justify-center cursor-pointer">
          <X size={18} />
        </button>
      </div>

      <div className={`rounded-xl px-3 py-2 text-sm font-extrabold ${draft.published ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'}`}>
        {draft.published
          ? `✅ Live hai: ${profileUrl}`
          : 'Abhi live nahi hai — draft save hota rahega, Preview dekho, phir Publish karo.'}
        {!auth.currentUser && ' Publish ke liye login chahiye.'}
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <label className={labelCls}>Academy naam *
          <input value={draft.academyName} className={inputCls} placeholder="Star Football Academy"
            onChange={(e) => update({
              academyName: e.target.value,
              slug: draft.published ? draft.slug : (draft.slug || slugifyAcademyName(e.target.value)),
            })} />
        </label>
        <label className={labelCls}>Sport *
          <input value={draft.sport} className={inputCls} placeholder="Football" list="academy-sports"
            onChange={(e) => update({ sport: e.target.value })} />
          <datalist id="academy-sports">
            {Object.values(SPORT_TEMPLATES).map((t) => <option key={t.id} value={t.name} />)}
          </datalist>
        </label>
        <label className={labelCls}>Area
          <input value={draft.area} className={inputCls} placeholder="Baner"
            onChange={(e) => update({ area: e.target.value })} />
        </label>
        <label className={labelCls}>City *
          <input value={draft.city} className={inputCls} placeholder="Pune"
            onChange={(e) => update({ city: e.target.value })} />
        </label>
        <label className={labelCls}>Coach naam *
          <input value={draft.coachName} className={inputCls} placeholder="Coach ka naam"
            onChange={(e) => update({ coachName: e.target.value })} />
        </label>
        <label className={labelCls}>WhatsApp number (enquiry ke liye) *
          <input value={draft.whatsappNumber} className={inputCls} inputMode="tel"
            placeholder="98765 43210"
            onChange={(e) => update({ whatsappNumber: e.target.value })} />
        </label>
        <label className={labelCls}>Logo URL (https, optional)
          <input value={draft.logoUrl} className={inputCls} placeholder="https://…/logo.png"
            onChange={(e) => update({ logoUrl: e.target.value })} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelCls}>Main colour
            <input type="color" value={draft.primaryColor} className="mt-1 w-full min-h-[48px] border-2 border-slate-300 rounded-xl cursor-pointer"
              onChange={(e) => update({ primaryColor: e.target.value })} />
          </label>
          <label className={labelCls}>Accent colour
            <input type="color" value={draft.accentColor} className="mt-1 w-full min-h-[48px] border-2 border-slate-300 rounded-xl cursor-pointer"
              onChange={(e) => update({ accentColor: e.target.value })} />
          </label>
        </div>
      </div>

      <label className={labelCls}>About academy
        <textarea value={draft.about} rows={3} className="mt-1 w-full border-2 border-slate-300 rounded-xl p-3 font-medium"
          placeholder="Chhoti academy, badi progress report. Har bacche ki baseline se progress parents ko dikhayi jaati hai."
          onChange={(e) => update({ about: e.target.value })} />
      </label>

      <label className={labelCls}>Batches — ek batch har line: Naam | Timing | Age group
        <textarea value={batchText} rows={4} className="mt-1 w-full border-2 border-slate-300 rounded-xl p-3 font-medium"
          placeholder={'Morning Batch | Mon-Fri 6-7 AM | U-12\nEvening Batch | Mon-Fri 5-6 PM | U-16'}
          onChange={(e) => {
            setBatchText(e.target.value);
            saveAcademyProfileDraft({ ...draft, batches: parseBatchLines(e.target.value) });
          }} />
      </label>

      <div>
        <label className={labelCls}>Profile link (slug) *
          <div className="flex flex-wrap gap-2 mt-1">
            <span className="flex items-center font-bold text-slate-500 text-sm">smartpeindia.app/academy/</span>
            <input value={draft.slug} className="flex-1 min-w-[180px] min-h-[48px] border-2 border-slate-300 rounded-xl px-3 font-bold"
              placeholder="star-football-pune"
              onChange={(e) => { update({ slug: e.target.value.trim().toLowerCase() }); setSlugStatus(''); }} />
            <button type="button" onClick={checkSlug}
              className="min-h-[48px] px-4 bg-white border-2 border-[#0D2B52] text-[#0D2B52] rounded-xl font-extrabold cursor-pointer">
              Available hai?
            </button>
          </div>
        </label>
        {slugStatus && <p className="text-sm font-bold text-slate-700 mt-1">{slugStatus}</p>}
      </div>

      {errors.length > 0 && (
        <ul className="text-sm font-bold text-rose-700 list-disc list-inside">
          {errors.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy || errors.length > 0} onClick={() => publish(true)}
          className="min-h-[52px] px-5 bg-[#0D2B52] text-white rounded-xl font-extrabold flex items-center gap-2 disabled:opacity-50 cursor-pointer">
          {busy ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} className="text-[#D4A017]" />}
          {draft.published ? 'Update publish karo' : 'Publish karo'}
        </button>
        {draft.published && (
          <button type="button" disabled={busy} onClick={unpublishOnly}
            className="min-h-[52px] px-5 bg-rose-50 border-2 border-rose-600 text-rose-800 rounded-xl font-extrabold disabled:opacity-50 cursor-pointer">
            Unpublish
          </button>
        )}
        <button type="button" onClick={() => setShowPreview((v) => !v)}
          className="min-h-[52px] px-5 bg-white border-2 border-[#0D2B52] text-[#0D2B52] rounded-xl font-extrabold flex items-center gap-2 cursor-pointer">
          <Eye size={18} /> Preview
        </button>
      </div>

      {showPreview && (
        <div className="bg-[#F5F7FA] rounded-2xl p-3">
          <AcademyProfileCard preview profile={{ ...draft, batches: parseBatchLines(batchText) }} />
        </div>
      )}

      {qrDataUrl && (
        <div className="flex flex-col sm:flex-row gap-4 items-center border-2 border-slate-200 rounded-2xl p-4">
          <img src={qrDataUrl} alt={`QR code for ${profileUrl}`} className="w-40 h-40" />
          <div className="space-y-2 text-center sm:text-left">
            <p className="font-extrabold text-[#0D2B52] break-all">{profileUrl}</p>
            <p className="text-sm text-slate-600">
              QR poster ground/academy par lagao — parent scan karke enquiry karega.
              {!draft.published && ' Publish karne ke baad hi link live hoga.'}
            </p>
            <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
              <button type="button" onClick={printPoster}
                className="min-h-[48px] px-4 bg-[#D4A017] text-[#0D2B52] rounded-xl font-extrabold flex items-center gap-1.5 cursor-pointer">
                <Printer size={17} /> QR Poster Print
              </button>
              <button type="button" onClick={copyLink}
                className="min-h-[48px] px-4 bg-white border-2 border-[#0D2B52] text-[#0D2B52] rounded-xl font-extrabold flex items-center gap-1.5 cursor-pointer">
                <Copy size={17} /> Copy Link
              </button>
              <button type="button" onClick={shareLink}
                className="min-h-[48px] px-4 bg-white border-2 border-[#0D2B52] text-[#0D2B52] rounded-xl font-extrabold flex items-center gap-1.5 cursor-pointer">
                <Share2 size={17} /> Share
              </button>
              <a href={academyShareWhatsAppUrl({ ...draft, url: profileUrl })}
                target="_blank" rel="noopener noreferrer"
                className="min-h-[48px] px-4 bg-[#25D366] text-[#06351b] rounded-xl font-extrabold flex items-center">
                WhatsApp Share
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
