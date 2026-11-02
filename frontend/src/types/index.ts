// ==============================================================================
// MUNASHI TOOLBOX — CORE TYPES SPECIFICATION
// ==============================================================================

export type UserRole = 'superadmin' | 'org_owner' | 'project_manager' | 'form_designer' | 'analyst' | 'collector' | 'viewer';

export interface User {
  id: string;
  email: string;
  username: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  isVerified: boolean;
  mfaEnabled: boolean;
  createdAt: string;
  avatarUrl?: string;
}

export interface ApiToken {
  id: string;
  name: string;
  tokenPrefix: string;
  createdAt: string;
  lastUsedAt?: string;
  expiresAt?: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  description: string;
  ownerId: string;
  memberCount: number;
  projectCount: number;
  createdAt: string;
}

export interface OrganizationMember {
  id: string;
  organizationId: string;
  userId: string;
  user: User;
  role: 'owner' | 'admin' | 'member' | 'guest';
  joinedAt: string;
}

export type ProjectSector = 'agriculture' | 'health' | 'education' | 'forestry' | 'humanitarian' | 'environment' | 'other';

export interface Project {
  id: string;
  title: string;
  slug: string;
  description: string;
  organizationId: string;
  createdById: string;
  status: 'draft' | 'deployed' | 'archived';
  sector: ProjectSector;
  country: string;
  submissionCount: number;
  formVersion: string;
  lastSubmissionAt?: string;
  isPublic: boolean;
  allowAnonymous?: boolean;
  requirePassword?: boolean;
  accessPassword?: string;
  isDeleted?: boolean;
  deletedAt?: string;
  createdAt: string;
  updatedAt: string;
  revisionNumber?: number;
}

export interface ProjectCollaborator {
  id: string;
  projectId: string;
  userId: string;
  user: User;
  permissionLevel: 'manager' | 'form_designer' | 'analyst' | 'collector' | 'viewer';
  rowLevelRestriction?: boolean; // Can only view own submissions
  customPermissions?: string[];
  grantedAt: string;
}

export interface OwnershipTransferRecord {
  id: string;
  projectId: string;
  previousOwnerId: string;
  previousOwnerName: string;
  newOwnerId: string;
  newOwnerName: string;
  transferredAt: string;
  reason?: string;
}

// ------------------------------------------------------------------------------
// FORM BUILDER TYPES (20+ types matching KoboToolbox / XLSForm)
// ------------------------------------------------------------------------------

export type QuestionType =
  | 'text'
  | 'integer'
  | 'decimal'
  | 'select_one'
  | 'select_multiple'
  | 'geopoint'
  | 'image'
  | 'audio'
  | 'video'
  | 'date'
  | 'time'
  | 'datetime'
  | 'note'
  | 'calculate'
  | 'barcode'
  | 'acknowledge'
  | 'begin_group'
  | 'end_group'
  | 'begin_repeat'
  | 'end_repeat';

export interface ChoiceOption {
  id: string;
  name: string; // Machine code
  label: Record<string, string>; // Multi-language label { vi: 'Có', en: 'Yes' }
  filterValue?: string;
}

export interface ChoiceList {
  id: string;
  name: string;
  options: ChoiceOption[];
}

export interface SkipLogicRule {
  field: string;
  operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'contains';
  value: string;
}

export interface Question {
  id: string;
  name: string; // XML variable name, e.g. "household_head"
  type: QuestionType;
  label: Record<string, string>; // { vi: 'Họ và tên chủ hộ' }
  hint?: Record<string, string>;
  required: boolean;
  relevant?: string; // XLSForm skip logic expression
  constraint?: string; // Validation expression
  constraintMessage?: Record<string, string>;
  calculation?: string; // Math expression for calculate type
  choiceFilter?: string; // Filter expression for cascading select
  choiceListName?: string; // Linked choice list for select_one / select_multiple
  order: number;
  groupId?: string; // Parent group/repeat id
}

export interface FormVersionSnapshot {
  version: string;
  deployedAt: string;
  deployedBy?: string;
  questionCount: number;
  notes?: string;
  schemaSnapshot?: FormSchema;
}

export interface FormMetadataField {
  name: string;
  type: string;
  dataType: string;
  label?: string;
}

export interface FormSchema {
  id: string;
  projectId: string;
  title: string;
  version: string;
  defaultLanguage: string;
  languages: string[];
  questions: Question[];
  choiceLists: Record<string, ChoiceOption[]>;
  metadata?: FormMetadataField[];
  pages?: any[];
  deployedAt?: string;
  updatedAt: string;
  versionHistory?: FormVersionSnapshot[];
}

// ------------------------------------------------------------------------------
// SUBMISSION TYPES
// ------------------------------------------------------------------------------

export type ValidationStatus = 'submitted' | 'approved' | 'rejected' | 'flagged';

export interface SubmissionAttachment {
  id: string;
  submissionId: string;
  fileName: string;
  fileType: 'image' | 'audio' | 'video' | 'file';
  mimeType: string;
  fileSize: number;
  url: string;
  createdAt: string;
}

export interface GeoLocation {
  latitude: number;
  longitude: number;
  altitude?: number;
  accuracy?: number;
}

export interface Submission {
  id: string;
  submissionUuid: string;
  projectId: string;
  formId: string;
  formVersion: string;
  submittedBy?: User;
  deviceId?: string;
  validationStatus: ValidationStatus;
  data: Record<string, any>; // Dynamic answers
  location?: GeoLocation;
  attachments: SubmissionAttachment[];
  submittedAt: string;
  updatedAt: string;
}

// ------------------------------------------------------------------------------
// REPORT & ANALYTICS TYPES
// ------------------------------------------------------------------------------

export interface MetricSummary {
  totalSubmissions: number;
  approvedCount: number;
  rejectedCount: number;
  pendingCount: number;
  avgCompletionTimeMinutes: number;
  activeCollectors: number;
}

export interface ChartDataPoint {
  label: string;
  count: number;
  percentage?: number;
}

// ------------------------------------------------------------------------------
// WEBHOOK & AI & AUDIT TYPES
// ------------------------------------------------------------------------------

export interface WebhookConfig {
  id: string;
  projectId: string;
  name: string;
  targetUrl: string;
  secretToken: string;
  isActive: boolean;
  events: ('submission.created' | 'submission.updated' | 'submission.validated')[];
  createdAt: string;
}

export interface WebhookDelivery {
  id: string;
  webhookId: string;
  submissionUuid: string;
  eventType: string;
  responseCode: number;
  status: 'success' | 'failed';
  deliveredAt: string;
  durationMs: number;
  error?: string;
}

export interface AiProcessingJob {
  id: string;
  submissionId: string;
  attachmentId?: string;
  taskType: 'transcription' | 'translation' | 'sentiment_analysis';
  status: 'queued' | 'processing' | 'completed' | 'failed';
  inputSnippet: string;
  resultText?: string;
  confidenceScore?: number;
  startedAt: string;
  completedAt?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: 'LOGIN' | 'CREATE_PROJECT' | 'UPDATE_FORM' | 'DEPLOY_FORM' | 'EDIT_SUBMISSION' | 'VALIDATE_SUBMISSION' | 'DELETE_SUBMISSION' | 'EXPORT_DATA' | 'UPDATE_PERMISSION';
  resourceType: string;
  resourceId: string;
  ipAddress: string;
  timestamp: string;
  changesDiff?: Record<string, { before: any; after: any }>;
}

export interface SystemMetrics {
  serverStatus: 'healthy' | 'degraded' | 'down';
  releaseStatus?: string;
  environment?: string;
  dbStatus: 'connected' | 'disconnected';
  redisStatus: 'connected' | 'unavailable' | 'disconnected';
  celeryWorkers: number;
  totalProjects: number;
  totalSubmissions: number;
  storageUsedBytes: number;
  storageLimitBytes: number;
  cpuUsagePercent: number;
  memoryUsagePercent: number;
}

export interface BackupItem {
  id: string;
  backup_id: string;
  timestamp: string;
  engine: string;
  database: string;
  total_rows: number;
  media_file_count: number;
  encrypted: boolean;
  encryption_algorithm: string;
  status: string;
  size_bytes: number;
  size_mb: number;
  files?: Record<string, any>;
}

export interface BackupStatus {
  health: 'HEALTHY' | 'WARNING' | 'ERROR';
  lastSuccessfulBackup: string | null;
  nextScheduledBackup: string | null;
  totalBackups: number;
  totalSizeMB: number;
  retentionDays: number;
  encryptionEnabled: boolean;
  encryptionAlgorithm?: string;
  lastRestoreTest: {
    timestamp: string;
    status: string;
    rto_seconds: number;
    checksum_verified: boolean;
    integrity_verified: boolean;
    tables_verified: number;
    rows_verified: number;
    media_files_verified: number;
    target_db?: string;
    error?: string;
  } | null;
  lastSuccessfulRestore?: {
    timestamp: string;
    status: string;
    rto_seconds: number;
    checksum_verified: boolean;
    integrity_verified: boolean;
    tables_verified: number;
    rows_verified: number;
    media_files_verified: number;
    target_db?: string;
  } | null;
  offsiteStatus?: {
    status: string;
    bucket?: string;
    error?: string;
    detail?: string;
  };
  alerts: string[];
}

// ------------------------------------------------------------------------------
// FORM LIBRARY & COLLECTIONS TYPES (MODULE C)
// ------------------------------------------------------------------------------

export interface LibraryQuestionBlock {
  id: string;
  title: string;
  category: string;
  description: string;
  questionCount: number;
  tags: string[];
  isCustom?: boolean;
  collectionId?: string;
  createdAt?: string;
  questions: Question[];
  choiceLists?: Record<string, ChoiceOption[]>;
}

export interface LibraryTemplate {
  id: string;
  title: string;
  category: 'wash' | 'agriculture' | 'health' | 'emergency' | 'demographics' | 'forestry' | 'other';
  sectorLabel: string;
  iconName: string;
  description: string;
  questionCount: number;
  languages: string[];
  version: string;
  downloads: number;
  questions: Question[];
  choiceLists?: Record<string, ChoiceOption[]>;
}

export interface LibraryCollection {
  id: string;
  name: string;
  description: string;
  color: string;
  blockCount: number;
  createdAt: string;
}

// ------------------------------------------------------------------------------
// DYNAMIC DATA ATTACHMENTS & MEDIA TYPES (MODULE E)
// ------------------------------------------------------------------------------

export type AttachmentSyncStatus = 'synced' | 'pending_sync' | 'out_of_sync' | 'error';

export interface DynamicDataAttachment {
  id: string;
  projectId: string;
  name: string; // e.g. "enterprises.csv"
  sourceProjectId: string;
  sourceProjectTitle?: string;
  exportFormat: 'csv' | 'geojson' | 'xml';
  selectedFields: string[];
  keyField: string;
  autoSync: boolean;
  recordCount: number;
  syncStatus: AttachmentSyncStatus;
  lastSyncedAt: string;
  syncError?: string;
}

export interface StaticMediaAttachment {
  id: string;
  projectId: string;
  fileName: string;
  fileSize: number;
  fileType: 'csv' | 'xml' | 'geojson' | 'image' | 'audio' | 'other';
  uploadedAt: string;
  uploadedBy: string;
  url: string;
}

// ------------------------------------------------------------------------------
// XLSFORM IMPORT / EXPORT TYPES (MODULE D)
// ------------------------------------------------------------------------------

export interface XlsformImportResult {
  valid: boolean;
  surveyTitle: string;
  questionCount: number;
  choiceListCount: number;
  questions: Question[];
  choiceLists: Record<string, ChoiceOption[]>;
  metadata?: FormMetadataField[];
  warnings: string[];
  errors: string[];
}

// ------------------------------------------------------------------------------
// GIS & OPENFREEMAP / MAPLIBRE GL TYPES (FREE MAP MIGRATION)
// ------------------------------------------------------------------------------

export type MapProvider = 'openfreemap' | 'maplibre' | 'google-maps' | 'esri' | 'osm';

export type MapLayer = 'roadmap' | 'satellite' | 'hybrid' | 'bright' | 'positron' | 'terrain';

export interface MapCoordinates {
  latitude: number;
  longitude: number;
  altitude?: number;
  accuracy?: number;
}

export interface MapBounds {
  southWest: [number, number];
  northEast: [number, number];
}

export interface GisMetrics {
  totalCount: number;
  withGpsCount: number;
  withoutGpsCount: number;
  approvedCount: number;
  pendingCount: number;
  rejectedCount: number;
  flaggedCount: number;
}

export interface MapClusterItem {
  id: string;
  count: number;
  center: [number, number];
  submissions: Submission[];
}



