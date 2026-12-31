import assert from "node:assert";
import { selectRecipients, unsubscribeToken, verifyUnsubscribeToken, isNewYearSendWindow } from "../utils/newYearCampaign.ts";
import { buildNewYear2027Email } from "../api/email.ts";
const r=selectRecipients([
 {uid:"1",email:"A@x.com",displayName:"A",emailVerified:true},
 {uid:"2",email:"a@x.com",emailVerified:true},
 {uid:"3",email:"b@x.com",emailVerified:false},
 {uid:"4",email:"c@x.com",emailVerified:true,disabled:true},
 {uid:"5",email:"d@x.com",emailVerified:true},
 {uid:"6",email:"bad",emailVerified:true},
],new Set(["d@x.com"]));
assert.equal(r.recipients.length,1); assert.equal(r.excluded.duplicate,1); assert.equal(r.excluded.optedOut,1);
const t=unsubscribeToken("1","a@x.com","secret"); assert.ok(verifyUnsubscribeToken("1","a@x.com",t,"secret")); assert.ok(!verifyUnsubscribeToken("1","a@x.com",t+"x","secret"));
assert.ok(isNewYearSendWindow(new Date("2027-01-01T02:30:00Z"))); assert.ok(!isNewYearSendWindow(new Date("2026-12-31T15:30:00Z")));
const m=buildNewYear2027Email("Teacher <x>","https://smartpeindia.app/api/email/unsubscribe?x=1");
assert.ok(m.html.includes("https://smartpeindia.app/logo.png")); assert.ok(m.html.includes("Plan Smarter. Teach Better.")); assert.ok(!m.html.includes("Teacher <x>")); assert.ok(m.text.includes("Unsubscribe:"));
console.log("new-year-campaign tests pass");
