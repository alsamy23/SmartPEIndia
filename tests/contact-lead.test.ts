import assert from 'node:assert';
import { normalizeLeadTopic, validateLead } from '../utils/contactLead.ts';
import { buildRobotsTxt, buildSitemapXml } from '../utils/sitemap.ts';

// Pilot lead validates and normalizes
const ok = validateLead({ name: '  A Teacher ', email: 'Teacher@School.edu.in', schoolName: 'ABC School', topic: 'pilot', message: 'We want the free pilot.' });
assert.ok(ok.ok);
if (ok.ok) {
  assert.equal(ok.payload.topic, 'pilot');
  assert.equal(ok.payload.email, 'teacher@school.edu.in');
  assert.equal(ok.payload.status, 'new');
  assert.deepEqual(Object.keys(ok.payload).sort(), ['email','message','name','schoolName','source','status','topic','version']);
}
// Invalid email / short message rejected (form shows honest error, nothing saved)
assert.equal(validateLead({ name: 'A Teacher', email: 'not-an-email', topic: 'pilot', message: 'hello there' }).ok, false);
assert.equal(validateLead({ name: 'A Teacher', email: 'a@b.co', topic: 'pilot', message: 'hi' }).ok, false);
assert.equal(normalizeLeadTopic('Free School Pilot'), 'pilot');
assert.equal(normalizeLeadTopic('whatever'), 'support');
// Caps enforced for Firestore rules sizes
const long = validateLead({ name: 'x'.repeat(200), email: 'a@b.co', topic: 'support', message: 'y'.repeat(3000) });
assert.ok(long.ok && long.payload.name.length <= 100 && long.payload.message.length <= 1500);

// Sitemap: build-date lastmod, public in, private out, no duplicates
const xml = buildSitemapXml(['/', '/contact', '/events', '/resources', '/login', '/logs', '/parent-report/abc', '/academy/xyz', '/contact'], '2026-12-30');
assert.ok(xml.includes('<loc>https://smartpeindia.app/</loc>'));
assert.ok(xml.includes('<loc>https://smartpeindia.app/events</loc>'));
assert.ok(!xml.includes('/login') && !xml.includes('/parent-report') && !xml.includes('/academy/'));
assert.equal((xml.match(/<lastmod>2026-12-30<\/lastmod>/g) || []).length, 4);
assert.equal((xml.match(/smartpeindia\.app\/contact</g) || []).length, 1);
const robots = buildRobotsTxt();
assert.ok(robots.includes('Disallow: /parent-report/') && robots.includes('Sitemap: https://smartpeindia.app/sitemap.xml'));
console.log('contact-lead + sitemap tests pass');
