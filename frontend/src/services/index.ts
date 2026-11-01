// ==============================================================================
// SERVICE EXPORT LAYER — ADAPTER PATTERN
// ==============================================================================

import { 
  mockAuthService, mockOrgService, mockProjectService, mockFormService, 
  mockSubmissionService, mockReportService, mockWebhookService, 
  mockAiService, mockAuditService, mockAdminService,
  mockLibraryService, mockAttachmentService, mockMapService
} from './mock';

import { 
  realAuthService, realOrgService, realAuditService,
  realProjectService, realFormService, realSubmissionService
} from './api';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

// Batch 01 & Batch 02 Modules (Integrated with Real Production Django Backend)
export const authService = USE_MOCK ? mockAuthService : realAuthService;
export const orgService = USE_MOCK ? mockOrgService : realOrgService;
export const auditService = USE_MOCK ? mockAuditService : realAuditService;
export const projectService = USE_MOCK ? mockProjectService : realProjectService;
export const formService = USE_MOCK ? mockFormService : realFormService;

// Remaining Modules (Integrated in subsequent batches)
export const submissionService = USE_MOCK ? mockSubmissionService : realSubmissionService;
export const reportService = mockReportService;
export const webhookService = mockWebhookService;
export const aiService = mockAiService;
export const adminService = mockAdminService;
export const libraryService = mockLibraryService;
export const attachmentService = mockAttachmentService;
export const mapService = mockMapService;

export * from './types';
export * from './api';
