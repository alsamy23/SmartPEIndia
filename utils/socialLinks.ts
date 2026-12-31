/**
 * Official SmartPE India social profiles.
 * Single source of truth — update handles here and every footer / About /
 * Contact link follows. (index.html JSON-LD `sameAs` is static HTML and
 * must be kept in sync manually.)
 */
// Instagram account was permanently disabled 2026-12-29 — do not link it.
// Add a fresh handle here only after a new account is live and verified.

export const YOUTUBE_URL = 'https://www.youtube.com/@smartpeindiaapp';
export const YOUTUBE_HANDLE = '@smartpeindiaapp';

/**
 * Official WhatsApp click-to-chat is DISABLED until the owner confirms
 * the correct public business number and the live button is tested
 * end to end. Do not put a personal or legacy number here. While
 * disabled, every official contact CTA goes to /contact instead, so
 * no visitor message can reach a wrong number. Share links that use
 * wa.me/?text= (no number, visitor picks the recipient) are separate
 * and unaffected. To enable later: set WHATSAPP_ENABLED = true and
 * WHATSAPP_NUMBER to the confirmed number (country code + number,
 * digits only), then test the live button before promoting it.
 */
export const WHATSAPP_ENABLED = false;
export const WHATSAPP_NUMBER = '';
export const WHATSAPP_MESSAGE =
  'Hello SmartPE India, I am a PE teacher. I want to know about the free tools / school pilot.';

export const whatsappUrl = (message: string = WHATSAPP_MESSAGE): string =>
  WHATSAPP_ENABLED && WHATSAPP_NUMBER
    ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
    : '/contact';

export const WHATSAPP_URL = whatsappUrl();

export interface SocialLink {
  id: 'youtube';
  label: string;
  handle: string;
  href: string;
  ariaLabel: string;
}

export const SOCIAL_LINKS: SocialLink[] = [
  {
    id: 'youtube',
    label: 'YouTube',
    handle: YOUTUBE_HANDLE,
    href: YOUTUBE_URL,
    ariaLabel: `SmartPE India on YouTube (${YOUTUBE_HANDLE})`
  }
];
