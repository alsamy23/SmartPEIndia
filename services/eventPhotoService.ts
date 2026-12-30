import { addDoc, collection, deleteDoc, doc, getDocs, query, serverTimestamp, Timestamp, updateDoc, where } from 'firebase/firestore';
import { db } from './firebase.ts';
import { MAX_EVENT_PHOTOS, isPublicEventPhoto, type EventPhotoRecord } from '../utils/eventPhotos.ts';

const COL = 'eventPhotos';
const toIso = (v: unknown): string => v instanceof Timestamp ? v.toDate().toISOString() : typeof v === 'string' ? v : '';
const mapDoc = (id: string, d: Record<string, unknown>): EventPhotoRecord => ({
  id, eventSlug: String(d.eventSlug || ''), caption: String(d.caption || ''),
  imageDataUrl: String(d.imageDataUrl || ''), published: d.published === true,
  consentConfirmed: d.consentConfirmed === true, createdAt: toIso(d.createdAt),
});
export const isPermissionDenied = (e: unknown): boolean =>
  Boolean(e && typeof e === 'object' && (e as {code?: string}).code === 'permission-denied');
export const EVENT_PHOTO_RULES_PENDING =
  'Photo upload abhi activate nahi hua: updated Firestore rules (eventPhotos) publish karne ke baad hi photo save/publish hoga. Koi fake photo live nahi dikhaya gaya.';

export async function listPublishedEventPhotos(eventSlug: string): Promise<EventPhotoRecord[]> {
  const snap = await getDocs(query(collection(db, COL), where('eventSlug', '==', eventSlug), where('published', '==', true), where('consentConfirmed', '==', true)));
  return snap.docs.map((d) => mapDoc(d.id, d.data())).filter(isPublicEventPhoto).slice(0, MAX_EVENT_PHOTOS);
}
export async function listAllEventPhotosAdmin(eventSlug: string): Promise<EventPhotoRecord[]> {
  const snap = await getDocs(query(collection(db, COL), where('eventSlug', '==', eventSlug)));
  return snap.docs.map((d) => mapDoc(d.id, d.data()));
}
export async function addEventPhoto(input: {eventSlug: string; caption: string; imageDataUrl: string; published: boolean; consentConfirmed: boolean; uploadedByEmail: string}): Promise<string> {
  const existing = await listAllEventPhotosAdmin(input.eventSlug);
  if (existing.length >= MAX_EVENT_PHOTOS) throw new Error(`Maximum ${MAX_EVENT_PHOTOS} photos. Pehle purani photo delete karo.`);
  if (input.published && !input.consentConfirmed) throw new Error('Publish ke liye parent/school permission confirm karna zaroori hai.');
  const ref = await addDoc(collection(db, COL), { ...input, caption: input.caption.slice(0, 120), createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  return ref.id;
}
export async function setEventPhotoPublished(id: string, published: boolean, consentConfirmed: boolean): Promise<void> {
  if (published && !consentConfirmed) throw new Error('Publish ke liye permission confirm karo.');
  await updateDoc(doc(db, COL, id), { published, consentConfirmed, updatedAt: serverTimestamp() });
}
export async function deleteEventPhoto(id: string): Promise<void> { await deleteDoc(doc(db, COL, id)); }

/** Compress in browser to WebP <=200KB, max 1200px. */
export async function compressPhotoToWebp(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  for (const q of [0.82, 0.7, 0.58, 0.46, 0.36]) {
    const url = canvas.toDataURL('image/webp', q);
    if (url.length * 0.75 <= 200 * 1024) return url;
  }
  throw new Error('Photo bahut badi hai, chhoti photo try karo (max 200KB compressed).');
}
