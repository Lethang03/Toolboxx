// ==============================================================================
// SERVICE EXPORT LAYER — ADAPTER PATTERN
// ==============================================================================
// Note for Codex: To switch from Mock to Real Backend API, replace these mock instances
// with real HTTP Axios API client implementations implementing the same interfaces.

import { 
  mockAuthService, mockOrgService, mockProjectService, mockFormService, 
  mockSubmissionService, mockReportService, mockWebhookService, 
  mockAiService, mockAuditService, mockAdminService,
  mockLibraryService, mockAttachmentService, mockMapService
} from './mock';

export const authService = mockAuthService;
export const orgService = mockOrgService;
export const projectService = mockProjectService;
export const formService = mockFormService;
export const submissionService = mockSubmissionService;
export const reportService = mockReportService;
export const webhookService = mockWebhookService;
export const aiService = mockAiService;
export const auditService = mockAuditService;
export const adminService = mockAdminService;
export const libraryService = mockLibraryService;
export const attachmentService = mockAttachmentService;
export const mapService = mockMapService;

export * from './types';

