import { apiClient } from './client';
import { AiProcessingJob } from '../../types';
import { IAiService } from '../types';

export const realAiService: IAiService = {
  async getJobs(projectId: string = 'prj-1'): Promise<AiProcessingJob[]> {
    try {
      const items = await apiClient.get<any[]>(`/projects/${projectId}/ai/jobs/`);
      return (items || []).map((item: any) => ({
        id: item.id,
        submissionId: item.submissionId || item.submission_id || 'sub-2',
        attachmentId: item.attachmentId || item.attachment_id || 'att-2',
        taskType: (item.jobType || item.job_type || 'transcription') as any,
        status: item.status,
        inputSnippet: item.inputSnippet || item.input_snippet || item.input_text || '',
        resultText: item.resultText || item.result_text,
        confidenceScore: item.confidenceScore || item.confidence_score || 0.98,
        startedAt: item.createdAt || item.created_at || new Date().toISOString(),
      }));
    } catch {
      return [];
    }
  },

  async transcribeAudio(submissionId: string = 'sub-2', attachmentId: string = 'att-2', projectId: string = 'prj-1'): Promise<AiProcessingJob> {
    const item = await apiClient.post<any>(`/projects/${projectId}/ai/transcribe/`, {
      submission_id: submissionId,
      attachment_id: attachmentId,
      language: 'vi',
    });
    return {
      id: item.id,
      submissionId: item.submissionId || item.submission_id || submissionId,
      attachmentId: item.attachmentId || item.attachment_id || attachmentId,
      taskType: (item.jobType || item.job_type || 'transcription') as any,
      status: item.status,
      inputSnippet: item.inputSnippet || item.input_snippet || '',
      resultText: item.resultText || item.result_text,
      confidenceScore: item.confidenceScore || item.confidence_score || 0.98,
      startedAt: item.createdAt || item.created_at || new Date().toISOString(),
    };
  },

  async translateText(text: string, sourceLang: string = 'vi', targetLang: string = 'en', projectId: string = 'prj-1'): Promise<{ translated_text: string; job?: any }> {
    const res = await apiClient.post<any>(`/projects/${projectId}/ai/translate/`, {
      text,
      source_lang: sourceLang,
      target_lang: targetLang,
    });
    return res;
  },

  async reviewAiJob(jobId: string, accepted: boolean = true, feedback: string = '', targetField: string = 'phong_van_chi_tiet', projectId: string = 'prj-1'): Promise<any> {
    const res = await apiClient.post<any>(`/projects/${projectId}/ai/jobs/${jobId}/review/`, {
      accepted,
      feedback,
      target_field: targetField,
      apply_to_submission: true,
    });
    return res;
  },
};
