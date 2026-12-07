import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ACCESS_LEVEL_MATRIX,
  canPerformSchoolAdminAction,
  getAccessLevelMeta,
  isVerifiedSuperAdmin,
  resolveUserAccessLevel
} from '../utils/accessControl.ts';

function read(relPath: string): string {
  return fs.readFileSync(path.resolve(relPath), 'utf8');
}

describe('SmartPE 3-Level Email-Mapped RBAC Access Control', () => {
  it('enforces verified email + allowlist for Level 3 Super Admin', () => {
    assert.equal(
      isVerifiedSuperAdmin({ uid: 'sa1', email: 'AlSamy36@gmail.com', emailVerified: true }),
      true
    );
    assert.equal(
      isVerifiedSuperAdmin({ uid: 'sa2', email: 'admin@smartpeindia.app', emailVerified: true }),
      true
    );
    assert.equal(
      isVerifiedSuperAdmin({ uid: 'sa3', email: 'alsamy36@gmail.com', emailVerified: false }),
      false
    );
    assert.equal(
      isVerifiedSuperAdmin({ uid: 't1', email: 'principal@school.edu.in', emailVerified: true }),
      false
    );
    assert.equal(isVerifiedSuperAdmin(null), false);
  });

  it('resolves Guest, Level 1 Teacher, Level 1 Solo, Level 2 School Admin, and Level 3 Super Admin accurately', () => {
    assert.equal(resolveUserAccessLevel({ user: null }), 'guest');
    assert.equal(resolveUserAccessLevel({ user: {} }), 'guest');

    // Level 3 Super Admin overrides even if stale personal workspace exists
    assert.equal(
      resolveUserAccessLevel({
        user: { uid: 'sa_uid', email: 'alsamy36@gmail.com', emailVerified: true },
        member: {
          uid: 'sa_uid',
          schoolId: 'personal_sa_uid',
          email: 'alsamy36@gmail.com',
          displayName: 'Super Admin',
          role: 'teacher'
        }
      }),
      'super_admin'
    );

    // Unverified Super Admin email must NOT escalate to Level 3
    assert.equal(
      resolveUserAccessLevel({
        user: { uid: 'sa_unverified', email: 'alsamy36@gmail.com', emailVerified: false },
        member: null
      }),
      'teacher'
    );

    // Level 2 School Admin via explicit role === 'admin' on shared school
    assert.equal(
      resolveUserAccessLevel({
        user: { uid: 'hod_uid', email: 'hod@school.edu.in', emailVerified: true },
        member: {
          uid: 'hod_uid',
          schoolId: 'school_abc',
          email: 'hod@school.edu.in',
          displayName: 'HoD',
          role: 'admin'
        }
      }),
      'school_admin'
    );

    // Level 2 School Admin via schoolAdminId === user.uid (school creator)
    assert.equal(
      resolveUserAccessLevel({
        user: { uid: 'creator_uid', email: 'principal@school.edu.in', emailVerified: true },
        member: {
          uid: 'creator_uid',
          schoolId: 'school_creator_uid',
          email: 'principal@school.edu.in',
          displayName: 'Principal',
          role: 'teacher'
        },
        schoolAdminId: 'creator_uid'
      }),
      'school_admin'
    );

    // Level 1 Invited PE Teacher in shared school
    assert.equal(
      resolveUserAccessLevel({
        user: { uid: 'teacher_uid', email: 'pe@school.edu.in', emailVerified: true },
        member: {
          uid: 'teacher_uid',
          schoolId: 'school_abc',
          email: 'pe@school.edu.in',
          displayName: 'PE Teacher',
          role: 'teacher'
        },
        schoolAdminId: 'creator_uid'
      }),
      'teacher'
    );

    // Level 1 Solo Teacher in personal_${uid} workspace
    assert.equal(
      resolveUserAccessLevel({
        user: { uid: 'solo_uid', email: 'solo@school.edu.in', emailVerified: true },
        member: {
          uid: 'solo_uid',
          schoolId: 'personal_solo_uid',
          email: 'solo@school.edu.in',
          displayName: 'Solo Teacher',
          role: 'admin'
        }
      }),
      'teacher'
    );
  });

  it('enforces capability matrix and SchoolAdmin section permissions per access level', () => {
    const l3 = getAccessLevelMeta('super_admin');
    const l2 = getAccessLevelMeta('school_admin');
    const l1 = getAccessLevelMeta('teacher');
    const l0 = getAccessLevelMeta('guest');

    assert.equal(l3.levelNumber, 3);
    assert.equal(l3.canAccessSuperAdminPortal, true);
    assert.equal(l3.canManageStaffRoles, false);
    assert.equal(l3.canManageSchoolBranding, false);

    assert.equal(l2.levelNumber, 2);
    assert.equal(l2.canManageStaffRoles, true);
    assert.equal(l2.canManageSchoolBranding, true);
    assert.equal(l2.canEditHodDesk, true);
    assert.equal(l2.canAccessSuperAdminPortal, false);

    assert.equal(l1.levelNumber, 1);
    assert.equal(l1.canManageStaffRoles, false);
    assert.equal(l1.canManageSchoolBranding, false);
    assert.equal(l1.canEditHodDesk, false);
    assert.equal(l1.canAccessSuperAdminPortal, false);

    assert.equal(l0.levelNumber, 0);

    // Section gating
    assert.equal(canPerformSchoolAdminAction('super_admin', 'directory', false), true);
    assert.equal(canPerformSchoolAdminAction('super_admin', 'access', false), false);
    assert.equal(canPerformSchoolAdminAction('super_admin', 'profile', false), false);

    assert.equal(canPerformSchoolAdminAction('school_admin', 'profile', false), true);
    assert.equal(canPerformSchoolAdminAction('school_admin', 'access', false), true);
    assert.equal(canPerformSchoolAdminAction('school_admin', 'ocr', false), true);
    assert.equal(canPerformSchoolAdminAction('school_admin', 'seo', false), true);
    assert.equal(canPerformSchoolAdminAction('school_admin', 'hod_desk', false), true);
    assert.equal(canPerformSchoolAdminAction('school_admin', 'directory', false), false);

    assert.equal(canPerformSchoolAdminAction('teacher', 'privacy', false), true);
    assert.equal(canPerformSchoolAdminAction('teacher', 'access', false), false);
    assert.equal(canPerformSchoolAdminAction('teacher', 'profile', false), false);
    assert.equal(canPerformSchoolAdminAction('teacher', 'hod_desk', false), false);

    assert.equal(canPerformSchoolAdminAction('teacher', 'profile', true), true);
    assert.equal(canPerformSchoolAdminAction('teacher', 'seo', true), true);
    assert.equal(canPerformSchoolAdminAction('teacher', 'access', true), false);

    assert.equal(ACCESS_LEVEL_MATRIX.length, 3);
    assert.deepEqual(
      ACCESS_LEVEL_MATRIX.map((r) => r.levelNumber),
      [1, 2, 3]
    );
  });

  it('wires RBAC role resolution, Super Admin non-pollution, and invite claiming across services and UI', () => {
    const activitySrc = read('services/userActivityService.ts');
    const fitnessSrc = read('services/fitnessService.ts');
    const cacheSrc = read('services/offlineCacheService.ts');
    const authSrc = read('components/Auth.tsx');
    const schoolAdminSrc = read('components/SchoolAdmin.tsx');
    const principalSrc = read('components/PrincipalDashboard.tsx');
    const superDashSrc = read('components/SuperAdminDashboard.tsx');
    const appSrc = read('App.tsx');

    // Super Admin login hygiene: never creates bogus school_${uid} or writes school_name to localStorage
    assert.equal(activitySrc.includes("role: 'super_admin'"), true);
    assert.equal(activitySrc.includes("schoolName: 'SmartPE Platform Oversight'"), true);
    assert.equal(activitySrc.includes("localStorage.removeItem('smartpe_school_name')"), true);

    // Offline cache invalidation & invite claiming even from personal workspace
    assert.equal(cacheSrc.includes('clearMemberFromOfflineCache'), true);
    assert.equal(fitnessSrc.includes('claimPendingSchoolInvite'), true);
    assert.equal(fitnessSrc.includes('updateSchoolMemberRole'), true);

    // Auth flow checks verified Super Admin & avoids unverified schoolMembers claim write
    assert.equal(authSrc.includes('pendingInviteDocId'), true);
    assert.equal(authSrc.includes('fitnessService.getSchoolMember(user.uid)'), true);

    // SchoolAdmin provides Team & Roles management + 3-Level Plan Matrix + verified Super Admin check
    assert.equal(schoolAdminSrc.includes('ACCESS_LEVEL_MATRIX'), true);
    assert.equal(schoolAdminSrc.includes('handleUpdateMemberRole'), true);
    assert.equal(schoolAdminSrc.includes('auth.currentUser?.emailVerified === true && isBrandSuperAdmin'), true);

    // PrincipalDashboard gates HoD Desk editing via canPerformSchoolAdminAction
    assert.equal(principalSrc.includes("canPerformSchoolAdminAction(accessLevel, 'hod_desk'"), true);

    // SuperAdminDashboard provides Platform Registry / System Logs / Brand & Email Console navigation
    assert.equal(superDashSrc.includes('Platform Registry'), true);
    assert.equal(superDashSrc.includes('Brand &amp; Email Console'), true);

    // App resolves and renders access level badge in navigation
    assert.equal(appSrc.includes('resolveUserAccessLevel'), true);
    assert.equal(appSrc.includes('getAccessLevelMeta(accessLevel)'), true);
  });
});
