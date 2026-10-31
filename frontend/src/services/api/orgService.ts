// ==============================================================================
// REAL API ORGANIZATION SERVICE IMPLEMENTATION
// ==============================================================================

import { IOrgService } from '../types';
import { Organization } from '../../types';
import { apiClient } from './client';

export class ApiOrgService implements IOrgService {
  async getOrganizations(): Promise<Organization[]> {
    const token = apiClient.getToken();
    if (!token) return [];
    try {
      const res = await apiClient.get<Organization[]>('/organizations/');
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  }

  async createOrganization(name: string, description: string): Promise<Organization> {
    return apiClient.post<Organization>('/organizations/', {
      name,
      description,
    });
  }

  async getOrganizationById(id: string): Promise<Organization | null> {
    try {
      return await apiClient.get<Organization>(`/organizations/${id}/`);
    } catch {
      return null;
    }
  }

  async getMembers(orgId: string) {
    return apiClient.get<any[]>(`/organizations/${orgId}/members/`);
  }

  async inviteMember(orgId: string, email: string, role: string) {
    return apiClient.post(`/organizations/${orgId}/members/invite/`, { email, role });
  }

  async updateMemberRole(orgId: string, memberId: string, role: string) {
    return apiClient.put(`/organizations/${orgId}/members/${memberId}/`, { role });
  }

  async removeMember(orgId: string, memberId: string) {
    return apiClient.delete(`/organizations/${orgId}/members/${memberId}/`);
  }

  async getUsage(orgId: string) {
    return apiClient.get(`/organizations/${orgId}/usage/`);
  }

  async upgradePlan(orgId: string, plan: string, billingCycle: string = 'monthly') {
    return apiClient.put(`/organizations/${orgId}/plan/`, { plan, billing_cycle: billingCycle });
  }
}

export const realOrgService = new ApiOrgService();
