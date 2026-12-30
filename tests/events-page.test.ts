import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EVENTS_HUB, TOURNAMENT_EVENT } from '../utils/eventsData.ts';
import { getSsrRouteMetadata, renderSsrPageHtml } from '../api/ssrPages.ts';

assert.equal(EVENTS_HUB.path, '/events');
assert.equal(TOURNAMENT_EVENT.path, '/events/inter-school-football-tournament-2026');
assert.equal(TOURNAMENT_EVENT.dateIso, '2026-12-13');
assert.ok(TOURNAMENT_EVENT.venue.includes('Chennai'));
assert.ok(TOURNAMENT_EVENT.photos.length >= 4);
for (const photo of [TOURNAMENT_EVENT.heroPhoto, TOURNAMENT_EVENT.posterPhoto, ...TOURNAMENT_EVENT.photos]) {
  assert.ok(photo.src.startsWith('/events/') && photo.src.endsWith('.webp'), photo.src);
  assert.ok(photo.alt.length > 20);
  assert.ok(!/\d{10}/.test(photo.alt + photo.caption), 'no phone numbers in captions');
}
assert.ok(getSsrRouteMetadata('/events')?.isEventsHub);
assert.ok(getSsrRouteMetadata('/events/inter-school-football-tournament-2026')?.isEventDetail);

const template = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf-8');
const detail = renderSsrPageHtml(template, '/events/inter-school-football-tournament-2026');
assert.ok(detail.includes('Inter-School Football Tournament'));
assert.ok(detail.includes('SportsEvent'));
assert.ok(detail.includes('/events/certificates-banner.webp'));
assert.ok(detail.includes('/contact'));
assert.ok(detail.includes('/school-tournament-fixture-generator'));
assert.ok(!detail.includes('95000'), 'poster phone must not be published');
const hub = renderSsrPageHtml(template, '/events');
assert.ok(hub.includes('Events &amp; Tournaments by SmartPE India') || hub.includes('Events & Tournaments'));
console.log('events-page tests passed');
