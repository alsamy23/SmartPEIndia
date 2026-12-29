import assert from 'node:assert/strict';
import {
  academyEnquiryWhatsAppUrl, academyProfilePath, academyProfileUrl,
  academySeoDescription, academySeoTitle, academyShareWhatsAppUrl,
  academySlugError, batchLines, buildAcademyProfileSnapshot,
  emptyAcademyProfileDraft, isValidAcademySlug, normalizeWhatsAppNumber,
  parseBatchLines, slugifyAcademyName, validateAcademyProfileDraft,
  type AcademyProfileDraft,
} from '../utils/academyProfile.ts';
import { isSpaOnlyPath } from '../utils/appRoutes.ts';

let passed = 0;
const check = (name: string, fn: () => void) => { fn(); passed++; console.log('ok', name); };

const draft: AcademyProfileDraft = {
  ...emptyAcademyProfileDraft(),
  slug: 'star-football-pune',
  academyName: 'Star Football Academy',
  sport: 'Football',
  area: 'Baner',
  city: 'Pune',
  coachName: 'Coach Ravi',
  about: 'Chhoti academy, badi progress report.',
  whatsappNumber: '98765 43210',
  batches: [
    { name: 'Morning Batch', timing: 'Mon-Fri 6-7 AM', ageGroup: 'U-12' },
    { name: 'Evening Batch', timing: 'Mon-Fri 5-6 PM', ageGroup: 'U-16' },
  ],
  published: true,
};

check('slugify: name to lowercase hyphen slug', () => {
  assert.equal(slugifyAcademyName('Star Football Academy, Pune!'), 'star-football-academy-pune');
  assert.equal(slugifyAcademyName('  Élite  Cricket--Club '), 'elite-cricket-club');
  assert.equal(slugifyAcademyName(''), '');
  assert.ok(slugifyAcademyName('a'.repeat(80)).length <= 48);
});

check('slug validation: valid, reserved, uppercase, bad chars, length', () => {
  assert.ok(isValidAcademySlug('star-football-pune'));
  assert.ok(isValidAcademySlug('abc123'));
  assert.ok(!isValidAcademySlug('ab'));
  assert.ok(!isValidAcademySlug('Star-Football'));
  assert.ok(!isValidAcademySlug('-star-'));
  assert.ok(!isValidAcademySlug('star--football'));
  assert.ok(!isValidAcademySlug('star_football'));
  assert.ok(!isValidAcademySlug('login'));
  assert.ok(!isValidAcademySlug('academy'));
  assert.ok(!isValidAcademySlug(null));
  assert.equal(academySlugError('star-football-pune'), null);
  assert.ok(academySlugError('')?.includes('slug'));
  assert.ok(academySlugError('Star')?.includes('lowercase'));
  assert.ok(academySlugError('pricing')?.includes('reserved'));
  assert.equal(academyProfilePath('star-football-pune'), '/academy/star-football-pune');
  assert.equal(
    academyProfileUrl('star-football-pune', 'https://smartpeindia.app/'),
    'https://smartpeindia.app/academy/star-football-pune',
  );
});

check('whatsapp normalize: Indian 10-digit, +91, leading 0, invalid', () => {
  assert.equal(normalizeWhatsAppNumber('98765 43210'), '919876543210');
  assert.equal(normalizeWhatsAppNumber('+91 98765-43210'), '919876543210');
  assert.equal(normalizeWhatsAppNumber('09876543210'), '919876543210');
  assert.equal(normalizeWhatsAppNumber('0091 9876543210'), '919876543210');
  assert.equal(normalizeWhatsAppNumber('12345'), '');
  assert.equal(normalizeWhatsAppNumber(''), '');
  assert.equal(normalizeWhatsAppNumber('abcdefghij'), '');
});

check('draft validation: good draft passes, missing fields Hinglish errors', () => {
  assert.deepEqual(validateAcademyProfileDraft(draft), []);
  const bad = validateAcademyProfileDraft({
    ...emptyAcademyProfileDraft(), slug: 'Bad Slug', logoUrl: 'http://x.test/logo.png',
  });
  assert.ok(bad.length >= 5);
  assert.ok(bad.some((e) => e.includes('WhatsApp')));
  assert.ok(bad.some((e) => e.includes('https')));
});

check('batch lines parse/round-trip, cap 12, empty dropped', () => {
  const parsed = parseBatchLines('Morning Batch | Mon-Fri 6-7 AM | U-12\n\nEvening | 5-6 PM\n  \nSolo');
  assert.equal(parsed.length, 3);
  assert.deepEqual(parsed[0], { name: 'Morning Batch', timing: 'Mon-Fri 6-7 AM', ageGroup: 'U-12' });
  assert.deepEqual(parsed[2], { name: 'Solo', timing: '', ageGroup: '' });
  assert.equal(batchLines(parsed).split('\n')[0], 'Morning Batch | Mon-Fri 6-7 AM | U-12');
  const many = parseBatchLines(Array.from({ length: 20 }, (_, i) => `Batch ${i}`).join('\n'));
  assert.equal(many.length, 12);
});

check('snapshot: minimal exact fields, no child/player data, normalized', () => {
  const snap = buildAcademyProfileSnapshot({
    draft: { ...draft, logoUrl: 'javascript:alert(1)', primaryColor: 'red' },
    ownerUid: 'coach1', schoolId: 'personal_coach1',
    now: new Date('2026-12-29T00:00:00Z'),
  });
  assert.equal(snap.whatsappNumber, '919876543210');
  assert.equal(snap.logoUrl, '');
  assert.equal(snap.primaryColor, '#0D2B52');
  assert.equal(snap.accentColor, '#D4A017');
  assert.equal(snap.published, true);
  assert.deepEqual(Object.keys(snap).sort(), [
    'about', 'academyName', 'accentColor', 'area', 'batches', 'city',
    'coachName', 'createdAt', 'logoUrl', 'ownerUid', 'primaryColor',
    'published', 'schoolId', 'slug', 'sport', 'updatedAt', 'version',
    'whatsappNumber',
  ]);
  assert.ok(!/player|student|child|attendance|rating|fee|parent/i.test(JSON.stringify(snap)));
});

check('enquiry + share whatsapp urls, seo title/description', () => {
  const enquiry = academyEnquiryWhatsAppUrl(draft);
  assert.ok(enquiry.startsWith('https://wa.me/919876543210?text='));
  assert.ok(decodeURIComponent(enquiry).includes('Star Football Academy'));
  assert.ok(decodeURIComponent(enquiry).includes('admission'));
  assert.equal(academyEnquiryWhatsAppUrl({ ...draft, whatsappNumber: '123' }), '');
  const share = academyShareWhatsAppUrl({ ...draft, url: 'https://smartpeindia.app/academy/star-football-pune' });
  assert.ok(share.startsWith('https://wa.me/?text='));
  assert.ok(!/wa\.me\/\d/.test(share));
  assert.equal(academySeoTitle(draft), 'Star Football Academy | Football Academy in Pune | SmartPE India');
  assert.ok(academySeoDescription(draft).includes('Baner, Pune'));
  assert.ok(academySeoDescription(draft).includes('Coach Ravi'));
});

check('route: /academy/<slug> SPA-only, bare /academy and unknown 404', () => {
  assert.ok(isSpaOnlyPath('/academy/star-football-pune'));
  assert.ok(isSpaOnlyPath('/academy/star-football-pune/'));
  assert.ok(!isSpaOnlyPath('/academy'));
  assert.ok(!isSpaOnlyPath('/academy/Star_Football'));
  assert.ok(!isSpaOnlyPath('/some-unknown-page'));
});

console.log(`${passed}/8 academy-profile tests passed`);
