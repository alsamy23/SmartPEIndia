export interface EventPhoto {
  src: string;
  alt: string;
  caption: string;
}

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
  heroPhoto: {
    src: '/events/certificates-banner.webp',
    alt: 'Young footballers with certificates, medals and trophy at the SmartPE India Inter-School Football Tournament in Chennai',
    caption: 'Certificates, medals and trophy — first edition, Chennai',
  } as EventPhoto,
  posterPhoto: {
    src: '/events/tournament-poster.webp',
    alt: 'SmartPE India Inter-School Football Tournament poster: U8 and U10, 13 December 2026, Shraddha Children Academy Kottivakkam Chennai',
    caption: 'First edition tournament poster',
  } as EventPhoto,
  photos: [
    {
      src: '/events/winners-team-trophy.webp',
      alt: 'Young football team with trophy, medals and certificates at SmartPE India tournament',
      caption: 'Winners with trophy, medals and certificates',
    },
    {
      src: '/events/team-trophies.webp',
      alt: 'Young football team posing with two trophies at SmartPE India Inter-School Football Tournament',
      caption: 'Team celebration with trophies',
    },
    {
      src: '/events/trophy-presentation.webp',
      alt: 'Trophy presentation to a young goalkeeper at SmartPE India football tournament',
      caption: 'Trophy presentation',
    },
    {
      src: '/events/event-team.webp',
      alt: 'SmartPE India event team group photo',
      caption: 'The event team',
    },
  ] as EventPhoto[],
};

export const EVENTS_HUB = {
  path: '/events',
  title: 'Events & Tournaments | SmartPE India',
  description:
    'SmartPE India events and school tournaments in Chennai — inter-school football tournament for U8 and U10 teams, fixtures, certificates and next tournament registration interest.',
  keywords:
    'SmartPE India events, inter-school football tournament Chennai, school football tournament U8 U10, academy tournament Chennai',
};
