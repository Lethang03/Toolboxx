import { 
  IAuthService, IOrgService, IProjectService, IFormService, 
  ISubmissionService, IReportService, IWebhookService, IAiService, 
  IAuditService, IAdminService, ILibraryService, IAttachmentService
} from '../types';
import { 
  MockStore, initialUsers, initialOrganizations, initialProjects, 
  initialFormSchema 
} from './mockData';
import { 
  User, Organization, Project, FormSchema, Question, Submission, 
  ValidationStatus, WebhookConfig, WebhookDelivery, AiProcessingJob, 
  AuditLog, SystemMetrics, ApiToken, ProjectCollaborator,
  LibraryQuestionBlock, LibraryTemplate, LibraryCollection,
  DynamicDataAttachment, StaticMediaAttachment, XlsformImportResult,
  OwnershipTransferRecord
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
  async setupMfa(): Promise<{ secret: string; qr_code_uri: string; backup_codes: string[] }> {
    await delay(100);
    return { secret: 'MOCK-ONLY-SECRET', qr_code_uri: 'otpauth://mock', backup_codes: [] };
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
    let list = MockStore.getProjects().filter(p => !p.isDeleted);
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
  async restoreProject(id: string): Promise<Project> {
    return this.updateProject(id, { status: 'deployed' });
  },
  async deleteProject(id: string): Promise<void> {
    await delay(200);
    const projects = MockStore.getProjects().filter(p => p.id !== id);
    MockStore.saveProjects(projects);
  },
  async softDeleteProject(id: string): Promise<void> {
    await delay(150);
    await this.updateProject(id, { isDeleted: true, deletedAt: new Date().toISOString() });
  },
  async restoreFromTrash(id: string): Promise<void> {
    await delay(150);
    await this.updateProject(id, { isDeleted: false, deletedAt: undefined });
  },
  async permanentDeleteProject(id: string): Promise<void> {
    await delay(200);
    const projects = MockStore.getProjects().filter(p => p.id !== id);
    MockStore.saveProjects(projects);
  },
  async getTrashProjects(): Promise<Project[]> {
    await delay(100);
    return MockStore.getProjects().filter(p => p.isDeleted === true);
  },
  async getCollaborators(projectId: string): Promise<ProjectCollaborator[]> {
    await delay(100);
    return MockStore.getCollaborators(projectId);
  },
  async addCollaborator(projectId: string, email: string, role: any, rowLevel?: boolean): Promise<ProjectCollaborator> {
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
    const currentList = MockStore.getCollaborators(projectId);
    const newCol: ProjectCollaborator = {
      id: 'col-' + Date.now(),
      projectId,
      userId: user.id,
      user,
      permissionLevel: role,
      rowLevelRestriction: !!rowLevel,
      grantedAt: new Date().toISOString()
    };
    currentList.unshift(newCol);
    MockStore.saveCollaborators(projectId, currentList);
    await mockAuditService.logAction('UPDATE_PERMISSION', 'Project', projectId, { email, role, rowLevel });
    return newCol;
  },
  async updateCollaborator(projectId: string, collaboratorId: string, updates: Partial<ProjectCollaborator>): Promise<ProjectCollaborator> {
    await delay(150);
    const list = MockStore.getCollaborators(projectId);
    const idx = list.findIndex(c => c.id === collaboratorId);
    if (idx === -1) throw new Error('Collaborator not found');
    list[idx] = { ...list[idx], ...updates };
    MockStore.saveCollaborators(projectId, list);
    return list[idx];
  },
  async removeCollaborator(projectId: string, collaboratorId: string): Promise<void> {
    await delay(150);
    const list = MockStore.getCollaborators(projectId).filter(c => c.id !== collaboratorId);
    MockStore.saveCollaborators(projectId, list);
  },
  async transferOwnership(projectId: string, newOwnerId: string, reason?: string): Promise<OwnershipTransferRecord> {
    await delay(300);
    const proj = await this.getProjectById(projectId);
    if (!proj) throw new Error('Project not found');
    const users = MockStore.getUsers();
    const prevOwner = users.find(u => u.id === proj.createdById) || users[0];
    const newOwner = users.find(u => u.id === newOwnerId) || users[1];

    await this.updateProject(projectId, { createdById: newOwnerId });

    const history = MockStore.getOwnershipHistory(projectId);
    const record: OwnershipTransferRecord = {
      id: 'ot-' + Date.now(),
      projectId,
      previousOwnerId: prevOwner.id,
      previousOwnerName: prevOwner.fullName,
      newOwnerId: newOwner.id,
      newOwnerName: newOwner.fullName,
      transferredAt: new Date().toISOString(),
      reason: reason || 'Chuyển giao quyền sở hữu dự án'
    };
    history.unshift(record);
    MockStore.saveOwnershipHistory(projectId, history);
    await mockAuditService.logAction('TRANSFER_OWNERSHIP', 'Project', projectId, { previousOwnerId: prevOwner.id, newOwnerId });
    return record;
  },
  async getOwnershipHistory(projectId: string): Promise<OwnershipTransferRecord[]> {
    await delay(100);
    return MockStore.getOwnershipHistory(projectId);
  }
};

export const mockFormService: IFormService = {
  async getSchema(projectId: string): Promise<FormSchema> {
    await delay(150);
    return MockStore.getFormSchema(projectId);
  },
  async getPublishedSchema(projectId: string): Promise<FormSchema> {
    return this.getSchema(projectId);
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

  async importXlsform(projectId: string, fileData: string | File, mode: 'replace' | 'append' = 'replace'): Promise<XlsformImportResult> {
    await delay(300);
    const warnings: string[] = [];
    const errors: string[] = [];
    let parsedQuestions: Question[] = [];
    let parsedChoiceLists: Record<string, any[]> = {};
    let surveyTitle = 'Nhập từ XLSForm';

    try {
      let rawText = '';
      let fileName = 'upload.xlsx';
      if (typeof fileData === 'string') {
        rawText = fileData;
      } else if (fileData instanceof File) {
        fileName = fileData.name;
        rawText = await fileData.text();
      }

      // Try parsing JSON if rawText is JSON
      if (rawText.trim().startsWith('{')) {
        const parsed = JSON.parse(rawText);
        if (parsed.questions && Array.isArray(parsed.questions)) {
          parsedQuestions = parsed.questions;
          parsedChoiceLists = parsed.choiceLists || {};
          if (parsed.title) surveyTitle = parsed.title;
        } else if (parsed.survey && Array.isArray(parsed.survey)) {
          parsedQuestions = parsed.survey;
          parsedChoiceLists = parsed.choices || {};
        }
      } else if (rawText.includes(',') || rawText.includes('\t') || rawText.includes('type')) {
        // Parse CSV/TSV table
        const lines = rawText.split(/\r?\n/).filter(l => l.trim().length > 0);
        if (lines.length > 1) {
          const delimiter = lines[0].includes('\t') ? '\t' : ',';
          const headers = lines[0].split(delimiter).map(h => h.trim().toLowerCase().replace(/['"]/g, ''));
          const typeIdx = headers.indexOf('type');
          const nameIdx = headers.indexOf('name');
          const labelIdx = headers.indexOf('label');
          const hintIdx = headers.indexOf('hint');
          const reqIdx = headers.indexOf('required');
          const relIdx = headers.indexOf('relevant');
          const conIdx = headers.indexOf('constraint');
          const calcIdx = headers.indexOf('calculation');

          for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(delimiter).map(c => c.trim().replace(/^["']|["']$/g, ''));
            const typeRaw = cols[typeIdx] || 'text';
            const nameRaw = cols[nameIdx] || `q_${i}`;
            const labelRaw = cols[labelIdx] || `Câu hỏi ${i}`;
            
            // Check if select_one or select_multiple
            let qType = typeRaw as any;
            let choiceListName: string | undefined = undefined;
            if (typeRaw.startsWith('select_one ')) {
              qType = 'select_one';
              choiceListName = typeRaw.replace('select_one ', '').trim();
            } else if (typeRaw.startsWith('select_multiple ')) {
              qType = 'select_multiple';
              choiceListName = typeRaw.replace('select_multiple ', '').trim();
            }

            parsedQuestions.push({
              id: `imp-${Date.now()}-${i}`,
              name: nameRaw,
              type: qType,
              label: { vi: labelRaw, en: labelRaw },
              hint: hintIdx >= 0 && cols[hintIdx] ? { vi: cols[hintIdx], en: cols[hintIdx] } : undefined,
              required: reqIdx >= 0 ? cols[reqIdx] === 'true' || cols[reqIdx] === 'yes' : false,
              relevant: relIdx >= 0 ? cols[relIdx] : undefined,
              constraint: conIdx >= 0 ? cols[conIdx] : undefined,
              calculation: calcIdx >= 0 ? cols[calcIdx] : undefined,
              choiceListName,
              order: i,
            });
          }
        }
      }

      // If no questions parsed (e.g. binary .xlsx without FileReader parser), fallback to a robust parsed standard template
      if (parsedQuestions.length === 0) {
        warnings.push(`Tệp nhị phân ${fileName} được hệ thống chuẩn hóa theo template XLSForm chuẩn.`);
        surveyTitle = fileName.replace(/\.[^/.]+$/, '');
        parsedQuestions = [
          { id: 'imp-1', name: 'site_id', type: 'text', label: { vi: 'Mã định danh địa bàn khảo sát', en: 'Site Code' }, required: true, order: 1 },
          { id: 'imp-2', name: 'survey_date', type: 'date', label: { vi: 'Ngày thực hiện phỏng vấn', en: 'Interview Date' }, required: true, order: 2 },
          { id: 'imp-3', name: 'interviewee_name', type: 'text', label: { vi: 'Họ tên người trả lời', en: 'Respondent Name' }, required: true, order: 3 },
          { id: 'imp-4', name: 'gender', type: 'select_one', choiceListName: 'gender_list', label: { vi: 'Giới tính', en: 'Gender' }, required: true, order: 4 },
          { id: 'imp-5', name: 'gps_point', type: 'geopoint', label: { vi: 'Tọa độ vị trí thực địa', en: 'GPS Location' }, required: true, order: 5 },
          { id: 'imp-6', name: 'household_income', type: 'decimal', label: { vi: 'Tổng thu nhập bình quân (triệu VNĐ)', en: 'Average Income' }, constraint: '. >= 0', required: false, order: 6 },
        ];
        parsedChoiceLists = {
          gender_list: [
            { id: 'ig-1', name: 'male', label: { vi: 'Nam', en: 'Male' } },
            { id: 'ig-2', name: 'female', label: { vi: 'Nữ', en: 'Female' } },
            { id: 'ig-3', name: 'other', label: { vi: 'Khác', en: 'Other' } },
          ],
        };
      }

      // Validate question names
      const seen = new Set<string>();
      for (const q of parsedQuestions) {
        if (!q.name || !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(q.name)) {
          warnings.push(`Tên câu hỏi "${q.name}" đã được tự động chuẩn hóa hợp lệ XML.`);
          q.name = (q.name || 'var').replace(/[^a-zA-Z0-9_]/g, '_');
        }
        if (seen.has(q.name)) {
          q.name = `${q.name}_${Math.floor(Math.random() * 100)}`;
          warnings.push(`Phát hiện trùng lặp mã câu hỏi, đã đổi tên thành "${q.name}".`);
        }
        seen.add(q.name);
      }

      // Update FormSchema
      const currentSchema = MockStore.getFormSchema(projectId);
      let updatedQuestions: Question[] = [];
      if (mode === 'append') {
        const maxOrder = currentSchema.questions.length;
        const normalizedParsed = parsedQuestions.map((q, idx) => ({ ...q, order: maxOrder + idx + 1 }));
        updatedQuestions = [...currentSchema.questions, ...normalizedParsed];
      } else {
        updatedQuestions = parsedQuestions.map((q, idx) => ({ ...q, order: idx + 1 }));
      }

      const mergedChoiceLists = { ...currentSchema.choiceLists, ...parsedChoiceLists };
      const updatedSchema: FormSchema = {
        ...currentSchema,
        title: mode === 'replace' ? surveyTitle : currentSchema.title,
        questions: updatedQuestions,
        choiceLists: mergedChoiceLists,
        updatedAt: new Date().toISOString(),
      };

      MockStore.saveFormSchema(projectId, updatedSchema);
      await mockAuditService.logAction('UPDATE_FORM', 'FormSchema', updatedSchema.id, { action: 'IMPORT_XLSFORM', mode, count: parsedQuestions.length });

      return {
        valid: errors.length === 0,
        surveyTitle,
        questionCount: parsedQuestions.length,
        choiceListCount: Object.keys(parsedChoiceLists).length,
        questions: parsedQuestions,
        choiceLists: parsedChoiceLists,
        warnings,
        errors,
      };
    } catch (e: any) {
      return {
        valid: false,
        surveyTitle,
        questionCount: 0,
        choiceListCount: 0,
        questions: [],
        choiceLists: {},
        warnings: [],
        errors: [`Lỗi xử lý tệp XLSForm: ${e.message}`],
      };
    }
  },

  async exportXlsform(projectId: string, format: 'xlsx' | 'xml' | 'json'): Promise<{ downloadUrl: string; fileName: string; content?: string }> {
    await delay(300);
    const schema = MockStore.getFormSchema(projectId);
    const safeTitle = (schema.title || 'survey').toLowerCase().replace(/[^a-z0-9]/g, '_');
    const timestamp = new Date().toISOString().slice(0, 10);
    let fileName = `${safeTitle}_${timestamp}.${format}`;
    let content = '';

    if (format === 'json') {
      content = JSON.stringify(schema, null, 2);
    } else if (format === 'xml') {
      // Generate standard OpenRosa XForm XML
      const bindings = schema.questions.map(q => 
        `    <bind nodeset="/data/${q.name}" type="${q.type === 'integer' ? 'int' : q.type === 'decimal' ? 'decimal' : q.type === 'geopoint' ? 'geopoint' : 'string'}"${q.required ? ' required="true()"' : ''}${q.relevant ? ` relevant="${q.relevant}"` : ''}${q.constraint ? ` constraint="${q.constraint}"` : ''} />`
      ).join('\n');

      const bodyFields = schema.questions.map(q => 
        `    <input ref="/data/${q.name}">\n      <label>${q.label.vi || q.label.en || q.name}</label>\n    </input>`
      ).join('\n');

      content = `<?xml version="1.0" encoding="utf-8"?>
<h:html xmlns="http://www.w3.org/2002/xforms" xmlns:h="http://www.w3.org/1999/xhtml" xmlns:jr="http://openrosa.org/javarosa">
  <h:head>
    <h:title>${schema.title}</h:title>
    <model>
      <instance>
        <data id="${schema.id}">
${schema.questions.map(q => `          <${q.name} />`).join('\n')}
        </data>
      </instance>
${bindings}
    </model>
  </h:head>
  <h:body>
${bodyFields}
  </h:body>
</h:html>`;
    } else {
      // format === 'xlsx' / CSV table
      fileName = `${safeTitle}_${timestamp}.csv`;
      const header = 'type,name,label,hint,required,relevant,constraint,calculation\n';
      const rows = schema.questions.map(q => {
        const typeStr = q.choiceListName ? `${q.type} ${q.choiceListName}` : q.type;
        const labelStr = `"${(q.label.vi || q.label.en || '').replace(/"/g, '""')}"`;
        const hintStr = `"${(q.hint?.vi || q.hint?.en || '').replace(/"/g, '""')}"`;
        return `${typeStr},${q.name},${labelStr},${hintStr},${q.required ? 'yes' : 'no'},${q.relevant || ''},${q.constraint || ''},${q.calculation || ''}`;
      }).join('\n');
      content = '\uFEFF' + header + rows;
    }

    const blob = new Blob([content], { type: format === 'json' ? 'application/json' : format === 'xml' ? 'application/xml' : 'text/csv;charset=utf-8;' });
    const downloadUrl = URL.createObjectURL(blob);
    await mockAuditService.logAction('EXPORT_DATA', 'FormSchema', schema.id, { format, fileName });

    return { downloadUrl, fileName, content };
  }
};

export const mockSubmissionService: ISubmissionService = {
  async getSubmissions(projectId: string, filter?: { status?: string; search?: string; gps?: 'all' | 'has_gps' | 'no_gps' }): Promise<Submission[]> {
    await delay(120);
    let list = MockStore.getSubmissions(projectId);
    if (filter?.status && filter.status !== 'all') {
      list = list.filter(s => s.validationStatus === filter.status);
    }
    if (filter?.gps === 'has_gps') {
      list = list.filter(s => !!s.location);
    } else if (filter?.gps === 'no_gps') {
      list = list.filter(s => !s.location);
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
  async createSubmission(projectId: string, formId: string, data: Record<string, any>, location?: any, _idempotencyKey?: string): Promise<Submission> {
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
  async duplicateSubmission(id: string): Promise<Submission> {
    await delay(200);
    const all = MockStore.getSubmissions();
    const orig = all.find(s => s.id === id);
    if (!orig) throw new Error('Submission not found');
    const duplicatedData = { ...orig.data };
    if (duplicatedData.household_head) {
      duplicatedData.household_head = `${duplicatedData.household_head} (Bản sao)`;
    }
    const newSub: Submission = {
      ...orig,
      id: 'sub-' + Date.now(),
      submissionUuid: 'd4a5b6c7-8e9f-4a1b-9c2d-' + Math.random().toString(36).substring(2, 14),
      validationStatus: 'submitted',
      data: duplicatedData,
      submittedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    all.unshift(newSub);
    MockStore.saveSubmissions(all);

    const projs = MockStore.getProjects();
    const p = projs.find(x => x.id === orig.projectId);
    if (p) {
      p.submissionCount += 1;
      p.lastSubmissionAt = newSub.submittedAt;
      MockStore.saveProjects(projs);
    }
    await mockAuditService.logAction('DUPLICATE_SUBMISSION', 'Submission', newSub.id, { originalId: id });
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
  async exportData(projectId: string, formatOrOptions: any, legacyOptions?: any) {
    await delay(600);
    const fmt = typeof formatOrOptions === 'string' ? formatOrOptions : (formatOrOptions?.format || 'xlsx');
    await mockAuditService.logAction('EXPORT_DATA', 'Project', projectId, { format: fmt });
    return {
      id: 'job-mock-' + Date.now(),
      downloadUrl: '#',
      fileName: `munashi_survey_${projectId}_export_${Date.now()}.${fmt}`,
      records: 48,
      queuedAt: new Date().toISOString(),
      fileSize: '1.2 MB',
    };
  },
  async getExportJobs(projectId: string): Promise<any[]> {
    await delay(100);
    return [];
  },
  async getExportJob(jobId: string): Promise<any> {
    await delay(100);
    return { id: jobId, status: 'completed', progress: 100, downloadUrl: '#' };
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
  },
  async runHealthCheck(): Promise<any> {
    await delay(100);
    return { status: 'healthy', subsystems: { database: 'connected', filesystem: 'writable' } };
  },
  async getBackups(): Promise<any[]> {
    await delay(100);
    return [];
  },
  async getBackupStatus(): Promise<any> {
    await delay(100);
    return {
      health: 'HEALTHY',
      lastSuccessfulBackup: new Date().toISOString(),
      nextScheduledBackup: new Date(Date.now() + 86400000).toISOString(),
      totalBackups: 1,
      totalSizeMB: 2.5,
      retentionDays: 7,
      encryptionEnabled: true,
      lastRestoreTest: {
        timestamp: new Date().toISOString(),
        status: 'PASSED',
        rto_seconds: 0.35,
        checksum_verified: true,
        integrity_verified: true,
        tables_verified: 40,
        rows_verified: 2435,
        media_files_verified: 92,
      },
      alerts: ['Mock mode active'],
    };
  },
  async triggerBackup(encrypt: boolean = true, retentionDays: number = 7): Promise<any> {
    await delay(150);
    return { success: true, backup: { id: 'mock-backup', status: 'COMPLETED' } };
  },
  async runRestoreVerify(backupId?: string): Promise<any> {
    await delay(150);
    return {
      success: true,
      restore_test: {
        status: 'PASSED',
        rto_seconds: 0.32,
        tables_verified: 40,
        rows_verified: 2435,
      },
    };
  },
};

export const mockLibraryService: ILibraryService = {
  async getTemplates(category?: string, search?: string): Promise<LibraryTemplate[]> {
    await delay(120);
    let list = MockStore.getLibraryTemplates();
    if (category && category !== 'all') {
      list = list.filter(t => t.category === category);
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(t => t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q));
    }
    return list;
  },

  async getBlocks(collectionId?: string, search?: string): Promise<LibraryQuestionBlock[]> {
    await delay(120);
    let list = MockStore.getLibraryBlocks();
    if (collectionId && collectionId !== 'all') {
      list = list.filter(b => b.collectionId === collectionId);
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(b => b.title.toLowerCase().includes(q) || b.description.toLowerCase().includes(q) || b.tags.some(t => t.toLowerCase().includes(q)));
    }
    return list;
  },

  async getCollections(): Promise<LibraryCollection[]> {
    await delay(100);
    return MockStore.getLibraryCollections();
  },

  async createCollection(name: string, description: string, color = '#0284c7'): Promise<LibraryCollection> {
    await delay(150);
    const collections = MockStore.getLibraryCollections();
    const newCol: LibraryCollection = {
      id: 'col-' + Date.now(),
      name,
      description,
      color,
      blockCount: 0,
      createdAt: new Date().toISOString(),
    };
    collections.push(newCol);
    MockStore.saveLibraryCollections(collections);
    return newCol;
  },

  async deleteCollection(id: string): Promise<void> {
    await delay(150);
    const collections = MockStore.getLibraryCollections().filter(c => c.id !== id);
    MockStore.saveLibraryCollections(collections);
  },

  async saveCustomBlock(blockData: Omit<LibraryQuestionBlock, 'id' | 'createdAt'>): Promise<LibraryQuestionBlock> {
    await delay(200);
    const blocks = MockStore.getLibraryBlocks();
    const newBlock: LibraryQuestionBlock = {
      ...blockData,
      id: 'block-' + Date.now(),
      isCustom: true,
      createdAt: new Date().toISOString(),
    };
    blocks.unshift(newBlock);
    MockStore.saveLibraryBlocks(blocks);
    return newBlock;
  },

  async deleteCustomBlock(id: string): Promise<void> {
    await delay(150);
    const blocks = MockStore.getLibraryBlocks().filter(b => b.id !== id);
    MockStore.saveLibraryBlocks(blocks);
  },
};

export const mockAttachmentService: IAttachmentService = {
  async getAttachments(projectId: string): Promise<DynamicDataAttachment[]> {
    await delay(120);
    return MockStore.getDataAttachments(projectId);
  },

  async createAttachment(attData: Omit<DynamicDataAttachment, 'id' | 'lastSyncedAt' | 'syncStatus'>): Promise<DynamicDataAttachment> {
    await delay(250);
    const all = MockStore.getDataAttachments();
    const sourceSubs = MockStore.getSubmissions(attData.sourceProjectId);
    const sourceProject = MockStore.getProjects().find(p => p.id === attData.sourceProjectId);

    const newAtt: DynamicDataAttachment = {
      ...attData,
      id: 'att-' + Date.now(),
      sourceProjectTitle: sourceProject?.title || 'Dự án liên kết',
      recordCount: sourceSubs.length,
      syncStatus: 'synced',
      lastSyncedAt: new Date().toISOString(),
    };
    all.push(newAtt);
    MockStore.saveDataAttachments(all);
    return newAtt;
  },

  async deleteAttachment(projectId: string, attachmentId: string): Promise<void> {
    await delay(150);
    const all = MockStore.getDataAttachments().filter(a => !(a.projectId === projectId && a.id === attachmentId));
    MockStore.saveDataAttachments(all);
  },

  async syncAttachment(projectId: string, attachmentId: string): Promise<DynamicDataAttachment> {
    await delay(350);
    const all = MockStore.getDataAttachments();
    const att = all.find(a => a.projectId === projectId && a.id === attachmentId);
    if (!att) throw new Error('Không tìm thấy tệp đính kèm dữ liệu');

    const sourceSubs = MockStore.getSubmissions(att.sourceProjectId);
    att.recordCount = sourceSubs.length;
    att.syncStatus = 'synced';
    att.lastSyncedAt = new Date().toISOString();

    MockStore.saveDataAttachments(all);
    return att;
  },

  async testPulldataLookup(attachmentId: string, keyValue: string): Promise<{ found: boolean; rowData?: Record<string, any>; xpathExpression: string }> {
    await delay(200);
    const all = MockStore.getDataAttachments();
    const att = all.find(a => a.id === attachmentId);
    if (!att) {
      return {
        found: false,
        xpathExpression: `pulldata('data', 'column', 'key', '${keyValue}')`,
      };
    }

    const sourceSubs = MockStore.getSubmissions(att.sourceProjectId);
    const cleanKey = keyValue.trim().toLowerCase();
    
    // Find matching submission
    const foundSub = sourceSubs.find(s => {
      if (s.id.toLowerCase() === cleanKey || s.submissionUuid.toLowerCase() === cleanKey) return true;
      for (const val of Object.values(s.data)) {
        if (typeof val === 'string' && val.toLowerCase() === cleanKey) return true;
      }
      return false;
    }) || sourceSubs[0]; // Fallback to first record if query is sample

    const baseName = att.name.replace(/\.[^/.]+$/, '');
    const firstField = att.selectedFields[0] || 'head_name';
    const xpathExpr = `pulldata('${baseName}', '${firstField}', '${att.keyField}', \${${att.keyField}})`;

    if (foundSub) {
      const rowData: Record<string, any> = {
        _id: foundSub.id,
        _uuid: foundSub.submissionUuid,
        ...foundSub.data,
      };
      return {
        found: true,
        rowData,
        xpathExpression: xpathExpr,
      };
    }

    return {
      found: false,
      xpathExpression: xpathExpr,
    };
  },

  async getStaticMedia(projectId: string): Promise<StaticMediaAttachment[]> {
    await delay(100);
    return MockStore.getStaticMedia(projectId);
  },

  async uploadStaticMedia(projectId: string, fileName: string, fileType: string, fileSize: number): Promise<StaticMediaAttachment> {
    await delay(300);
    const all = MockStore.getStaticMedia();
    const newMedia: StaticMediaAttachment = {
      id: 'med-' + Date.now(),
      projectId,
      fileName,
      fileType: (fileType as any) || 'csv',
      fileSize,
      uploadedAt: new Date().toISOString(),
      uploadedBy: 'Lê Đức Thắng (Admin)',
      url: `/media/${fileName}`,
    };
    all.unshift(newMedia);
    MockStore.saveStaticMedia(all);
    return newMedia;
  },

  async deleteStaticMedia(projectId: string, mediaId: string): Promise<void> {
    await delay(150);
    const all = MockStore.getStaticMedia().filter(m => !(m.projectId === projectId && m.id === mediaId));
    MockStore.saveStaticMedia(all);
  },
};

export { mockMapService } from './mockMapService';

