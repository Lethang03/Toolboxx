import { ISubmissionService } from '../types';
import { Submission, SubmissionAttachment, ValidationStatus } from '../../types';
import { apiClient } from './client';

type Page<T> = { count: number; next: string | null; previous: string | null; results: T[] };

export class ApiSubmissionService implements ISubmissionService {
  async getSubmissions(projectId: string, filter?: { status?: string; search?: string; gps?: 'all' | 'has_gps' | 'no_gps'; pageSize?: number }): Promise<Submission[]> {
    const pageSize = filter?.pageSize ? String(filter.pageSize) : '500';
    const query = new URLSearchParams({ projectId, pageSize });
    if (filter?.status && filter.status !== 'all') query.set('status', filter.status);
    if (filter?.search) query.set('search', filter.search);
    if (filter?.gps && filter.gps !== 'all') query.set('gps', filter.gps);
    return (await apiClient.get<Page<Submission>>(`/submissions/?${query}`)).results;
  }

  async getSubmissionById(id: string): Promise<Submission | null> {
    try { return await apiClient.get<Submission>(`/submissions/${id}/`); }
    catch { return null; }
  }

  async createSubmission(projectId: string, formId: string, data: Record<string, any>, location?: any,
                         idempotencyKey?: string): Promise<Submission> {
    const key = idempotencyKey || crypto.randomUUID();
    const media = Object.entries(data).filter(([, value]) =>
      value && typeof value === 'object' && typeof value.dataUrl === 'string'
    );
    const answers = { ...data };
    for (const [name, value] of media) {
      answers[name] = { name: value.name, type: value.type, uploadPending: true };
    }
    let submission = await apiClient.post<Submission>('/submissions/', {
      projectId, formId, data: answers, location, submissionUuid: key, idempotencyKey: key,
    }, { 'Idempotency-Key': key });
    if (!media.length) return submission;
    const updatedAnswers = { ...submission.data };
    for (const [questionName, value] of media) {
      const blob = await (await fetch(value.dataUrl)).blob();
      const form = new FormData();
      form.append('file', new File([blob], value.name, { type: value.type || blob.type }));
      form.append('questionName', questionName);
      const attachment = await apiClient.upload<SubmissionAttachment>(
        `/submissions/${submission.id}/attachments/`, form
      );
      updatedAnswers[questionName] = { attachmentId: attachment.id, name: attachment.fileName,
                                       mimeType: attachment.mimeType, url: attachment.url };
    }
    submission = await apiClient.put<Submission>(`/submissions/${submission.id}/`, {
      data: updatedAnswers, expectedRevision: (submission as Submission & { revisionNumber: number }).revisionNumber,
    });
    return submission;
  }

  duplicateSubmission(id: string): Promise<Submission> {
    return apiClient.post<Submission>(`/submissions/${id}/duplicate/`);
  }

  async updateSubmission(id: string, data: Record<string, any>): Promise<Submission> {
    const current = await apiClient.get<Submission & { revisionNumber: number }>(`/submissions/${id}/`);
    return apiClient.put<Submission>(`/submissions/${id}/`, {
      data: { ...current.data, ...data }, expectedRevision: current.revisionNumber,
    });
  }

  updateValidationStatus(id: string, status: ValidationStatus): Promise<Submission> {
    return apiClient.put<Submission>(`/submissions/${id}/validation/`, { status });
  }

  async bulkUpdateStatus(ids: string[], status: ValidationStatus): Promise<void> {
    await apiClient.post('/submissions/bulk/', { ids, action: 'validate', status });
  }

  async bulkDelete(ids: string[]): Promise<void> {
    await apiClient.post('/submissions/bulk/', { ids, action: 'delete' });
  }
}

export const realSubmissionService = new ApiSubmissionService();
