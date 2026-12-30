/**
 * Public Academy Profile — pure logic (slug, validation, snapshot, links).
 *
 * Privacy by design:
 * - Public snapshot `academyProfiles/{slug}` carries only what a parent
 *   needs for admission enquiry: academy name, sport, area/city, batches
 *   and timings, coach name, about, coach WhatsApp number (entered by the
 *   coach for enquiries), logo URL and brand colours.
 * - NO child/player data ever: no player names, counts, attendance,
 *   ratings, fees or parent contacts.
 * - Enquiry is a wa.me deep link to the coach's own number; SmartPE
 *   stores no parent data.
 */

export const ACADEMY_PROFILE_MAX_BATCHES = 12;
export const ACADEMY_BRAND_NAVY = '#0D2B52';
export const ACADEMY_BRAND_GOLD = '#D4A017';

const RESERVED_SLUGS = new Set([
  'admin', 'api', 'app', 'academy', 'coaching-academy', 'dashboard',
  'login', 'logout', 'parent-report', 'pricing', 'privacy', 'terms',
  'resources', 'smartpe', 'smartpeindia', 'support', 'welcome',
]);

/** "Star Football Academy, Pune!" -> "star-football-academy-pune" */
export function slugifyAcademyName(name: string): string {
  return String(name || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 48)
    .replace(/-+$/g, '');
}

export function isValidAcademySlug(slug: unknown): slug is string {
  return typeof slug === 'string'
    && slug.length >= 3 && slug.length <= 48
    && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    && !RESERVED_SLUGS.has(slug);
}

export function academySlugError(slug: string): string | null {
  const s = String(slug || '').trim();
  if (!s) return 'A profile link name (slug) is needed, for example star-football-pune.';
  if (s !== s.toLowerCase()) return 'Keep the slug in lowercase letters only.';
  if (RESERVED_SLUGS.has(s)) return 'This name is reserved, choose another slug.';
  if (!isValidAcademySlug(s)) {
    return 'Slug must be 3–48 characters: only a-z, 0-9 and hyphens (-) in between.';
  }
  return null;
}

export function academyProfilePath(slug: string): string {
  return `/academy/${slug}`;
}

export function academyProfileUrl(slug: string, origin: string): string {
  return `${origin.replace(/\/+$/, '')}${academyProfilePath(slug)}`;
}

/**
 * Normalize a coach-entered WhatsApp number to wa.me digits.
 * 10-digit Indian mobile -> 91 prefix; keeps explicit country code.
 * Returns '' when not a plausible number.
 */
export function normalizeWhatsAppNumber(raw: string): string {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10 && /^[6-9]/.test(digits)) digits = `91${digits}`;
  if (digits.length < 11 || digits.length > 15) return '';
  return digits;
}

export interface AcademyProfileBatch {
  name: string;
  timing: string;
  ageGroup: string;
}

export interface AcademyProfileDraft {
  slug: string;
  academyName: string;
  sport: string;
  area: string;
  city: string;
  coachName: string;
  about: string;
  whatsappNumber: string;
  logoUrl: string;
  primaryColor: string;
  accentColor: string;
  batches: AcademyProfileBatch[];
  published: boolean;
}

export interface AcademyProfileSnapshot extends AcademyProfileDraft {
  version: 1;
  ownerUid: string;
  schoolId: string;
  createdAt: string; // ISO; service stores Firestore Timestamp
  updatedAt: string;
}

export const emptyAcademyProfileDraft = (): AcademyProfileDraft => ({
  slug: '', academyName: '', sport: '', area: '', city: '', coachName: '',
  about: '', whatsappNumber: '', logoUrl: '',
  primaryColor: ACADEMY_BRAND_NAVY, accentColor: ACADEMY_BRAND_GOLD,
  batches: [], published: false,
});

const clean = (value: unknown, max: number): string =>
  String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

const cleanMultiline = (value: unknown, max: number): string =>
  String(value ?? '').replace(/\r/g, '').trim().slice(0, max);

const HEX = /^#[0-9a-fA-F]{6}$/;
export const cleanHexColor = (value: unknown, fallback: string): string =>
  typeof value === 'string' && HEX.test(value.trim()) ? value.trim().toUpperCase() : fallback;

/** Only https logo URLs are published (no data: blobs in the public doc). */
export function cleanLogoUrl(value: unknown): string {
  const url = clean(value, 500);
  return /^https:\/\/[^\s]+$/i.test(url) ? url : '';
}

export function cleanBatches(batches: unknown): AcademyProfileBatch[] {
  if (!Array.isArray(batches)) return [];
  return batches
    .slice(0, ACADEMY_PROFILE_MAX_BATCHES)
    .map((b) => {
      const row = (b && typeof b === 'object' ? b : {}) as Record<string, unknown>;
      return {
        name: clean(row.name, 60),
        timing: clean(row.timing, 80),
        ageGroup: clean(row.ageGroup, 40),
      };
    })
    .filter((b) => b.name.length > 0);
}

/** Parse coach-typed batch lines: "Morning Batch | Mon-Fri 6-7 AM | U-12" */
export function parseBatchLines(text: string): AcademyProfileBatch[] {
  return cleanBatches(String(text || '').split('\n').map((line) => {
    const [name = '', timing = '', ageGroup = ''] = line.split('|').map((p) => p.trim());
    return { name, timing, ageGroup };
  }));
}

export function batchLines(batches: AcademyProfileBatch[]): string {
  return cleanBatches(batches)
    .map((b) => [b.name, b.timing, b.ageGroup].filter(Boolean).join(' | '))
    .join('\n');
}

/** Validation errors in simple English; empty array = ready to publish. */
export function validateAcademyProfileDraft(draft: AcademyProfileDraft): string[] {
  const errors: string[] = [];
  const slugErr = academySlugError(draft.slug);
  if (slugErr) errors.push(slugErr);
  if (clean(draft.academyName, 80).length < 3) errors.push('Write the academy name (at least 3 letters).');
  if (!clean(draft.sport, 60)) errors.push('Choose/write the sport, for example Football.');
  if (!clean(draft.city, 60)) errors.push('Write the city, so parents understand the area.');
  if (!clean(draft.coachName, 80)) errors.push('Write the coach name.');
  if (!normalizeWhatsAppNumber(draft.whatsappNumber)) {
    errors.push('Write a correct WhatsApp number (10-digit mobile); admission enquiries will come to this number.');
  }
  if (draft.logoUrl && !cleanLogoUrl(draft.logoUrl)) {
    errors.push('The logo URL must start with https://, or leave it empty.');
  }
  return errors;
}

/** Build the minimal public snapshot. Exact field list is test-asserted. */
export function buildAcademyProfileSnapshot(args: {
  draft: AcademyProfileDraft;
  ownerUid: string;
  schoolId: string;
  createdAt?: string;
  now?: Date;
}): AcademyProfileSnapshot {
  const now = (args.now ?? new Date()).toISOString();
  const d = args.draft;
  return {
    version: 1,
    slug: clean(d.slug, 48).toLowerCase(),
    academyName: clean(d.academyName, 80),
    sport: clean(d.sport, 60),
    area: clean(d.area, 80),
    city: clean(d.city, 60),
    coachName: clean(d.coachName, 80),
    about: cleanMultiline(d.about, 600),
    whatsappNumber: normalizeWhatsAppNumber(d.whatsappNumber),
    logoUrl: cleanLogoUrl(d.logoUrl),
    primaryColor: cleanHexColor(d.primaryColor, ACADEMY_BRAND_NAVY),
    accentColor: cleanHexColor(d.accentColor, ACADEMY_BRAND_GOLD),
    batches: cleanBatches(d.batches),
    published: d.published === true,
    ownerUid: clean(args.ownerUid, 160),
    schoolId: clean(args.schoolId, 160),
    createdAt: args.createdAt || now,
    updatedAt: now,
  };
}

/** Admission enquiry deep link to the coach's own WhatsApp. */
export function academyEnquiryWhatsAppUrl(profile: {
  academyName: string; sport: string; city: string; whatsappNumber: string;
}): string {
  const number = normalizeWhatsAppNumber(profile.whatsappNumber);
  if (!number) return '';
  const text = `Hello Coach, I want admission information for ${profile.academyName} (${profile.sport}, ${profile.city}). Please share the batch timings and fees.`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

/** Coach shares own profile link (no number stored, coach picks the chat). */
export function academyShareWhatsAppUrl(profile: {
  academyName: string; sport: string; city: string; url: string;
}): string {
  const text = `${profile.academyName} — ${profile.sport} academy, ${profile.city}. See the profile for batch timings and admission enquiry: ${profile.url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function academySeoTitle(profile: { academyName: string; sport: string; city: string }): string {
  return `${profile.academyName} | ${profile.sport} Academy in ${profile.city} | SmartPE India`;
}

export function academySeoDescription(profile: {
  academyName: string; sport: string; area: string; city: string; coachName: string;
}): string {
  const place = [profile.area, profile.city].filter(Boolean).join(', ');
  return `${profile.academyName} — ${profile.sport} coaching${place ? ` in ${place}` : ''} by Coach ${profile.coachName}. See batch timings and send an admission enquiry on WhatsApp. Powered by SmartPE India.`;
}
