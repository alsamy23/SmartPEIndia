import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chunkNameFromError, isChunkLoadError, isStaleBundleError, recoveryAlreadyTried, buildCacheBustUrl, withTimeout } from '../utils/chunkRecovery.ts';

test('detects stale lazy chunk errors from owner phone screenshot', () => {
  assert.equal(
    isChunkLoadError(
      new Error(
        'Failed to fetch dynamically imported module: https://smartpeindia.app/assets/FitnessReports-Bfp9qwHD.js',
      ),
    ),
    true,
  );
  assert.equal(isChunkLoadError(new Error('Loading chunk 42 failed')), true);
  assert.equal(isChunkLoadError('Importing a module script failed.'), true);
});

test('does not treat normal errors as chunk errors', () => {
  assert.equal(isChunkLoadError(new Error('Permission denied')), false);
  assert.equal(isChunkLoadError(null), false);
  assert.equal(isChunkLoadError(undefined), false);
});

test('chunk name extracted per deploy', () => {
  assert.equal(
    chunkNameFromError(new Error('Failed to fetch dynamically imported module: https://smartpeindia.app/assets/FitnessReports-Bfp9qwHD.js')),
    'FitnessReports-Bfp9qwHD.js',
  );
  assert.equal(chunkNameFromError(new Error('boom')), 'unknown-chunk');
});

test('recovery guard is per-chunk, not time-only (second deploy recovers)', () => {
  const store = new Map<string, string>();
  (globalThis as any).sessionStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  };
  const now = 1_000_000;
  store.set('smartpe_chunk_recovery_at', `FitnessReports-old123.js@${now}`);
  assert.equal(recoveryAlreadyTried('FitnessReports-old123.js', now + 1000), true); // same chunk: loop guard
  assert.equal(recoveryAlreadyTried('FitnessReports-new456.js', now + 1000), false); // next deploy: recover again
  assert.equal(recoveryAlreadyTried('FitnessReports-old123.js', now + 61_000), false); // window passed
});

test('TDZ from mixed old/new bundle auto-recovers (2027-01-02 physical-development)', () => {
  assert.equal(isStaleBundleError(new Error("Cannot access 'f' before initialization")), true);
  assert.equal(isStaleBundleError(new Error('Permission denied')), false);
});


test('cache cleanup timeout cannot trap update screen (SP-5JSNL5)', async () => {
  const started = Date.now();
  const result = await withTimeout(new Promise(() => {}), 20);
  assert.equal(result, undefined);
  assert.ok(Date.now() - started < 500);
});

test('cache-bust URL preserves route and query', () => {
  assert.equal(
    buildCacheBustUrl('https://smartpeindia.app/ai-camera-fitness?tab=live', 123),
    'https://smartpeindia.app/ai-camera-fitness?tab=live&app-update=123',
  );
});
