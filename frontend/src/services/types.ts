import { 
  User, Organization, Project, FormSchema, Question, Submission, 
  ValidationStatus, WebhookConfig, WebhookDelivery, AiProcessingJob, 
  AuditLog, SystemMetrics, ApiToken, ProjectCollaborator,
  BackupItem, BackupStatus,
  LibraryQuestionBlock, LibraryTemplate, LibraryCollection,
  DynamicDataAttachment, StaticMediaAttachment, XlsformImportResult,
  MapProvider, MapLayer, MapBounds, GisMetrics, OwnershipTransferRecord
} from '../types';

// ==============================================================================
// SERVICE INTERFACE DEFINITIONS — READY FOR CODEX BACKEND REPLACEMENT
// ==============================================================================

export interface IAuthService {
  getCurrentUser(): Promise<User | null>;
  login(email: string, pass: string): Promise<{ user: User; token: string }>;
  register(email: string, pass: string, fullName: string): Promise<User>;
  logout(): Promise<void>;
  verifyMfa(code: string): Promise<boolean>;
  setupMfa(): Promise<{ secret: string; qr_code_uri: string; backup_codes: string[] }>;
  forgotPassword(email: string): Promise<boolean>;
  resetPassword(token: string, pass: string): Promise<boolean>;
  getApiTokens(): Promise<ApiToken[]>;
  createApiToken(name: string): Promise<ApiToken>;
  revokeApiToken(id: string): Promise<void>;
}

export interface IOrgService {
  getOrganizations(): Promise<Organization[]>;
  createOrganization(name: string, description: string): Promise<Organization>;
  getOrganizationById(id: string): Promise<Organization | null>;
}

export interface IProjectService {
  getProjects(orgId?: string, search?: string, status?: string): Promise<Project[]>;
  getProjectById(id: string): Promise<Project | null>;
  createProject(title: string, description: string, sector: any, orgId: string): Promise<Project>;
  updateProject(id: string, updates: Partial<Project>): Promise<Project>;
  cloneProject(id: string, newTitle: string): Promise<Project>;
  archiveProject(id: string): Promise<Project>;
  restoreProject(id: string): Promise<Project>;
  deleteProject(id: string): Promise<void>;
  softDeleteProject(id: string): Promise<void>;
  restoreFromTrash(id: string): Promise<void>;
  permanentDeleteProject(id: string): Promise<void>;
  getTrashProjects(): Promise<Project[]>;
  getCollaborators(projectId: string): Promise<ProjectCollaborator[]>;
  addCollaborator(projectId: string, email: string, role: any, rowLevel?: boolean): Promise<ProjectCollaborator>;
  updateCollaborator(projectId: string, collaboratorId: string, updates: Partial<ProjectCollaborator>): Promise<ProjectCollaborator>;
  removeCollaborator(projectId: string, collaboratorId: string): Promise<void>;
  transferOwnership(projectId: string, newOwnerId: string, reason?: string): Promise<OwnershipTransferRecord>;
  getOwnershipHistory(projectId: string): Promise<OwnershipTransferRecord[]>;
}

export interface IFormService {
  getSchema(projectId: string): Promise<FormSchema>;
  getPublishedSchema(projectId: string): Promise<FormSchema>;
  saveSchema(projectId: string, schema: FormSchema): Promise<FormSchema>;
  addQuestion(projectId: string, question: Omit<Question, 'id' | 'order'>): Promise<Question>;
  updateQuestion(projectId: string, questionId: string, updates: Partial<Question>): Promise<Question>;
  deleteQuestion(projectId: string, questionId: string): Promise<void>;
  reorderQuestions(projectId: string, questionIds: string[]): Promise<void>;
  deployForm(projectId: string, versionTag: string, notes?: string): Promise<FormSchema>;
  validateSchema(schema: FormSchema): Promise<{ valid: boolean; errors: string[] }>;
  importXlsform(projectId: string, fileData: string | File, mode: 'replace' | 'append'): Promise<XlsformImportResult>;
  exportXlsform(projectId: string, format: 'xlsx' | 'xml' | 'json'): Promise<{ downloadUrl: string; fileName: string; content?: string }>;
}

export interface ISubmissionService {
  getSubmissions(projectId: string, filter?: { status?: string; search?: string; gps?: 'all' | 'has_gps' | 'no_gps' }): Promise<Submission[]>;
  getSubmissionById(id: string): Promise<Submission | null>;
  createSubmission(projectId: string, formId: string, data: Record<string, any>, location?: any, idempotencyKey?: string): Promise<Submission>;
  duplicateSubmission(id: string): Promise<Submission>;
  updateSubmission(id: string, data: Record<string, any>): Promise<Submission>;
  updateValidationStatus(id: string, status: ValidationStatus): Promise<Submission>;
  bulkUpdateStatus(ids: string[], status: ValidationStatus): Promise<void>;
  bulkDelete(ids: string[]): Promise<void>;
}

export interface ExportDataOptions {
  format?: 'xlsx' | 'csv' | 'geojson' | 'kml';
  exportMode?: 'labels' | 'raw';
  includeLabels?: boolean;
  includeChoices?: boolean;
  includeMedia?: boolean;
  language?: string;
}

export interface IReportService {
  getMetricsSummary(projectId: string): Promise<{
    totalSubmissions: number;
    approvedCount: number;
    rejectedCount: number;
    pendingCount: number;
    avgCompletionTimeMinutes: number;
    activeCollectors: number;
  }>;
  getChartData(projectId: string): Promise<{
    statusDistribution: { name: string; value: number; color: string }[];
    timelineSubmissions: { date: string; count: number }[];
    waterSources: { name: string; count: number }[];
    cropDistribution: { name: string; count: number }[];
  }>;
  exportData(
    projectId: string, 
    formatOrOptions: 'xlsx' | 'csv' | 'geojson' | 'kml' | ExportDataOptions,
    options?: Partial<ExportDataOptions>
  ): Promise<{
    id?: string;
    downloadUrl: string;
    fileName: string;
    records?: number;
    queuedAt?: string;
    fileSize?: string;
    [key: string]: any;
  }>;
  getExportJobs(projectId: string): Promise<any[]>;
  getExportJob?(jobId: string): Promise<any>;
}

export interface IWebhookService {
  getWebhooks(projectId: string): Promise<WebhookConfig[]>;
  createWebhook(projectId: string, name: string, targetUrl: string, events: any[]): Promise<WebhookConfig>;
  deleteWebhook(id: string): Promise<void>;
  getDeliveries(): Promise<WebhookDelivery[]>;
  testWebhook(webhookId: string): Promise<WebhookDelivery>;
}

export interface IAiService {
  getJobs(projectId?: string): Promise<AiProcessingJob[]>;
  transcribeAudio(submissionId?: string, attachmentId?: string, projectId?: string): Promise<AiProcessingJob>;
  translateText?(text: string, sourceLang?: string, targetLang?: string, projectId?: string): Promise<{ translated_text: string; job?: any }>;
  reviewAiJob(jobId: string, accepted: boolean, feedback?: string, targetField?: string, projectId?: string): Promise<any>;
}

export interface IAuditService {
  getAuditLogs(): Promise<AuditLog[]>;
  logAction(action: any, resourceType: string, resourceId: string, changes?: any): Promise<void>;
}

export interface IAdminService {
  getSystemMetrics(): Promise<SystemMetrics>;
  runHealthCheck(): Promise<any>;
  getBackups(): Promise<BackupItem[]>;
  getBackupStatus(): Promise<BackupStatus>;
  triggerBackup(encrypt?: boolean, retentionDays?: number): Promise<{ success: boolean; backup: BackupItem }>;
  runRestoreVerify(backupId?: string): Promise<{ success: boolean; restore_test: any }>;
}

export interface ILibraryService {
  getTemplates(category?: string, search?: string): Promise<LibraryTemplate[]>;
  getBlocks(collectionId?: string, search?: string): Promise<LibraryQuestionBlock[]>;
  getCollections(): Promise<LibraryCollection[]>;
  createCollection(name: string, description: string, color?: string): Promise<LibraryCollection>;
  deleteCollection(id: string): Promise<void>;
  saveCustomBlock(block: Omit<LibraryQuestionBlock, 'id' | 'createdAt'>): Promise<LibraryQuestionBlock>;
  deleteCustomBlock(id: string): Promise<void>;
}

export interface IAttachmentService {
  getAttachments(projectId: string): Promise<DynamicDataAttachment[]>;
  createAttachment(attachment: Omit<DynamicDataAttachment, 'id' | 'lastSyncedAt' | 'syncStatus'>): Promise<DynamicDataAttachment>;
  deleteAttachment(projectId: string, attachmentId: string): Promise<void>;
  syncAttachment(projectId: string, attachmentId: string): Promise<DynamicDataAttachment>;
  testPulldataLookup(attachmentId: string, keyValue: string): Promise<{ found: boolean; rowData?: Record<string, any>; xpathExpression: string }>;
  getStaticMedia(projectId: string): Promise<StaticMediaAttachment[]>;
  uploadStaticMedia(projectId: string, fileName: string, fileType: string, fileSize: number): Promise<StaticMediaAttachment>;
  deleteStaticMedia(projectId: string, mediaId: string): Promise<void>;
}

export interface IMapService {
  getMapSubmissions(projectId: string): Promise<Submission[]>;
  getGisMetrics(projectId: string): Promise<GisMetrics>;
  calculateBounds(submissions: Submission[]): MapBounds | null;
  getDirectionsUrl(latitude: number, longitude: number): string;
  getProviderConfig(): {
    provider: MapProvider;
    hasGoogleApiKey: boolean;
    googleMapsApiKey?: string;
    googleMapsMapId?: string;
    defaultCenter: [number, number];
    defaultZoom: number;
  };
}


