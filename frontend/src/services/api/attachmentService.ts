import { IAttachmentService } from '../types';
import { DynamicDataAttachment, StaticMediaAttachment } from '../../types';
import { apiClient } from './client';

export class ApiAttachmentService implements IAttachmentService {
  async getAttachments(projectId: string): Promise<DynamicDataAttachment[]> {
    return apiClient.get<DynamicDataAttachment[]>(`/projects/${projectId}/attachments/`);
  }

  async createAttachment(
    attachment: Omit<DynamicDataAttachment, 'id' | 'lastSyncedAt' | 'syncStatus'>
  ): Promise<DynamicDataAttachment> {
    return apiClient.post<DynamicDataAttachment>(
      `/projects/${attachment.projectId}/attachments/`,
      {
        name: attachment.name,
        sourceType: 'cross_project',
        sourceProjectId: attachment.sourceProjectId,
        exportFormat: attachment.exportFormat || 'csv',
        selectedFields: attachment.selectedFields || [],
        keyField: attachment.keyField || 'id',
        autoSync: attachment.autoSync ?? true,
      }
    );
  }

  async uploadCsvAttachment(
    projectId: string,
    file: File,
    name?: string,
    keyField?: string
  ): Promise<DynamicDataAttachment> {
    const form = new FormData();
    form.append('file', file);
    if (name) form.append('name', name);
    if (keyField) form.append('keyField', keyField);
    return apiClient.upload<DynamicDataAttachment>(`/projects/${projectId}/attachments/upload-csv/`, form);
  }

  async deleteAttachment(projectId: string, attachmentId: string): Promise<void> {
    await apiClient.delete(`/projects/${projectId}/attachments/${attachmentId}/`);
  }

  async syncAttachment(projectId: string, attachmentId: string): Promise<DynamicDataAttachment> {
    return apiClient.post<DynamicDataAttachment>(`/projects/${projectId}/attachments/${attachmentId}/sync/`);
  }

  async testPulldataLookup(
    attachmentId: string,
    keyValue: string
  ): Promise<{ found: boolean; rowData?: Record<string, any>; xpathExpression: string }> {
    // In our API structure, we can pass attachmentId directly or with project query
    // Query projects/proj/attachments/att/lookup/
    return apiClient.get<{ found: boolean; rowData?: Record<string, any>; xpathExpression: string }>(
      `/projects/all/attachments/${attachmentId}/lookup/?key=${encodeURIComponent(keyValue)}`
    ).catch(async () => {
      // Fallback query if project id is unknown in client
      const res = await fetch(`http://127.0.0.1:8000/api/v1/projects/proj-1/attachments/${attachmentId}/lookup/?key=${encodeURIComponent(keyValue)}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('munashi_token') || ''}`,
        }
      });
      return res.json();
    });
  }

  async getStaticMedia(projectId: string): Promise<StaticMediaAttachment[]> {
    return apiClient.get<StaticMediaAttachment[]>(`/projects/${projectId}/static-media/`);
  }

  async uploadStaticMedia(
    projectId: string,
    fileName: string,
    fileType: string,
    fileSize: number
  ): Promise<StaticMediaAttachment> {
    // Generate empty fixture file if called without file upload form
    const blob = new Blob([`# Munashi Static Media ${fileName}\n`], { type: 'text/csv' });
    const file = new File([blob], fileName, { type: 'text/csv' });
    const form = new FormData();
    form.append('file', file);
    form.append('fileType', fileType);
    return apiClient.upload<StaticMediaAttachment>(`/projects/${projectId}/static-media/`, form);
  }

  async deleteStaticMedia(projectId: string, mediaId: string): Promise<void> {
    await apiClient.delete(`/projects/${projectId}/static-media/${mediaId}/`);
  }
}

export const realAttachmentService = new ApiAttachmentService();

