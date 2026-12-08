import type { CoachingSportId, PlayerAssessmentRecord } from './academyService.ts';
import type { StandardizedTestGuidelineResult } from './coachingAiService.ts';

export const LOCAL_ACADEMY_DB_NAME = 'localAcademyStore';
export const LOCAL_ACADEMY_DB_VERSION = 1;

export interface LocalVideoClipRecord {
  assessmentId: string;
  playerId: string;
  playerName?: string;
  sport: CoachingSportId | string;
  testId: string;
  testName: string;
  mimeType: string;
  durationSec: number;
  sizeBytes: number;
  blob: Blob;
  createdAt: string;
}

export type LocalVideoClipMetadata = Omit<LocalVideoClipRecord, 'blob'>;

export interface SavedTestGuidelineRecord {
  key: string;
  sport: CoachingSportId | string;
  testId: string;
  age: number;
  guideline: StandardizedTestGuidelineResult;
  cameraPlacementDistance?: string;
  updatedAt: string;
}

export interface StoredSkillAssessmentRecord extends PlayerAssessmentRecord {
  testId?: string;
  testName?: string;
  score?: number;
  unit?: string;
  lowerIsBetter?: boolean;
  formScore?: number;
  scoringMode?: 'virtual_gate' | 'rep_posture' | 'manual';
  hasLocalClip?: boolean;
  videoClipAssessmentId?: string;
}

export interface LocalAcademyStorageStats {
  clipCount: number;
  totalBytes: number;
  totalMB: number;
  guidelineCount: number;
  assessmentCount: number;
}

const STORE_CLIPS = 'localVideoClips';
const STORE_GUIDELINES = 'savedTestGuidelines';
const STORE_ASSESSMENTS = 'skillAssessments';

// Graceful in-memory fallback when IndexedDB is unavailable (e.g. Node unit tests or restricted SSR)
const memoryClips = new Map<string, LocalVideoClipRecord>();
const memoryGuidelines = new Map<string, SavedTestGuidelineRecord>();
const memoryAssessments = new Map<string, StoredSkillAssessmentRecord>();

function hasBrowserIndexedDB(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openAcademyDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasBrowserIndexedDB()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }

    const request = indexedDB.open(LOCAL_ACADEMY_DB_NAME, LOCAL_ACADEMY_DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_CLIPS)) {
        const clipStore = db.createObjectStore(STORE_CLIPS, { keyPath: 'assessmentId' });
        clipStore.createIndex('createdAt', 'createdAt', { unique: false });
        clipStore.createIndex('playerId', 'playerId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_GUIDELINES)) {
        const guideStore = db.createObjectStore(STORE_GUIDELINES, { keyPath: 'key' });
        guideStore.createIndex('sport', 'sport', { unique: false });
        guideStore.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_ASSESSMENTS)) {
        const assessStore = db.createObjectStore(STORE_ASSESSMENTS, { keyPath: 'id' });
        assessStore.createIndex('playerId', 'playerId', { unique: false });
        assessStore.createIndex('assessmentDate', 'assessmentDate', { unique: false });
        assessStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open localAcademyStore'));
  });
}

async function withStore<T>(
  storeName: string,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openAcademyDatabase();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const req = executor(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error(`IndexedDB ${storeName} operation failed`));
    tx.oncomplete = () => db.close();
    tx.onabort = () => {
      db.close();
      reject(tx.error || new Error(`IndexedDB ${storeName} transaction aborted`));
    };
  });
}

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  const db = await openAcademyDatabase();
  return new Promise<T[]>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve(Array.isArray(req.result) ? (req.result as T[]) : []);
    req.onerror = () => reject(req.error || new Error(`IndexedDB getAll failed on ${storeName}`));
    tx.oncomplete = () => db.close();
  });
}

export function buildGuidelineCacheKey(sport: string, testId: string, age: number): string {
  const safeAge = Number.isFinite(age) ? Math.max(6, Math.min(18, Math.round(age))) : 12;
  const ageBand = safeAge <= 8 ? 'u8' : safeAge <= 11 ? 'u11' : safeAge <= 14 ? 'u14' : 'u18';
  return `${String(sport).toLowerCase()}_${String(testId).toLowerCase()}_${ageBand}`;
}

export const localAcademyStore = {
  // -----------------------------------------------------------------------
  // 1. LOCAL VIDEO CLIPS (STRICTLY BROWSER INDEXEDDB - NEVER FIREBASE)
  // -----------------------------------------------------------------------
  async saveVideoClip(record: LocalVideoClipRecord): Promise<LocalVideoClipRecord> {
    const normalized: LocalVideoClipRecord = {
      ...record,
      sizeBytes: record.sizeBytes || record.blob?.size || 0,
      createdAt: record.createdAt || new Date().toISOString(),
    };

    if (!hasBrowserIndexedDB()) {
      memoryClips.set(normalized.assessmentId, normalized);
      return normalized;
    }

    try {
      await withStore(STORE_CLIPS, 'readwrite', (store) => store.put(normalized));
    } catch (err) {
      console.warn('IndexedDB saveVideoClip fallback to memory:', err);
      memoryClips.set(normalized.assessmentId, normalized);
    }
    return normalized;
  },

  async getVideoClip(assessmentId: string): Promise<LocalVideoClipRecord | null> {
    if (!assessmentId) return null;
    if (!hasBrowserIndexedDB()) {
      return memoryClips.get(assessmentId) || null;
    }

    try {
      const rec = await withStore<LocalVideoClipRecord | undefined>(STORE_CLIPS, 'readonly', (store) =>
        store.get(assessmentId)
      );
      return rec || memoryClips.get(assessmentId) || null;
    } catch {
      return memoryClips.get(assessmentId) || null;
    }
  },

  async getAllVideoClipsMetadata(): Promise<LocalVideoClipMetadata[]> {
    let items: LocalVideoClipRecord[] = [];
    if (!hasBrowserIndexedDB()) {
      items = Array.from(memoryClips.values());
    } else {
      try {
        items = await getAllFromStore<LocalVideoClipRecord>(STORE_CLIPS);
      } catch {
        items = Array.from(memoryClips.values());
      }
    }

    return items
      .map(({ blob: _blob, ...meta }) => meta)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async deleteVideoClip(assessmentId: string): Promise<void> {
    memoryClips.delete(assessmentId);
    if (!hasBrowserIndexedDB()) return;
    try {
      await withStore(STORE_CLIPS, 'readwrite', (store) => store.delete(assessmentId));
    } catch {
      // Ignore delete error
    }
  },

  async clearOldVideoClips(keepLatestCount = 5): Promise<{ deletedCount: number; freedBytes: number }> {
    const clips = await this.getAllVideoClipsMetadata();
    const sorted = [...clips].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const toDelete = sorted.slice(Math.max(0, keepLatestCount));
    let freedBytes = 0;
    for (const clip of toDelete) {
      freedBytes += clip.sizeBytes || 0;
      await this.deleteVideoClip(clip.assessmentId);
    }
    return { deletedCount: toDelete.length, freedBytes };
  },

  async clearAllVideoClips(): Promise<{ deletedCount: number; freedBytes: number }> {
    return this.clearOldVideoClips(0);
  },

  // -----------------------------------------------------------------------
  // 2. SAVED TEST GUIDELINES (OFFLINE FIELD CACHE)
  // -----------------------------------------------------------------------
  async saveGuideline(record: SavedTestGuidelineRecord): Promise<void> {
    const normalized: SavedTestGuidelineRecord = {
      ...record,
      updatedAt: record.updatedAt || new Date().toISOString(),
    };
    memoryGuidelines.set(normalized.key, normalized);
    if (!hasBrowserIndexedDB()) return;

    try {
      await withStore(STORE_GUIDELINES, 'readwrite', (store) => store.put(normalized));
    } catch {
      // Memory fallback already populated
    }
  },

  async getGuideline(key: string): Promise<SavedTestGuidelineRecord | null> {
    if (!key) return null;
    if (!hasBrowserIndexedDB()) {
      return memoryGuidelines.get(key) || null;
    }

    try {
      const rec = await withStore<SavedTestGuidelineRecord | undefined>(STORE_GUIDELINES, 'readonly', (store) =>
        store.get(key)
      );
      return rec || memoryGuidelines.get(key) || null;
    } catch {
      return memoryGuidelines.get(key) || null;
    }
  },

  async getAllGuidelines(): Promise<SavedTestGuidelineRecord[]> {
    if (!hasBrowserIndexedDB()) {
      return Array.from(memoryGuidelines.values());
    }
    try {
      return await getAllFromStore<SavedTestGuidelineRecord>(STORE_GUIDELINES);
    } catch {
      return Array.from(memoryGuidelines.values());
    }
  },

  // -----------------------------------------------------------------------
  // 3. SKILL ASSESSMENTS (DURABLE BROWSER PERSISTENCE)
  // -----------------------------------------------------------------------
  async saveSkillAssessment(record: StoredSkillAssessmentRecord): Promise<StoredSkillAssessmentRecord> {
    const normalized: StoredSkillAssessmentRecord = {
      ...record,
      createdAt: record.createdAt || new Date().toISOString(),
    };
    memoryAssessments.set(normalized.id, normalized);

    if (!hasBrowserIndexedDB()) {
      return normalized;
    }

    try {
      await withStore(STORE_ASSESSMENTS, 'readwrite', (store) => store.put(normalized));
    } catch (err) {
      console.warn('IndexedDB saveSkillAssessment warning:', err);
    }
    return normalized;
  },

  async getAllSkillAssessments(): Promise<StoredSkillAssessmentRecord[]> {
    let rows: StoredSkillAssessmentRecord[] = [];
    if (!hasBrowserIndexedDB()) {
      rows = Array.from(memoryAssessments.values());
    } else {
      try {
        rows = await getAllFromStore<StoredSkillAssessmentRecord>(STORE_ASSESSMENTS);
      } catch {
        rows = Array.from(memoryAssessments.values());
      }
    }

    return rows.sort(
      (a, b) =>
        new Date(b.assessmentDate || b.createdAt).getTime() -
        new Date(a.assessmentDate || a.createdAt).getTime()
    );
  },

  async getSkillAssessmentsForPlayer(playerId: string): Promise<StoredSkillAssessmentRecord[]> {
    if (!playerId) return [];
    const all = await this.getAllSkillAssessments();
    return all
      .filter((item) => item.playerId === playerId)
      .sort(
        (a, b) =>
          new Date(a.assessmentDate || a.createdAt).getTime() -
          new Date(b.assessmentDate || b.createdAt).getTime()
      );
  },

  async deleteSkillAssessment(id: string): Promise<void> {
    memoryAssessments.delete(id);
    if (!hasBrowserIndexedDB()) return;
    try {
      await withStore(STORE_ASSESSMENTS, 'readwrite', (store) => store.delete(id));
    } catch {
      // Ignore error
    }
  },

  async getStorageStats(): Promise<LocalAcademyStorageStats> {
    const [clips, guidelines, assessments] = await Promise.all([
      this.getAllVideoClipsMetadata(),
      this.getAllGuidelines(),
      this.getAllSkillAssessments(),
    ]);
    const totalBytes = clips.reduce((acc, c) => acc + (c.sizeBytes || 0), 0);
    return {
      clipCount: clips.length,
      totalBytes,
      totalMB: Number((totalBytes / (1024 * 1024)).toFixed(2)),
      guidelineCount: guidelines.length,
      assessmentCount: assessments.length,
    };
  },

  __resetMemoryStoreForTests(): void {
    memoryClips.clear();
    memoryGuidelines.clear();
    memoryAssessments.clear();
  },
};
