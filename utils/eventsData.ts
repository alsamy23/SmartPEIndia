export const TOURNAMENT_EVENT = {
  slug: 'inter-school-football-tournament-2026',
  path: '/events/inter-school-football-tournament-2026',
  title: 'SmartPE India Inter-School Football Tournament 2026 — First Edition, Chennai',
  shortTitle: 'Inter-School Football Tournament — First Edition',
  dateLabel: '13 December 2026',
  dateIso: '2026-12-13',
  venue: "Shraddha Children's Academy, Kottivakkam, Chennai",
  categories: 'Under-8 (U8) and Under-10 (U10)',
  format: '5-a-side (5+3 squad)',
  entryFee: '₹3,000 per team (first edition poster)',
  entryFeeInr: 3000,
  participants: 'Schools and clubs from Chennai participated',
  description:
    'SmartPE India conducted the first edition of its Inter-School Football Tournament in Chennai on 13 December 2026 for Under-8 and Under-10 teams, with schools and clubs participating, qualified referees, first aid, medals, trophies and certificates.',
  highlights: [
    'Fair play & sportsmanship',
    'Qualified football referees',
    'Team hospitality',
    'First aid & player safety',
    'Winner & runner-up medals and trophies',
    'Certificates of participation',
  ],
};

export const EVENTS_HUB = {
  path: '/events',
  title: 'Events & Tournaments | SmartPE India',
  description:
    'SmartPE India events and school tournaments in Chennai — inter-school football tournament for U8 and U10 teams, fixtures, certificates and next tournament registration interest.',
  keywords:
    'SmartPE India events, inter-school football tournament Chennai, school football tournament U8 U10, academy tournament Chennai',
};

/**
 * Complete, honest SportsEvent structured data for Search Console.
 * Facts only: first edition, 13 Dec 2026, Shraddha Children's Academy,
 * Kottivakkam, Chennai, U8/U10 school and club teams, ₹3,000/team entry
 * on the first-edition poster. Image is the SmartPE brand logo (no child
 * photos). Used by SSR (hub + detail) and the client SEO head so Google
 * never sees a second, incomplete event item.
 */
export function buildTournamentEventJsonLd(origin = 'https://smartpeindia.app') {
  const ev = TOURNAMENT_EVENT;
  const url = `${origin}${ev.path}`;
  return {
    '@type': 'SportsEvent',
    '@id': `${url}#event`,
    name: ev.title,
    description: ev.description,
    startDate: ev.dateIso,
    endDate: ev.dateIso,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    sport: 'Football',
    image: [`${origin}/logo.png`],
    location: {
      '@type': 'Place',
      name: ev.venue,
      address: {
        '@type': 'PostalAddress',
        streetAddress: "Shraddha Children's Academy, Kottivakkam",
        addressLocality: 'Chennai',
        addressRegion: 'Tamil Nadu',
        addressCountry: 'IN',
      },
    },
    organizer: { '@type': 'Organization', name: 'SmartPE India', url: `${origin}/` },
    performer: {
      '@type': 'SportsTeam',
      name: 'Participating school and club teams (Under-8 and Under-10)',
      sport: 'Football',
    },
    offers: {
      '@type': 'Offer',
      name: 'Team entry (first edition)',
      price: ev.entryFeeInr,
      priceCurrency: 'INR',
      availability: 'https://schema.org/SoldOut',
      url,
    },
    url,
  };
}
