/**
 * Official SmartPE India social profiles.
 * Single source of truth — update handles here and every footer / About /
 * Contact link follows. (index.html JSON-LD `sameAs` is static HTML and
 * must be kept in sync manually.)
 */
export const INSTAGRAM_URL = 'https://www.instagram.com/smartpeindia_official/';
export const INSTAGRAM_HANDLE = '@smartpeindia_official';

export const YOUTUBE_URL = 'https://www.youtube.com/@smartpeindiaapp';
export const YOUTUBE_HANDLE = '@smartpeindiaapp';

export interface SocialLink {
  id: 'instagram' | 'youtube';
  label: string;
  handle: string;
  href: string;
  ariaLabel: string;
}

export const SOCIAL_LINKS: SocialLink[] = [
  {
    id: 'instagram',
    label: 'Instagram',
    handle: INSTAGRAM_HANDLE,
    href: INSTAGRAM_URL,
    ariaLabel: `SmartPE India on Instagram (${INSTAGRAM_HANDLE})`
  },
  {
    id: 'youtube',
    label: 'YouTube',
    handle: YOUTUBE_HANDLE,
    href: YOUTUBE_URL,
    ariaLabel: `SmartPE India on YouTube (${YOUTUBE_HANDLE})`
  }
];
