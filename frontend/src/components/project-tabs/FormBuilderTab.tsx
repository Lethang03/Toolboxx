import React, { useState, useMemo, useEffect } from 'react';
import { Project, FormSchema, Question, QuestionType, ChoiceOption, FormVersionSnapshot, LibraryQuestionBlock, FormMetadataField } from '../../types';
import { formService, libraryService } from '../../services';
import { useToast } from '../../context/ToastContext';
import { QuestionRenderer } from '../survey/QuestionRenderer';
import { 
  evaluateRelevant, 
  evaluateCalculation, 
  filterChoices 
} from '../survey/surveyUtils';
import { 
  Plus, Play, CheckCircle2, AlertTriangle, Upload, Download, 
  Trash2, Edit3, ArrowUp, ArrowDown, Eye, HelpCircle, 
  Settings2, Copy, MoveVertical, Sparkles, Filter, 
  BookOpen, Layers, Globe, Calculator, FolderTree, Repeat,
  Check, X, ExternalLink, History, Smartphone, Tablet, Monitor,
  Code, ListPlus, Tag, RotateCcw
} from 'lucide-react';
import { Button, Badge, Modal, Drawer, Card } from '../ui';

const METADATA_TYPES = new Set([
  'start', 'end', 'today', 'deviceid', 'imei', 'phonenumber',
  'username', 'email', 'simserial', 'subscriberid', 'audit'
]);

interface FormBuilderTabProps {
  project: Project;
  schema: FormSchema;
  onSchemaUpdated: (newSchema: FormSchema) => void;
}

export const FormBuilderTab: React.FC<FormBuilderTabProps> = ({
  project,
  schema,
  onSchemaUpdated,
}) => {
  const { success, error, info } = useToast();

  const [questions, setQuestions] = useState<Question[]>(schema.questions || []);
  const [choiceLists, setChoiceLists] = useState<Record<string, ChoiceOption[]>>(schema.choiceLists || {});
  const [metadataFields, setMetadataFields] = useState<FormMetadataField[]>(schema.metadata || []);
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);

  useEffect(() => {
    setQuestions(schema.questions || []);
    setChoiceLists(schema.choiceLists || {});
    setMetadataFields(schema.metadata || []);
  }, [schema]);

  const visibleQuestions = useMemo(() => {
    return questions.filter(q => !METADATA_TYPES.has(q.type) && !(q.type === 'text' && METADATA_TYPES.has(q.name)));
  }, [questions]);
  
  // Modals & Drawers state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAddGroupModalOpen, setIsAddGroupModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isDeployModalOpen, setIsDeployModalOpen] = useState(false);
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [isXlsformModalOpen, setIsXlsformModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isLibraryDrawerOpen, setIsLibraryDrawerOpen] = useState(false);
  const [isAddLangModalOpen, setIsAddLangModalOpen] = useState(false);

  // XLSForm Import / Export state
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importSampleData, setImportSampleData] = useState<string>('');
  const [isImporting, setIsImporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<'xlsx' | 'xml' | 'json'>('xlsx');
  const [libraryBlocks, setLibraryBlocks] = useState<LibraryQuestionBlock[]>([]);

  useEffect(() => {
    libraryService.getBlocks().then(setLibraryBlocks).catch(() => {});
  }, []);

  // Canvas & Preview state
  const [displayLang, setDisplayLang] = useState<'vi' | 'en' | string>('vi');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [editActiveTab, setEditActiveTab] = useState<'general' | 'choices' | 'logic'>('general');

  // Deployment & Validation state
  const currentVersionNumber = schema.version.replace(/^v/, '');
  const versionParts = currentVersionNumber.split('.');
  const nextMinor = `${versionParts[0] || '1'}.${parseInt(versionParts[1] || '0') + 1}.0`;
  const [newVersionTag, setNewVersionTag] = useState(`v${nextMinor}`);
  const [deployNotes, setDeployNotes] = useState('');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [isValidating, setIsValidating] = useState(false);
  const [newLangCode, setNewLangCode] = useState('');
  const [newLangLabel, setNewLangLabel] = useState('');

  // Interactive Preview answers state
  const [previewAnswers, setPreviewAnswers] = useState<Record<string, any>>({});
  const [previewLocation, setPreviewLocation] = useState<{ latitude: number; longitude: number; accuracy: number } | null>({
    latitude: 13.9833,
    longitude: 108.0000,
    accuracy: 3.5,
  });

  // Edit Question form state
  const [editLabelVi, setEditLabelVi] = useState('');
  const [editLabelEn, setEditLabelEn] = useState('');
  const [editName, setEditName] = useState('');
  const [editHintVi, setEditHintVi] = useState('');
  const [editHintEn, setEditHintEn] = useState('');
  const [editRequired, setEditRequired] = useState(false);
  const [editRelevant, setEditRelevant] = useState('');
  const [editConstraint, setEditConstraint] = useState('');
  const [editConstraintMsgVi, setEditConstraintMsgVi] = useState('');
  const [editConstraintMsgEn, setEditConstraintMsgEn] = useState('');
  const [editCalculation, setEditCalculation] = useState('');
  const [editChoiceFilter, setEditChoiceFilter] = useState('');
  const [editChoiceListName, setEditChoiceListName] = useState('');
  const [editChoiceOptions, setEditChoiceOptions] = useState<ChoiceOption[]>([]);

  // Choice creation state inside Edit Modal
  const [newChoiceName, setNewChoiceName] = useState('');
  const [newChoiceLabelVi, setNewChoiceLabelVi] = useState('');
  const [newChoiceLabelEn, setNewChoiceLabelEn] = useState('');
  const [newChoiceFilterVal, setNewChoiceFilterVal] = useState('');
  const [newCustomListName, setNewCustomListName] = useState('');
  const [isCreatingNewChoiceList, setIsCreatingNewChoiceList] = useState(false);

  // Visual Skip Logic Builder state
  const [skipTargetField, setSkipTargetField] = useState('');
  const [skipOperator, setSkipOperator] = useState<'equals' | 'not_equals' | 'selected'>('equals');
  const [skipValue, setSkipValue] = useState('');

  // Visual Constraint Builder state
  const [constraintPreset, setConstraintPreset] = useState<'custom' | 'range' | 'positive' | 'length'>('custom');
  const [constraintMin, setConstraintMin] = useState('');
  const [constraintMax, setConstraintMax] = useState('');

  // New question form state
  const [newType, setNewType] = useState<QuestionType>('text');
  const [newLabel, setNewLabel] = useState('');
  const [newName, setNewName] = useState('');
  const [newChoiceListSelect, setNewChoiceListSelect] = useState('yes_no');

  // New Group / Repeat form state
  const [groupType, setGroupType] = useState<'begin_group' | 'begin_repeat'>('begin_group');
  const [groupTitle, setGroupTitle] = useState('');
  const [groupName, setGroupName] = useState('');
  const [groupHint, setGroupHint] = useState('');

  // 20 XLSForm Question Types categorized
  const questionTypesList: { type: QuestionType; label: string; group: string; desc: string }[] = [
    { type: 'text', label: 'Văn bản ngắn (Text)', group: 'Cơ bản', desc: 'Nhập chuỗi văn bản tự do' },
    { type: 'integer', label: 'Số nguyên (Integer)', group: 'Cơ bản', desc: 'Số nguyên không phần thập phân' },
    { type: 'decimal', label: 'Số thập phân (Decimal)', group: 'Cơ bản', desc: 'Số thực có dấu thập phân' },
    { type: 'select_one', label: 'Chọn một đáp án (Select One)', group: 'Lựa chọn', desc: 'Danh sách lựa chọn đơn' },
    { type: 'select_multiple', label: 'Chọn nhiều đáp án (Select Multiple)', group: 'Lựa chọn', desc: 'Tích chọn nhiều phương án' },
    { type: 'geopoint', label: 'Tọa độ GPS (Geopoint)', group: 'Định vị', desc: 'Lấy vĩ độ, kinh độ và sai số' },
    { type: 'image', label: 'Chụp / Tải ảnh (Photo)', group: 'Đa phương tiện', desc: 'Tệp hình ảnh hoặc chụp từ camera' },
    { type: 'audio', label: 'Ghi âm giọng nói (Audio)', group: 'Đa phương tiện', desc: 'Ghi âm trực tiếp qua microphone' },
    { type: 'video', label: 'Quay video (Video)', group: 'Đa phương tiện', desc: 'Tệp video clip hiện trường' },
    { type: 'date', label: 'Ngày tháng (Date)', group: 'Thời gian', desc: 'Bộ chọn ngày chuẩn ISO' },
    { type: 'time', label: 'Giờ phút (Time)', group: 'Thời gian', desc: 'Bộ chọn giờ và phút' },
    { type: 'datetime', label: 'Ngày & Giờ (DateTime)', group: 'Thời gian', desc: 'Thời điểm tuần tra / phỏng vấn' },
    { type: 'calculate', label: 'Tính toán tự động (Calculate)', group: 'Logic & Công thức', desc: 'Công thức toán học tự động' },
    { type: 'barcode', label: 'Quét mã vạch / QR (Barcode)', group: 'Nâng cao', desc: 'Mã định danh tem tài sản, CCCD' },
    { type: 'acknowledge', label: 'Xác nhận đồng ý (Acknowledge)', group: 'Cơ bản', desc: 'Checkbox đồng thuận cam kết' },
    { type: 'note', label: 'Đoạn ghi chú hiển thị (Note)', group: 'Cơ bản', desc: 'Chỉ dẫn điều tra viên, không lưu data' },
    { type: 'begin_group', label: 'Bắt đầu Nhóm (Begin Group)', group: 'Cấu trúc', desc: 'Gom các câu hỏi vào 1 section' },
    { type: 'begin_repeat', label: 'Bắt đầu Nhóm lặp (Repeat Group)', group: 'Cấu trúc', desc: 'Danh sách lặp động (mảng)' },
  ];

  // Candidates for skip logic (numeric or select or text questions)
  const availableQuestionVars = useMemo(() => {
    return visibleQuestions.filter(q => q.type !== 'begin_group' && q.type !== 'end_group' && q.type !== 'end_repeat');
  }, [visibleQuestions]);

  // Compute live preview answers when calculations change
  const handlePreviewAnswerChange = (qName: string, val: any) => {
    setPreviewAnswers(prev => {
      const next = { ...prev, [qName]: val };
      
      // Auto-recalculate any calculate questions
      questions.forEach(q => {
        if (q.type === 'calculate' && q.calculation) {
          try {
            const calcVal = evaluateCalculation(q.calculation, next);
            if (calcVal !== undefined && calcVal !== null && calcVal !== '') {
              next[q.name] = calcVal;
            }
          } catch {
            // ignore
          }
        }
      });
      return next;
    });
  };

  // ==============================================================================
  // SCHEMA OPERATIONS
  // ==============================================================================

  const syncSchemaUpdate = async (
    updatedQuestions: Question[], 
    updatedChoiceLists = choiceLists,
    updatedMetadata = metadataFields
  ) => {
    setQuestions(updatedQuestions);
    setChoiceLists(updatedChoiceLists);
    setMetadataFields(updatedMetadata);
    const newSchema: FormSchema = { 
      ...schema, 
      questions: updatedQuestions,
      choiceLists: updatedChoiceLists,
      metadata: updatedMetadata,
      updatedAt: new Date().toISOString()
    };
    await formService.saveSchema(project.id, newSchema);
    onSchemaUpdated(newSchema);
  };

  const handleValidate = async () => {
    setIsValidating(true);
    const res = await formService.validateSchema({ ...schema, questions, choiceLists });
    setIsValidating(false);
    if (res.valid) {
      setValidationErrors([]);
      success('Biểu mẫu hợp lệ 100%', 'Tất cả câu hỏi, mã định danh, choice list và logic đều chuẩn xác.');
    } else {
      setValidationErrors(res.errors);
      error('Phát hiện lỗi logic trong biểu mẫu', `Có ${res.errors.length} cảnh báo cần khắc phục`);
    }
  };

  const handleDeploy = async () => {
    if (!newVersionTag.trim()) return;
    try {
      const updated = await formService.deployForm(project.id, newVersionTag, deployNotes);
      onSchemaUpdated(updated);
      setIsDeployModalOpen(false);
      setDeployNotes('');
      success('Phát hành thành công ra thực địa', `Phiên bản biểu mẫu mới: ${newVersionTag}`);
    } catch {
      error('Lỗi khi phát hành biểu mẫu');
    }
  };

  const handleRevertVersion = async (snapshot: FormVersionSnapshot) => {
    if (!snapshot.schemaSnapshot) {
      error('Không thể khôi phục', 'Bản ghi phiên bản này không chứa dữ liệu snapshot.');
      return;
    }
    if (!confirm(`Bạn có chắc chắn muốn khôi phục biểu mẫu về phiên bản ${snapshot.version}?`)) return;
    
    const revertedSchema = snapshot.schemaSnapshot;
    await syncSchemaUpdate(revertedSchema.questions, revertedSchema.choiceLists || choiceLists);
    setIsHistoryDrawerOpen(false);
    success(`Đã khôi phục thành công về ${snapshot.version}`, `Biểu mẫu hiện có ${revertedSchema.questions.length} câu hỏi.`);
  };

  // ==============================================================================
  // QUESTION EDIT & CHOICES MANAGEMENT
  // ==============================================================================

  const handleOpenEdit = (q: Question) => {
    setSelectedQuestion(q);
    setEditLabelVi(q.label.vi || '');
    setEditLabelEn(q.label.en || '');
    setEditName(q.name);
    setEditHintVi(q.hint?.vi || '');
    setEditHintEn(q.hint?.en || '');
    setEditRequired(q.required);
    setEditRelevant(q.relevant || '');
    setEditConstraint(q.constraint || '');
    setEditConstraintMsgVi(q.constraintMessage?.vi || '');
    setEditConstraintMsgEn(q.constraintMessage?.en || '');
    setEditCalculation(q.calculation || '');
    setEditChoiceFilter(q.choiceFilter || '');

    const currentListName = q.choiceListName || 'yes_no';
    setEditChoiceListName(currentListName);
    setEditChoiceOptions(choiceLists[currentListName] ? [...choiceLists[currentListName]] : []);
    setIsCreatingNewChoiceList(false);
    setEditActiveTab('general');
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedQuestion) return;

    // Validate XML name format
    const cleanName = editName.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (!cleanName) {
      error('Mã định danh không được để trống');
      return;
    }

    // Save updated choice options if applicable
    const updatedChoiceLists = { ...choiceLists };
    if (selectedQuestion.type === 'select_one' || selectedQuestion.type === 'select_multiple') {
      const activeListName = isCreatingNewChoiceList && newCustomListName.trim() 
        ? newCustomListName.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_')
        : editChoiceListName;
      
      updatedChoiceLists[activeListName] = editChoiceOptions;
    }

    const updatedQuestions = questions.map(q => {
      if (q.id === selectedQuestion.id) {
        return {
          ...q,
          name: cleanName,
          label: { vi: editLabelVi.trim(), en: editLabelEn.trim() || editLabelVi.trim() },
          hint: (editHintVi || editHintEn) ? { vi: editHintVi, en: editHintEn || editHintVi } : undefined,
          required: editRequired,
          relevant: editRelevant.trim() || undefined,
          constraint: editConstraint.trim() || undefined,
          constraintMessage: (editConstraintMsgVi || editConstraintMsgEn) 
            ? { vi: editConstraintMsgVi, en: editConstraintMsgEn || editConstraintMsgVi } 
            : undefined,
          calculation: editCalculation.trim() || undefined,
          choiceFilter: editChoiceFilter.trim() || undefined,
          choiceListName: (q.type === 'select_one' || q.type === 'select_multiple')
            ? (isCreatingNewChoiceList && newCustomListName ? newCustomListName : editChoiceListName)
            : undefined,
        };
      }
      return q;
    });

    await syncSchemaUpdate(updatedQuestions, updatedChoiceLists);
    setIsEditModalOpen(false);
    success('Đã cập nhật câu hỏi thành công', cleanName);
  };

  const handleAddChoiceOption = () => {
    if (!newChoiceLabelVi.trim()) {
      error('Vui lòng nhập nhãn hiển thị cho lựa chọn');
      return;
    }
    const valName = newChoiceName.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_') ||
      newChoiceLabelVi.toLowerCase().replace(/[^a-z0-9_]+/g, '_').substring(0, 20);

    const newOpt: ChoiceOption = {
      id: 'c-' + Date.now(),
      name: valName,
      label: { 
        vi: newChoiceLabelVi.trim(), 
        en: newChoiceLabelEn.trim() || newChoiceLabelVi.trim() 
      },
      filterValue: newChoiceFilterVal.trim() || undefined
    };

    setEditChoiceOptions([...editChoiceOptions, newOpt]);
    setNewChoiceName('');
    setNewChoiceLabelVi('');
    setNewChoiceLabelEn('');
    setNewChoiceFilterVal('');
  };

  const handleDeleteChoiceOption = (optId: string) => {
    setEditChoiceOptions(editChoiceOptions.filter(o => o.id !== optId));
  };

  // Apply Visual Skip Logic
  const handleApplyVisualSkip = () => {
    if (!skipTargetField) return;
    let expr = '';
    if (skipOperator === 'selected') {
      expr = `selected(\${${skipTargetField}}, '${skipValue}')`;
    } else if (skipOperator === 'not_equals') {
      expr = `\${${skipTargetField}} != '${skipValue}'`;
    } else {
      expr = `\${${skipTargetField}} = '${skipValue}'`;
    }
    setEditRelevant(expr);
    success('Đã áp dụng điều kiện Skip Logic', expr);
  };

  // Apply Visual Constraint
  const handleApplyConstraintPreset = () => {
    let expr = '';
    let msg = '';
    if (constraintPreset === 'range') {
      expr = `. >= ${constraintMin || 0} and . <= ${constraintMax || 100}`;
      msg = `Giá trị phải nằm trong khoảng từ ${constraintMin || 0} đến ${constraintMax || 100}`;
    } else if (constraintPreset === 'positive') {
      expr = `. > 0`;
      msg = 'Giá trị phải lớn hơn 0';
    } else if (constraintPreset === 'length') {
      expr = `string-length(.) = ${constraintMin || 12}`;
      msg = `Độ dài phải đúng ${constraintMin || 12} ký tự`;
    }
    if (expr) {
      setEditConstraint(expr);
      if (msg && !editConstraintMsgVi) setEditConstraintMsgVi(msg);
      success('Đã tạo biểu thức ràng buộc', expr);
    }
  };

  // ==============================================================================
  // ADD QUESTIONS & GROUPS
  // ==============================================================================

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;

    const varName = newName.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_') || 
      newLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_').substring(0, 25);

    const isSelectType = newType === 'select_one' || newType === 'select_multiple';

    const newQ: Question = {
      id: 'q-' + Date.now(),
      name: varName,
      type: newType,
      label: { vi: newLabel.trim(), en: newLabel.trim() },
      required: false,
      order: questions.length + 1,
      choiceListName: isSelectType ? newChoiceListSelect : undefined,
    };

    const updated = [...questions, newQ];
    await syncSchemaUpdate(updated);
    setIsAddModalOpen(false);
    setNewLabel('');
    setNewName('');
    success('Thêm câu hỏi mới thành công', newQ.name);
  };

  const handleAddGroupOrRepeat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupTitle.trim()) return;

    const baseName = groupName.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_') ||
      groupTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_').substring(0, 25);

    const isRepeat = groupType === 'begin_repeat';
    const beginQ: Question = {
      id: 'grp-b-' + Date.now(),
      name: baseName,
      type: isRepeat ? 'begin_repeat' : 'begin_group',
      label: { vi: groupTitle.trim(), en: groupTitle.trim() },
      hint: groupHint ? { vi: groupHint, en: groupHint } : undefined,
      required: false,
      order: questions.length + 1,
    };

    const endQ: Question = {
      id: 'grp-e-' + (Date.now() + 1),
      name: `${baseName}_end`,
      type: isRepeat ? 'end_repeat' : 'end_group',
      label: { vi: `Kết thúc ${groupTitle.trim()}`, en: `End ${groupTitle.trim()}` },
      required: false,
      order: questions.length + 2,
    };

    const updated = [...questions, beginQ, endQ];
    await syncSchemaUpdate(updated);
    setIsAddGroupModalOpen(false);
    setGroupTitle('');
    setGroupName('');
    setGroupHint('');
    success(`Đã tạo cấu trúc ${isRepeat ? 'Nhóm lặp (Repeat Group)' : 'Nhóm câu hỏi (Group)'}`, baseName);
  };

  const handleDuplicateQuestion = async (q: Question) => {
    const newQ: Question = {
      ...q,
      id: 'q-' + Date.now(),
      name: `${q.name}_copy`,
      label: { 
        vi: `${q.label.vi} (Bản sao)`, 
        en: `${q.label.en || q.label.vi} (Copy)` 
      },
      order: q.order + 1,
    };

    // Insert directly after duplicated question
    const idx = questions.findIndex(item => item.id === q.id);
    const updated = [...questions];
    updated.splice(idx + 1, 0, newQ);
    const reordered = updated.map((item, i) => ({ ...item, order: i + 1 }));

    await syncSchemaUpdate(reordered);
    success('Đã nhân bản câu hỏi thành công', newQ.name);
  };

  const handleDeleteQuestion = async (id: string) => {
    const target = questions.find(q => q.id === id);
    if (!target) return;
    if (!confirm(`Bạn có chắc chắn muốn xóa câu hỏi "${target.name}" khỏi biểu mẫu?`)) return;

    const updated = questions.filter(q => q.id !== id).map((q, i) => ({ ...q, order: i + 1 }));
    await syncSchemaUpdate(updated);
    success('Đã xóa câu hỏi khỏi biểu mẫu', target.name);
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === questions.length - 1)) return;
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    const newArr = [...questions];
    const temp = newArr[index];
    newArr[index] = newArr[targetIdx];
    newArr[targetIdx] = temp;

    const reordered = newArr.map((q, idx) => ({ ...q, order: idx + 1 }));
    await syncSchemaUpdate(reordered);
  };

  // Drag and Drop reordering handlers
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIdx(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === targetIndex) return;

    const newArr = [...questions];
    const [removed] = newArr.splice(draggedIdx, 1);
    newArr.splice(targetIndex, 0, removed);

    const reordered = newArr.map((q, idx) => ({ ...q, order: idx + 1 }));
    setDraggedIdx(null);
    await syncSchemaUpdate(reordered);
    success('Đã sắp xếp lại thứ tự câu hỏi');
  };

  // Library block insertion
  const handleInsertLibraryBlock = async (blockType: 'gps' | 'consent' | 'wash' | 'forestry') => {
    let newItems: Question[] = [];
    const baseOrder = questions.length + 1;

    if (blockType === 'gps') {
      newItems = [
        { id: 'q-lib-' + Date.now() + '-1', name: 'site_gps', type: 'geopoint', label: { vi: 'Tọa độ GPS điểm khảo sát thực địa', en: 'Site GPS Coordinates' }, required: true, order: baseOrder },
        { id: 'q-lib-' + Date.now() + '-2', name: 'gps_altitude', type: 'decimal', label: { vi: 'Độ cao so với mặt nước biển (mét)', en: 'Altitude (meters)' }, required: false, order: baseOrder + 1 },
      ];
    } else if (blockType === 'consent') {
      newItems = [
        { id: 'q-lib-' + Date.now() + '-1', name: 'consent_statement', type: 'note', label: { vi: 'Tôi xác nhận đã đọc và hiểu rõ mục đích của cuộc khảo sát.', en: 'I confirm that I understand the survey purpose.' }, required: false, order: baseOrder },
        { id: 'q-lib-' + Date.now() + '-2', name: 'consent_agree', type: 'acknowledge', label: { vi: 'Người trả lời đồng ý tham gia phỏng vấn', en: 'Respondent agrees to interview' }, required: true, order: baseOrder + 1 },
      ];
    } else if (blockType === 'wash') {
      newItems = [
        { id: 'q-lib-' + Date.now() + '-1', name: 'water_source_main', type: 'select_one', choiceListName: 'water_source', label: { vi: 'Nguồn nước sinh hoạt chính của gia đình', en: 'Main domestic water source' }, required: true, order: baseOrder },
        { id: 'q-lib-' + Date.now() + '-2', name: 'latrine_access', type: 'select_one', choiceListName: 'yes_no', label: { vi: 'Hộ gia đình có nhà vệ sinh hợp quy chuẩn không?', en: 'Access to sanitary latrine?' }, required: true, order: baseOrder + 1 },
      ];
    } else if (blockType === 'forestry') {
      newItems = [
        { id: 'q-lib-' + Date.now() + '-1', name: 'forest_canopy', type: 'integer', label: { vi: 'Độ tàn che tán rừng (%)', en: 'Canopy cover percentage' }, constraint: '. >= 0 and . <= 100', constraintMessage: { vi: 'Tàn che từ 0 đến 100%' }, required: true, order: baseOrder },
        { id: 'q-lib-' + Date.now() + '-2', name: 'patrol_video', type: 'video', label: { vi: 'Quay video clip kiểm tra diễn biến rừng', en: 'Forest monitoring video clip' }, required: false, order: baseOrder + 1 },
      ];
    }

    const updated = [...questions, ...newItems];
    await syncSchemaUpdate(updated);
    setIsLibraryDrawerOpen(false);
    success('Đã chèn khối câu hỏi từ thư viện', `Đã thêm ${newItems.length} câu hỏi chuẩn.`);
  };

  const handleInsertAnyLibraryBlock = async (block: LibraryQuestionBlock) => {
    const baseOrder = questions.length + 1;
    const clonedQuestions: Question[] = block.questions.map((q, idx) => ({
      ...q,
      id: `q-lib-${Date.now()}-${idx + 1}`,
      order: baseOrder + idx,
    }));
    const mergedChoices = { ...choiceLists, ...(block.choiceLists || {}) };
    await syncSchemaUpdate([...questions, ...clonedQuestions], mergedChoices);
    setIsLibraryDrawerOpen(false);
    success('Đã chèn khối câu hỏi từ thư viện', `${block.title} (${block.questionCount} câu)`);
  };

  const handleConfirmImportXlsform = async () => {
    setIsImporting(true);
    try {
      const payload = importFile || importSampleData;
      if (!payload) {
        error('Vui lòng chọn tệp XLSForm hoặc tải lên tệp bảng tính hợp lệ');
        setIsImporting(false);
        return;
      }
      const res = await formService.importXlsform(project.id, payload, importMode);
      if (res.valid) {
        const reloaded = await formService.getSchema(project.id);
        setQuestions(reloaded.questions);
        setChoiceLists(reloaded.choiceLists || {});
        setMetadataFields(reloaded.metadata || []);
        onSchemaUpdated(reloaded);
        setIsXlsformModalOpen(false);
        setImportFile(null);
        setImportSampleData('');
        success(
          'Nhập XLSForm thành công!',
          `Đã nạp ${res.questionCount} câu hỏi${res.choiceListCount ? ` và ${res.choiceListCount} danh sách lựa chọn` : ''} (${importMode === 'replace' ? 'Ghi đè' : 'Nối tiếp'}).`
        );
      } else {
        error('Lỗi cấu trúc tệp XLSForm', (res.errors || []).join('; ') || 'Tệp không hợp lệ');
      }
    } catch (e: any) {
      error('Lỗi khi nhập tệp', e.message);
    } finally {
      setIsImporting(false);
    }
  };

  const handleExecuteExportXlsform = async () => {
    try {
      const res = await formService.exportXlsform(project.id, exportFormat);
      const a = document.createElement('a');
      a.href = res.downloadUrl;
      a.download = res.fileName;
      a.click();
      setIsExportModalOpen(false);
      success('Xuất biểu mẫu thành công', res.fileName);
    } catch {
      error('Lỗi khi xuất tệp XLSForm');
    }
  };

  const handleAddLanguage = () => {
    if (!newLangCode.trim()) return;
    const code = newLangCode.trim().toLowerCase();
    const currentLangs = schema.languages || ['vi', 'en'];
    if (currentLangs.includes(code)) {
      error('Ngôn ngữ này đã tồn tại trong biểu mẫu');
      return;
    }
    const updatedLangs = [...currentLangs, code];
    const newSchema = { ...schema, languages: updatedLangs };
    formService.saveSchema(project.id, newSchema);
    onSchemaUpdated(newSchema);
    setIsAddLangModalOpen(false);
    setNewLangCode('');
    setNewLangLabel('');
    success('Đã thêm ngôn ngữ mới', code.toUpperCase());
  };

  return (
    <div className="space-y-6">
      {/* Action Header Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsAddModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Thêm câu hỏi
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsAddGroupModalOpen(true)}
            leftIcon={<FolderTree className="w-4 h-4 text-indigo-600" />}
          >
            Thêm Nhóm / Repeat
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsLibraryDrawerOpen(true)}
            leftIcon={<BookOpen className="w-4 h-4 text-amber-600" />}
          >
            Thư viện câu hỏi
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleValidate}
            isLoading={isValidating}
            leftIcon={<CheckCircle2 className="w-4 h-4 text-emerald-600" />}
          >
            Kiểm tra biểu mẫu
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsPreviewOpen(true)}
            leftIcon={<Eye className="w-4 h-4 text-primary-600" />}
          >
            Xem trước (Preview)
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsHistoryDrawerOpen(true)}
            leftIcon={<History className="w-4 h-4 text-slate-600" />}
          >
            Lịch sử phiên bản
          </Button>

          <Button
            id="btn-import-xlsform"
            variant="outline"
            size="sm"
            onClick={() => setIsXlsformModalOpen(true)}
            leftIcon={<Upload className="w-4 h-4 text-sky-600" />}
          >
            Nhập XLSForm
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsExportModalOpen(true)}
            leftIcon={<Download className="w-4 h-4 text-indigo-600" />}
          >
            Xuất XLSForm
          </Button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Multilingual Canvas Language Switcher */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <Globe className="w-3.5 h-3.5 text-slate-500 ml-1.5" />
            {(schema.languages || ['vi', 'en']).map(lang => (
              <button
                key={lang}
                onClick={() => setDisplayLang(lang)}
                className={`px-2.5 py-1 rounded-lg transition uppercase ${
                  displayLang === lang 
                    ? 'bg-white text-primary-700 shadow-2xs font-bold' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title={`Hiển thị nhãn ngôn ngữ ${lang.toUpperCase()}`}
              >
                {lang}
              </button>
            ))}
            <button
              onClick={() => setIsAddLangModalOpen(true)}
              className="p-1 text-slate-400 hover:text-primary-600 hover:bg-white rounded-lg transition"
              title="Thêm ngôn ngữ mới vào biểu mẫu"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          {/* Open Public Survey Link */}
          <a
            href={`/forms/${project.id}/fill`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition shadow-2xs"
            title="Mở phiếu khảo sát thực địa trong tab mới"
          >
            <ExternalLink className="w-3.5 h-3.5 text-primary-600" />
            <span>Mở phiếu thực địa</span>
          </a>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsDeployModalOpen(true)}
            leftIcon={<Play className="w-4 h-4 text-emerald-400" />}
          >
            Phát hành (Deploy)
          </Button>
        </div>
      </div>

      {/* Validation Alert Box if any errors */}
      {validationErrors.length > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-900 space-y-2 animate-in fade-in duration-200">
          <div className="font-bold flex items-center justify-between text-rose-700">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" /> Phát hiện {validationErrors.length} cảnh báo cấu trúc biểu mẫu:
            </span>
            <button 
              onClick={() => setValidationErrors([])}
              className="p-1 hover:bg-rose-100 rounded text-rose-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <ul className="list-disc list-inside space-y-1 font-mono text-[11px]">
            {validationErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* XLSForm Metadata Fields Notice */}
      {metadataFields.length > 0 && (
        <div id="xlsform-metadata-banner" className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              Siêu dữ liệu XLSForm tự động (Metadata) ({metadataFields.length} trường)
            </span>
            <span className="text-[11px] text-slate-500">
              Tự động ghi nhận lúc thu thập khảo sát, không hiển thị thành câu hỏi nhập liệu
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {metadataFields.map((meta, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-mono text-[11px] shadow-2xs"
                title={`${meta.type} (${meta.dataType})`}
              >
                <span className="font-bold text-primary-600">{meta.name}</span>
                <span className="text-[10px] text-slate-400">({meta.type})</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Questions Canvas List */}
      <div className="space-y-3">
        {visibleQuestions.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center space-y-3">
            <Layers className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="font-bold text-slate-700 text-sm">Chưa có câu hỏi nào trong biểu mẫu</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Bắt đầu thiết kế phiếu khảo sát bằng cách nhấn "Thêm câu hỏi" hoặc chèn khối mẫu từ "Thư viện câu hỏi".
            </p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsAddModalOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Thêm câu hỏi đầu tiên
            </Button>
          </div>
        ) : (
          visibleQuestions.map((q, idx) => {
            const isBeginGroup = q.type === 'begin_group';
            const isBeginRepeat = q.type === 'begin_repeat';
            const isEndGroup = q.type === 'end_group' || q.type === 'end_repeat';
            const isGroupContainer = isBeginGroup || isBeginRepeat;

            return (
              <div
                key={q.id}
                id={`q-card-${q.name}`}
                draggable
                onDragStart={(e) => handleDragStart(e, idx)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, idx)}
                className={`bg-white rounded-2xl border p-4 sm:p-5 shadow-2xs transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 group ${
                  draggedIdx === idx ? 'opacity-40 ring-2 ring-primary-500 scale-[0.99]' : ''
                } ${
                  isBeginRepeat
                    ? 'border-indigo-300 bg-indigo-50/25 ring-1 ring-indigo-200'
                    : isBeginGroup
                    ? 'border-purple-300 bg-purple-50/20 ring-1 ring-purple-200'
                    : isEndGroup
                    ? 'border-dashed border-slate-300 bg-slate-50/60 text-slate-500'
                    : 'border-slate-200/90 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  {/* Drag Handle & Order Badge */}
                  <div
                    className="flex flex-col items-center justify-center p-1 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-500 font-mono text-xs w-8 h-8 flex-shrink-0 font-bold cursor-grab active:cursor-grabbing transition shadow-2xs"
                    title="Kéo thả để đổi thứ tự câu hỏi"
                  >
                    <MoveVertical className="w-4 h-4 text-slate-400 group-hover:text-slate-700" />
                  </div>

                  {/* Question details */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-mono font-bold text-primary-700 bg-primary-50 px-2 py-0.5 rounded-md border border-primary-100">
                        {q.name}
                      </span>

                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border uppercase ${
                        isBeginRepeat 
                          ? 'bg-indigo-100 text-indigo-800 border-indigo-200'
                          : isBeginGroup
                          ? 'bg-purple-100 text-purple-800 border-purple-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {q.type}
                      </span>

                      {q.required && (
                        <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded-md border border-rose-200">
                          Bắt buộc
                        </span>
                      )}

                      {q.choiceListName && (
                        <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200 flex items-center gap-1">
                          <ListPlus className="w-3 h-3" /> {q.choiceListName}
                          {choiceLists[q.choiceListName] && ` (${choiceLists[q.choiceListName].length})`}
                        </span>
                      )}

                      {q.relevant && (
                        <span className="text-[10px] font-mono text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md border border-amber-200 truncate max-w-[200px]" title={q.relevant}>
                          Skip: {q.relevant}
                        </span>
                      )}

                      {q.constraint && (
                        <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200 truncate max-w-[180px]" title={q.constraint}>
                          Val: {q.constraint}
                        </span>
                      )}

                      {q.calculation && (
                        <span className="text-[10px] font-mono text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded-md border border-indigo-200 flex items-center gap-1">
                          <Calculator className="w-3 h-3" /> {q.calculation}
                        </span>
                      )}

                      {q.choiceFilter && (
                        <span className="text-[10px] font-mono text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded-md border border-purple-200">
                          Filter: {q.choiceFilter}
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm font-bold text-slate-900 mt-1.5 leading-snug">
                      {displayLang === 'en' && q.label.en ? q.label.en : q.label.vi || q.name}
                    </h4>

                    {q.hint?.vi && (
                      <p className="text-xs text-slate-500 mt-0.5 truncate italic">
                        Gợi ý: {displayLang === 'en' && q.hint.en ? q.hint.en : q.hint.vi}
                      </p>
                    )}
                  </div>
                </div>

                {/* Question Actions */}
                <div className="flex items-center gap-1 self-end md:self-center">
                  <button
                    onClick={() => handleMove(idx, 'up')}
                    disabled={idx === 0}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg disabled:opacity-30 transition"
                    title="Di chuyển lên"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleMove(idx, 'down')}
                    disabled={idx === questions.length - 1}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg disabled:opacity-30 transition"
                    title="Di chuyển xuống"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDuplicateQuestion(q)}
                    className="p-1.5 text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition"
                    title="Nhân bản câu hỏi (Duplicate)"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleOpenEdit(q)}
                    className="p-1.5 text-slate-600 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition"
                    title="Chỉnh sửa chi tiết, choices & logic"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteQuestion(q.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    title="Xóa câu hỏi"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ============================================================================== */}
      {/* MODAL 1: THÊM CÂU HỎI MỚI                                                       */}
      {/* ============================================================================== */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Thêm Câu Hỏi Mới Vào Biểu Mẫu"
        description="Chọn kiểu dữ liệu câu hỏi trong 20 loại chuẩn XLSForm / KoboToolbox"
      >
        <form onSubmit={handleAddQuestion} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Kiểu câu hỏi (Question Type) *</label>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as QuestionType)}
              className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 font-medium"
            >
              {questionTypesList.map((t) => (
                <option key={t.type} value={t.type}>
                  [{t.group}] {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Nội dung câu hỏi (Nhãn tiếng Việt) *</label>
            <input
              type="text"
              required
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Ví dụ: Bạn có tham gia bảo hiểm y tế không?"
              className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Mã định danh XML (Tự động sinh nếu để trống)</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              placeholder="vi_du: has_health_insurance"
              className="w-full text-sm font-mono border border-slate-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          {(newType === 'select_one' || newType === 'select_multiple') && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Danh mục lựa chọn (Choice List) *</label>
              <select
                value={newChoiceListSelect}
                onChange={(e) => setNewChoiceListSelect(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 font-mono"
              >
                {Object.keys(choiceLists).map(key => (
                  <option key={key} value={key}>
                    {key} ({choiceLists[key]?.length || 0} lựa chọn)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
              Thêm vào biểu mẫu
            </Button>
          </div>
        </form>
      </Modal>

      {/* ============================================================================== */}
      {/* MODAL 2: THÊM NHÓM HOẶC NHÓM LẶP (GROUP / REPEAT)                               */}
      {/* ============================================================================== */}
      <Modal
        isOpen={isAddGroupModalOpen}
        onClose={() => setIsAddGroupModalOpen(false)}
        title="Tạo Cấu Trúc Nhóm Câu Hỏi Hoặc Nhóm Lặp"
        description="Tự động sinh cặp thẻ bắt đầu (begin) và kết thúc (end) tương ứng chuẩn XLSForm"
      >
        <form onSubmit={handleAddGroupOrRepeat} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Loại nhóm cấu trúc *</label>
            <div className="grid grid-cols-2 gap-3">
              <div 
                onClick={() => setGroupType('begin_group')}
                className={`p-3.5 rounded-xl border cursor-pointer transition ${
                  groupType === 'begin_group' 
                    ? 'border-purple-500 bg-purple-50/50 ring-1 ring-purple-400 font-bold text-purple-950'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <FolderTree className="w-5 h-5 text-purple-600 mb-1.5" />
                <div>Nhóm cố định (Group)</div>
                <div className="text-[11px] text-slate-500 font-normal">Gom nhóm trên cùng màn hình hoặc phân chia bước</div>
              </div>

              <div 
                onClick={() => setGroupType('begin_repeat')}
                className={`p-3.5 rounded-xl border cursor-pointer transition ${
                  groupType === 'begin_repeat' 
                    ? 'border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-400 font-bold text-indigo-950'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <Repeat className="w-5 h-5 text-indigo-600 mb-1.5" />
                <div>Nhóm lặp (Repeat Group)</div>
                <div className="text-[11px] text-slate-500 font-normal">Cho phép điều tra viên thêm nhiều bản ghi động (+1)</div>
              </div>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Tiêu đề nhóm (Nhãn tiếng Việt) *</label>
            <input
              type="text"
              required
              value={groupTitle}
              onChange={(e) => setGroupTitle(e.target.value)}
              placeholder="Ví dụ: Thông tin Thành viên Hộ gia đình"
              className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Mã định danh nhóm XML</label>
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              placeholder="household_members"
              className="w-full text-sm font-mono border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Hướng dẫn / Gợi ý nhóm</label>
            <input
              type="text"
              value={groupHint}
              onChange={(e) => setGroupHint(e.target.value)}
              placeholder="Ghi nhận từng thành viên đang sinh hoạt tại hộ..."
              className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsAddGroupModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
              Tạo cấu trúc nhóm
            </Button>
          </div>
        </form>
      </Modal>

      {/* ============================================================================== */}
      {/* MODAL 3: CHỈNH SỬA CHI TIẾT CÂU HỎI, CHOICES & LOGIC XLSFORM                   */}
      {/* ============================================================================== */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={`Chỉnh sửa Câu hỏi: ${selectedQuestion?.name || ''}`}
        maxWidth="3xl"
      >
        <div className="space-y-4 max-h-[75vh] overflow-y-auto px-1 text-xs">
          {/* Navigation Tabs inside Edit Modal */}
          <div className="flex border-b border-slate-200">
            <button
              type="button"
              onClick={() => setEditActiveTab('general')}
              className={`py-2 px-4 font-bold border-b-2 text-xs transition ${
                editActiveTab === 'general'
                  ? 'border-primary-600 text-primary-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Cơ bản & Nhãn đa ngữ
            </button>

            {(selectedQuestion?.type === 'select_one' || selectedQuestion?.type === 'select_multiple') && (
              <button
                type="button"
                onClick={() => setEditActiveTab('choices')}
                className={`py-2 px-4 font-bold border-b-2 text-xs transition flex items-center gap-1.5 ${
                  editActiveTab === 'choices'
                    ? 'border-primary-600 text-primary-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <ListPlus className="w-3.5 h-3.5" />
                Danh mục Lựa chọn (Choices) ({editChoiceOptions.length})
              </button>
            )}

            <button
              type="button"
              onClick={() => setEditActiveTab('logic')}
              className={`py-2 px-4 font-bold border-b-2 text-xs transition flex items-center gap-1.5 ${
                editActiveTab === 'logic'
                  ? 'border-primary-600 text-primary-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5" />
              Skip Logic & Ràng buộc XLSForm
            </button>
          </div>

          {/* TAB 1: GENERAL SETTINGS */}
          {editActiveTab === 'general' && (
            <div className="space-y-3.5 pt-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mã định danh XML (Name) *</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                    className="w-full font-mono border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-primary-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Bắt buộc trả lời (Required)</label>
                  <label className="mt-2 flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editRequired}
                      onChange={(e) => setEditRequired(e.target.checked)}
                      className="rounded border-slate-300 text-primary-600 focus:ring-primary-500 w-4 h-4"
                    />
                    <span className="text-slate-800 font-medium">Bắt buộc phải điền khi nộp phiếu</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nhãn tiếng Việt *</label>
                <input
                  type="text"
                  required
                  value={editLabelVi}
                  onChange={(e) => setEditLabelVi(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2 focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nhãn tiếng Anh (English Label)</label>
                <input
                  type="text"
                  value={editLabelEn}
                  onChange={(e) => setEditLabelEn(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2 focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Văn bản gợi ý tiếng Việt (Hint)</label>
                  <input
                    type="text"
                    value={editHintVi}
                    onChange={(e) => setEditHintVi(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2 focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Văn bản gợi ý tiếng Anh (Hint EN)</label>
                  <input
                    type="text"
                    value={editHintEn}
                    onChange={(e) => setEditHintEn(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2 focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CHOICES MANAGEMENT */}
          {editActiveTab === 'choices' && (
            <div className="space-y-4 pt-1">
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="flex-1 max-w-xs">
                  <label className="block font-semibold text-slate-700 mb-1">Chọn danh mục choices liên kết:</label>
                  {!isCreatingNewChoiceList ? (
                    <select
                      value={editChoiceListName}
                      onChange={(e) => {
                        const name = e.target.value;
                        setEditChoiceListName(name);
                        setEditChoiceOptions(choiceLists[name] ? [...choiceLists[name]] : []);
                      }}
                      className="w-full text-xs font-mono border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-medium"
                    >
                      {Object.keys(choiceLists).map(key => (
                        <option key={key} value={key}>
                          {key} ({choiceLists[key]?.length || 0} lựa chọn)
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      placeholder="Tên danh mục mới (e.g. province_list)"
                      value={newCustomListName}
                      onChange={(e) => setNewCustomListName(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                      className="w-full text-xs font-mono border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                    />
                  )}
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsCreatingNewChoiceList(!isCreatingNewChoiceList)}
                >
                  {isCreatingNewChoiceList ? 'Dùng danh mục sẵn có' : '+ Tạo danh mục mới'}
                </Button>
              </div>

              {/* Existing Options List */}
              <div className="space-y-2">
                <div className="font-semibold text-slate-700 flex items-center justify-between">
                  <span>Các tùy chọn hiện tại ({editChoiceOptions.length}):</span>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
                  {editChoiceOptions.map((opt, i) => (
                    <div key={opt.id} className="p-2.5 bg-white flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center font-mono font-bold text-[10px]">
                          {i + 1}
                        </span>
                        <div>
                          <div className="font-bold text-slate-800">
                            {opt.label.vi} {opt.label.en && <span className="text-slate-400 font-normal">({opt.label.en})</span>}
                          </div>
                          <div className="font-mono text-[10px] text-slate-500">
                            value: <span className="text-primary-700 font-semibold">{opt.name}</span>
                            {opt.filterValue && <span className="ml-2 text-purple-600">filterValue: {opt.filterValue}</span>}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteChoiceOption(opt.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded"
                        title="Xóa lựa chọn này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add New Option Box */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wider">
                  + Thêm Lựa chọn Mới vào danh mục
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Nhãn tiếng Việt (e.g. Đồng ý)"
                    value={newChoiceLabelVi}
                    onChange={(e) => setNewChoiceLabelVi(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Nhãn tiếng Anh (e.g. Agree)"
                    value={newChoiceLabelEn}
                    onChange={(e) => setNewChoiceLabelEn(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Mã XML value (e.g. agree)"
                    value={newChoiceName}
                    onChange={(e) => setNewChoiceName(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-mono text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Giá trị lọc cha (filterValue cho cascading)"
                    value={newChoiceFilterVal}
                    onChange={(e) => setNewChoiceFilterVal(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-mono text-xs"
                  />
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleAddChoiceOption}
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Thêm lựa chọn này
                </Button>
              </div>
            </div>
          )}

          {/* TAB 3: SKIP LOGIC & VALIDATION (XLSFORM ENGINE) */}
          {editActiveTab === 'logic' && (
            <div className="space-y-4 pt-1">
              {/* Skip Logic (Relevant) */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                    <Filter className="w-3.5 h-3.5 text-amber-600" />
                    Điều kiện hiển thị (Skip Logic / Relevant)
                  </span>
                </div>

                {/* Visual Builder helper */}
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-2">
                  <span className="text-[11px] font-semibold text-slate-600 block">
                    Trợ lý thiết lập điều kiện trực quan:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={skipTargetField}
                      onChange={(e) => setSkipTargetField(e.target.value)}
                      className="text-xs border border-slate-300 rounded-lg p-1.5 bg-white font-mono"
                    >
                      <option value="">-- Chọn câu hỏi điều kiện --</option>
                      {availableQuestionVars.filter(q => q.name !== editName).map(q => (
                        <option key={q.id} value={q.name}>
                          {q.name} ({q.label.vi.substring(0, 20)}...)
                        </option>
                      ))}
                    </select>

                    <select
                      value={skipOperator}
                      onChange={(e) => setSkipOperator(e.target.value as any)}
                      className="text-xs border border-slate-300 rounded-lg p-1.5 bg-white"
                    >
                      <option value="equals">bằng (=)</option>
                      <option value="not_equals">khác (!=)</option>
                      <option value="selected">được chọn trong danh sách (selected)</option>
                    </select>

                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Giá trị (e.g. yes)"
                        value={skipValue}
                        onChange={(e) => setSkipValue(e.target.value)}
                        className="text-xs border border-slate-300 rounded-lg p-1.5 bg-white flex-1 font-mono"
                      />
                      <Button size="sm" variant="outline" onClick={handleApplyVisualSkip}>
                        Gán
                      </Button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Biểu thức XPath thực tế:</label>
                  <input
                    type="text"
                    value={editRelevant}
                    onChange={(e) => setEditRelevant(e.target.value)}
                    placeholder="selected(${has_farming}, 'yes')"
                    className="w-full font-mono border border-slate-300 rounded-xl px-3 py-2 bg-white text-xs focus:ring-2 focus:ring-primary-500"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Ví dụ: <code>selected($&#123;has_farming&#125;, 'yes')</code> hoặc <code>$&#123;age&#125; &gt;= 18</code>
                  </span>
                </div>
              </div>

              {/* Constraint & Validation */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                <span className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Ràng buộc kiểm tra tính hợp lệ (Constraint)
                </span>

                {/* Constraint Preset Helper */}
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-2">
                  <span className="text-[11px] font-semibold text-slate-600 block">
                    Mẫu quy tắc ràng buộc phổ biến:
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={constraintPreset}
                      onChange={(e) => setConstraintPreset(e.target.value as any)}
                      className="text-xs border border-slate-300 rounded-lg p-1.5 bg-white font-medium"
                    >
                      <option value="custom">-- Tự nhập biểu thức XPath --</option>
                      <option value="range">Giá trị số nằm trong khoảng (Min - Max)</option>
                      <option value="positive">Số dương lớn hơn 0 (. &gt; 0)</option>
                      <option value="length">Độ dài chuỗi chính xác (e.g. CCCD 12 số)</option>
                    </select>

                    {constraintPreset === 'range' && (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          placeholder="Min (18)"
                          value={constraintMin}
                          onChange={(e) => setConstraintMin(e.target.value)}
                          className="w-16 text-xs border rounded p-1"
                        />
                        <span>-</span>
                        <input
                          type="number"
                          placeholder="Max (120)"
                          value={constraintMax}
                          onChange={(e) => setConstraintMax(e.target.value)}
                          className="w-16 text-xs border rounded p-1"
                        />
                      </div>
                    )}

                    {constraintPreset === 'length' && (
                      <input
                        type="number"
                        placeholder="Số ký tự (12)"
                        value={constraintMin}
                        onChange={(e) => setConstraintMin(e.target.value)}
                        className="w-20 text-xs border rounded p-1"
                      />
                    )}

                    {constraintPreset !== 'custom' && (
                      <Button size="sm" variant="outline" onClick={handleApplyConstraintPreset}>
                        Tạo công thức
                      </Button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Biểu thức ràng buộc (. đại diện cho giá trị đang nhập):</label>
                  <input
                    type="text"
                    value={editConstraint}
                    onChange={(e) => setEditConstraint(e.target.value)}
                    placeholder=". >= 18 and . <= 120"
                    className="w-full font-mono border border-slate-300 rounded-xl px-3 py-2 bg-white text-xs focus:ring-2 focus:ring-primary-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Thông báo lỗi (Tiếng Việt):</label>
                    <input
                      type="text"
                      value={editConstraintMsgVi}
                      onChange={(e) => setEditConstraintMsgVi(e.target.value)}
                      placeholder="Tuổi phải từ 18 đến 120"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Thông báo lỗi (English):</label>
                    <input
                      type="text"
                      value={editConstraintMsgEn}
                      onChange={(e) => setEditConstraintMsgEn(e.target.value)}
                      placeholder="Age must be between 18 and 120"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Calculation Field */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                <span className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                  <Calculator className="w-3.5 h-3.5 text-indigo-600" />
                  Công thức tính toán tự động (Calculation)
                </span>
                
                {/* Variable insertion buttons */}
                <div className="flex flex-wrap gap-1 items-center">
                  <span className="text-[10px] text-slate-500 mr-1">Chèn biến:</span>
                  {availableQuestionVars.filter(q => q.type === 'integer' || q.type === 'decimal' || q.name !== editName).slice(0, 6).map(q => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setEditCalculation(prev => `${prev} \${${q.name}}`.trim())}
                      className="text-[10px] font-mono bg-white hover:bg-indigo-50 hover:text-indigo-700 px-2 py-0.5 rounded border border-slate-200 transition"
                    >
                      + ${`{${q.name}}`}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={editCalculation}
                  onChange={(e) => setEditCalculation(e.target.value)}
                  placeholder="${monthly_revenue} * 12"
                  className="w-full font-mono border border-slate-300 rounded-xl px-3 py-2 bg-white text-xs focus:ring-2 focus:ring-primary-500"
                />
              </div>

              {/* Cascading Select Choice Filter */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                <span className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                  <Layers className="w-3.5 h-3.5 text-purple-600" />
                  Bộ lọc lựa chọn tầng bậc (Cascading Select / Choice Filter)
                </span>
                <input
                  type="text"
                  value={editChoiceFilter}
                  onChange={(e) => setEditChoiceFilter(e.target.value)}
                  placeholder="district = ${province} hoặc category = ${biz_type}"
                  className="w-full font-mono border border-slate-300 rounded-xl px-3 py-2 bg-white text-xs focus:ring-2 focus:ring-primary-500"
                />
                <span className="text-[10px] text-slate-400 block">
                  Chỉ hiển thị các option có <code>filterValue</code> khớp với câu trả lời của trường cha.
                </span>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsEditModalOpen(false)}>
              Hủy
            </Button>
            <Button variant="primary" onClick={handleSaveEdit}>
              Lưu thay đổi câu hỏi
            </Button>
          </div>
        </div>
      </Modal>

      {/* ============================================================================== */}
      {/* DRAWER 1: XEM TRƯỚC TƯƠNG TÁC (INTERACTIVE PREVIEW DRAWER)                     */}
      {/* ============================================================================== */}
      <Drawer
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title={`Xem trước Biểu mẫu: ${schema.title} (${schema.version})`}
        width="2xl"
      >
        <div className="space-y-6">
          {/* Viewport switch toolbar */}
          <div className="bg-slate-100 p-2 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPreviewViewport('desktop')}
                className={`p-1.5 rounded-xl transition flex items-center gap-1 text-xs font-semibold ${
                  previewViewport === 'desktop' ? 'bg-white text-primary-700 shadow-2xs font-bold' : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Xem trên Máy tính (Desktop)"
              >
                <Monitor className="w-4 h-4" /> Desktop
              </button>
              <button
                type="button"
                onClick={() => setPreviewViewport('tablet')}
                className={`p-1.5 rounded-xl transition flex items-center gap-1 text-xs font-semibold ${
                  previewViewport === 'tablet' ? 'bg-white text-primary-700 shadow-2xs font-bold' : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Xem trên Máy tính bảng (Tablet)"
              >
                <Tablet className="w-4 h-4" /> Tablet
              </button>
              <button
                type="button"
                onClick={() => setPreviewViewport('mobile')}
                className={`p-1.5 rounded-xl transition flex items-center gap-1 text-xs font-semibold ${
                  previewViewport === 'mobile' ? 'bg-white text-primary-700 shadow-2xs font-bold' : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Xem trên Điện thoại (Mobile)"
              >
                <Smartphone className="w-4 h-4" /> Mobile
              </button>
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setPreviewAnswers({})}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              Đặt lại câu trả lời
            </Button>
          </div>

          {/* Interactive preview frame */}
          <div className={`transition-all mx-auto ${
            previewViewport === 'mobile' 
              ? 'max-w-sm border-8 border-slate-800 rounded-3xl p-4 bg-slate-50/50 shadow-2xl'
              : previewViewport === 'tablet'
              ? 'max-w-xl border-4 border-slate-700 rounded-2xl p-4 bg-slate-50/50 shadow-lg'
              : 'w-full'
          }`}>
            <div className="space-y-4">
              {visibleQuestions
                .filter(q => {
                  // Live relevant skip logic in preview
                  return evaluateRelevant(q.relevant, previewAnswers);
                })
                .map((q) => {
                  const opts = choiceLists[q.choiceListName || ''] || [];
                  const filteredOpts = filterChoices(q.choiceFilter, opts, previewAnswers);

                  return (
                    <QuestionRenderer
                      key={q.id}
                      question={q}
                      choiceOptions={filteredOpts}
                      allAnswers={previewAnswers}
                      value={previewAnswers[q.name]}
                      onChange={(val) => handlePreviewAnswerChange(q.name, val)}
                      displayLang={displayLang}
                      location={previewLocation}
                      onCaptureGps={() => {
                        setPreviewLocation({ latitude: 13.9833, longitude: 108.0000, accuracy: 3.5 });
                        success('Đã lấy tọa độ GPS mô phỏng', '13.9833, 108.0000');
                      }}
                    />
                  );
                })}
            </div>
          </div>
        </div>
      </Drawer>

      {/* ============================================================================== */}
      {/* DRAWER 2: LỊCH SỬ PHIÊN BẢN (VERSION HISTORY DRAWER)                           */}
      {/* ============================================================================== */}
      <Drawer
        isOpen={isHistoryDrawerOpen}
        onClose={() => setIsHistoryDrawerOpen(false)}
        title="Lịch sử Phiên bản Biểu mẫu (Version History)"
        width="lg"
      >
        <div className="space-y-4 text-xs">
          <p className="text-slate-500">
            Theo dõi dòng thời gian tất cả các lần phát hành biểu mẫu ra thực địa. Bạn có thể khôi phục về phiên bản trước bất cứ lúc nào:
          </p>

          <div className="space-y-3">
            {(!schema.versionHistory || schema.versionHistory.length === 0) ? (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-slate-500">
                Chưa có lịch sử phiên bản nào được ghi nhận. Nhấn "Phát hành (Deploy)" để lưu phiên bản đầu tiên.
              </div>
            ) : (
              schema.versionHistory.map((snap, i) => (
                <div key={i} className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-sm text-primary-700 bg-primary-50 px-2 py-0.5 rounded border border-primary-200">
                      {snap.version}
                    </span>
                    <span className="text-slate-400 text-[11px]">
                      {new Date(snap.deployedAt).toLocaleString('vi-VN')}
                    </span>
                  </div>

                  <div className="text-slate-700 font-medium">
                    {snap.notes || 'Không có ghi chú phát hành'}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                    <span>Số câu hỏi: <strong>{snap.questionCount}</strong></span>
                    {snap.schemaSnapshot && snap.version !== schema.version && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleRevertVersion(snap)}
                        leftIcon={<RotateCcw className="w-3 h-3 text-amber-600" />}
                      >
                        Khôi phục phiên bản này
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </Drawer>

      {/* ============================================================================== */}
      {/* DRAWER 3: THƯ VIỆN CÂU HỎI CHUẨN (QUESTION LIBRARY DRAWER)                     */}
      {/* ============================================================================== */}
      <Drawer
        isOpen={isLibraryDrawerOpen}
        onClose={() => setIsLibraryDrawerOpen(false)}
        title="Thư viện Khối Câu hỏi Chuẩn (Question Library)"
        width="lg"
      >
        <div className="space-y-4 text-xs">
          <p className="text-slate-500">
            Chọn một khối câu hỏi được chuẩn hóa theo quy chuẩn quốc tế để chèn trực tiếp vào biểu mẫu:
          </p>

          <Card className="space-y-2 hover:border-primary-400 transition cursor-pointer">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <span className="p-1.5 bg-primary-50 text-primary-600 rounded">📍</span>
                Khối Định vị Tọa độ GPS & Độ cao
              </span>
              <Badge variant="primary">2 câu</Badge>
            </div>
            <p className="text-slate-500 text-[11px]">
              Tọa độ vĩ độ/kinh độ chính xác dưới 10m và độ cao mặt biển.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="w-full mt-2"
              onClick={() => handleInsertLibraryBlock('gps')}
            >
              Chèn khối GPS vào biểu mẫu
            </Button>
          </Card>

          <Card className="space-y-2 hover:border-primary-400 transition cursor-pointer">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded">✍️</span>
                Khối Cam kết & Đồng ý Tham gia (Consent)
              </span>
              <Badge variant="success">2 câu</Badge>
            </div>
            <p className="text-slate-500 text-[11px]">
              Đoạn ghi chú quyền bảo mật thông tin và ô tick xác nhận đồng ý phỏng vấn.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="w-full mt-2"
              onClick={() => handleInsertLibraryBlock('consent')}
            >
              Chèn khối Cam kết vào biểu mẫu
            </Button>
          </Card>

          <Card className="space-y-2 hover:border-primary-400 transition cursor-pointer">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <span className="p-1.5 bg-blue-50 text-blue-600 rounded">💧</span>
                Khối Tiếp cận Nước sạch & Nhà tiêu (WASH)
              </span>
              <Badge variant="info">2 câu</Badge>
            </div>
            <p className="text-slate-500 text-[11px]">
              Nguồn nước sinh hoạt gia đình và tình trạng tiếp cận nhà tiêu hợp vệ sinh.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="w-full mt-2"
              onClick={() => handleInsertLibraryBlock('wash')}
            >
              Chèn khối WASH vào biểu mẫu
            </Button>
          </Card>

          <Card className="space-y-2 hover:border-primary-400 transition cursor-pointer">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <span className="p-1.5 bg-amber-50 text-amber-600 rounded">🌲</span>
                Khối Đo đạc Sinh thái Rừng (Forestry)
              </span>
              <Badge variant="warning">2 câu</Badge>
            </div>
            <p className="text-slate-500 text-[11px]">
              Tàn che tán rừng kèm video clip ghi nhận hiện trường vi phạm.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="w-full mt-2"
              onClick={() => handleInsertLibraryBlock('forestry')}
            >
              Chèn khối Lâm nghiệp vào biểu mẫu
            </Button>
          </Card>

          {/* Dynamic Blocks from Library Service */}
          {libraryBlocks.filter(b => !['block-gps', 'block-consent', 'block-wash', 'block-forestry'].includes(b.id)).map(b => (
            <Card key={b.id} className="space-y-2 hover:border-primary-400 transition cursor-pointer">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <span className="p-1.5 bg-sky-50 text-sky-600 rounded">📚</span>
                  {b.title}
                </span>
                <Badge variant="neutral">{b.questionCount} câu</Badge>
              </div>
              <p className="text-slate-500 text-[11px]">{b.description}</p>
              <Button
                size="sm"
                variant="outline"
                className="w-full mt-2"
                onClick={() => handleInsertAnyLibraryBlock(b)}
              >
                Chèn khối {b.title} vào biểu mẫu
              </Button>
            </Card>
          ))}
        </div>
      </Drawer>

      {/* ============================================================================== */}
      {/* MODAL 4: PHÁT HÀNH BIỂU MẪU (DEPLOYMENT MODAL)                                 */}
      {/* ============================================================================== */}
      <Modal
        isOpen={isDeployModalOpen}
        onClose={() => setIsDeployModalOpen(false)}
        title="Phát hành Biểu mẫu Khảo sát ra Thực địa"
        description="Khi phát hành, phiên bản biểu mẫu mới sẽ sẵn sàng cho điều tra viên đồng bộ về thiết bị di động"
      >
        <div className="space-y-4 text-xs">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Phiên bản hiện tại:</span>
              <span className="font-mono font-bold text-slate-800">{schema.version}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tổng số câu hỏi:</span>
              <span className="font-bold text-slate-800">{questions.length} câu</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Danh mục lựa chọn (Choices):</span>
              <span className="font-bold text-slate-800">{Object.keys(choiceLists).length} danh mục</span>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Mã phiên bản phát hành mới (Version Tag) *</label>
            <input
              type="text"
              required
              value={newVersionTag}
              onChange={(e) => setNewVersionTag(e.target.value)}
              className="w-full text-sm font-mono border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Ghi chú thay đổi (Release Notes / Changelog)</label>
            <textarea
              rows={2}
              value={deployNotes}
              onChange={(e) => setDeployNotes(e.target.value)}
              placeholder="Ví dụ: Bổ sung câu hỏi đo đạc diện tích và cập nhật choice filter..."
              className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsDeployModalOpen(false)}>
              Hủy
            </Button>
            <Button variant="primary" onClick={handleDeploy} leftIcon={<Play className="w-4 h-4 text-emerald-300" />}>
              Xác nhận Phát hành ngay
            </Button>
          </div>
        </div>
      </Modal>

      {/* ============================================================================== */}
      {/* MODAL 5: THÊM NGÔN NGỮ MỚI (ADD LANGUAGE MODAL)                                */}
      {/* ============================================================================== */}
      <Modal
        isOpen={isAddLangModalOpen}
        onClose={() => setIsAddLangModalOpen(false)}
        title="Thêm Ngôn Ngữ Mới Vào Biểu Mẫu"
        description="Hỗ trợ điều tra viên thu thập dữ liệu bằng nhiều ngôn ngữ và thổ ngữ khác nhau"
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Mã ngôn ngữ ISO (Language Code) *</label>
            <input
              type="text"
              placeholder="ví dụ: fr, es, km, bdq"
              value={newLangCode}
              onChange={(e) => setNewLangCode(e.target.value)}
              className="w-full font-mono border border-slate-300 rounded-xl px-3 py-2"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsAddLangModalOpen(false)}>
              Hủy
            </Button>
            <Button variant="primary" onClick={handleAddLanguage}>
              Thêm ngôn ngữ
            </Button>
          </div>
        </div>
      </Modal>

      {/* ============================================================================== */}
      {/* MODAL 6: NHẬP BIỂU MẪU XLSFORM (IMPORT XLSFORM MODAL)                           */}
      {/* ============================================================================== */}
      <Modal
        isOpen={isXlsformModalOpen}
        onClose={() => setIsXlsformModalOpen(false)}
        title="Nhập Biểu mẫu Khảo sát từ XLSForm"
        description="Nạp biểu mẫu từ file Excel (.xlsx), CSV (.csv) hoặc JSON schema chuẩn KoboToolbox / OpenRosa"
        maxWidth="xl"
      >
        <div className="space-y-4 text-xs">
          {/* File Upload Drop Zone */}
          <div className="border-2 border-dashed border-slate-300 hover:border-primary-500 rounded-2xl p-6 text-center bg-slate-50/50 transition">
            <Upload className="w-8 h-8 text-primary-600 mx-auto mb-2" />
            <div className="font-bold text-slate-800 text-sm">Chọn tệp XLSForm (.xlsx, .xls, .csv, .json)</div>
            <p className="text-slate-500 text-[11px] mt-1">
              Hỗ trợ đầy đủ các sheet: survey, choices, settings
            </p>
            <input
              type="file"
              id="xlsform-file-input"
              accept=".xlsx,.xls,.csv,.json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setImportFile(file);
                  setImportSampleData('');
                }
              }}
              className="mt-3 text-xs block mx-auto file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
            />
            {importFile && (
              <div className="mt-2 text-emerald-700 font-semibold flex items-center justify-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Đã chọn tệp: {importFile.name} ({(importFile.size / 1024).toFixed(1)} KB)
              </div>
            )}
          </div>

          {/* Quick template load options */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between">
            <span className="text-slate-600 font-medium">Hoặc dùng nhanh dữ liệu mẫu:</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const sampleCsv = `type,name,label,hint,required,relevant,constraint
text,respondent_id,Mã định danh đối tượng khảo sát,Nhập mã 6 chữ số,yes,,
select_one yes_no,participated_before,Từng tham gia dự án trước đây chưa?,Chọn Có hoặc Không,yes,,
decimal,monthly_income,Thu nhập bình quân hộ (triệu VNĐ),,no,,. >= 0
geopoint,survey_gps,Tọa độ GPS điểm khảo sát,,yes,,`;
                setImportSampleData(sampleCsv);
                setImportFile(null);
                const fileInput = document.getElementById('xlsform-file-input') as HTMLInputElement | null;
                if (fileInput) fileInput.value = '';
                success('Đã nạp mẫu XLSForm chuẩn vào bộ nhớ đệm');
              }}
              className="text-xs"
            >
              Nạp XLSForm Mẫu
            </Button>
          </div>

          {importSampleData && (
            <div className="bg-slate-900 text-slate-100 p-3 rounded-xl font-mono text-[11px] max-h-32 overflow-y-auto">
              <span className="text-slate-400 block mb-1 text-[10px]">Dữ liệu mẫu nạp sẵn:</span>
              <pre>{importSampleData}</pre>
            </div>
          )}

          {/* Import Mode Options */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Chế độ Nhập vào Biểu mẫu:</label>
            <div className="grid grid-cols-2 gap-3">
              <label className={`p-3 rounded-xl border cursor-pointer transition flex items-center gap-2.5 ${
                importMode === 'replace' ? 'border-primary-500 bg-primary-50/50' : 'border-slate-200'
              }`}>
                <input
                  type="radio"
                  name="importMode"
                  value="replace"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                  className="text-primary-600"
                />
                <div>
                  <div className="font-bold text-slate-900">Ghi đè biểu mẫu (Replace)</div>
                  <div className="text-[10px] text-slate-500">Thay thế toàn bộ câu hỏi hiện tại</div>
                </div>
              </label>

              <label className={`p-3 rounded-xl border cursor-pointer transition flex items-center gap-2.5 ${
                importMode === 'append' ? 'border-primary-500 bg-primary-50/50' : 'border-slate-200'
              }`}>
                <input
                  type="radio"
                  name="importMode"
                  value="append"
                  checked={importMode === 'append'}
                  onChange={() => setImportMode('append')}
                  className="text-primary-600"
                />
                <div>
                  <div className="font-bold text-slate-900">Nối tiếp (Append)</div>
                  <div className="text-[10px] text-slate-500">Giữ câu hỏi cũ và thêm vào cuối</div>
                </div>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsXlsformModalOpen(false)}>
              Hủy
            </Button>
            <Button
              id="btn-confirm-import-xlsform"
              variant="primary"
              onClick={handleConfirmImportXlsform}
              isLoading={isImporting}
              leftIcon={<Upload className="w-4 h-4" />}
            >
              Xác nhận Nhập XLSForm
            </Button>
          </div>
        </div>
      </Modal>

      {/* ============================================================================== */}
      {/* MODAL 7: XUẤT BIỂU MẪU XLSFORM (EXPORT XLSFORM MODAL)                           */}
      {/* ============================================================================== */}
      <Modal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        title="Xuất Biểu Mẫu Khảo Sát (XLSForm / XForm Export)"
        description="Tải xuống tệp cấu trúc câu hỏi và logic để lưu trữ hoặc nạp vào các hệ thống khác"
      >
        <div className="space-y-4 text-xs">
          <div className="space-y-2">
            <label className="block font-semibold text-slate-700">Chọn định dạng xuất:</label>
            <div className="space-y-2">
              {[
                { id: 'xlsx', label: 'XLSForm Bảng tính (.csv / .xlsx)', desc: 'Định dạng bảng tính chuẩn OpenRosa với survey và choices' },
                { id: 'xml', label: 'ODK XForm XML (.xml)', desc: 'Định dạng mã XML cho Enketo / ODK Collect' },
                { id: 'json', label: 'Munashi JSON Schema (.json)', desc: 'Dữ liệu JSON nguyên bản có snapshot lịch sử phiên bản' },
              ].map(item => (
                <label key={item.id} className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer transition ${
                  exportFormat === item.id ? 'border-primary-500 bg-primary-50/50' : 'border-slate-200'
                }`}>
                  <input
                    type="radio"
                    name="exportFormat"
                    value={item.id}
                    checked={exportFormat === item.id}
                    onChange={() => setExportFormat(item.id as any)}
                    className="text-primary-600"
                  />
                  <div>
                    <div className="font-bold text-slate-900">{item.label}</div>
                    <div className="text-[11px] text-slate-500">{item.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsExportModalOpen(false)}>
              Hủy
            </Button>
            <Button
              variant="primary"
              onClick={handleExecuteExportXlsform}
              leftIcon={<Download className="w-4 h-4" />}
            >
              Tải Xuống Tệp Ngay
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
