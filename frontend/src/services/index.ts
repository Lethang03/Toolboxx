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
  realProjectService, realFormService, realSubmissionService,
  realAttachmentService
} from './api';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

// Batch 01, 02 & 03 Modules (Integrated with Real Production Django Backend)
export const authService = USE_MOCK ? mockAuthService : realAuthService;
export const orgService = USE_MOCK ? mockOrgService : realOrgService;
export const auditService = USE_MOCK ? mockAuditService : realAuditService;
export const projectService = USE_MOCK ? mockProjectService : realProjectService;
export const formService = USE_MOCK ? mockFormService : realFormService;
export const submissionService = USE_MOCK ? mockSubmissionService : realSubmissionService;
export const attachmentService = USE_MOCK ? mockAttachmentService : realAttachmentService;

// Remaining Modules (Integrated in subsequent batches)
export const reportService = mockReportService;
export const webhookService = mockWebhookService;
export const aiService = mockAiService;
export const adminService = mockAdminService;
export const libraryService = mockLibraryService;
export const mapService = mockMapService;

export * from './types';
export * from './api';
