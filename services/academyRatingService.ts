/**
 * Academy monthly 6-skill rating storage — local-first text records,
 * same architecture as academy attendance/batches (localStorage +
 * update event). One small JSON record per player per month; no
 * photos, no video, nothing heavy for free-tier storage.
 * Backward compatible: new key, existing data untouched.
 */
import type { AcademyMonthlyRating } from '../utils/academyStage';
import { ACADEMY_DATA_UPDATED_EVENT } from './academyService';

const RATINGS_KEY = 'smartpe_academy_skill_ratings_v1';

function readAll(): AcademyMonthlyRating[] {
  try {
    const raw = localStorage.getItem(RATINGS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(ratings: AcademyMonthlyRating[]): void {
  try {
    localStorage.setItem(RATINGS_KEY, JSON.stringify(ratings));
  } catch (e) {
    console.error('Failed to store academy skill ratings', e);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ACADEMY_DATA_UPDATED_EVENT));
  }
}

export const academyRatingService = {
  getRatings(): AcademyMonthlyRating[] {
    return readAll().sort((a, b) => b.month.localeCompare(a.month));
  },

  getRating(playerId: string, month: string): AcademyMonthlyRating | null {
    return readAll().find((r) => r.playerId === playerId && r.month === month) || null;
  },

  /** Save (or overwrite same player+month) one monthly rating. */
  saveRating(rating: AcademyMonthlyRating): void {
    const rest = readAll().filter((r) => r.id !== rating.id);
    writeAll([rating, ...rest]);
  },

  deleteRating(id: string): void {
    writeAll(readAll().filter((r) => r.id !== id));
  },
};
