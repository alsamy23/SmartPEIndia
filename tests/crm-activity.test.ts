import assert from 'node:assert/strict';
import { sanitizeActivityEvent, aggregateActivity, normalizeActivityPath } from '../utils/crmActivity.ts';
// Allowlist + PII stripping
const e = sanitizeActivityEvent({ event:'lesson_plan_generated', path:'/cbse-pe-lesson-planner?x=1', topic:'Football passing', grade:'6', email:'a@b.com', studentName:'Kid', score: 9 });
assert.equal(e?.topic, 'Football passing'); assert.equal((e as any).email, undefined); assert.equal((e as any).score, undefined);
// Child/parent surfaces rejected
assert.equal(sanitizeActivityEvent({ event:'page_view', path:'/parent-report/secret-token' }), null);
assert.equal(normalizeActivityPath('/academy/some-school'), undefined);
assert.equal(sanitizeActivityEvent({ event:'unknown_event' }), null);
const q = sanitizeActivityEvent({ event:'search', query:'Khelo norms a@b.com 9876543210' });
assert.ok(!q?.query?.includes('@')); assert.ok(!q?.query?.includes('98765'));
const now = new Date('2027-01-01T10:00:00+05:30');
const events:any[] = [
 {event:'page_view',path:'/',visitorHash:'v1',isNewVisitor:true,createdAt:now.toISOString()},
 {event:'page_view',path:'/cbse-pe-lesson-planner',visitorHash:'v2',createdAt:now.toISOString()},
 {event:'lesson_plan_generated',tool:'planner',topic:'Football - Passing',grade:'6',visitorHash:'v1',createdAt:now.toISOString()},
 {event:'resource_downloaded',tool:'Lesson Plan',visitorHash:'v1',createdAt:now.toISOString()},
 {event:'search_no_results',query:'kabaddi rules',visitorHash:'v2',createdAt:now.toISOString()},
 {event:'login_success',visitorHash:'v1',createdAt:now.toISOString()},
 {event:'pilot_enquiry',visitorHash:'v2',createdAt:now.toISOString()},
];
const a = aggregateActivity(events, [{uid:'u1',lastLoginAt:now.toISOString()},{uid:'u2'}], now);
assert.equal(a.visitorsToday,2); assert.equal(a.newVisitorsToday,1); assert.equal(a.returningVisitorsToday,1);
assert.equal(a.lessonPlans30d,1); assert.equal(a.downloads30d,1);
assert.equal(a.failedSearches[0].label,'kabaddi rules');
assert.equal(a.funnel30d.logins,1); assert.equal(a.funnel30d.pilotEnquiries,1);
assert.equal(a.activeTeachers30d,1); assert.equal(a.inactiveTeachers30d,1);
assert.equal(a.daily14.length,14);
console.log('crm-activity tests passed');
