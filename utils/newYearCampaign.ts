import crypto from "crypto";
export interface CampaignUser { uid:string; email?:string|null; displayName?:string|null; emailVerified?:boolean; disabled?:boolean }
export interface Recipient { uid:string; email:string; name:string }
const emailOk=(e:string)=>/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(e)&&e.length<=254;
export function selectRecipients(users:CampaignUser[],optOutEmails:Set<string>,optOutUids:Set<string>=new Set()){
 const seen=new Set<string>(); const recipients:Recipient[]=[]; const excluded={unverified:0,disabled:0,invalid:0,duplicate:0,optedOut:0};
 for(const u of users){ const email=(u.email||"").trim().toLowerCase();
  if(u.disabled){excluded.disabled++;continue} if(!u.emailVerified){excluded.unverified++;continue}
  if(!emailOk(email)){excluded.invalid++;continue} if(seen.has(email)){excluded.duplicate++;continue}
  seen.add(email); if(optOutEmails.has(email)||optOutUids.has(u.uid)){excluded.optedOut++;continue}
  recipients.push({uid:u.uid,email,name:(u.displayName||"").trim().slice(0,80)||"PE Teacher"}); }
 return {recipients,excluded};
}
export const optOutDocId=(email:string)=>crypto.createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
export function unsubscribeToken(uid:string,email:string,secret:string){return crypto.createHmac("sha256",secret).update(`${uid}.${email.trim().toLowerCase()}`).digest("base64url")}
export function verifyUnsubscribeToken(uid:string,email:string,token:string,secret:string){
 if(!uid||!emailOk(email.trim().toLowerCase())||!token||!secret)return false;
 const expected=Buffer.from(unsubscribeToken(uid,email,secret)); const got=Buffer.from(token);
 return expected.length===got.length&&crypto.timingSafeEqual(expected,got);
}
export function isNewYearSendWindow(now=new Date()){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",hour12:false}).formatToParts(now);
 const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 return p.year==="2027"&&p.month==="01"&&p.day==="01"&&Number(p.hour)>=8&&Number(p.hour)<20;
}
