// ==============================================================================
// REAL API FORM SERVICE IMPLEMENTATION
// ==============================================================================

import { IFormService } from '../types';
import { FormSchema, Question, XlsformImportResult } from '../../types';
import { apiClient } from './client';

export class ApiFormService implements IFormService {
  async getSchema(projectId: string): Promise<FormSchema> {
    return apiClient.get<FormSchema>(`/projects/${projectId}/form/`);
  }

  async getPublishedSchema(projectId: string): Promise<FormSchema> {
    return apiClient.get<FormSchema>(`/projects/${projectId}/form/published/`);
  }

  async saveSchema(projectId: string, schema: FormSchema): Promise<FormSchema> {
    return apiClient.put<FormSchema>(`/projects/${projectId}/form/`, schema);
  }

  async addQuestion(projectId: string, question: Omit<Question, 'id' | 'order'>): Promise<Question> {
    const current = await this.getSchema(projectId);
    const newQuestion: Question = {
      ...question,
      id: `q-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      order: current.questions.length + 1,
    };
    current.questions.push(newQuestion);
    await this.saveSchema(projectId, current);
    return newQuestion;
  }

  async updateQuestion(projectId: string, questionId: string, updates: Partial<Question>): Promise<Question> {
    const current = await this.getSchema(projectId);
    const idx = current.questions.findIndex(q => q.id === questionId);
    if (idx === -1) throw new Error('Question not found');
    current.questions[idx] = { ...current.questions[idx], ...updates };
    await this.saveSchema(projectId, current);
    return current.questions[idx];
  }

  async deleteQuestion(projectId: string, questionId: string): Promise<void> {
    const current = await this.getSchema(projectId);
    current.questions = current.questions.filter(q => q.id !== questionId);
    current.questions.forEach((q, idx) => { q.order = idx + 1; });
    await this.saveSchema(projectId, current);
  }

  async reorderQuestions(projectId: string, questionIds: string[]): Promise<void> {
    const current = await this.getSchema(projectId);
    const map = new Map(current.questions.map(q => [q.id, q]));
    const reordered: Question[] = [];
    questionIds.forEach((id, idx) => {
      const q = map.get(id);
      if (q) {
        q.order = idx + 1;
        reordered.push(q);
      }
    });
    current.questions = reordered;
    await this.saveSchema(projectId, current);
  }

  async deployForm(projectId: string, versionTag: string, notes?: string): Promise<FormSchema> {
    return apiClient.post<FormSchema>(`/projects/${projectId}/form/deploy/`, {
      versionTag,
      notes,
    });
  }

  async validateSchema(schema: FormSchema): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = [];
    if (!schema.title?.trim()) errors.push('Tên biểu mẫu không được để trống.');
    if (!schema.questions || schema.questions.length === 0) {
      errors.push('Biểu mẫu phải có ít nhất 1 câu hỏi.');
    }
    const names = new Set<string>();
    for (const q of schema.questions || []) {
      if (!q.name?.trim()) errors.push(`Câu hỏi "${q.label}" chưa có biến name.`);
      if (names.has(q.name)) errors.push(`Tên biến "${q.name}" bị trùng lặp.`);
      names.add(q.name);
    }
    return { valid: errors.length === 0, errors };
  }

  async importXlsform(projectId: string, fileData: string | File, mode: 'replace' | 'append'): Promise<XlsformImportResult> {
    if (fileData instanceof File) {
      const formData = new FormData();
      formData.append('file', fileData);
      formData.append('mode', mode);
      return apiClient.upload<XlsformImportResult>(`/projects/${projectId}/form/import-xlsform/`, formData);
    } else {
      return apiClient.post<XlsformImportResult>(`/projects/${projectId}/form/import-xlsform/`, {
        content: fileData,
        mode,
        filename: typeof fileData === 'string' && fileData.trim().startsWith('{') ? 'survey.json' : 'survey.csv'
      });
    }
  }

  async exportXlsform(projectId: string, format: 'xlsx' | 'xml' | 'json'): Promise<{ downloadUrl: string; fileName: string; content?: string }> {
    const project = await apiClient.get<any>(`/projects/${projectId}/`);
    const cleanTitle = (project.title || 'survey').replace(/[^a-zA-Z0-9_-]/g, '_');
    const ext = format === 'xlsx' ? 'xlsx' : format === 'xml' ? 'xml' : 'json';
    return {
      downloadUrl: `/api/v1/projects/${projectId}/form/export/?format=${format}`,
      fileName: `${cleanTitle}_form.${ext}`,
      content: format === 'json' ? JSON.stringify(project) : undefined
    };
  }
}

export const realFormService = new ApiFormService();

