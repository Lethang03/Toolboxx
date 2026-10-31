// ==============================================================================
// REAL API AUDIT SERVICE IMPLEMENTATION
// ==============================================================================

import { IAuditService } from '../types';
import { AuditLog } from '../../types';
import { apiClient } from './client';

export class ApiAuditService implements IAuditService {
  async getAuditLogs(): Promise<AuditLog[]> {
    const token = apiClient.getToken();
    if (!token) return [];
    try {
      const res = await apiClient.get<any>('/audit-logs/');
      if (Array.isArray(res)) {
        return res;
      }
      if (res && Array.isArray(res.results)) {
        return res.results;
      }
      return [];
    } catch {
      return [];
    }
  }

  async logAction(action: any, resourceType: string, resourceId: string, changes?: any): Promise<void> {
    // Audit logging is primarily done server-side on backend API views
  }
}

export const realAuditService = new ApiAuditService();
