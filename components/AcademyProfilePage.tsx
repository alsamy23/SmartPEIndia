import React, { useEffect, useState } from 'react';
import { CalendarClock, Loader2, MapPin, MessageCircle, ShieldCheck, Trophy, User } from 'lucide-react';
import { fetchAcademyProfile, type AcademyProfileFetch } from '../services/academyProfileService.ts';
import {
  academyEnquiryWhatsAppUrl, academySeoDescription, academySeoTitle,
  type AcademyProfileDraft,
} from '../utils/academyProfile.ts';
import Logo from './Logo.tsx';

/**
 * Public academy profile: /academy/<slug>
 * No login. Admission enquiry goes to the coach's own WhatsApp.
 * No child/player data is ever shown here.
 * Indexable only when published — robots meta starts noindex in the
 * shell/SEOHead and is flipped here only after a published fetch.
 */

type CardProfile = Pick<AcademyProfileDraft,
  'academyName' | 'sport' | 'area' | 'city' | 'coachName' | 'about'
  | 'whatsappNumber' | 'logoUrl' | 'primaryColor' | 'accentColor' | 'batches'>;

export const AcademyProfileCard: React.FC<{ profile: CardProfile; preview?: boolean }> = ({ profile, preview }) => {
  const enquiryUrl = academyEnquiryWhatsAppUrl(profile);
  const initials = profile.academyName.trim().split(/\s+/).slice(0, 2)
    .map((w) => w[0]?.toUpperCase()).join('') || 'A';
  return (
    <div className="space-y-5">
      <section className="text-white rounded-[2rem] p-6 sm:p-8 space-y-3"
        style={{ backgroundColor: profile.primaryColor }}>
        <div className="flex items-center gap-4">
          {profile.logoUrl ? (
            <img src={profile.logoUrl} alt={`${profile.academyName} logo`}
              className="w-16 h-16 rounded-2xl object-contain bg-white p-1 shrink-0" />
          ) : (
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center font-black text-2xl shrink-0"
              style={{ backgroundColor: profile.accentColor, color: profile.primaryColor }}>
              {initials}
            </div>
          )}
          <div className="min-w-0">
            <div className="text-[10px] font-black uppercase tracking-widest" style={{ color: profile.accentColor }}>
              {profile.sport} Academy{preview ? ' · Preview' : ''}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">{profile.academyName}</h1>
            <p className="text-sm font-semibold text-slate-200 flex items-center gap-1.5 flex-wrap">
              <MapPin size={15} /> {[profile.area, profile.city].filter(Boolean).join(', ')}
              <span aria-hidden="true">·</span>
              <User size={15} /> Coach {profile.coachName}
            </p>
          </div>
        </div>
        {profile.about && (
          <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">{profile.about}</p>
        )}
        {enquiryUrl && (
          <a href={enquiryUrl} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 min-h-[52px] px-6 rounded-xl bg-[#25D366] text-[#06351b] font-black text-base">
            <MessageCircle size={20} /> Admission Enquiry on WhatsApp
          </a>
        )}
        <p className="text-xs text-slate-300">
          The enquiry will go directly to the coach's WhatsApp. SmartPE does not store your number.
        </p>
      </section>

      <section className="bg-white border-2 border-slate-900 rounded-[2rem] p-5 sm:p-6 space-y-3">
        <h2 className="font-black uppercase tracking-tight flex items-center gap-2">
          <CalendarClock size={18} /> Batches &amp; Timings
        </h2>
        {profile.batches.length === 0 ? (
          <p className="text-sm font-semibold text-slate-600">
            Please ask the coach on WhatsApp for batch timings.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {profile.batches.map((b, i) => (
              <li key={`${b.name}-${i}`} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-black text-sm flex items-center gap-1.5">
                    <Trophy size={15} style={{ color: profile.accentColor }} /> {b.name}
                  </div>
                  {b.ageGroup && <div className="text-xs font-bold text-slate-500">{b.ageGroup}</div>}
                </div>
                {b.timing && <div className="text-sm font-extrabold" style={{ color: profile.primaryColor }}>{b.timing}</div>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

const setMeta = (selector: string, attr: string, value: string) => {
  document.querySelectorAll(selector).forEach((el) => el.setAttribute(attr, value));
};

export const AcademyProfilePage: React.FC<{ slug: string }> = ({ slug }) => {
  const [result, setResult] = useState<AcademyProfileFetch | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchAcademyProfile(slug)
      .then((r) => { if (alive) setResult(r); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [slug]);

  // Per-academy title/meta; indexable only when published.
  useEffect(() => {
    if (!result) return;
    if (result.state === 'published' && result.profile) {
      const p = result.profile;
      document.title = academySeoTitle(p);
      setMeta('meta[name="description"]', 'content', academySeoDescription(p));
      setMeta('meta[property="og:title"]', 'content', academySeoTitle(p));
      setMeta('meta[property="og:description"]', 'content', academySeoDescription(p));
      setMeta('meta[name="robots"]', 'content', 'index, follow');
      setMeta('meta[name="googlebot"]', 'content', 'index, follow');
    } else {
      document.title = 'Academy Profile | SmartPE India';
      setMeta('meta[name="robots"]', 'content', 'noindex, nofollow');
      setMeta('meta[name="googlebot"]', 'content', 'noindex, nofollow');
    }
  }, [result]);

  const shell = (children: React.ReactNode) => (
    <div className="min-h-[100dvh] bg-[#F5F7FA] font-sans px-4 py-8">
      <div className="max-w-2xl mx-auto space-y-5">
        <header className="flex items-center gap-3">
          <Logo showText={false} showTagline={false} size="lg" />
          <div>
            <div className="font-black text-[#0D2B52] text-lg leading-tight">SmartPE India</div>
            <div className="text-xs font-bold text-[#D4A017]">Plan Smarter. Teach Better.</div>
          </div>
        </header>
        {children}
        <footer className="text-center text-xs font-semibold text-slate-500 pt-2">
          Powered by SmartPE India · Small academy, big progress report.
        </footer>
      </div>
    </div>
  );

  if (!result && !failed) {
    return shell(
      <div className="bg-white border-2 border-slate-900 rounded-[2rem] p-10 text-center">
        <Loader2 className="animate-spin mx-auto text-[#0D2B52]" size={36} />
        <p className="mt-3 text-sm font-bold text-slate-600">Loading academy profile…</p>
      </div>,
    );
  }

  if (failed || !result || result.state !== 'published' || !result.profile) {
    const message = failed
      ? 'The profile could not load right now. Please check your internet and try again.'
      : result?.state === 'missing'
        ? 'There is no academy profile at this link. Please check the link again, or ask the coach for the correct link.'
        : 'This academy profile is not live yet. The coach has not published the profile, or has unpublished it.';
    return shell(
      <div className="bg-white border-2 border-slate-900 rounded-[2rem] p-8 text-center space-y-3">
        <ShieldCheck className="mx-auto text-[#0D2B52]" size={40} />
        <h1 className="text-xl font-black uppercase tracking-tight">Profile Not Live</h1>
        <p className="text-sm font-semibold text-slate-600 leading-relaxed">{message}</p>
        <a href="/coaching-academy" className="inline-block font-extrabold text-[#0D2B52] underline">
          Create a free profile for your academy →
        </a>
      </div>,
    );
  }

  return shell(<AcademyProfileCard profile={result.profile} />);
};
