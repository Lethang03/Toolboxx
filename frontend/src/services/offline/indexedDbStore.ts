import {
  OfflineDraft,
  OfflineSubmission,
  OfflineFormCache,
  OfflineDatasetCache,
  SubmissionQueueStatus,
} from './types';

const DB_NAME = 'MunashiOfflineDB';
const DB_VERSION = 1;

const STORES = {
  DRAFTS: 'drafts',
  SUBMISSIONS: 'submissions',
  FORMS: 'forms',
  DATASETS: 'datasets',
} as const;

export class IndexedDbStore {
  private dbPromise: Promise<IDBDatabase> | null = null;
  private migrated = false;

  private async getDB(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      if (typeof window === 'undefined' || !window.indexedDB) {
        return reject(new Error('IndexedDB is not available in this environment'));
      }

      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
        const db = (event.target as IDBOpenDBRequest).result;

        if (!db.objectStoreNames.contains(STORES.DRAFTS)) {
          const draftStore = db.createObjectStore(STORES.DRAFTS, { keyPath: 'id' });
          draftStore.createIndex('projectId', 'projectId', { unique: false });
          draftStore.createIndex('formId', 'formId', { unique: false });
        }

        if (!db.objectStoreNames.contains(STORES.SUBMISSIONS)) {
          const subStore = db.createObjectStore(STORES.SUBMISSIONS, { keyPath: 'id' });
          subStore.createIndex('projectId', 'projectId', { unique: false });
          subStore.createIndex('status', 'status', { unique: false });
          subStore.createIndex('submissionUuid', 'submissionUuid', { unique: true });
        }

        if (!db.objectStoreNames.contains(STORES.FORMS)) {
          const formStore = db.createObjectStore(STORES.FORMS, { keyPath: 'id' });
          formStore.createIndex('projectId', 'projectId', { unique: false });
        }

        if (!db.objectStoreNames.contains(STORES.DATASETS)) {
          const datasetStore = db.createObjectStore(STORES.DATASETS, { keyPath: 'id' });
          datasetStore.createIndex('projectId', 'projectId', { unique: false });
          datasetStore.createIndex('attachmentId', 'attachmentId', { unique: false });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        resolve(db);
        if (!this.migrated) {
          this.migrated = true;
          this.migrateLegacyLocalStorage(db).catch(err => {
            console.warn('[IndexedDbStore] Migration warning:', err);
          });
        }
      };

      request.onerror = () => {
        reject(request.error);
      };
    });

    return this.dbPromise;
  }

  /**
   * Safe migration from legacy localStorage keys without data loss.
   */
  private async migrateLegacyLocalStorage(db: IDBDatabase): Promise<void> {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;

      // 1. Migrate legacy offline queue
      const legacyQueueRaw = window.localStorage.getItem('munashi_offline_queue');
      if (legacyQueueRaw) {
        const queue = JSON.parse(legacyQueueRaw);
        if (Array.isArray(queue) && queue.length > 0) {
          const tx = db.transaction(STORES.SUBMISSIONS, 'readwrite');
          const store = tx.objectStore(STORES.SUBMISSIONS);
          for (const item of queue) {
            const id = item.submissionUuid || item.id || `sub_${Date.now()}_${Math.random()}`;
            const sub: OfflineSubmission = {
              id,
              submissionUuid: item.submissionUuid || id,
              idempotencyKey: item.submissionUuid || id,
              projectId: item.projectId || 'unknown',
              formId: item.formId || 'unknown',
              formVersion: item.formVersion || 'v1.0.0',
              data: item.data || {},
              location: item.location || null,
              mediaBlobs: item.mediaBlobs || [],
              status: 'READY_TO_SEND',
              retryCount: item.retryCount || 0,
              submittedAt: item.submittedAt || new Date().toISOString(),
              createdAt: item.createdAt || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
            store.put(sub);
          }
        }
      }

      // 2. Migrate legacy survey drafts
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith('munashi_survey_draft_')) {
          const draftRaw = window.localStorage.getItem(key);
          if (draftRaw) {
            const formId = key.replace('munashi_survey_draft_', '');
            const parsed = JSON.parse(draftRaw);
            const tx = db.transaction(STORES.DRAFTS, 'readwrite');
            const store = tx.objectStore(STORES.DRAFTS);
            const draft: OfflineDraft = {
              id: formId,
              projectId: parsed.projectId || formId,
              formId,
              answers: parsed.answers || {},
              location: parsed.location || null,
              currentStepIndex: parsed.currentStepIndex || 0,
              timestamp: parsed.timestamp || Date.now(),
            };
            store.put(draft);
          }
        }
      }
    } catch (e) {
      console.warn('[IndexedDbStore] Failed to migrate legacy storage:', e);
    }
  }

  /* ------------------- DRAFTS STORE ------------------- */

  async getDraft(id: string): Promise<OfflineDraft | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.DRAFTS, 'readonly');
      const store = tx.objectStore(STORES.DRAFTS);
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async saveDraft(draft: OfflineDraft): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.DRAFTS, 'readwrite');
      const store = tx.objectStore(STORES.DRAFTS);
      const req = store.put(draft);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async deleteDraft(id: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.DRAFTS, 'readwrite');
      const store = tx.objectStore(STORES.DRAFTS);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  /* ------------------- SUBMISSIONS STORE ------------------- */

  async getAllSubmissions(): Promise<OfflineSubmission[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.SUBMISSIONS, 'readonly');
      const store = tx.objectStore(STORES.SUBMISSIONS);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async getPendingSubmissions(): Promise<OfflineSubmission[]> {
    const all = await this.getAllSubmissions();
    return all.filter(s =>
      s.status === 'READY_TO_SEND' ||
      s.status === 'FAILED_RETRYABLE' ||
      s.status === 'SYNCING'
    );
  }

  async getSubmission(id: string): Promise<OfflineSubmission | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.SUBMISSIONS, 'readonly');
      const store = tx.objectStore(STORES.SUBMISSIONS);
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async saveSubmission(sub: OfflineSubmission): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.SUBMISSIONS, 'readwrite');
      const store = tx.objectStore(STORES.SUBMISSIONS);
      const req = store.put(sub);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async updateSubmissionStatus(
    id: string,
    status: SubmissionQueueStatus,
    lastError?: string,
    httpStatus?: number
  ): Promise<void> {
    const sub = await this.getSubmission(id);
    if (!sub) return;

    sub.status = status;
    sub.updatedAt = new Date().toISOString();
    if (lastError !== undefined) sub.lastError = lastError;
    if (httpStatus !== undefined) sub.httpStatus = httpStatus;

    if (status === 'FAILED_RETRYABLE') {
      sub.retryCount = (sub.retryCount || 0) + 1;
      const backoffMs = Math.min(60000, 1000 * Math.pow(2, sub.retryCount));
      sub.nextRetryAt = Date.now() + backoffMs;
    }

    await this.saveSubmission(sub);
  }

  async deleteSubmission(id: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.SUBMISSIONS, 'readwrite');
      const store = tx.objectStore(STORES.SUBMISSIONS);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async clearAllSubmissions(): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.SUBMISSIONS, 'readwrite');
      const store = tx.objectStore(STORES.SUBMISSIONS);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  /* ------------------- FORMS STORE ------------------- */

  async getCachedForm(id: string): Promise<OfflineFormCache | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.FORMS, 'readonly');
      const store = tx.objectStore(STORES.FORMS);
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async saveCachedForm(form: OfflineFormCache): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.FORMS, 'readwrite');
      const store = tx.objectStore(STORES.FORMS);
      const req = store.put(form);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async getAllCachedForms(): Promise<OfflineFormCache[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.FORMS, 'readonly');
      const store = tx.objectStore(STORES.FORMS);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  /* ------------------- DATASETS STORE ------------------- */

  async getCachedDataset(attachmentId: string): Promise<OfflineDatasetCache | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.DATASETS, 'readonly');
      const store = tx.objectStore(STORES.DATASETS);
      const req = store.get(attachmentId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async saveCachedDataset(dataset: OfflineDatasetCache): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.DATASETS, 'readwrite');
      const store = tx.objectStore(STORES.DATASETS);
      const req = store.put(dataset);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async lookupDatasetRow(
    attachmentId: string,
    keyField: string,
    keyValue: string | number
  ): Promise<Record<string, any> | null> {
    const ds = await this.getCachedDataset(attachmentId);
    if (!ds || !Array.isArray(ds.rows)) return null;
    const targetStr = String(keyValue).trim().toLowerCase();
    const found = ds.rows.find(row => {
      const val = row[keyField];
      return val !== undefined && String(val).trim().toLowerCase() === targetStr;
    });
    return found || null;
  }
}

export const offlineDb = new IndexedDbStore();

