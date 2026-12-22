import { APP_CONSTANTS } from '../constants';
import type {
  NutritionEntry,
  RoutineTemplate,
  TrainingGoal,
  WorkoutSession,
} from '../models';

const DB_NAME = 'bigdawg_db';
const DB_VERSION = 1;

const STORES = {
  sessions: 'sessions',
  routines: 'routines',
  nutrition: 'nutrition',
  goals: 'goals',
} as const;

export interface BigDawgBackupPayload {
  exportedAtISO: string;
  version: number;
  sessions: WorkoutSession[];
  routines: RoutineTemplate[];
  nutrition: NutritionEntry[];
  goals: TrainingGoal[];
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this browser context.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORES.sessions)) {
        const sessionStore = db.createObjectStore(STORES.sessions, { keyPath: 'id' });
        sessionStore.createIndex('by_date', 'dateISO', { unique: false });
        sessionStore.createIndex('by_template', 'routineTemplateID', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.routines)) {
        db.createObjectStore(STORES.routines, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.nutrition)) {
        const nutritionStore = db.createObjectStore(STORES.nutrition, { keyPath: 'id' });
        nutritionStore.createIndex('by_date', 'dateISO', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.goals)) {
        db.createObjectStore(STORES.goals, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

function putAll<T>(storeName: string, items: T[]): Promise<void> {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        for (const item of items) {
          store.put(item);
        }
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error(`Failed writing to ${storeName}.`));
        };
      })
  );
}

function getAll<T>(storeName: string): Promise<T[]> {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.getAll();
        req.onsuccess = () => {
          const result = (req.result as T[]) ?? [];
          db.close();
          resolve(result);
        };
        req.onerror = () => {
          db.close();
          reject(req.error ?? new Error(`Failed reading from ${storeName}.`));
        };
      })
  );
}

export const bigDawgDb = {
  saveSessions: (sessions: WorkoutSession[]) => putAll(STORES.sessions, sessions),
  listSessions: () => getAll<WorkoutSession>(STORES.sessions),

  saveRoutines: (routines: RoutineTemplate[]) => putAll(STORES.routines, routines),
  listRoutines: () => getAll<RoutineTemplate>(STORES.routines),

  saveNutrition: (entries: NutritionEntry[]) => putAll(STORES.nutrition, entries),
  listNutrition: () => getAll<NutritionEntry>(STORES.nutrition),

  saveGoals: (goals: TrainingGoal[]) => putAll(STORES.goals, goals),
  listGoals: () => getAll<TrainingGoal>(STORES.goals),

  /**
   * Exports training data without any Garmin credentials or localStorage secret keys.
   */
  async exportSafeBackupJson(): Promise<string> {
    const [sessions, routines, nutrition, goals] = await Promise.all([
      this.listSessions(),
      this.listRoutines(),
      this.listNutrition(),
      this.listGoals(),
    ]);

    // Explicit guardrail reminder: never serialize APP_CONSTANTS.garminKeyStorageKey
    // or APP_CONSTANTS.garminTokenStorageKey into backups.
    void APP_CONSTANTS;

    const payload: BigDawgBackupPayload = {
      exportedAtISO: new Date().toISOString(),
      version: DB_VERSION,
      sessions,
      routines,
      nutrition,
      goals,
    };

    return JSON.stringify(payload, null, 2);
  },
};