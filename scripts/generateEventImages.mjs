// Event photos removed 2026-12-30 by owner request.
// Kept as a no-op cleanup so stale generated images are never served.
import fs from 'node:fs';
import path from 'node:path';
const outDir = path.resolve(process.cwd(), 'public/events');
fs.rmSync(outDir, { recursive: true, force: true });
console.log('[generateEventImages] Event photos removed; public/events cleaned.');
