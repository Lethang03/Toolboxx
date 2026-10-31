import { 
  IAuthService, IOrgService, IProjectService, IFormService, 
  ISubmissionService, IReportService, IWebhookService, IAiService, 
  IAuditService, IAdminService 
} from '../types';
import { 
  MockStore, initialUsers, initialOrganizations, initialProjects, 
  initialFormSchema 
} from './mockData';
import { 
  User, Organization, Project, FormSchema, Question, Submission, 
  ValidationStatus, WebhookConfig, WebhookDelivery, AiProcessingJob, 
  AuditLog, SystemMetrics, ApiToken, ProjectCollaborator 
} from '../../types';

// ==============================================================================
// MOCK SERVICES IMPLEMENTATIONS (SIMULATING ASYNC REST API CALLS)
// ==============================================================================

const delay = (ms = 150) => new Promise(res => setTimeout(res, ms));

export const mockAuthService: IAuthService = {
  async getCurrentUser(): Promise<User | null> {
    await delay(50);
    const users = MockStore.getUsers();
    return users[0] || null;
  },
  async login(email: string, _pass: string): Promise<{ user: User; token: string }> {
    await delay(200);
    const users = MockStore.getUsers();
    const found = users.find(u => u.email.toLowerCase() === email.toLowerCase()) || users[0];
    await mockAuditService.logAction('LOGIN', 'User', found.id);
    return { user: found, token: 'mock-jwt-token-' + Date.now() };
  },
  async register(email: string, _pass: string, fullName: string): Promise<User> {
    await delay(300);
    const users = MockStore.getUsers();
    const newUser: User = {
      id: 'u-' + Date.now(),
      email,
      username: email.split('@')[0],
      fullName,
      role: 'project_manager',
      isActive: true,
      isVerified: true,
      mfaEnabled: false,
      createdAt: new Date().toISOString()
    };
    users.push(newUser);
    MockStore.saveUsers(users);
    return newUser;
  },
  async logout(): Promise<void> {
    await delay(100);
  },
  async verifyMfa(code: string): Promise<boolean> {
    await delay(200);
    return code === '123456' || code.length === 6;
  },
  async forgotPassword(email: string): Promise<boolean> {
    await delay(200);
    return true;
  },
  async resetPassword(token: string, _pass: string): Promise<boolean> {
    await delay(200);
    return true;
  },
  async getApiTokens(): Promise<ApiToken[]> {
    await delay(100);
    return MockStore.getApiTokens();
  },
  async createApiToken(name: string): Promise<ApiToken> {
    await delay(150);
    const tokens = MockStore.getApiTokens();
    const newToken: ApiToken = {
      id: 'tok-' + Date.now(),
      name,
      tokenPrefix: 'mns_live_' + Math.random().toString(36).substring(2, 7) + '...',
      createdAt: new Date().toISOString()
    };
    tokens.unshift(newToken);
    MockStore.saveApiTokens(tokens);
    return newToken;
  },
  async revokeApiToken(id: string): Promise<void> {
    await delay(100);
    const tokens = MockStore.getApiTokens().filter(t => t.id !== id);
    MockStore.saveApiTokens(tokens);
  }
};

export const mockOrgService: IOrgService = {
  async getOrganizations(): Promise<Organization[]> {
    await delay(100);
    return MockStore.getOrganizations();
  },
  async createOrganization(name: string, description: string): Promise<Organization> {
    await delay(200);
    const orgs = MockStore.getOrganizations();
    const newOrg: Organization = {
      id: 'org-' + Date.now(),
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description,
      ownerId: 'u-1',
      memberCount: 1,
      projectCount: 0,
      createdAt: new Date().toISOString()
    };
    orgs.push(newOrg);
    MockStore.saveOrganizations(orgs);
    return newOrg;
  },
  async getOrganizationById(id: string): Promise<Organization | null> {
    await delay(80);
    return MockStore.getOrganizations().find(o => o.id === id) || null;
  }
};

export const mockProjectService: IProjectService = {
  async getProjects(orgId?: string, search?: string, status?: string): Promise<Project[]> {
    await delay(150);
    let list = MockStore.getProjects();
    if (orgId) list = list.filter(p => p.organizationId === orgId);
    if (status && status !== 'all') list = list.filter(p => p.status === status);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(p => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
    }
    return list;
  },
  async getProjectById(id: string): Promise<Project | null> {
    await delay(100);
    return MockStore.getProjects().find(p => p.id === id) || null;
  },
  async createProject(title: string, description: string, sector: any, orgId: string): Promise<Project> {
    await delay(250);
    const projects = MockStore.getProjects();
    const newProj: Project = {
      id: 'proj-' + Date.now(),
      title,
      slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description,
      organizationId: orgId || 'org-1',
      createdById: 'u-1',
      status: 'draft',
      sector: sector || 'agriculture',
      country: 'Việt Nam',
      submissionCount: 0,
      formVersion: 'v0.1.0',
      isPublic: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    projects.unshift(newProj);
    MockStore.saveProjects(projects);
    await mockAuditService.logAction('CREATE_PROJECT', 'Project', newProj.id);
    return newProj;
  },
  async updateProject(id: string, updates: Partial<Project>): Promise<Project> {
    await delay(150);
    const projects = MockStore.getProjects();
    const idx = projects.findIndex(p => p.id === id);
    if (idx === -1) throw new Error('Project not found');
    projects[idx] = { ...projects[idx], ...updates, updatedAt: new Date().toISOString() };
    MockStore.saveProjects(projects);
    return projects[idx];
  },
  async cloneProject(id: string, newTitle: string): Promise<Project> {
    await delay(350);
    const original = await this.getProjectById(id);
    if (!original) throw new Error('Original project not found');
    const cloned = await this.createProject(newTitle, `Bản sao chép từ ${original.title}. ${original.description}`, original.sector, original.organizationId);
    
    // Copy form schema
    const schema = MockStore.getFormSchema(id);
    MockStore.saveFormSchema(cloned.id, { ...schema, id: `form-${cloned.id}`, projectId: cloned.id, title: newTitle });
    return cloned;
  },
  async archiveProject(id: string): Promise<Project> {
    return this.updateProject(id, { status: 'archived' });
  },
  async deleteProject(id: string): Promise<void> {
    await delay(200);
    const projects = MockStore.getProjects().filter(p => p.id !== id);
    MockStore.saveProjects(projects);
  },
  async getCollaborators(projectId: string): Promise<ProjectCollaborator[]> {
    await delay(100);
    const users = MockStore.getUsers();
    return [
      { id: 'col-1', projectId, userId: users[0].id, user: users[0], permissionLevel: 'manager', grantedAt: '2026-06-10T08:00:00Z' },
      { id: 'col-2', projectId, userId: users[1].id, user: users[1], permissionLevel: 'collector', grantedAt: '2026-06-15T09:00:00Z' },
      { id: 'col-3', projectId, userId: users[2].id, user: users[2], permissionLevel: 'analyst', grantedAt: '2026-07-01T10:00:00Z' },
    ];
  },
  async addCollaborator(projectId: string, email: string, role: any): Promise<ProjectCollaborator> {
    await delay(200);
    const users = MockStore.getUsers();
    let user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      user = {
        id: 'u-' + Date.now(),
        email,
        username: email.split('@')[0],
        fullName: email.split('@')[0],
        role: 'collector',
        isActive: true,
        isVerified: true,
        mfaEnabled: false,
        createdAt: new Date().toISOString()
      };
      users.push(user);
      MockStore.saveUsers(users);
    }
    await mockAuditService.logAction('UPDATE_PERMISSION', 'Project', projectId, { email, role });
    return {
      id: 'col-' + Date.now(),
      projectId,
      userId: user.id,
      user,
      permissionLevel: role,
      grantedAt: new Date().toISOString()
    };
  },
  async removeCollaborator(_projectId: string, _collaboratorId: string): Promise<void> {
    await delay(150);
  }
};

export const mockFormService: IFormService = {
  async getSchema(projectId: string): Promise<FormSchema> {
    await delay(150);
    return MockStore.getFormSchema(projectId);
  },
  async saveSchema(projectId: string, schema: FormSchema): Promise<FormSchema> {
    await delay(200);
    const updated = { ...schema, updatedAt: new Date().toISOString() };
    MockStore.saveFormSchema(projectId, updated);
    await mockAuditService.logAction('UPDATE_FORM', 'FormSchema', schema.id);
    return updated;
  },
  async addQuestion(projectId: string, question: Omit<Question, 'id' | 'order'>): Promise<Question> {
    await delay(100);
    const schema = MockStore.getFormSchema(projectId);
    const newQ: Question = {
      ...question,
      id: 'q-' + Date.now(),
      order: schema.questions.length + 1
    };
    schema.questions.push(newQ);
    await this.saveSchema(projectId, schema);
    return newQ;
  },
  async updateQuestion(projectId: string, questionId: string, updates: Partial<Question>): Promise<Question> {
    await delay(100);
    const schema = MockStore.getFormSchema(projectId);
    const idx = schema.questions.findIndex(q => q.id === questionId);
    if (idx === -1) throw new Error('Question not found');
    schema.questions[idx] = { ...schema.questions[idx], ...updates };
    await this.saveSchema(projectId, schema);
    return schema.questions[idx];
  },
  async deleteQuestion(projectId: string, questionId: string): Promise<void> {
    await delay(100);
    const schema = MockStore.getFormSchema(projectId);
    schema.questions = schema.questions.filter(q => q.id !== questionId);
    schema.questions.forEach((q: Question, i: number) => { q.order = i + 1; });
    await this.saveSchema(projectId, schema);
  },
  async reorderQuestions(projectId: string, questionIds: string[]): Promise<void> {
    await delay(100);
    const schema = MockStore.getFormSchema(projectId);
    const map = new Map(schema.questions.map(q => [q.id, q]));
    schema.questions = questionIds.map((id, index) => {
      const q = map.get(id)!;
      return { ...q, order: index + 1 };
    });
    await this.saveSchema(projectId, schema);
  },
  async deployForm(projectId: string, versionTag: string, notes?: string): Promise<FormSchema> {
    await delay(350);
    const schema = MockStore.getFormSchema(projectId);
    const previousVersion = schema.version;
    schema.version = versionTag;
    schema.deployedAt = new Date().toISOString();
    
    // Maintain Version History Snapshots
    if (!schema.versionHistory) {
      schema.versionHistory = [
        {
          version: previousVersion,
          deployedAt: schema.updatedAt || new Date().toISOString(),
          deployedBy: 'Lê Đức Thắng (Admin)',
          questionCount: schema.questions.length,
          notes: 'Phiên bản ban đầu trước khi phát hành',
        }
      ];
    }
    schema.versionHistory.unshift({
      version: versionTag,
      deployedAt: schema.deployedAt,
      deployedBy: 'Lê Đức Thắng (Admin)',
      questionCount: schema.questions.length,
      notes: notes || `Phát hành phiên bản ${versionTag}`,
      schemaSnapshot: JSON.parse(JSON.stringify(schema)),
    });

    await this.saveSchema(projectId, schema);
    await mockProjectService.updateProject(projectId, { status: 'deployed', formVersion: versionTag });
    await mockAuditService.logAction('DEPLOY_FORM', 'FormSchema', schema.id, { version: versionTag });
    return schema;
  },
  async validateSchema(schema: FormSchema): Promise<{ valid: boolean; errors: string[] }> {
    await delay(200);
    const errors: string[] = [];
    const names = new Set<string>();
    let beginGroupCount = 0;
    let endGroupCount = 0;
    let beginRepeatCount = 0;
    let endRepeatCount = 0;

    for (const q of schema.questions) {
      // 1. Tên định danh XML
      if (!q.name || !q.name.trim()) {
        errors.push(`Câu hỏi #${q.order}: Thiếu mã định danh XML (name).`);
      } else {
        const trimmedName = q.name.trim();
        if (names.has(trimmedName)) {
          errors.push(`Trùng lặp mã định danh: "${trimmedName}". Mỗi câu hỏi phải có mã duy nhất.`);
        }
        names.add(trimmedName);

        // KoboToolbox XML Name rule: bắt đầu bằng chữ cái hoặc gạch dưới, không chứa khoảng trắng hoặc ký tự đặc biệt
        if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(trimmedName)) {
          errors.push(`Mã định danh "${trimmedName}" không hợp lệ: Chỉ được dùng chữ cái, số và dấu gạch dưới, không có khoảng trắng.`);
        }
      }

      // 2. Nhãn câu hỏi (Label)
      if (!q.label?.vi?.trim() && !q.label?.en?.trim()) {
        errors.push(`Câu hỏi "${q.name || '#' + q.order}": Chưa có nhãn nội dung câu hỏi.`);
      }

      // 3. Choice lists cho select_one & select_multiple
      if (q.type === 'select_one' || q.type === 'select_multiple') {
        if (!q.choiceListName || !schema.choiceLists[q.choiceListName]) {
          errors.push(`Câu hỏi "${q.name}": Chưa liên kết danh mục lựa chọn (choice list).`);
        } else {
          const opts = schema.choiceLists[q.choiceListName];
          if (!opts || opts.length === 0) {
            errors.push(`Câu hỏi "${q.name}": Danh mục "${q.choiceListName}" không có bất kỳ lựa chọn nào.`);
          }
        }
      }

      // 4. Nhóm câu hỏi begin/end
      if (q.type === 'begin_group') beginGroupCount++;
      if (q.type === 'end_group') endGroupCount++;
      if (q.type === 'begin_repeat') beginRepeatCount++;
      if (q.type === 'end_repeat') endRepeatCount++;

      // 5. Câu hỏi tính toán (Calculate)
      if (q.type === 'calculate' && (!q.calculation || !q.calculation.trim())) {
        errors.push(`Câu hỏi tính toán "${q.name}": Chưa thiết lập công thức tính (calculation).`);
      }
    }

    if (beginGroupCount !== endGroupCount) {
      errors.push(`Lỗi cấu trúc nhóm: Có ${beginGroupCount} 'begin_group' nhưng có ${endGroupCount} 'end_group'.`);
    }

    if (beginRepeatCount !== endRepeatCount) {
      errors.push(`Lỗi cấu trúc nhóm lặp: Có ${beginRepeatCount} 'begin_repeat' nhưng có ${endRepeatCount} 'end_repeat'.`);
    }

    return { valid: errors.length === 0, errors };
  },
  async importXlsform(projectId: string, file: File): Promise<{ success: boolean; questionCount: number; message: string }> {
    await delay(500);
    return {
      success: true,
      questionCount: 20,
      message: `Đã nhập thành công 20 câu hỏi và 4 danh mục choices từ tệp ${file.name}`
    };
  }
};

export const mockSubmissionService: ISubmissionService = {
  async getSubmissions(projectId: string, filter?: { status?: string; search?: string }): Promise<Submission[]> {
    await delay(120);
    let list = MockStore.getSubmissions(projectId);
    if (filter?.status && filter.status !== 'all') {
      list = list.filter(s => s.validationStatus === filter.status);
    }
    if (filter?.search) {
      const q = filter.search.toLowerCase();
      list = list.filter(s => 
        s.submissionUuid.toLowerCase().includes(q) || 
        JSON.stringify(s.data).toLowerCase().includes(q)
      );
    }
    return list;
  },
  async getSubmissionById(id: string): Promise<Submission | null> {
    await delay(80);
    return MockStore.getSubmissions().find(s => s.id === id) || null;
  },
  async createSubmission(projectId: string, formId: string, data: Record<string, any>, location?: any): Promise<Submission> {
    await delay(250);
    const all = MockStore.getSubmissions();
    const newSub: Submission = {
      id: 'sub-' + Date.now(),
      submissionUuid: 'd4a5b6c7-8e9f-4a1b-9c2d-' + Math.random().toString(36).substring(2, 14),
      projectId,
      formId,
      formVersion: 'v1.2.0',
      submittedBy: initialUsers[1],
      deviceId: 'web-browser',
      validationStatus: 'submitted',
      data,
      location: location || { latitude: 13.9833, longitude: 108.0000, accuracy: 5 },
      attachments: [],
      submittedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    all.unshift(newSub);
    MockStore.saveSubmissions(all);

    // Update project count
    const projs = MockStore.getProjects();
    const p = projs.find(x => x.id === projectId);
    if (p) {
      p.submissionCount += 1;
      p.lastSubmissionAt = newSub.submittedAt;
      MockStore.saveProjects(projs);
    }
    return newSub;
  },
  async updateSubmission(id: string, data: Record<string, any>): Promise<Submission> {
    await delay(150);
    const all = MockStore.getSubmissions();
    const idx = all.findIndex(s => s.id === id);
    if (idx === -1) throw new Error('Submission not found');
    all[idx].data = { ...all[idx].data, ...data };
    all[idx].updatedAt = new Date().toISOString();
    MockStore.saveSubmissions(all);
    await mockAuditService.logAction('EDIT_SUBMISSION', 'Submission', id);
    return all[idx];
  },
  async updateValidationStatus(id: string, status: ValidationStatus): Promise<Submission> {
    await delay(120);
    const all = MockStore.getSubmissions();
    const idx = all.findIndex(s => s.id === id);
    if (idx === -1) throw new Error('Submission not found');
    const oldStatus = all[idx].validationStatus;
    all[idx].validationStatus = status;
    all[idx].updatedAt = new Date().toISOString();
    MockStore.saveSubmissions(all);
    await mockAuditService.logAction('VALIDATE_SUBMISSION', 'Submission', id, { before: oldStatus, after: status });
    return all[idx];
  },
  async bulkUpdateStatus(ids: string[], status: ValidationStatus): Promise<void> {
    await delay(200);
    const all = MockStore.getSubmissions();
    for (const sub of all) {
      if (ids.includes(sub.id)) {
        sub.validationStatus = status;
        sub.updatedAt = new Date().toISOString();
      }
    }
    MockStore.saveSubmissions(all);
  },
  async bulkDelete(ids: string[]): Promise<void> {
    await delay(200);
    const all = MockStore.getSubmissions().filter(s => !ids.includes(s.id));
    MockStore.saveSubmissions(all);
  }
};

export const mockReportService: IReportService = {
  async getMetricsSummary(projectId: string) {
    await delay(100);
    const subs = MockStore.getSubmissions(projectId);
    return {
      totalSubmissions: subs.length,
      approvedCount: subs.filter(s => s.validationStatus === 'approved').length,
      rejectedCount: subs.filter(s => s.validationStatus === 'rejected').length,
      pendingCount: subs.filter(s => s.validationStatus === 'submitted').length,
      avgCompletionTimeMinutes: 12.4,
      activeCollectors: 3
    };
  },
  async getChartData(projectId: string) {
    await delay(150);
    const subs = MockStore.getSubmissions(projectId);
    const approved = subs.filter(s => s.validationStatus === 'approved').length;
    const pending = subs.filter(s => s.validationStatus === 'submitted').length;
    const flagged = subs.filter(s => s.validationStatus === 'flagged').length;
    const rejected = subs.filter(s => s.validationStatus === 'rejected').length;

    return {
      statusDistribution: [
        { name: 'Đã duyệt (Approved)', value: approved, color: '#10b981' },
        { name: 'Chờ duyệt (Submitted)', value: pending, color: '#3b82f6' },
        { name: 'Cần xem xét (Flagged)', value: flagged, color: '#f59e0b' },
        { name: 'Bị từ chối (Rejected)', value: rejected, color: '#ef4444' }
      ],
      timelineSubmissions: [
        { date: '25/10', count: 4 },
        { date: '26/10', count: 7 },
        { date: '27/10', count: 9 },
        { date: '28/10', count: 12 },
        { date: '29/10', count: 8 },
        { date: '30/10', count: 14 },
        { date: '31/10', count: 18 },
      ],
      waterSources: [
        { name: 'Giếng đào/khoan', count: 28 },
        { name: 'Nước suối tự chảy', count: 14 },
        { name: 'Nước máy công cộng', count: 6 },
      ],
      cropDistribution: [
        { name: 'Cà phê Robusta', count: 32 },
        { name: 'Lúa nước', count: 24 },
        { name: 'Hồ tiêu', count: 18 },
        { name: 'Bắp / Ngô', count: 12 },
        { name: 'Sắn / Mì', count: 8 },
      ]
    };
  },
  async exportData(projectId: string, format: 'xlsx' | 'csv' | 'geojson') {
    await delay(600);
    await mockAuditService.logAction('EXPORT_DATA', 'Project', projectId, { format });
    return {
      downloadUrl: '#',
      fileName: `munashi_survey_${projectId}_export_${Date.now()}.${format}`
    };
  }
};

export const mockWebhookService: IWebhookService = {
  async getWebhooks(projectId: string): Promise<WebhookConfig[]> {
    await delay(100);
    return MockStore.getWebhooks(projectId);
  },
  async createWebhook(projectId: string, name: string, targetUrl: string, events: any[]): Promise<WebhookConfig> {
    await delay(200);
    const all = MockStore.getWebhooks(projectId);
    const newWh: WebhookConfig = {
      id: 'wh-' + Date.now(),
      projectId,
      name,
      targetUrl,
      secretToken: 'whsec_' + Math.random().toString(36).substring(2, 18),
      isActive: true,
      events,
      createdAt: new Date().toISOString()
    };
    all.push(newWh);
    MockStore.saveWebhooks(all);
    return newWh;
  },
  async deleteWebhook(id: string): Promise<void> {
    await delay(150);
  },
  async getDeliveries(): Promise<WebhookDelivery[]> {
    await delay(100);
    return MockStore.getWebhookDeliveries();
  },
  async testWebhook(webhookId: string): Promise<WebhookDelivery> {
    await delay(400);
    const newDel: WebhookDelivery = {
      id: 'del-' + Date.now(),
      webhookId,
      submissionUuid: 'd4a5b6c7-test-simulated-uuid',
      eventType: 'submission.created',
      responseCode: 200,
      status: 'success',
      deliveredAt: new Date().toISOString(),
      durationMs: 248
    };
    const all = MockStore.getWebhookDeliveries();
    all.unshift(newDel);
    MockStore.saveWebhookDeliveries(all);
    return newDel;
  }
};

export const mockAiService: IAiService = {
  async getJobs(): Promise<AiProcessingJob[]> {
    await delay(100);
    return MockStore.getAiJobs();
  },
  async transcribeAudio(submissionId: string, attachmentId: string): Promise<AiProcessingJob> {
    await delay(800);
    const newJob: AiProcessingJob = {
      id: 'ai-' + Date.now(),
      submissionId,
      attachmentId,
      taskType: 'transcription',
      status: 'completed',
      inputSnippet: 'ghi_am_phong_van_moi.mp3 (Thời lượng: 1m 30s)',
      resultText: 'Bà con rất phấn khởi khi dự án hỗ trợ giống cây mới. Vụ mùa này cây phát triển tốt, mong muốn được hướng dẫn thêm về kỹ thuật ủ phân vi sinh.',
      confidenceScore: 0.96,
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString()
    };
    const all = MockStore.getAiJobs();
    all.unshift(newJob);
    MockStore.saveAiJobs(all);
    return newJob;
  },
  async reviewAiJob(jobId: string, accepted: boolean): Promise<void> {
    await delay(150);
  }
};

export const mockAuditService: IAuditService = {
  async getAuditLogs(): Promise<AuditLog[]> {
    await delay(100);
    return MockStore.getAuditLogs();
  },
  async logAction(action: any, resourceType: string, resourceId: string, changes?: any): Promise<void> {
    const logs = MockStore.getAuditLogs();
    const newLog: AuditLog = {
      id: 'aud-' + Date.now(),
      userId: 'u-1',
      userName: 'Lê Đức Thắng (Admin)',
      action,
      resourceType,
      resourceId,
      ipAddress: '14.241.120.45',
      timestamp: new Date().toISOString(),
      changesDiff: changes
    };
    logs.unshift(newLog);
    MockStore.saveAuditLogs(logs);
  }
};

export const mockAdminService: IAdminService = {
  async getSystemMetrics(): Promise<SystemMetrics> {
    await delay(100);
    return MockStore.getSystemMetrics();
  }
};
