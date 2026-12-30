import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { normalizeAnalyticsPath } from '../services/analytics.ts';
import { SUPER_ADMIN_EMAILS, isBrandSuperAdmin } from '../types.ts';

const root = path.resolve(import.meta.dirname, '..');
const read = (f: string) => fs.readFileSync(path.join(root, f), 'utf8');

describe('security hardening 2026-12-30', () => {
  it('parent-report token and academy slug never reach GA4 paths', () => {
    assert.equal(normalizeAnalyticsPath('/parent-report/AbC123_token-xyz'), '/parent-report');
    assert.equal(normalizeAnalyticsPath('/academy/green-valley-football'), '/academy');
    const index = read('index.html');
    assert.match(index, /parent-report\(\?:\\\/\[\^\/\]\+\)\*\$.*return '\/parent-report'/s);
    assert.match(index, /academy\(\?:\\\/\[\^\/\]\+\)\*\$.*return '\/academy'/s);
  });

  it('super-admin is owner + admin mailbox only, everywhere', () => {
    assert.deepEqual([...SUPER_ADMIN_EMAILS].sort(), ['admin@smartpeindia.app', 'alsamy36@gmail.com']);
    assert.equal(isBrandSuperAdmin('contact@smartpeindia.app'), false);
    assert.equal(isBrandSuperAdmin('info@smartpeindia.app'), false);
    assert.equal(isBrandSuperAdmin('alsamy36@gmail.com'), true);
    for (const f of ['api/index.ts', 'firestore.rules', 'components/FitnessTests.tsx']) {
      const src = read(f);
      assert.ok(!/SUPER_ADMIN|ADMIN_EMAILS|isSuperAdmin/.test(src) || !src.includes("'contact@smartpeindia.app',\n          request") , f);
    }
    const rules = read('firestore.rules');
    const superBlock = rules.slice(rules.indexOf('function isSuperAdmin'), rules.indexOf('function isOwner'));
    assert.ok(!superBlock.includes('contact@'), 'rules super-admin must not include contact@');
    assert.ok(!superBlock.includes('info@'), 'rules super-admin must not include info@');
  });

  it('AI endpoints: verified email, daily caps, server-picked model, no pro', () => {
    const api = read('api/index.ts');
    assert.ok(!api.includes('gemini-3.1-pro-preview'), 'pro model escalation removed');
    assert.match(api, /EMAIL_NOT_VERIFIED/);
    assert.match(api, /AI_GENERATE_PER_USER_DAILY", 50/);
    assert.match(api, /AI_TRANSCRIBE_PER_USER_DAILY", 30/);
    assert.match(api, /const resolvedModel = "gemini-4-hydrogen"/);
    assert.match(api, /app\.disable\("x-powered-by"\)/);
    assert.match(api, /res\.json\(\{ status: "ok" \}\)/);
    assert.ok(!api.includes('hasGemini: status.hasGemini'), 'health must not fingerprint config');
  });

  it('invite codes generated at 12 chars, old codes still accepted in rules', () => {
    const api = read('api/index.ts');
    assert.match(api, /for \(let i = 0; i < 12; i\+\+\)/);
    assert.match(read('firestore.rules'), /CP-\[A-Z0-9\]\{4,16\}/);
  });
});
