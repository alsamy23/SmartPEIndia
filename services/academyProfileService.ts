import {
  deleteDoc, doc, getDoc, setDoc, Timestamp, updateDoc,
} from 'firebase/firestore';
import { auth, db } from './firebase.ts';
import {
  buildAcademyProfileSnapshot, cleanBatches, emptyAcademyProfileDraft,
  isValidAcademySlug, validateAcademyProfileDraft,
  type AcademyProfileDraft, type AcademyProfileSnapshot,
} from '../utils/academyProfile.ts';

/**
 * Public Academy Profile — Firestore access.
 *
 * - `academyProfiles/{slug}`: minimal public snapshot. Public `get` only
 *   while `published == true`; `list` denied in rules (no enumeration).
 * - Writes: owner only (`ownerUid == auth.uid`, schoolId personal_<uid>).
 * - Draft is kept in localStorage so the coach can preview before
 *   publishing, and before Firebase rules are deployed.
 *
 * If rules for this collection are not deployed yet, publish fails with
 * permission-denied and callers must show the honest "rules activation
 * pending" state — never fake a live profile.
 */

const LOCAL_DRAFT_KEY = 'smartpe_academy_public_profile_draft_v1';

export const ACADEMY_PROFILE_RULES_PENDING_MESSAGE =
  'The public profile is not active yet: the profile will go live only after the updated Firestore rules (academyProfiles) are deployed in Firebase Console. Your draft is saved and you can see the preview — no fake link has been created.';

export const isPermissionDenied = (err: unknown): boolean =>
  Boolean(err && typeof err === 'object' && (err as { code?: string }).code === 'permission-denied');

export function loadAcademyProfileDraft(): AcademyProfileDraft {
  try {
    const raw = localStorage.getItem(LOCAL_DRAFT_KEY);
    if (raw) return { ...emptyAcademyProfileDraft(), ...JSON.parse(raw) };
  } catch { /* corrupted draft -> start clean */ }
  return emptyAcademyProfileDraft();
}

export function saveAcademyProfileDraft(draft: AcademyProfileDraft): void {
  try { localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(draft)); } catch { /* storage full/blocked */ }
}

const toIso = (value: unknown): string => {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value && typeof value === 'object' && 'toDate' in (value as Record<string, unknown>)) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return typeof value === 'string' ? value : '';
};

function snapshotFromData(slug: string, data: Record<string, unknown>): AcademyProfileSnapshot {
  const draft: AcademyProfileDraft = {
    slug,
    academyName: String(data.academyName || ''),
    sport: String(data.sport || ''),
    area: String(data.area || ''),
    city: String(data.city || ''),
    coachName: String(data.coachName || ''),
    about: String(data.about || ''),
    whatsappNumber: String(data.whatsappNumber || ''),
    logoUrl: String(data.logoUrl || ''),
    primaryColor: String(data.primaryColor || ''),
    accentColor: String(data.accentColor || ''),
    batches: cleanBatches(data.batches),
    published: data.published === true,
  };
  return buildAcademyProfileSnapshot({
    draft,
    ownerUid: String(data.ownerUid || ''),
    schoolId: String(data.schoolId || ''),
    createdAt: toIso(data.createdAt),
    now: data.updatedAt ? new Date(toIso(data.updatedAt)) : new Date(),
  });
}

export type SlugAvailability = 'available' | 'mine' | 'taken' | 'invalid' | 'rules-pending';

/**
 * Slug uniqueness check. A published profile is publicly readable; an
 * unpublished one is readable only by its owner, so permission-denied on
 * someone else's slug means "taken" (or rules not deployed yet — the
 * publish attempt distinguishes via its own honest error).
 */
export async function checkAcademySlug(slug: string): Promise<SlugAvailability> {
  if (!isValidAcademySlug(slug)) return 'invalid';
  try {
    const snap = await getDoc(doc(db, 'academyProfiles', slug));
    if (!snap.exists()) return 'available';
    const ownerUid = String(snap.data().ownerUid || '');
    return auth.currentUser && ownerUid === auth.currentUser.uid ? 'mine' : 'taken';
  } catch (err) {
    if (isPermissionDenied(err)) return auth.currentUser ? 'taken' : 'rules-pending';
    throw err;
  }
}

export interface PublishResult {
  snapshot: AcademyProfileSnapshot;
  previousSlugRemoved: boolean;
}

/**
 * Publish (or update/unpublish) the coach's profile. Throws with a
 * English message on validation / slug-taken / rules-pending.
 * Changing slug removes the old profile doc after the new one is live.
 */
export async function publishAcademyProfile(args: {
  draft: AcademyProfileDraft;
  previousSlug?: string;
}): Promise<PublishResult> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please log in first to publish the profile. Your draft is saved.');
  const errors = validateAcademyProfileDraft(args.draft);
  if (errors.length) throw new Error(errors[0]);

  const slug = args.draft.slug.trim().toLowerCase();
  const availability = await checkAcademySlug(slug).catch((err) => {
    if (isPermissionDenied(err)) throw new Error(ACADEMY_PROFILE_RULES_PENDING_MESSAGE);
    throw err;
  });
  if (availability === 'taken') {
    throw new Error(`smartpeindia.app/academy/${slug} already belongs to another academy. Choose another slug, for example ${slug}-${args.draft.city.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'india'}.`);
  }
  if (availability === 'invalid') throw new Error('The slug is not valid.');

  // Preserve createdAt when updating own profile.
  let createdAt: string | undefined;
  if (availability === 'mine') {
    const existing = await getDoc(doc(db, 'academyProfiles', slug)).catch(() => null);
    if (existing?.exists()) createdAt = toIso(existing.data().createdAt) || undefined;
  }

  const snapshot = buildAcademyProfileSnapshot({
    draft: { ...args.draft, slug },
    ownerUid: user.uid,
    schoolId: `personal_${user.uid}`,
    createdAt,
  });
  try {
    await setDoc(doc(db, 'academyProfiles', slug), {
      ...snapshot,
      createdAt: Timestamp.fromDate(new Date(snapshot.createdAt)),
      updatedAt: Timestamp.fromDate(new Date(snapshot.updatedAt)),
    });
  } catch (err) {
    if (isPermissionDenied(err)) throw new Error(ACADEMY_PROFILE_RULES_PENDING_MESSAGE);
    throw err;
  }

  let previousSlugRemoved = false;
  const prev = (args.previousSlug || '').trim().toLowerCase();
  if (prev && prev !== slug && isValidAcademySlug(prev)) {
    previousSlugRemoved = await deleteDoc(doc(db, 'academyProfiles', prev))
      .then(() => true).catch(() => false);
  }
  saveAcademyProfileDraft({ ...args.draft, slug });
  return { snapshot, previousSlugRemoved };
}

/** Unpublish without deleting content (coach can re-publish same slug). */
export async function unpublishAcademyProfile(slug: string): Promise<void> {
  if (!auth.currentUser) throw new Error('Login is needed.');
  try {
    await updateDoc(doc(db, 'academyProfiles', slug), {
      published: false, updatedAt: Timestamp.now(),
    });
  } catch (err) {
    if (isPermissionDenied(err)) throw new Error(ACADEMY_PROFILE_RULES_PENDING_MESSAGE);
    throw err;
  }
}

export type AcademyProfileFetchState = 'published' | 'unpublished' | 'missing' | 'unavailable';

export interface AcademyProfileFetch {
  state: AcademyProfileFetchState;
  profile: AcademyProfileSnapshot | null;
}

/**
 * Public read. Rules deny `get` for unpublished profiles (except owner),
 * so permission-denied = unpublished / rules pending — shown honestly as
 * "profile is not live yet", never as a fake academy.
 */
export async function fetchAcademyProfile(slug: string): Promise<AcademyProfileFetch> {
  if (!isValidAcademySlug(slug)) return { state: 'missing', profile: null };
  try {
    const snap = await getDoc(doc(db, 'academyProfiles', slug));
    if (!snap.exists()) return { state: 'missing', profile: null };
    const profile = snapshotFromData(slug, snap.data());
    return { state: profile.published ? 'published' : 'unpublished', profile };
  } catch (err) {
    if (isPermissionDenied(err)) return { state: 'unavailable', profile: null };
    throw err;
  }
}
