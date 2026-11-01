import { offlineDb } from './indexedDbStore';
import { OfflineSubmission, SubmissionQueueStatus } from './types';
import { submissionService } from '../index';

export interface SyncEngineStatus {
  isSyncing: boolean;
  isReachable: boolean;
  pendingCount: number;
  lastSyncAt: number | null;
  lastError: string | null;
}

export type SyncEventListener = (status: SyncEngineStatus) => void;

export class SyncEngine {
  private isSyncing = false;
  private isReachable = true;
  private lastSyncAt: number | null = null;
  private lastError: string | null = null;
  private listeners: Set<SyncEventListener> = new Set();
  private autoSyncTimer: any = null;

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.checkReachability().then(reachable => {
          if (reachable) this.syncNow();
        });
      });
      window.addEventListener('offline', () => {
        this.isReachable = false;
        this.notify();
      });
    }
  }

  public subscribe(listener: SyncEventListener): () => void {
    this.listeners.add(listener);
    listener(this.getStatus());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getStatus(): SyncEngineStatus {
    return {
      isSyncing: this.isSyncing,
      isReachable: this.isReachable,
      pendingCount: 0, // Will be updated async
      lastSyncAt: this.lastSyncAt,
      lastError: this.lastError,
    };
  }

  public async getPendingCount(): Promise<number> {
    try {
      const pending = await offlineDb.getPendingSubmissions();
      return pending.length;
    } catch {
      return 0;
    }
  }

  private notify() {
    this.getPendingCount().then(pendingCount => {
      const status: SyncEngineStatus = {
        isSyncing: this.isSyncing,
        isReachable: this.isReachable,
        pendingCount,
        lastSyncAt: this.lastSyncAt,
        lastError: this.lastError,
      };
      this.listeners.forEach(fn => fn(status));
    });
  }

  /**
   * Health-check reachability against Django backend
   */
  public async checkReachability(): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1';
      const resp = await fetch(`${API_BASE_URL}/health/`, {
        method: 'GET',
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timeoutId);

      this.isReachable = resp.ok;
      this.notify();
      return this.isReachable;
    } catch {
      this.isReachable = false;
      this.notify();
      return false;
    }
  }

  /**
   * Process all pending items in the offline queue
   */
  public async syncNow(forceAll = false): Promise<{ synced: number; failed: number }> {
    if (this.isSyncing) {
      return { synced: 0, failed: 0 };
    }

    const reachable = await this.checkReachability();
    if (!reachable) {
      this.lastError = 'Máy chủ chưa thể kết nối (Backend unreachable)';
      this.notify();
      return { synced: 0, failed: 0 };
    }

    this.isSyncing = true;
    this.lastError = null;
    this.notify();

    let synced = 0;
    let failed = 0;

    try {
      const pending = await offlineDb.getPendingSubmissions();
      const now = Date.now();

      for (const item of pending) {
        // Skip retryable items whose exponential backoff hasn't elapsed, unless forceAll is true
        if (!forceAll && item.nextRetryAt && item.nextRetryAt > now) {
          continue;
        }

        try {
          await offlineDb.updateSubmissionStatus(item.id, 'SYNCING');
          this.notify();

          // Stage 1: Send submission payload
          await submissionService.createSubmission(
            item.projectId,
            item.formId,
            item.data,
            item.location,
            item.submissionUuid
          );

          // Success: Mark confirmed
          await offlineDb.updateSubmissionStatus(item.id, 'SERVER_CONFIRMED');
          synced++;
        } catch (err: any) {
          failed++;
          const status = err?.status || err?.response?.status;
          let queueStatus: SubmissionQueueStatus = 'FAILED_RETRYABLE';
          let errorMessage = err?.message || 'Lỗi gửi dữ liệu';

          if (status === 401) {
            queueStatus = 'REQUIRES_LOGIN';
            errorMessage = 'Yêu cầu đăng nhập hoặc phiên làm việc đã hết hạn';
          } else if (status === 403) {
            queueStatus = 'BLOCKED';
            errorMessage = 'Bạn không có quyền gửi phiếu vào dự án này';
          } else if (status === 409) {
            queueStatus = 'CONFLICT';
            errorMessage = 'Dữ liệu trùng lặp hoặc xung đột phiên bản biểu mẫu';
          } else if (status === 400 || status === 422) {
            queueStatus = 'BLOCKED';
            errorMessage = `Dữ liệu không hợp lệ (${status}): ${err?.data?.detail || err?.message || 'Lỗi xác thực'}`;
          } else {
            // 429, 5xx, or network error
            queueStatus = 'FAILED_RETRYABLE';
            errorMessage = `Lỗi mạng hoặc máy chủ (${status || 'Network Error'}), sẽ thử lại`;
          }

          await offlineDb.updateSubmissionStatus(item.id, queueStatus, errorMessage, status);
        }
        this.notify();
      }

      this.lastSyncAt = Date.now();
    } catch (e: any) {
      this.lastError = e?.message || 'Lỗi trong quá trình đồng bộ';
    } finally {
      this.isSyncing = false;
      this.notify();
    }

    return { synced, failed };
  }

  /**
   * Sync a single specific submission by ID
   */
  public async syncSingle(id: string): Promise<boolean> {
    const item = await offlineDb.getSubmission(id);
    if (!item) return false;

    const reachable = await this.checkReachability();
    if (!reachable) return false;

    try {
      await offlineDb.updateSubmissionStatus(item.id, 'SYNCING');
      this.notify();

      await submissionService.createSubmission(
        item.projectId,
        item.formId,
        item.data,
        item.location,
        item.submissionUuid
      );

      await offlineDb.updateSubmissionStatus(item.id, 'SERVER_CONFIRMED');
      this.notify();
      return true;
    } catch (err: any) {
      const status = err?.status || err?.response?.status;
      let queueStatus: SubmissionQueueStatus = 'FAILED_RETRYABLE';
      let errorMessage = err?.message || 'Lỗi gửi dữ liệu';

      if (status === 401) {
        queueStatus = 'REQUIRES_LOGIN';
      } else if (status === 403 || status === 400 || status === 422) {
        queueStatus = 'BLOCKED';
      } else if (status === 409) {
        queueStatus = 'CONFLICT';
      }

      await offlineDb.updateSubmissionStatus(item.id, queueStatus, errorMessage, status);
      this.notify();
      return false;
    }
  }
}

export const syncEngine = new SyncEngine();
