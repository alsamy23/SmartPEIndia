import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function read(relPath: string): string {
  return fs.readFileSync(path.resolve(relPath), 'utf8');
}

describe('Super Admin Tenant Isolation & Zero-PII Registry Guarantees', () => {
  it('removes Super Admin cross-tenant bypasses from firestore.rules and locks catch-all path', () => {
    const rules = read('firestore.rules');

    // Core helpers must NOT grant global Super Admin privilege
    const helperMatch = rules.match(/function isOwner[\s\S]*?function isAcademyMember[\s\S]*?\n    \}/);
    assert.ok(helperMatch, 'Tenancy helper block should exist');
    assert.equal(helperMatch![0].includes('isSuperAdmin()'), false, 'Tenancy helpers must never bypass via isSuperAdmin()');

    // Sensitive collections must never reference isSuperAdmin()
    for (const col of [
      'students',
      'teams',
      'results',
      'practical_assessments',
      'interventions',
      'academic_athletes',
      'academic_assessments',
      'workloads',
      'composite_evaluations',
      'seo_configs',
      'sportsDays',
      'login_activity',
      'usage_events',
      'privacy_audit_logs',
      'deletion_requests'
    ]) {
      const re = new RegExp(`match /${col}/\\{[^}]+\\} \\{[\\s\\S]*?\\n    \\}`);
      const block = rules.match(re);
      assert.ok(block, `Expected rule block for ${col}`);
      assert.equal(block![0].includes('isSuperAdmin()'), false, `${col} must never allow isSuperAdmin()`);
    }

    // Default fallback must strictly deny all unmatched paths
    assert.ok(
      rules.includes('match /{document=**} {\n      allow read, write: if false;\n    }'),
      'Default catch-all rule must deny all reads and writes'
    );

    // school_registration_stats must enforce strict zero-PII field allowlist
    assert.ok(
      rules.includes("data.keys().hasOnly(['scopeId', 'institutionName', 'workspaceType', 'studentCount', 'createdAt', 'updatedAt', 'updatedByUid'])"),
      'school_registration_stats must restrict fields to zero-PII allowlist'
    );
  });

  it('keeps fitnessService and compositeEvaluationService free of Super Admin global data queries and __super_all__ caches', () => {
    const fitness = read('services/fitnessService.ts');
    const composite = read('services/compositeEvaluationService.ts');
    const cache = read('services/offlineCacheService.ts');

    assert.equal(fitness.includes('__super_all__'), false);
    assert.equal(fitness.includes('isSuper &&'), false);
    assert.equal(fitness.includes('if (isSuperAdmin)'), false);
    assert.equal(composite.includes('isBrandSuperAdmin'), false);
    assert.equal(cache.includes('clearSuperAdminCrossTenantCache'), true);
  });

  it('isolates Super Admin UI & components from other schools student, fitness, login, or download details', () => {
    const superService = read('services/superAdminService.ts');
    const superDash = read('components/SuperAdminDashboard.tsx');
    const schoolAdmin = read('components/SchoolAdmin.tsx');
    const app = read('App.tsx');

    // superAdminService must only fetch institution names/types, stats counts, and feedback
    for (const forbidden of [
      "collection(db, 'students')",
      "collection(db, 'results')",
      "collection(db, 'teams')",
      "collection(db, 'users')",
      "collection(db, 'schoolMembers')",
      "collection(db, 'workloads')",
      "collection(db, 'usage_events')",
      "collection(db, 'login_activity')",
      "collection(db, 'tournaments')"
    ]) {
      assert.equal(superService.includes(forbidden), false, `superAdminService must not query ${forbidden}`);
    }

    assert.equal(superDash.includes('Live Teacher Logins'), false);
    assert.equal(superDash.includes('Recent Downloads'), false);
    assert.equal(superDash.includes('subscribeToRecentLogins'), false);

    assert.equal(schoolAdmin.includes('getAllRegisteredUsers'), false);
    assert.equal(schoolAdmin.includes('subscribeToRecentLogins'), false);
    assert.equal(schoolAdmin.includes('schools[0].id'), false);

    assert.equal(app.includes('clearSuperAdminCrossTenantCache'), true);

    // Ensure no component falls back to master_registry
    for (const file of [
      'components/FitnessDashboard.tsx',
      'components/StudentManagement.tsx',
      'components/PrincipalDashboard.tsx',
      'components/PracticalAssessmentHub.tsx',
      'components/fitness/AICameraFitnessModule.tsx',
      'components/FitnessTests.tsx',
      'components/SportsDayTracker.tsx',
      'components/GlobalSearch.tsx'
    ]) {
      const content = read(file);
      assert.equal(content.includes('master_registry'), false, `${file} must not reference master_registry`);
      assert.equal(content.includes('Super Admin Dashboard'), false, `${file} must not show Super Admin Dashboard mode`);
    }
  });
});
