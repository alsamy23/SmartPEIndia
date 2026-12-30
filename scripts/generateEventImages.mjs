/**
 * Decodes owner-supplied event photos (WebP base64 in eventImagesData.mjs)
 * into public/events/ at build time. Binary files cannot be pushed through
 * the GitHub snapshot connector, same approach as generateFreeDownloads.
 */
import fs from 'node:fs';
import path from 'node:path';
import { EVENT_IMAGES } from './eventImagesData.mjs';

const outDir = path.resolve(process.cwd(), 'public/events');
fs.mkdirSync(outDir, { recursive: true });
for (const [name, b64] of Object.entries(EVENT_IMAGES)) {
  fs.writeFileSync(path.join(outDir, name), Buffer.from(b64, 'base64'));
  console.log(`[generateEventImages] Wrote public/events/${name}`);
}
