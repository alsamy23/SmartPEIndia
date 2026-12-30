import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isChunkLoadError } from '../utils/chunkRecovery.ts';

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
