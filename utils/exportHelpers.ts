/**
 * Pure helpers for PDF/Word export (unit-testable, no DOM).
 *
 * Mobile failure modes addressed (2026-12-29 owner report: PDF and other
 * formats not downloading on phone):
 * - Rendering a tall lesson-plan DOM at pixelRatio 2 exceeds mobile
 *   canvas area limits (~16MP) and memory, so html-to-image throws or
 *   hangs. choosePixelRatio caps total canvas pixels and dimension.
 * - Filenames built from sport/topic/title can contain slashes, spaces
 *   and other characters mobile browsers reject or mangle.
 * - Blob URLs revoked after ~150ms can cancel the download on mobile
 *   before it starts; callers keep them alive for seconds.
 */

export const MAX_CANVAS_PIXELS = 12_000_000;
export const MAX_CANVAS_DIMENSION = 8192;
export const BLOB_URL_LIFETIME_MS = 4000;
export const PDF_RENDER_TIMEOUT_MS = 30000;

export function sanitizeExportFilename(filename: string, extension: string): string {
  const ext = extension.replace(/^\./, '').toLowerCase();
  const base = String(filename || 'SmartPE-Export')
    .replace(new RegExp(`\\.${ext}$`, 'i'), '')
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[._-]+|[._-]+$/g, '')
    .slice(0, 80) || 'SmartPE-Export';
  return `${base}.${ext}`;
}

/** Largest pixel ratio (<=2, >=0.5) keeping the canvas within mobile limits. */
export function choosePixelRatio(width: number, height: number): number {
  const w = Math.max(1, width || 1);
  const h = Math.max(1, height || 1);
  const byArea = Math.sqrt(MAX_CANVAS_PIXELS / (w * h));
  const byDimension = MAX_CANVAS_DIMENSION / Math.max(w, h);
  const ratio = Math.min(2, byArea, byDimension);
  return Math.max(0.5, Math.floor(ratio * 100) / 100);
}

/** Normalize extracted element text for the text-PDF fallback. */
export function normalizeExportText(text: string): string {
  return String(text || '')
    .replace(/\r\n?/g, '\n')
    .split('\n').map((line) => line.replace(/[ \t]+/g, ' ').trim()).join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
