import React from 'react';
import { ArrowRight, CalendarDays, MapPin, Trophy, Users } from 'lucide-react';
import { TOURNAMENT_EVENT } from '../utils/eventsData.ts';

interface EventsPageProps {
  detail?: boolean;
  onNavigate: (tabId: any) => void;
}

export const EventsPage: React.FC<EventsPageProps> = ({ detail = false, onNavigate }) => {
  const go = (e: React.MouseEvent, tab: string) => {
    if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) {
      e.preventDefault();
      onNavigate(tab);
    }
  };
  const ev = TOURNAMENT_EVENT;

  return (
    <div className="space-y-6">
      <header className="bg-[#0D2B52] text-white border-2 border-[#D4A017] rounded-2xl p-6 sm:p-8">
        <p className="text-[#D4A017] text-xs font-extrabold uppercase tracking-wider">SmartPE India · Events &amp; Tournaments</p>
        <h1 className="text-2xl sm:text-4xl font-black font-display mt-2">
          {detail ? ev.shortTitle : 'Events & Tournaments by SmartPE India'}
        </h1>
        <p className="text-slate-200 mt-3 max-w-3xl leading-relaxed">
          {detail
            ? ev.description
            : 'Real tournaments, real teams, real trophies. SmartPE India conducts school and academy events in Chennai — and gives coaches free tools to run fixtures, attendance and progress reports.'}
        </p>
        <div className="flex flex-wrap gap-3 mt-5">
          {!detail && (
            <a href={ev.path} onClick={(e) => go(e, 'events/inter-school-football-tournament-2026')} className="min-h-[44px] px-5 py-3 bg-[#D4A017] text-[#0D2B52] font-extrabold text-sm rounded-xl inline-flex items-center gap-2">
              See First Edition <ArrowRight size={16} />
            </a>
          )}
          <a href="/contact" onClick={(e) => go(e, 'contact')} className="min-h-[44px] px-5 py-3 bg-white text-[#0D2B52] font-extrabold text-sm rounded-xl inline-flex items-center">
            Register Interest for Next Tournament
          </a>
          <a href="/school-tournament-fixture-generator" onClick={(e) => go(e, 'school-tournament-fixture-generator')} className="min-h-[44px] px-5 py-3 border border-white/60 text-white font-extrabold text-sm rounded-xl inline-flex items-center">
            Free Fixture Generator
          </a>
        </div>
      </header>

      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <img src={ev.heroPhoto.src} alt={ev.heroPhoto.alt} className="w-full max-h-[560px] object-cover" loading="eager" />
        <p className="text-xs text-slate-500 px-5 py-3">{ev.heroPhoto.caption}</p>
      </section>

      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Tournament details">
        {[
          { icon: CalendarDays, label: 'Date', value: ev.dateLabel },
          { icon: MapPin, label: 'Venue', value: ev.venue },
          { icon: Users, label: 'Categories', value: `${ev.categories} · ${ev.format}` },
          { icon: Trophy, label: 'Participants', value: ev.participants },
        ].map((item) => (
          <article key={item.label} className="bg-white border border-slate-200 rounded-2xl p-5">
            <item.icon className="text-[#D4A017]" size={22} />
            <h2 className="text-xs font-extrabold uppercase tracking-wide text-slate-500 mt-2">{item.label}</h2>
            <p className="font-bold text-[#0D2B52] mt-1">{item.value}</p>
          </article>
        ))}
      </section>

      <section className="grid lg:grid-cols-3 gap-6">
        <article className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="text-xl font-black text-[#0D2B52] font-display">More than a tournament, it&apos;s an experience</h2>
          <p className="text-slate-700 mt-3 leading-relaxed">
            The first edition brought school and club teams from Chennai together in two age categories — Under-8 and
            Under-10 — in a 5-a-side format. Entry fee on the first-edition poster was {ev.entryFee}. Every child
            went home with recognition: medals, trophies and participation certificates.
          </p>
          <ul className="grid sm:grid-cols-2 gap-2 mt-4">
            {ev.highlights.map((h) => (
              <li key={h} className="bg-[#F5F7FA] border border-slate-200 rounded-xl px-4 py-3 font-semibold text-[#0D2B52] text-sm">{h}</li>
            ))}
          </ul>
          <p className="text-sm text-slate-600 mt-4">
            Planning your own school or academy tournament? Use the free{' '}
            <a className="font-bold text-[#0D2B52] underline" href="/school-tournament-fixture-generator" onClick={(e) => go(e, 'school-tournament-fixture-generator')}>tournament fixture generator</a>{' '}
            for knockout and round-robin fixtures, or read free guides in{' '}
            <a className="font-bold text-[#0D2B52] underline" href="/resources" onClick={(e) => go(e, 'resources')}>Resources</a>.
          </p>
        </article>
        <figure className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <img src={ev.posterPhoto.src} alt={ev.posterPhoto.alt} className="w-full h-full object-cover" loading="lazy" />
          <figcaption className="text-xs text-slate-500 px-4 py-3">{ev.posterPhoto.caption}</figcaption>
        </figure>
      </section>

      <section aria-label="Tournament photo gallery">
        <h2 className="text-xl font-black text-[#0D2B52] font-display mb-4">Tournament Gallery</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {ev.photos.map((photo) => (
            <figure key={photo.src} className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <img src={photo.src} alt={photo.alt} className="w-full h-72 object-cover" loading="lazy" />
              <figcaption className="text-xs text-slate-500 px-4 py-3">{photo.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section aria-label="Tournament centre concept" className="bg-white border border-slate-200 rounded-2xl p-6">
        <h2 className="text-xl font-black text-[#0D2B52] font-display">Tournament Centre — everything linked in one place</h2>
        <p className="text-sm text-slate-600 mt-2">Different from other apps: registration, fixtures, points, results, photos and certificates for one tournament, linked game-wise — for schools, academies, coaches and parents.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-5">
          {[
            { t: 'Upcoming & Past Events', d: 'First edition published here. Next edition date and registration will appear on this page.', s: 'Live now' },
            { t: 'Team Registration', d: 'Register interest today via Contact. Online team registration with age-group and squad list is coming.', s: 'Register interest live · Online form coming' },
            { t: 'Fixtures & Schedule', d: 'Create knockout / round-robin fixtures free today. Published match schedule and reschedule updates per tournament coming.', s: 'Fixture generator live · Schedule coming' },
            { t: 'Points Table', d: 'Game-wise points table (played, won, drawn, lost, points) will update from match results. No fake table shown before real results.', s: 'Coming' },
            { t: 'Live Results', d: 'Match-wise scores and winners published during the tournament day for parents and schools.', s: 'Coming' },
            { t: 'Live Pictures & Sharing', d: 'Tournament-day photo gallery with school/parent permission, shareable link for parents. First-edition gallery above.', s: 'Gallery live · Live upload coming' },
            { t: 'Certificates', d: 'Participation and winner certificates from registered team lists, printable after finals.', s: 'Coming' },
            { t: 'Academy & School Link', d: 'Academy batches become tournament teams; school classes link to events, attendance and progress reports.', s: 'Coming' },
          ].map((c) => (
            <article key={c.t} className="bg-[#F5F7FA] border border-slate-200 rounded-xl p-4">
              <h3 className="font-extrabold text-[#0D2B52]">{c.t}</h3>
              <p className="text-sm text-slate-600 mt-1">{c.d}</p>
              <p className="text-xs font-extrabold text-[#8a6d00] mt-2 uppercase tracking-wide">{c.s}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-[#0D2B52] text-white border-2 border-[#D4A017] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black font-display">Next tournament — register your school or academy team</h2>
          <p className="text-sm text-slate-200 mt-2">Limited slots. Tell us your school/academy, age group and city — we will share next edition details.</p>
        </div>
        <a href="/contact" onClick={(e) => go(e, 'contact')} className="min-h-[44px] px-5 py-3 bg-[#D4A017] text-[#0D2B52] font-extrabold text-sm rounded-xl inline-flex items-center justify-center shrink-0">
          Register Interest
        </a>
      </section>
    </div>
  );
};

export default EventsPage;
