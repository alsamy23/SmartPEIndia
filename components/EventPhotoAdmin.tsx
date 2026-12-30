import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../services/firebase.ts';
import { isEventPhotoAdmin, MAX_EVENT_PHOTOS, type EventPhotoRecord } from '../utils/eventPhotos.ts';
import { addEventPhoto, compressPhotoToWebp, deleteEventPhoto, EVENT_PHOTO_RULES_PENDING, isPermissionDenied, listAllEventPhotosAdmin, listPublishedEventPhotos, setEventPhotoPublished } from '../services/eventPhotoService.ts';

/** Public gallery: only published + consent-confirmed photos. Default: none. */
export const EventPhotoGallery: React.FC<{ eventSlug: string }> = ({ eventSlug }) => {
  const [photos, setPhotos] = useState<EventPhotoRecord[]>([]);
  useEffect(() => { listPublishedEventPhotos(eventSlug).then(setPhotos).catch(() => setPhotos([])); }, [eventSlug]);
  if (!photos.length) return null;
  return (
    <section aria-label="Tournament gallery">
      <h2 className="text-xl font-black text-[#0D2B52] font-display mb-4">Tournament Gallery</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        {photos.map((p) => (
          <figure key={p.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <img src={p.imageDataUrl} alt={p.caption || 'SmartPE India tournament photo'} className="w-full h-72 object-cover" loading="lazy" />
            {p.caption && <figcaption className="text-xs text-slate-500 px-4 py-3">{p.caption}</figcaption>}
          </figure>
        ))}
      </div>
    </section>
  );
};

/** Admin-only upload. Visible ONLY to verified alsamy36@gmail.com / admin@smartpeindia.app. */
export const EventPhotoAdmin: React.FC<{ eventSlug: string }> = ({ eventSlug }) => {
  const [user, setUser] = useState<User | null>(null);
  const [photos, setPhotos] = useState<EventPhotoRecord[]>([]);
  const [preview, setPreview] = useState('');
  const [caption, setCaption] = useState('');
  const [consent, setConsent] = useState(false);
  const [publish, setPublish] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => onAuthStateChanged(auth, setUser), []);
  const isAdmin = isEventPhotoAdmin(user?.email, user?.emailVerified);
  const reload = () => { if (isAdmin) listAllEventPhotosAdmin(eventSlug).then(setPhotos).catch((e) => setMsg(isPermissionDenied(e) ? EVENT_PHOTO_RULES_PENDING : 'Photos load nahi hue.')); };
  useEffect(reload, [isAdmin, eventSlug]);
  if (!isAdmin) return null;
  const onFile = async (f?: File) => {
    if (!f) return; setBusy(true); setMsg('');
    try { setPreview(await compressPhotoToWebp(f)); } catch (e) { setMsg(e instanceof Error ? e.message : 'Photo process nahi hui.'); }
    setBusy(false);
  };
  const save = async () => {
    if (!preview) { setMsg('Pehle photo select karo.'); return; }
    if (publish && !consent) { setMsg('Publish ke liye parent/school permission checkbox tick karo.'); return; }
    setBusy(true);
    try {
      await addEventPhoto({ eventSlug, caption, imageDataUrl: preview, published: publish, consentConfirmed: consent, uploadedByEmail: user!.email! });
      setPreview(''); setCaption(''); setPublish(false); setConsent(false); setMsg('Photo save ho gayi.'); reload();
    } catch (e) { setMsg(isPermissionDenied(e) ? EVENT_PHOTO_RULES_PENDING : e instanceof Error ? e.message : 'Save fail.'); }
    setBusy(false);
  };
  return (
    <section aria-label="Admin photo upload" className="bg-[#FFF8E1] border-2 border-[#D4A017] rounded-2xl p-6 space-y-4">
      <h2 className="text-lg font-black text-[#0D2B52] font-display">Admin Only — Tournament Photos ({photos.length}/{MAX_EVENT_PHOTOS})</h2>
      <p className="text-sm text-slate-600">Sirf aapko dikhta hai. Photo compress hokar save hogi (max 200KB). Publish sirf parent/school permission ke baad.</p>
      <input type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} className="block text-sm" />
      {preview && <img src={preview} alt="Preview" className="w-full max-h-72 object-cover rounded-xl" />}
      <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={120} placeholder="Caption (optional, bachchon ke naam nahi)" className="w-full border rounded-xl px-4 py-3 text-sm" />
      <label className="flex gap-2 text-sm font-semibold"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> Parent/school permission confirm hai public photo ke liye</label>
      <label className="flex gap-2 text-sm font-semibold"><input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} /> Publish now (public gallery mein dikhegi)</label>
      <button disabled={busy} onClick={save} className="min-h-[44px] px-5 py-3 bg-[#0D2B52] text-white font-extrabold text-sm rounded-xl disabled:opacity-50">{busy ? 'Wait…' : 'Save Photo'}</button>
      {msg && <p className="text-sm font-semibold text-[#0D2B52]">{msg}</p>}
      <div className="grid sm:grid-cols-2 gap-4">
        {photos.map((p) => (
          <figure key={p.id} className="bg-white border rounded-2xl overflow-hidden">
            <img src={p.imageDataUrl} alt={p.caption || 'Tournament photo'} className="w-full h-48 object-cover" />
            <figcaption className="px-4 py-3 space-y-2">
              <p className="text-xs text-slate-500">{p.caption} · {p.published && p.consentConfirmed ? 'LIVE public' : 'Not public'}</p>
              <div className="flex gap-2">
                <button className="px-3 py-2 bg-[#D4A017] text-[#0D2B52] text-xs font-extrabold rounded-lg" onClick={async () => { try { await setEventPhotoPublished(p.id, !(p.published), p.consentConfirmed || consent); reload(); } catch (e) { setMsg(isPermissionDenied(e) ? EVENT_PHOTO_RULES_PENDING : e instanceof Error ? e.message : 'Fail'); } }}>{p.published ? 'Unpublish' : 'Publish'}</button>
                <button className="px-3 py-2 bg-red-600 text-white text-xs font-extrabold rounded-lg" onClick={async () => { if (confirm('Photo delete karein?')) { await deleteEventPhoto(p.id); reload(); } }}>Delete</button>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
};
