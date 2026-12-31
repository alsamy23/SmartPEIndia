import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  LEGAL_CONTACT_EMAIL,
  PRIVACY_SECTIONS,
  SUB_PROCESSORS,
  TERMS_SECTIONS,
} from '../utils/legalCopy.ts';
import { renderSsrPageHtml } from '../api/ssrPages.ts';

const flatten = (sections: typeof PRIVACY_SECTIONS) =>
  sections
    .flatMap((s) => [s.heading, ...(s.paragraphs || []), ...(s.bullets || [])])
    .join('\n');

describe('Privacy/Terms truthfulness', () => {
  it('has no TODO placeholders in live privacy/terms surfaces', () => {
    const files = [
      'utils/legalCopy.ts',
      'components/privacy/PrivacyPolicyPage.tsx',
      'components/privacy/PrivacyNoticeModal.tsx',
      'components/privacy/DataPrivacyTab.tsx',
      'components/privacy/SchoolDPAModal.tsx',
      'api/ssrPages.ts',
    ];
    for (const file of files) {
      const text = fs.readFileSync(path.join(process.cwd(), file), 'utf8');
      assert.ok(!text.includes('[TODO'), `${file} still contains a [TODO placeholder`);
    }
  });

  it('lists the sub-processors the code actually uses', () => {
    const names = SUB_PROCESSORS.map((p) => p.name).join(' | ');
    for (const expected of [
      'Vercel',
      'Firebase',
      'Gemini',
      'Groq',
      'Google Analytics 4',
      'Brevo',
      'Resend',
      'WhatsApp',
      'jsDelivr',
      'Google Fonts',
      'Unsplash',
      'speech',
    ]) {
      assert.match(names, new RegExp(expected, 'i'), `missing sub-processor: ${expected}`);
    }
  });

  it('corrects the AI-scores, sessionStorage, and aggregated-only overclaims', () => {
    const privacy = flatten(PRIVACY_SECTIONS);
    assert.match(privacy, /not true that scores never go to AI/i);
    assert.match(privacy, /exact age or age band, gender/i);
    assert.match(privacy, /Spoken names cannot be redacted/i);
    assert.match(privacy, /not true that everything stays only in sessionStorage/i);
    assert.match(privacy, /localStorage \/ IndexedDB|Persistent localStorage/i);
    assert.match(privacy, /not aggregated-only/i);
    assert.match(privacy, /opaque account ID/i);
    assert.ok(!/never student names or scores/i.test(privacy));
    assert.ok(!/zero student PII/i.test(privacy));
  });

  it('covers children consent, retention, export/delete scope, and grievance contact', () => {
    const privacy = flatten(PRIVACY_SECTIONS);
    assert.match(privacy, /parent or lawful guardian consent/i);
    assert.match(privacy, /no automatic expiry/i);
    assert.match(privacy, /may not include every record type/i);
    assert.match(privacy, /can partially fail/i);
    assert.ok(privacy.includes(LEGAL_CONTACT_EMAIL));
    assert.equal(LEGAL_CONTACT_EMAIL, 'contact@smartpeindia.app');
  });

  it('states paid terms without inventing entity, jurisdiction, or refunds', () => {
    const terms = flatten(TERMS_SECTIONS);
    assert.match(terms, /confirmed in writing before payment/i);
    assert.match(terms, /governed by the laws of India/i);
    assert.ok(!/exclusive jurisdiction/i.test(terms));
    assert.ok(!/refund within \d+/i.test(terms));
  });


  it('does not present no-ads/no-tracking as a DPDP exemption', () => {
    const privacy = flatten(PRIVACY_SECTIONS);
    const terms = flatten(TERMS_SECTIONS);
    assert.match(privacy, /DPDP Act applies even though we show no advertisements/i);
    assert.match(privacy, /not an exemption from the Act/i);
    assert.match(privacy, /Section 9\(3\) safeguard/i);
    assert.match(privacy, /track or behaviourally monitor children for advertising or profiling/i);
    assert.match(privacy, /declaration recorded in the app.*not parent consent/is);
    assert.match(privacy, /general admission form or school policy should not be treated as consent for every/i);
    assert.match(terms, /in-app declaration only confirms your school process; it is not parent consent/i);
    assert.ok(!/never sell student data, run advertising/i.test(privacy));
  });

  it('parent consent template separates purposes and names the processor', () => {
    const letter = fs.readFileSync(path.join(process.cwd(), 'components/ParentLetters.tsx'), 'utf8');
    const gate = fs.readFileSync(path.join(process.cwd(), 'components/privacy/ConsentGateBanner.tsx'), 'utf8');
    const dpa = fs.readFileSync(path.join(process.cwd(), 'components/privacy/SchoolDPAModal.tsx'), 'utf8');
    assert.match(letter, /CORE PE RECORD/);
    assert.match(letter, /OPTIONAL AI INSIGHTS/);
    assert.match(letter, /OPTIONAL PARENT REPORT LINK/);
    assert.match(letter, /OPTIONAL PHOTO \/ CAMERA/);
    assert.match(letter, /SmartPE India processes it for the school/);
    assert.match(letter, /do NOT give consent/);
    assert.ok(!/strictly under school control and are isolated/i.test(letter));
    assert.match(gate, /not parent consent/i);
    assert.match(gate, /useState<ConsentScope\[\]>\(\[\]\)/);
    assert.match(dpa, /general admission form or school policy is not treated as consent for every purpose/i);
    assert.ok(!/register institutional compliance/i.test(dpa));
  });

  it('SSR privacy/terms render the shared copy', () => {
    const template = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
    const privacyHtml = renderSsrPageHtml(template, '/privacy');
    const termsHtml = renderSsrPageHtml(template, '/terms');
    assert.ok(privacyHtml && termsHtml);
    assert.match(privacyHtml, /Groq/);
    assert.match(privacyHtml, /not aggregated-only/i);
    assert.match(privacyHtml, /contact@smartpeindia\.app/);
    assert.ok(!privacyHtml.includes('[TODO'));
    assert.match(termsHtml, /confirmed in writing before payment/i);
    assert.ok(!termsHtml.includes('[TODO'));
  });
});
