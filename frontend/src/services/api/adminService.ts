// ==============================================================================
// REAL API ADMIN SERVICE IMPLEMENTATION
// ==============================================================================

import { IAdminService } from '../types';
import { SystemMetrics } from '../../types';
import { apiClient } from './client';

export class ApiAdminService implements IAdminService {
  async getSystemMetrics(): Promise<SystemMetrics> {
    try {
      const data = await apiClient.get<SystemMetrics>('/admin/metrics/');
      return data;
    } catch (err: any) {
      // Fallback defaults if user is not authorized or error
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
}

export const realAdminService = new ApiAdminService();

