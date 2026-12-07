import { SchoolMember, isBrandSuperAdmin } from '../types.ts';

export type UserAccessLevel = 'super_admin' | 'school_admin' | 'teacher' | 'guest';

export type SchoolAdminSection =
  | 'profile'
  | 'access'
  | 'ocr'
  | 'seo'
  | 'privacy'
  | 'directory'
  | 'hod_desk';

export interface AccessLevelMeta {
  levelNumber: 0 | 1 | 2 | 3;
  level: UserAccessLevel;
  label: string;
  shortLabel: string;
  description: string;
  badgeClassName: string;
  darkBadgeClassName: string;
  canManageSchoolBranding: boolean;
  canManageStaffRoles: boolean;
  canManageTimetableOcr: boolean;
  canManageSeo: boolean;
  canDeleteWholeSchool: boolean;
  canEditHodDesk: boolean;
  canAccessSuperAdminPortal: boolean;
}

export interface MinimalAuthUser {
  uid?: string | null;
  email?: string | null;
  emailVerified?: boolean;
}

/**
 * Strict verified Super Admin check:
 * Requires BOTH verified email flag (`emailVerified === true`) AND allowlisted brand email.
 */
export function isVerifiedSuperAdmin(user?: MinimalAuthUser | null): boolean {
  return Boolean(user && user.emailVerified === true && isBrandSuperAdmin(user.email));
}

/**
 * Resolves the authoritative 3-level access tier for an authenticated user:
 *  - Level 3 ('super_admin'): Verified brand email on allowlist (`alsamy36@gmail.com`, `@smartpeindia.app`)
 *  - Level 2 ('school_admin'): Assigned `role === 'admin'` on their school or creator (`schoolAdminId === uid`)
 *  - Level 1 ('teacher'): Invited PE teacher (`role === 'teacher'`) or personal solo teacher workspace
 *  - Level 0 ('guest'): Unauthenticated visitor
 */
export function resolveUserAccessLevel(params: {
  user?: MinimalAuthUser | null;
  member?: SchoolMember | null;
  schoolAdminId?: string | null;
}): UserAccessLevel {
  const { user, member, schoolAdminId } = params;
  if (!user || !user.uid) {
    return 'guest';
  }

  if (isVerifiedSuperAdmin(user)) {
    return 'super_admin';
  }

  const schoolId = member?.schoolId || '';
  const isPersonalWorkspace = !schoolId || schoolId.startsWith('personal_');

  if (!isPersonalWorkspace) {
    if (member?.role === 'admin' || (schoolAdminId && schoolAdminId === user.uid)) {
      return 'school_admin';
    }
    return 'teacher';
  }

  // Solo teacher using a personal workspace (no multi-staff school created yet)
  return 'teacher';
}

export function getAccessLevelMeta(level: UserAccessLevel): AccessLevelMeta {
  switch (level) {
    case 'super_admin':
      return {
        levelNumber: 3,
        level: 'super_admin',
        label: 'Level 3 · Super Admin',
        shortLabel: 'L3 Super Admin',
        description:
          'Platform oversight: institution & student count registry, GA4 telemetry, teacher feedback, error logs, and brand email console (zero cross-school student PII).',
        badgeClassName: 'bg-emerald-100 text-emerald-900 border-emerald-400',
        darkBadgeClassName: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
        canManageSchoolBranding: false,
        canManageStaffRoles: false,
        canManageTimetableOcr: false,
        canManageSeo: false,
        canDeleteWholeSchool: false,
        canEditHodDesk: false,
        canAccessSuperAdminPortal: true,
      };
    case 'school_admin':
      return {
        levelNumber: 2,
        level: 'school_admin',
        label: 'Level 2 · School Admin',
        shortLabel: 'L2 School Admin',
        description:
          'School administrator / Principal / HoD: manage school branding, invite or promote/demote teachers by email, upload master timetable OCR, configure SEO, and edit HoD Desk.',
        badgeClassName: 'bg-indigo-100 text-indigo-900 border-indigo-400',
        darkBadgeClassName: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/50',
        canManageSchoolBranding: true,
        canManageStaffRoles: true,
        canManageTimetableOcr: true,
        canManageSeo: true,
        canDeleteWholeSchool: true,
        canEditHodDesk: true,
        canAccessSuperAdminPortal: false,
      };
    case 'teacher':
      return {
        levelNumber: 1,
        level: 'teacher',
        label: 'Level 1 · PE Teacher',
        shortLabel: 'L1 Teacher',
        description:
          'Assigned PE teacher or solo educator: run AI Camera Fitness tests, lesson & yearly planners, manage own/assigned students, and export own assessment reports.',
        badgeClassName: 'bg-amber-100 text-amber-900 border-amber-400',
        darkBadgeClassName: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
        canManageSchoolBranding: false,
        canManageStaffRoles: false,
        canManageTimetableOcr: false,
        canManageSeo: false,
        canDeleteWholeSchool: false,
        canEditHodDesk: false,
        canAccessSuperAdminPortal: false,
      };
    default:
      return {
        levelNumber: 0,
        level: 'guest',
        label: 'Guest Educator',
        shortLabel: 'Guest',
        description: 'Explore public lesson planners, CBSE PE tools, and fitness calculators before signing in.',
        badgeClassName: 'bg-slate-100 text-slate-700 border-slate-300',
        darkBadgeClassName: 'bg-white/10 text-slate-300 border-white/20',
        canManageSchoolBranding: false,
        canManageStaffRoles: false,
        canManageTimetableOcr: false,
        canManageSeo: false,
        canDeleteWholeSchool: false,
        canEditHodDesk: false,
        canAccessSuperAdminPortal: false,
      };
  }
}

export function canPerformSchoolAdminAction(
  level: UserAccessLevel,
  section: SchoolAdminSection,
  isPersonalWorkspace = false
): boolean {
  if (section === 'directory') {
    return level === 'super_admin';
  }
  if (level === 'school_admin') {
    return true;
  }
  // Solo teacher in their own personal workspace may configure their personal profile/SEO/privacy/OCR/HoD desk
  if (level === 'teacher' && isPersonalWorkspace) {
    return section === 'profile' || section === 'seo' || section === 'privacy' || section === 'ocr' || section === 'hod_desk';
  }
  // Teacher inside a shared school only accesses their own personal Data & Privacy summary
  if (level === 'teacher' && !isPersonalWorkspace) {
    return section === 'privacy';
  }
  // Verified Super Admin accesses Data & Privacy summary (plus Institution Directory handled above)
  if (level === 'super_admin') {
    return section === 'privacy';
  }
  return false;
}

export interface AccessLevelMatrixRow {
  levelNumber: 1 | 2 | 3;
  levelKey: Exclude<UserAccessLevel, 'guest'>;
  title: string;
  emailAssignmentRule: string;
  scope: string;
  capabilities: string[];
  restrictions: string[];
}

export const ACCESS_LEVEL_MATRIX: AccessLevelMatrixRow[] = [
  {
    levelNumber: 1,
    levelKey: 'teacher',
    title: 'Level 1 · PE Teacher',
    emailAssignmentRule: 'Invited by School Admin email (role: "teacher") or solo educator login',
    scope: 'Assigned school classes or personal solo workspace',
    capabilities: [
      'Run AI Camera Fitness tests, Khelo India norms & CBSE 30M practicals',
      'Create & export student rosters, fitness results, and lesson plans',
      'View Principal Board View in read-only mode & manage own Data & Privacy',
    ],
    restrictions: [
      'Cannot invite/remove staff or change teacher/admin roles',
      'Cannot alter school branding, master OCR schedules, SEO, or delete whole school',
    ],
  },
  {
    levelNumber: 2,
    levelKey: 'school_admin',
    title: 'Level 2 · School Admin (Principal / HoD)',
    emailAssignmentRule: 'School creator email OR promoted by a School Admin (role: "admin")',
    scope: 'Strictly their own registered school (zero access to other schools)',
    capabilities: [
      'Assign Level 1 (Teacher) & Level 2 (School Admin) access by verified email',
      'Manage official school branding/logo, master timetable OCR, & HoD Desk targets',
      'Full Principal oversight across all classes + school-wide data export/deletion',
    ],
    restrictions: [
      'Cannot view or modify other schools or academies',
      'Cannot access Super Admin platform logs, registry, or brand console',
    ],
  },
  {
    levelNumber: 3,
    levelKey: 'super_admin',
    title: 'Level 3 · Super Admin (Platform Owner)',
    emailAssignmentRule: 'Verified allowlisted brand emails (email_verified == true required)',
    scope: 'Platform registry, telemetry, support, and operational diagnostics only',
    capabilities: [
      'Super Admin Hub: registered school & academy names + numeric student totals',
      'System Error Logs, Teacher Feedback, GA4 Analytics & Brand Email Console',
      'Delete orphaned/spam school or academy workspaces if required',
    ],
    restrictions: [
      'Zero read/write access to any school student, staff, fitness, or athlete PII',
      'Never auto-creates a dummy school or pollutes school branding on login',
    ],
  },
];
