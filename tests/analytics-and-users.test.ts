import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  sanitizeAnalyticsParams,
  isProductionAnalyticsHost,
  evaluateAnalyticsEligibility,
  normalizeAnalyticsPath,
  buildCanonicalAnalyticsLocation
} from '../services/analytics.ts';
import { reconcileRegisteredUsers } from '../utils/userReconciliation.ts';

describe('GA4 Privacy Sanitizer & Configuration Checks', () => {
  it('strips student PII and scores while preserving safe page/tool telemetry', () => {
    const cleaned = sanitizeAnalyticsParams({
      page_path: '/fixtures',
      page_title: 'Tournament Fixtures | SmartPE India',
      tool_name: 'Knockout Bracket Generator',
      studentName: 'Aarav Sharma',
      roll_number: '12A-09',
      score: 94,
      marks: 28,
      email: 'student@school.edu.in',
      students: ['s1', 's2', 's3'],
      tags: ['cbse', 'khelo-india', 'indoor'],
      nested: {
        medical: 'Asthma',
        category: 'Sports'
      }
    });

    assert.equal(cleaned.page_path, '/fixtures');
    assert.equal(cleaned.page_title, 'Tournament Fixtures | SmartPE India');
    assert.equal(cleaned.tool_name, 'Knockout Bracket Generator');
    assert.equal(cleaned.tags, 3);
    assert.deepEqual(cleaned.nested, { category: 'Sports' });

    assert.equal('students' in cleaned, false);
    assert.equal('studentName' in cleaned, false);
    assert.equal('roll_number' in cleaned, false);
    assert.equal('score' in cleaned, false);
    assert.equal('marks' in cleaned, false);
    assert.equal('email' in cleaned, false);
  });

  it('allows GA4 collection only for genuine users on production smartpeindia.app domains', () => {
    assert.equal(isProductionAnalyticsHost('smartpeindia.app'), true);
    assert.equal(isProductionAnalyticsHost('www.smartpeindia.app'), true);
    assert.equal(isProductionAnalyticsHost('localhost'), false);
    assert.equal(isProductionAnalyticsHost('ais-dev-demo.asia-southeast1.run.app'), false);
    assert.equal(isProductionAnalyticsHost('project-afbef9ac.web.app'), false);

    assert.deepEqual(
      evaluateAnalyticsEligibility({
        hostname: 'smartpeindia.app',
        pathname: '/lesson-planner'
      }),
      { eligible: true, skipReason: null }
    );

    assert.deepEqual(
      evaluateAnalyticsEligibility({
        hostname: 'ais-pre-test.run.app',
        pathname: '/'
      }),
      { eligible: false, skipReason: 'non_production_host' }
    );

    assert.deepEqual(
      evaluateAnalyticsEligibility({
        hostname: 'smartpeindia.app',
        pathname: '/super-admin'
      }),
      { eligible: false, skipReason: 'internal_admin_route' }
    );

    assert.deepEqual(
      evaluateAnalyticsEligibility({
        hostname: 'smartpeindia.app',
        pathname: '/',
        isSuperAdminSession: true
      }),
      { eligible: false, skipReason: 'super_admin_session' }
    );

    assert.deepEqual(
      evaluateAnalyticsEligibility({
        hostname: 'smartpeindia.app',
        pathname: '/',
        selfExcluded: true
      }),
      { eligible: false, skipReason: 'admin_self_excluded' }
    );

    assert.deepEqual(
      evaluateAnalyticsEligibility({
        hostname: 'smartpeindia.app',
        pathname: '/',
        isAutomatedBrowser: true
      }),
      { eligible: false, skipReason: 'automated_browser' }
    );

    assert.deepEqual(
      evaluateAnalyticsEligibility({
        hostname: 'localhost',
        pathname: '/',
        search: '?ga_debug=1'
      }),
      { eligible: true, skipReason: null }
    );
  });

  it('allows regional GA4 endpoints in vercel.json and firebase.json CSP headers', () => {
    const vercelConfig = JSON.parse(fs.readFileSync(path.resolve('vercel.json'), 'utf8'));
    const firebaseConfig = JSON.parse(fs.readFileSync(path.resolve('firebase.json'), 'utf8'));

    const vercelCsp = vercelConfig.headers[0].headers.find((h: any) => h.key === 'Content-Security-Policy')?.value || '';
    const firebaseCsp = firebaseConfig.hosting.headers[0].headers.find((h: any) => h.key === 'Content-Security-Policy')?.value || '';

    for (const csp of [vercelCsp, firebaseCsp]) {
      assert.match(csp, /https:\/\/\*\.google-analytics\.com/);
      assert.match(csp, /https:\/\/\*\.analytics\.google\.com/);
      assert.match(csp, /https:\/\/\*\.googletagmanager\.com/);
      assert.match(csp, /https:\/\/stats\.g\.doubleclick\.net/);
    }
  });

  it('includes static gtag.js script, host gating, and ga-disable guard in index.html and canonical sitemap in robots.txt', () => {
    const indexHtml = fs.readFileSync(path.resolve('index.html'), 'utf8');
    const robotsTxt = fs.readFileSync(path.resolve('public/robots.txt'), 'utf8');

    assert.match(indexHtml, /https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=G-TYN05R4X9Q/);
    assert.match(indexHtml, /window\.gtag\s*=\s*gtag/);
    assert.match(indexHtml, /isProductionHost/);
    assert.match(indexHtml, /ga-disable-/);
    assert.match(indexHtml, /smartpe_ga_superadmin/);
    assert.match(indexHtml, /send_page_view:\s*false/);
    assert.match(indexHtml, /\/live\/tournament/);
    assert.match(indexHtml, /noindex,\s*nofollow/);
    assert.match(robotsTxt, /Disallow:\s*\/live\//);
    assert.match(robotsTxt, /Disallow:\s*\/login/);
    assert.match(robotsTxt, /Sitemap:\s*https:\/\/smartpeindia\.app\/sitemap\.xml/);
  });

  it('normalizes dynamic live tournament IDs, aliases, casing, and trailing slashes', () => {
    assert.equal(normalizeAnalyticsPath('/live/trn_D7wvkKctYw'), '/live/tournament');
    assert.equal(normalizeAnalyticsPath('/live/trn_D7wvkKctYw/'), '/live/tournament');
    assert.equal(normalizeAnalyticsPath('/live'), '/live/tournament');
    assert.equal(normalizeAnalyticsPath('/', '?live=trn_123'), '/live/tournament');
    assert.equal(normalizeAnalyticsPath('/?live=trn_123'), '/live/tournament');
    assert.equal(normalizeAnalyticsPath('/merit-report-abc'), '/coaching-academy');
    assert.equal(normalizeAnalyticsPath('/report/xyz'), '/coaching-academy');
    assert.equal(normalizeAnalyticsPath('/home'), '/');
    assert.equal(normalizeAnalyticsPath('/dashboard'), '/');
    assert.equal(normalizeAnalyticsPath('/index.html'), '/');
    assert.equal(normalizeAnalyticsPath('/hpe-sewa'), '/compliance');
    assert.equal(normalizeAnalyticsPath('/TOURNAMENT-FIXTURES/'), '/school-tournament-fixture-generator');
    assert.equal(normalizeAnalyticsPath('/lesson-planner'), '/cbse-pe-lesson-planner');
    assert.equal(normalizeAnalyticsPath('/ai-pe-lesson-planner'), '/cbse-pe-lesson-planner');
    assert.equal(normalizeAnalyticsPath('/khelo-india/'), '/khelo-india-fitness-test-calculator');
    assert.equal(normalizeAnalyticsPath('/khelo-india-fitness-assessment'), '/khelo-india-fitness-test-calculator');
    assert.equal(normalizeAnalyticsPath('/cbse-practical'), '/cbse-class-12-pe-practical');
    assert.equal(normalizeAnalyticsPath('/terms'), '/terms');
    assert.equal(normalizeAnalyticsPath('/coaching-assessment'), '/coaching-academy');
  });

  it('unifies apex and www origins, strips query/hash, masks live IDs in sanitizer, and blocks /super-admin-dashboard', () => {
    assert.equal(
      buildCanonicalAnalyticsLocation('https://www.smartpeindia.app/live/trn_D7wvkKctYw?foo=1#bar'),
      'https://smartpeindia.app/live/tournament'
    );
    assert.equal(
      buildCanonicalAnalyticsLocation('https://www.smartpeindia.app/HOME/?ref=whatsapp'),
      'https://smartpeindia.app/'
    );

    const sanitized = sanitizeAnalyticsParams({
      page_path: '/live/trn_D7wvkKctYw?tab=standings',
      page_location: 'https://www.smartpeindia.app/live/trn_D7wvkKctYw#final'
    });
    assert.equal(sanitized.page_path, '/live/tournament');
    assert.equal(sanitized.page_location, 'https://smartpeindia.app/live/tournament');

    assert.deepEqual(
      evaluateAnalyticsEligibility({
        hostname: 'www.smartpeindia.app',
        pathname: '/super-admin-dashboard'
      }),
      { eligible: false, skipReason: 'internal_admin_route' }
    );
  });
});

describe('Super Admin User Reconciliation', () => {
  it('merges cross-collection users, upgrades pending invites, ignores guests, and sorts active newest-first', () => {
    const reconciled = reconcileRegisteredUsers({
      users: [
        {
          uid: 'uid_older',
          email: 'Principal@School.in',
          displayName: 'Principal Rao',
          schoolName: 'Delhi Public School',
          role: 'admin',
          workspaceType: 'school',
          createdAt: '2026-11-01T08:00:00.000Z',
          lastLoginAt: '2026-11-10T09:00:00.000Z',
          loginCount: 3
        }
      ],
      schoolMembers: [
        {
          uid: 'pending_123',
          email: 'principal@school.in', // Same email as active user -> should merge, not duplicate
          displayName: 'Invited Principal',
          schoolName: 'Delhi Public School',
          role: 'admin',
          createdAt: '2026-10-25T08:00:00.000Z'
        },
        {
          uid: 'pending_coach_999',
          email: 'pending.coach@school.in',
          displayName: 'Pending Coach',
          schoolName: 'Delhi Public School',
          role: 'teacher',
          createdAt: '2026-12-04T10:00:00.000Z'
        }
      ],
      academicPrograms: [
        {
          id: 'acad_1',
          programName: 'Apex Badminton Academy',
          headCoachId: 'uid_coach_head',
          headCoachName: 'Coach Vikram',
          adminEmail: 'vikram@academy.in',
          createdAt: '2026-12-01T07:00:00.000Z',
          coachEmails: ['assistant@academy.in'],
          coachNames: ['Assistant Coach']
        }
      ],
      loginActivity: [
        {
          uid: 'uid_new_teacher',
          email: 'anita.pe@school.in',
          displayName: 'Anita Verma',
          schoolName: 'Kendriya Vidyalaya',
          workspaceType: 'school',
          timestamp: '2026-12-05T11:30:00.000Z'
        },
        {
          uid: 'uid_new_teacher',
          email: 'anita.pe@school.in',
          displayName: 'Anita Verma',
          schoolName: 'Kendriya Vidyalaya',
          workspaceType: 'school',
          timestamp: '2026-12-05T09:00:00.000Z'
        }
      ],
      usageEvents: [
        {
          uid: 'guest',
          userName: 'Anonymous Visitor',
          timestamp: '2026-12-05T12:00:00.000Z'
        },
        {
          uid: 'uid_coach_head',
          userEmail: 'vikram@academy.in',
          userName: 'Coach Vikram',
          workspaceType: 'academy',
          timestamp: '2026-12-04T18:00:00.000Z'
        }
      ],
      tournaments: [
        {
          id: 'trn_1',
          ownerUid: 'uid_tournament_host',
          ownerName: 'District Sports Secretary',
          createdAt: '2026-12-03T06:00:00.000Z',
          updatedAt: '2026-12-03T15:00:00.000Z'
        }
      ]
    });

    // Guest should be ignored; pending_123 merged into uid_older
    assert.equal(reconciled.some((u) => u.uid === 'guest'), false);
    assert.equal(reconciled.some((u) => u.uid === 'pending_123'), false);

    // Total unique entries: uid_new_teacher, uid_coach_head, uid_tournament_host, uid_older (4 active) + 2 invited_pending
    const active = reconciled.filter((u) => u.accountStatus === 'active');
    const invited = reconciled.filter((u) => u.accountStatus === 'invited_pending');
    assert.equal(active.length, 4);
    assert.equal(invited.length, 2);

    // Active accounts appear before invited_pending, sorted newest active first
    assert.equal(reconciled[0].uid, 'uid_new_teacher');
    assert.equal(reconciled[0].loginCount, 2);
    assert.equal(reconciled[1].uid, 'uid_coach_head');
    assert.equal(reconciled[2].uid, 'uid_tournament_host');
    assert.equal(reconciled[3].uid, 'uid_older');

    // Pending invites keep 0 loginCount and sit after active accounts
    for (const inv of invited) {
      assert.equal(inv.loginCount, 0);
      assert.equal(inv.accountStatus, 'invited_pending');
    }
  });
});
