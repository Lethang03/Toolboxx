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
  realAttachmentService, realWebhookService, realAdminService,
  realReportService, realAiService, realMapService, billingService, ssoService
} from './api';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

// Batch 01, 02, 03, 05 & 06 Modules (Integrated with Real Production Django Backend)
export const authService = USE_MOCK ? mockAuthService : realAuthService;
export const orgService = USE_MOCK ? mockOrgService : realOrgService;
export const auditService = USE_MOCK ? mockAuditService : realAuditService;
export const projectService = USE_MOCK ? mockProjectService : realProjectService;
export const formService = USE_MOCK ? mockFormService : realFormService;
export const submissionService = USE_MOCK ? mockSubmissionService : realSubmissionService;
export const attachmentService = USE_MOCK ? mockAttachmentService : realAttachmentService;
export const webhookService = USE_MOCK ? mockWebhookService : realWebhookService;
export const adminService = USE_MOCK ? mockAdminService : realAdminService;
export const reportService = USE_MOCK ? mockReportService : realReportService;
export const aiService = USE_MOCK ? mockAiService : realAiService;
export { billingService, ssoService };
export const libraryService = mockLibraryService;
export const mapService = USE_MOCK ? mockMapService : realMapService;

export * from './types';
export * from './api';
