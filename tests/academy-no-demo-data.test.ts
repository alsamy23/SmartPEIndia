import { describe, it, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ACADEMY_DEMO_PURGED_FLAG_KEY,
  ACADEMY_STORAGE_KEYS,
  isLegacyDemoPlayer,
  isLegacyDemoAssessment,
  isLegacyDemoBatch,
  isLegacyDemoCoachProfile,
  purgeLegacyAcademyDemoStorage,
} from '../utils/academyDemoPurge.ts';

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length(): number {
    return this.data.size;
  }
  clear(): void {
    this.data.clear();
  }
  getItem(key: string): string | null {
    return this.data.has(key) ? this.data.get(key)! : null;
  }
  key(index: number): string | null {
    return Array.from(this.data.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
  setItem(key: string, value: string): void {
    this.data.set(key, String(value));
  }
}

describe('Coaching & Academy Demo Data Purge', () => {
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
    (globalThis as unknown as { localStorage: Storage }).localStorage = storage;
    (globalThis as unknown as { window?: Record<string, unknown> }).window = {
      localStorage: storage,
      dispatchEvent: () => true,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
  });

  after(async () => {
    try {
      const { getApps, deleteApp } = await import('firebase/app');
      await Promise.all(getApps().map((app) => deleteApp(app)));
    } catch {
      // Ignore if firebase app was not initialized
    }
  });

  it('removes all 6 legacy demo players, secondary seed players, assessments, batches, reports, and fake coach profile on first run', () => {
    const legacyPlayers = [
      { id: 'player-fb-01', name: 'Aarav Sharma', sport: 'football' },
      { id: 'player-fb-02', name: 'Diya Patel', sport: 'football' },
      { id: 'player-bb-01', name: 'Rohan Deshmukh', sport: 'basketball' },
      { id: 'player-ck-01', name: 'Karan Mehra', sport: 'cricket' },
      { id: 'player-ch-01', name: 'Ananya Iyer', sport: 'chess' },
      { id: 'player-bm-01', name: 'Sameer Verma', sport: 'badminton' },
      { id: 'ath_101', fullName: 'Aarav Sharma', sport: 'football' },
      { id: 'ath_104', fullName: 'Ananya Reddy', sport: 'badminton' },
      { id: 'fb-1', name: 'Aarav Sharma', sport: 'football' },
      { id: 'fb-8', name: 'Sameer Verma', sport: 'football' },
      // CSV-imported demo player without seed metadata (wiped on first run before flag is set)
      { id: 'csv-999', name: 'Rohan Deshmukh', sport: 'basketball', coachName: '' },
      // Real athlete must stay untouched
      { id: 'real-ath-1', name: 'Meera Nair', sport: 'tennis', coachName: 'Coach Priya Menon' },
    ];

    const legacyAssessments = [
      { id: 'assess-aarav-01', playerId: 'player-fb-01', playerName: 'Aarav Sharma', overallScore: 74 },
      { id: 'assess-aarav-02', playerId: 'player-fb-01', playerName: 'Aarav Sharma', overallScore: 80 },
      { id: 'assess-aarav-03', playerId: 'player-fb-01', playerName: 'Aarav Sharma', overallScore: 84 },
      { id: 'custom-assess-for-csv-demo', playerId: 'csv-999', playerName: 'Rohan Deshmukh', overallScore: 68 },
      { id: 'real-assess-1', playerId: 'real-ath-1', playerName: 'Meera Nair', overallScore: 72 },
    ];

    const legacyBatches = [
      { id: 'batch-u12-fb', name: 'Football Development - U12 Squad', playerIds: ['player-fb-01', 'player-fb-02'] },
      { id: 'batch-u14-fb', name: 'Junior Strikers - U14 Batch', playerIds: ['player-fb-02'] },
      { id: 'batch-u14-bb', name: 'Hoops Excellence - U14 Squad', playerIds: ['player-bb-01'] },
      { id: 'real-batch-1', name: 'Morning Tennis Squad', playerIds: ['real-ath-1', 'player-fb-01'] },
    ];

    storage.setItem(ACADEMY_STORAGE_KEYS.PLAYERS, JSON.stringify(legacyPlayers));
    storage.setItem(ACADEMY_STORAGE_KEYS.ASSESSMENTS, JSON.stringify(legacyAssessments));
    storage.setItem(ACADEMY_STORAGE_KEYS.BATCHES, JSON.stringify(legacyBatches));
    storage.setItem(ACADEMY_STORAGE_KEYS.LEGACY_ASSESSMENTS_V1, JSON.stringify([legacyAssessments[0]]));
    storage.setItem(ACADEMY_STORAGE_KEYS.LEGACY_ACADEMIC_ATHLETES_V1, JSON.stringify([legacyPlayers[0]]));
    storage.setItem(ACADEMY_STORAGE_KEYS.COACHING_ATHLETES, JSON.stringify([legacyPlayers[6]]));
    storage.setItem(
      ACADEMY_STORAGE_KEYS.COACH_PROFILE,
      JSON.stringify({
        coachName: 'Coach Suresh Nair',
        programName: 'Pinnacle Sports Coaching Academy & After-School Club',
      })
    );
    storage.setItem(
      'smartpe_academy_cached_report_player-fb-01',
      JSON.stringify({ playerId: 'player-fb-01', playerName: 'Aarav Sharma' })
    );
    storage.setItem(
      'smartpe_academy_cached_report_real-ath-1',
      JSON.stringify({ playerId: 'real-ath-1', playerName: 'Meera Nair' })
    );

    const res = purgeLegacyAcademyDemoStorage({ storage });
    assert.equal(res.changed, true);
    assert.equal(storage.getItem(ACADEMY_DEMO_PURGED_FLAG_KEY), 'true');

    const remainingPlayers = JSON.parse(storage.getItem(ACADEMY_STORAGE_KEYS.PLAYERS) || '[]');
    assert.deepEqual(
      remainingPlayers.map((p: { id: string }) => p.id),
      ['real-ath-1']
    );

    const remainingAssessments = JSON.parse(storage.getItem(ACADEMY_STORAGE_KEYS.ASSESSMENTS) || '[]');
    assert.deepEqual(
      remainingAssessments.map((a: { id: string }) => a.id),
      ['real-assess-1']
    );

    const remainingBatches = JSON.parse(storage.getItem(ACADEMY_STORAGE_KEYS.BATCHES) || '[]');
    assert.equal(remainingBatches.length, 1);
    assert.equal(remainingBatches[0].id, 'real-batch-1');
    assert.deepEqual(remainingBatches[0].playerIds, ['real-ath-1']);

    assert.equal(storage.getItem(ACADEMY_STORAGE_KEYS.LEGACY_ASSESSMENTS_V1), null);
    assert.equal(storage.getItem(ACADEMY_STORAGE_KEYS.LEGACY_ACADEMIC_ATHLETES_V1), null);
    assert.deepEqual(JSON.parse(storage.getItem(ACADEMY_STORAGE_KEYS.COACHING_ATHLETES) || '[]'), []);
    assert.equal(storage.getItem(ACADEMY_STORAGE_KEYS.COACH_PROFILE), null);
    assert.equal(storage.getItem('smartpe_academy_cached_report_player-fb-01'), null);
    assert.notEqual(storage.getItem('smartpe_academy_cached_report_real-ath-1'), null);
  });

  it('after initial purge flag is set, strips legacy seed IDs/signatures while preserving a future real student with a common name', () => {
    storage.setItem(ACADEMY_DEMO_PURGED_FLAG_KEY, 'true');
    const customCoach = {
      coachName: 'Coach Priya Menon',
      programName: 'Kochi Youth Sports Club',
    };
    storage.setItem(ACADEMY_STORAGE_KEYS.COACH_PROFILE, JSON.stringify(customCoach));
    storage.setItem(
      ACADEMY_STORAGE_KEYS.PLAYERS,
      JSON.stringify([
        { id: 'player-fb-01', name: 'Aarav Sharma', sport: 'football' },
        { id: 'reimported-seed', name: 'Diya Patel', coachName: 'Coach Vikram Roy', sport: 'football' },
        { id: 'real-new-student', name: 'Aarav Sharma', coachName: 'Coach Priya Menon', sport: 'cricket' },
      ])
    );

    purgeLegacyAcademyDemoStorage({ storage });

    const remainingPlayers = JSON.parse(storage.getItem(ACADEMY_STORAGE_KEYS.PLAYERS) || '[]');
    assert.deepEqual(
      remainingPlayers.map((p: { id: string }) => p.id),
      ['real-new-student']
    );
    assert.deepEqual(JSON.parse(storage.getItem(ACADEMY_STORAGE_KEYS.COACH_PROFILE) || '{}'), customCoach);

    // Explicit predicate checks
    assert.equal(isLegacyDemoPlayer({ name: 'Cadet Football Exemplar' }), true);
    assert.equal(isLegacyDemoAssessment({ id: 'sample-123' }), true);
    assert.equal(isLegacyDemoBatch({ id: 'batch-u12-fb' }), true);
    assert.equal(isLegacyDemoCoachProfile(customCoach), false);
    assert.equal(
      isLegacyDemoCoachProfile({ programName: 'Pinnacle Sports Coaching Academy & After-School Club' }),
      true
    );
  });

  it('returns empty collections from sportsCoachingService, academyService, and Excel progress helper on fresh storage', async () => {
    const sportsMod = await import('../services/sportsCoachingService.ts');
    assert.deepEqual(sportsMod.sportsCoachingService.getAllAthletes(), []);
    assert.deepEqual(sportsMod.sportsCoachingService.getAllAssessments(), []);
    const defaultProfile = sportsMod.sportsCoachingService.getCoachProfile();
    assert.equal(isLegacyDemoCoachProfile(defaultProfile), false);

    // Try importing academyService & coachingExcelReportService if Firebase config resolves cleanly in Node
    const academyMod = await import('../services/academyService.ts');
    assert.deepEqual(academyMod.academyService.getPlayers(), []);
    assert.deepEqual(academyMod.academyService.getAssessments(), []);
    assert.deepEqual(academyMod.academyService.getBatches(), []);

    const excelMod = await import('../services/coachingExcelReportService.ts');
    const emptyProgress = excelMod.coachingExcelReportService.getStudentProgressData([], []);
    assert.deepEqual(emptyProgress.items, []);
    const filteredProgress = excelMod.coachingExcelReportService.getStudentProgressData(
      [
        {
          id: 'player-fb-01',
          name: 'Aarav Sharma',
          sport: 'football',
          age: 12,
          gender: 'Male',
          dob: '',
          position: 'Forward',
          dominantSide: 'Right',
          batchOrTeam: '',
          coachName: 'Coach Vikram Roy',
          createdAt: '',
          updatedAt: '',
        } as never,
      ],
      []
    );
    assert.deepEqual(filteredProgress.items, []);
  });

  it('contains zero demo player/coach names in coaching source files and preserves the exact tagline', () => {
    const root = process.cwd();
    const coachingDir = path.join(root, 'components', 'coaching');
    const tsxFiles = fs
      .readdirSync(coachingDir)
      .filter((f) => f.endsWith('.tsx'))
      .map((f) => path.join(coachingDir, f));

    const targetFiles = [
      path.join(root, 'services', 'academyService.ts'),
      path.join(root, 'services', 'sportsCoachingService.ts'),
      ...tsxFiles,
    ];

    const forbidden = [
      'Aarav Sharma',
      'Diya Patel',
      'Rohan Deshmukh',
      'Karan Mehra',
      'Ananya Iyer',
      'Sameer Verma',
      'Ananya Reddy',
      'Coach Vikram Roy',
      'Coach Suresh Nair',
      'Pinnacle Sports Coaching',
      'Cadet Football Exemplar',
      'PLAN SMARTER. COACH BETTER.',
      'Plan Smarter. Coach Better.',
    ];

    for (const filePath of targetFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      for (const term of forbidden) {
        assert.equal(
          content.includes(term),
          false,
          `Found forbidden demo/tagline string "${term}" in ${path.relative(root, filePath)}`
        );
      }
    }

    const coachingDashboardContent = fs.readFileSync(
      path.join(root, 'components', 'coaching', 'CoachingDashboard.tsx'),
      'utf8'
    );
    assert.equal(
      coachingDashboardContent.includes('Plan Smarter. Teach Better.'),
      true,
      'Expected exact tagline "Plan Smarter. Teach Better." in components/coaching/CoachingDashboard.tsx'
    );

    const taglineFiles = [
      path.join(root, 'components', 'Dashboard.tsx'),
      path.join(root, 'components', 'Logo.tsx'),
      path.join(root, 'components', 'SiteNavigation.tsx'),
    ];
    for (const filePath of taglineFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      assert.equal(
        content.toLowerCase().includes('plan smarter. teach better.'),
        true,
        `Expected tagline "Plan Smarter. Teach Better." in ${path.relative(root, filePath)}`
      );
    }
  });
});
