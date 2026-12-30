export const EVENT_PHOTO_ADMIN_EMAILS = ['alsamy36@gmail.com', 'admin@smartpeindia.app'];
export const MAX_EVENT_PHOTOS = 20;
export const MAX_EVENT_PHOTO_BYTES = 200 * 1024;
export const isEventPhotoAdmin = (email?: string | null, emailVerified?: boolean): boolean =>
  Boolean(emailVerified && email && EVENT_PHOTO_ADMIN_EMAILS.includes(email.trim().toLowerCase()));
export interface EventPhotoRecord {
  id: string; eventSlug: string; caption: string; imageDataUrl: string;
  published: boolean; consentConfirmed: boolean; createdAt: string;
}
export const isPublicEventPhoto = (p: Pick<EventPhotoRecord,'published'|'consentConfirmed'>): boolean =>
  p.published === true && p.consentConfirmed === true;
