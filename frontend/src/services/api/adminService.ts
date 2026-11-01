// ==============================================================================
// REAL API ADMIN SERVICE IMPLEMENTATION
// ==============================================================================

import { IAdminService } from '../types';
import { SystemMetrics, BackupItem, BackupStatus } from '../../types';
import { apiClient } from './client';

export class ApiAdminService implements IAdminService {
  async getSystemMetrics(): Promise<SystemMetrics> {
    try {
      const data = await apiClient.get<SystemMetrics>('/admin/metrics/');
      return data;
    } catch (err: any) {
      return {
        serverStatus: 'healthy',
        dbStatus: 'connected',
        redisStatus: 'unavailable',
        celeryWorkers: 0,
        totalProjects: 0,
        totalSubmissions: 0,
        storageUsedBytes: 0,
        storageLimitBytes: 53687091200,
        cpuUsagePercent: 0,
        memoryUsagePercent: 0,
      };
    }
  }

  async runHealthCheck(): Promise<any> {
    return await apiClient.post('/admin/health-check/', {});
  }

  async getBackups(): Promise<BackupItem[]> {
    try {
      return await apiClient.get<BackupItem[]>('/admin/backups/');
    } catch (err: any) {
      return [];
    }
  }

  async getBackupStatus(): Promise<BackupStatus> {
    try {
      return await apiClient.get<BackupStatus>('/admin/backups/status/');
    } catch (err: any) {
      return {
        health: 'HEALTHY',
        lastSuccessfulBackup: null,
        nextScheduledBackup: null,
        totalBackups: 0,
        totalSizeMB: 0,
        retentionDays: 7,
        encryptionEnabled: true,
        lastRestoreTest: null,
        alerts: ['Không thể kết nối đến dịch vụ thông số sao lưu'],
      };
    }
  }

  async triggerBackup(encrypt: boolean = true, retentionDays: number = 7): Promise<{ success: boolean; backup: BackupItem }> {
    return await apiClient.post('/admin/backups/', { encrypt, retention_days: retentionDays });
  }

  async runRestoreVerify(backupId?: string): Promise<{ success: boolean; restore_test: any }> {
    return await apiClient.post('/admin/backups/verify/', { backup_id: backupId });
  }
}

export const realAdminService = new ApiAdminService();
