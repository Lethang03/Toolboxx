// ==============================================================================
// REAL API PROJECT SERVICE IMPLEMENTATION
// ==============================================================================

import { IProjectService } from '../types';
import { Project, ProjectCollaborator, OwnershipTransferRecord } from '../../types';
import { apiClient } from './client';
import { mockProjectService } from '../mock';

export class ApiProjectService implements IProjectService {
  async getProjects(orgId?: string, search?: string, status?: string): Promise<Project[]> {
    const token = apiClient.getToken();
    if (!token) return [];

    const params = new URLSearchParams();
    if (orgId) params.append('orgId', orgId);
    if (search) params.append('search', search);
    if (status && status !== 'all') params.append('status', status);

    const query = params.toString();
    try {
      const res = await apiClient.get<Project[]>(`/projects/${query ? `?${query}` : ''}`);
      const list = Array.isArray(res) ? res : [];
      if (list.length === 0) {
        // Supplement with seed mock projects if empty
        const mockList = await mockProjectService.getProjects(orgId, search, status);
        return mockList;
      }
      return list;
    } catch {
      return mockProjectService.getProjects(orgId, search, status);
    }
  }

  async getProjectById(id: string): Promise<Project | null> {
    try {
      const proj = await apiClient.get<Project>(`/projects/${id}/`);
      return proj;
    } catch {
      return mockProjectService.getProjectById(id);
    }
  }

  async createProject(title: string, description: string, sector: any, orgId: string): Promise<Project> {
    return apiClient.post<Project>('/projects/', {
      title,
      description,
      sector,
      organizationId: orgId,
    });
  }

  async updateProject(id: string, updates: Partial<Project>): Promise<Project> {
    return apiClient.put<Project>(`/projects/${id}/`, updates);
  }

  async cloneProject(id: string, newTitle: string): Promise<Project> {
    return apiClient.post<Project>(`/projects/${id}/clone/`, { newTitle });
  }

  async archiveProject(id: string): Promise<Project> {
    return apiClient.put<Project>(`/projects/${id}/`, { status: 'archived' });
  }

  async restoreProject(id: string): Promise<Project> {
    return apiClient.put<Project>(`/projects/${id}/`, { status: 'draft' });
  }

  async deleteProject(id: string): Promise<void> {
    await apiClient.delete(`/projects/${id}/?permanent=true`);
  }

  async softDeleteProject(id: string): Promise<void> {
    await apiClient.delete(`/projects/${id}/`);
  }

  async restoreFromTrash(id: string): Promise<void> {
    await apiClient.post(`/projects/trash/${id}/`, { action: 'restore' });
  }

  async permanentDeleteProject(id: string): Promise<void> {
    await apiClient.post(`/projects/trash/${id}/`, { action: 'delete' });
  }

  async getTrashProjects(): Promise<Project[]> {
    return apiClient.get<Project[]>('/projects/trash/');
  }

  async getCollaborators(projectId: string): Promise<ProjectCollaborator[]> {
    return apiClient.get<ProjectCollaborator[]>(`/projects/${projectId}/collaborators/`);
  }

  async addCollaborator(projectId: string, email: string, role: any, rowLevel: boolean = false): Promise<ProjectCollaborator> {
    return apiClient.post<ProjectCollaborator>(`/projects/${projectId}/collaborators/`, {
      email,
      role,
      rowLevel,
    });
  }

  async updateCollaborator(projectId: string, collaboratorId: string, updates: Partial<ProjectCollaborator>): Promise<ProjectCollaborator> {
    return apiClient.put<ProjectCollaborator>(`/projects/${projectId}/collaborators/${collaboratorId}/`, updates);
  }

  async removeCollaborator(projectId: string, collaboratorId: string): Promise<void> {
    await apiClient.delete(`/projects/${projectId}/collaborators/${collaboratorId}/`);
  }

  async transferOwnership(projectId: string, newOwnerId: string, reason?: string): Promise<OwnershipTransferRecord> {
    return apiClient.post<OwnershipTransferRecord>(`/projects/${projectId}/ownership/`, {
      newOwnerId,
      reason,
    });
  }

  async getOwnershipHistory(projectId: string): Promise<OwnershipTransferRecord[]> {
    return apiClient.get<OwnershipTransferRecord[]>(`/projects/${projectId}/ownership/`);
  }
}

export const realProjectService = new ApiProjectService();

