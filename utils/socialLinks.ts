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

/**
 * Official WhatsApp click-to-chat.
 * TO CHANGE THE WHATSAPP NUMBER LATER: edit WHATSAPP_NUMBER below (country
 * code + number, digits only) — every "WhatsApp Us" button follows.
 * This number is public by design (it appears in the wa.me link), so use a
 * dedicated WhatsApp Business number here, never a private personal number.
 */
export const WHATSAPP_NUMBER = '919443389025';
export const WHATSAPP_MESSAGE =
  'Hello SmartPE India, I am a PE teacher. I want to know about the free tools / school pilot.';

export const whatsappUrl = (message: string = WHATSAPP_MESSAGE): string =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

export const WHATSAPP_URL = whatsappUrl();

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
