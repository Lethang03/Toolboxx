export type SubmissionQueueStatus =
  | 'DRAFT'
  | 'READY_TO_SEND'
  | 'SYNCING'
  | 'SERVER_CONFIRMED'
  | 'FAILED_RETRYABLE'
  | 'BLOCKED'
  | 'REQUIRES_LOGIN'
  | 'CONFLICT';

export interface OfflineDraft {
  id: string;
  projectId: string;
  formId: string;
  answers: Record<string, any>;
  location?: { latitude: number; longitude: number; altitude?: number; accuracy: number } | null;
  currentStepIndex?: number;
  timestamp: number;
}

export interface OfflineMediaBlob {
  questionName: string;
  name: string;
  type: string;
  dataUrl?: string;
}

export interface OfflineSubmission {
  id: string;
  submissionUuid: string;
  idempotencyKey: string;
  projectId: string;
  formId: string;
  formVersion: string;
  data: Record<string, any>;
  location?: { latitude: number; longitude: number; altitude?: number; accuracy: number } | null;
  mediaBlobs?: OfflineMediaBlob[];
  status: SubmissionQueueStatus;
  retryCount: number;
  nextRetryAt?: number;
  lastError?: string;
  httpStatus?: number;
  submittedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface OfflineFormCache {
  id: string;
  projectId: string;
  formId: string;
  version: string;
  schema: any;
  projectTitle?: string;
  downloadedAt: number;
}

export interface OfflineDatasetCache {
  id: string;
  projectId: string;
  attachmentId: string;
  name: string;
  headers?: string[];
  rows: Record<string, any>[];
  version: string;
  cachedAt: number;
}

