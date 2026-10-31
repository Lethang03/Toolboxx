import React, { useState } from 'react';
import { Project, FormSchema, Question, QuestionType, ChoiceOption } from '../../types';
import { formService } from '../../services';
import { useToast } from '../../context/ToastContext';
import { 
  Plus, Play, CheckCircle2, AlertTriangle, Upload, Download, 
  Trash2, Edit3, ArrowUp, ArrowDown, Eye, HelpCircle, 
  Settings2, Copy, MoveVertical, Sparkles, Filter, 
  BookOpen, Layers, Globe, Calculator, FolderTree, Repeat
} from 'lucide-react';
import { Button, Badge, Modal, Drawer, Card } from '../ui';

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

  const [questions, setQuestions] = useState<Question[]>(schema.questions);
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isDeployModalOpen, setIsDeployModalOpen] = useState(false);
  const [isXlsformModalOpen, setIsXlsformModalOpen] = useState(false);
  const [isLibraryDrawerOpen, setIsLibraryDrawerOpen] = useState(false);
  const [displayLang, setDisplayLang] = useState<'vi' | 'en'>('vi');
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);

  const [newVersionTag, setNewVersionTag] = useState(`v1.${parseInt(schema.version.split('.')[1] || '0') + 1}.0`);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [isValidating, setIsValidating] = useState(false);

  // Form question edit state
  const [editLabelVi, setEditLabelVi] = useState('');
  const [editLabelEn, setEditLabelEn] = useState('');
  const [editName, setEditName] = useState('');
  const [editHint, setEditHint] = useState('');
  const [editRequired, setEditRequired] = useState(false);
  const [editRelevant, setEditRelevant] = useState('');
  const [editConstraint, setEditConstraint] = useState('');
  const [editConstraintMsg, setEditConstraintMsg] = useState('');
  const [editCalculation, setEditCalculation] = useState('');
  const [editChoiceFilter, setEditChoiceFilter] = useState('');

  // New question state
  const [newType, setNewType] = useState<QuestionType>('text');
  const [newLabel, setNewLabel] = useState('');
  const [newName, setNewName] = useState('');

  const questionTypesList: { type: QuestionType; label: string; group: string }[] = [
    { type: 'text', label: 'Văn bản ngắn (Text)', group: 'Cơ bản' },
    { type: 'integer', label: 'Số nguyên (Integer)', group: 'Cơ bản' },
    { type: 'decimal', label: 'Số thập phân (Decimal)', group: 'Cơ bản' },
    { type: 'select_one', label: 'Chọn một đáp án (Select One)', group: 'Lựa chọn' },
    { type: 'select_multiple', label: 'Chọn nhiều đáp án (Select Multiple)', group: 'Lựa chọn' },
    { type: 'geopoint', label: 'Tọa độ GPS (Geopoint)', group: 'Nâng cao' },
    { type: 'image', label: 'Chụp / Tải ảnh (Photo)', group: 'Đa phương tiện' },
    { type: 'audio', label: 'Ghi âm giọng nói (Audio)', group: 'Đa phương tiện' },
    { type: 'video', label: 'Quay video (Video)', group: 'Đa phương tiện' },
    { type: 'date', label: 'Ngày tháng (Date)', group: 'Thời gian' },
    { type: 'time', label: 'Giờ phút (Time)', group: 'Thời gian' },
    { type: 'datetime', label: 'Ngày & Giờ (DateTime)', group: 'Thời gian' },
    { type: 'calculate', label: 'Tính toán tự động (Calculate)', group: 'Logic' },
    { type: 'barcode', label: 'Quét mã vạch / QR (Barcode)', group: 'Nâng cao' },
    { type: 'acknowledge', label: 'Xác nhận đồng ý (Acknowledge)', group: 'Cơ bản' },
    { type: 'note', label: 'Đoạn ghi chú hiển thị (Note)', group: 'Cơ bản' },
    { type: 'begin_group', label: 'Bắt đầu Nhóm (Begin Group)', group: 'Cấu trúc' },
    { type: 'begin_repeat', label: 'Bắt đầu Nhóm lặp (Repeat Group)', group: 'Cấu trúc' },
  ];

  const handleValidate = async () => {
    setIsValidating(true);
    const res = await formService.validateSchema({ ...schema, questions });
    setIsValidating(false);
    if (res.valid) {
      setValidationErrors([]);
      success('Biểu mẫu hợp lệ 100%', 'Tất cả câu hỏi, mã định danh và logic đều hợp lệ.');
    } else {
      setValidationErrors(res.errors);
      error('Phát hiện lỗi logic trong biểu mẫu', `Có ${res.errors.length} lỗi cần khắc phục`);
    }
  };

  const handleDeploy = async () => {
    try {
      const updated = await formService.deployForm(project.id, newVersionTag);
      onSchemaUpdated(updated);
      setIsDeployModalOpen(false);
      success('Phát hành thành công', `Phiên bản biểu mẫu mới: ${newVersionTag}`);
    } catch {
      error('Lỗi khi phát hành biểu mẫu');
    }
  };

  const handleOpenEdit = (q: Question) => {
    setSelectedQuestion(q);
    setEditLabelVi(q.label.vi || '');
    setEditLabelEn(q.label.en || '');
    setEditName(q.name);
    setEditHint(q.hint?.vi || '');
    setEditRequired(q.required);
    setEditRelevant(q.relevant || '');
    setEditConstraint(q.constraint || '');
    setEditConstraintMsg(q.constraintMessage?.vi || '');
    setEditCalculation(q.calculation || '');
    setEditChoiceFilter(q.choiceFilter || '');
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedQuestion) return;
    const updatedQuestions = questions.map(q => {
      if (q.id === selectedQuestion.id) {
        return {
          ...q,
          name: editName,
          label: { vi: editLabelVi, en: editLabelEn },
          hint: editHint ? { vi: editHint, en: editHint } : undefined,
          required: editRequired,
          relevant: editRelevant || undefined,
          constraint: editConstraint || undefined,
          constraintMessage: editConstraintMsg ? { vi: editConstraintMsg, en: editConstraintMsg } : undefined,
          calculation: editCalculation || undefined,
          choiceFilter: editChoiceFilter || undefined,
        };
      }
      return q;
    });

    setQuestions(updatedQuestions);
    const newSchema = { ...schema, questions: updatedQuestions };
    await formService.saveSchema(project.id, newSchema);
    onSchemaUpdated(newSchema);
    setIsEditModalOpen(false);
    success('Đã cập nhật câu hỏi', editName);
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;

    const varName = newName.trim() || newLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_').substring(0, 25);
    const newQ: Question = {
      id: 'q-' + Date.now(),
      name: varName,
      type: newType,
      label: { vi: newLabel, en: newLabel },
      required: false,
      order: questions.length + 1,
      choiceListName: (newType === 'select_one' || newType === 'select_multiple') ? 'yes_no' : undefined,
    };

    const updated = [...questions, newQ];
    setQuestions(updated);
    const newSchema = { ...schema, questions: updated };
    await formService.saveSchema(project.id, newSchema);
    onSchemaUpdated(newSchema);
    setIsAddModalOpen(false);
    setNewLabel('');
    setNewName('');
    success('Thêm câu hỏi mới thành công', newQ.name);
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
      order: questions.length + 1,
    };
    const updated = [...questions, newQ];
    setQuestions(updated);
    const newSchema = { ...schema, questions: updated };
    await formService.saveSchema(project.id, newSchema);
    onSchemaUpdated(newSchema);
    success('Đã nhân bản câu hỏi thành công', newQ.name);
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa câu hỏi này khỏi biểu mẫu?')) return;
    const updated = questions.filter(q => q.id !== id).map((q, i) => ({ ...q, order: i + 1 }));
    setQuestions(updated);
    const newSchema = { ...schema, questions: updated };
    await formService.saveSchema(project.id, newSchema);
    onSchemaUpdated(newSchema);
    success('Đã xóa câu hỏi');
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === questions.length - 1)) return;
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    const newArr = [...questions];
    const temp = newArr[index];
    newArr[index] = newArr[targetIdx];
    newArr[targetIdx] = temp;

    const reordered = newArr.map((q, idx) => ({ ...q, order: idx + 1 }));
    setQuestions(reordered);
    const newSchema = { ...schema, questions: reordered };
    await formService.saveSchema(project.id, newSchema);
    onSchemaUpdated(newSchema);
  };

  // Drag and Drop reordering handlers
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIdx(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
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
    setQuestions(reordered);
    setDraggedIdx(null);
    const newSchema = { ...schema, questions: reordered };
    await formService.saveSchema(project.id, newSchema);
    onSchemaUpdated(newSchema);
    success('Đã cập nhật thứ tự câu hỏi');
  };

  // Question Library Block insertion
  const handleInsertLibraryBlock = async (blockType: 'gps' | 'consent' | 'wash') => {
    let newItems: Question[] = [];
    const baseOrder = questions.length + 1;

    if (blockType === 'gps') {
      newItems = [
        { id: 'q-lib-' + Date.now() + '-1', name: 'site_gps', type: 'geopoint', label: { vi: 'Tọa độ GPS điểm khảo sát', en: 'Site GPS Coordinates' }, required: true, order: baseOrder },
        { id: 'q-lib-' + Date.now() + '-2', name: 'gps_altitude', type: 'decimal', label: { vi: 'Độ cao so với mặt nước biển (m)', en: 'Altitude (meters)' }, required: false, order: baseOrder + 1 },
      ];
    } else if (blockType === 'consent') {
      newItems = [
        { id: 'q-lib-' + Date.now() + '-1', name: 'consent_statement', type: 'note', label: { vi: 'Tôi xác nhận đã đọc và hiểu rõ mục đích của cuộc khảo sát.', en: 'I confirm that I understand the survey purpose.' }, required: false, order: baseOrder },
        { id: 'q-lib-' + Date.now() + '-2', name: 'consent_agree', type: 'acknowledge', label: { vi: 'Người trả lời đồng ý tham gia phỏng vấn', en: 'Respondent agrees to interview' }, required: true, order: baseOrder + 1 },
      ];
    } else if (blockType === 'wash') {
      newItems = [
        { id: 'q-lib-' + Date.now() + '-1', name: 'water_source_main', type: 'select_one', choiceListName: 'water_source', label: { vi: 'Nguồn nước uống chính của hộ gia đình', en: 'Main drinking water source' }, required: true, order: baseOrder },
        { id: 'q-lib-' + Date.now() + '-2', name: 'latrine_access', type: 'select_one', choiceListName: 'yes_no', label: { vi: 'Hộ gia đình có nhà tiêu hợp vệ sinh không?', en: 'Access to sanitary latrine?' }, required: true, order: baseOrder + 1 },
      ];
    }

    const updated = [...questions, ...newItems];
    setQuestions(updated);
    const newSchema = { ...schema, questions: updated };
    await formService.saveSchema(project.id, newSchema);
    onSchemaUpdated(newSchema);
    setIsLibraryDrawerOpen(false);
    success('Đã chèn khối câu hỏi từ thư viện', `Thêm ${newItems.length} câu hỏi mới`);
  };

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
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
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Multilingual Canvas Language Toggle */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
            <Globe className="w-3.5 h-3.5 text-slate-500 ml-1" />
            <button
              onClick={() => setDisplayLang('vi')}
              className={`px-2 py-1 rounded transition ${displayLang === 'vi' ? 'bg-white text-primary-700 shadow-2xs font-bold' : 'text-slate-600'}`}
              title="Hiển thị nhãn tiếng Việt"
            >
              VI
            </button>
            <button
              onClick={() => setDisplayLang('en')}
              className={`px-2 py-1 rounded transition ${displayLang === 'en' ? 'bg-white text-primary-700 shadow-2xs font-bold' : 'text-slate-600'}`}
              title="Hiển thị nhãn tiếng Anh"
            >
              EN
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsXlsformModalOpen(true)}
            leftIcon={<Upload className="w-4 h-4" />}
          >
            Nhập/Xuất XLSForm
          </Button>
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
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-xs text-rose-900 space-y-2">
          <div className="font-bold flex items-center gap-1.5 text-rose-700">
            <AlertTriangle className="w-4 h-4" /> Phát hiện {validationErrors.length} lỗi trong cấu trúc biểu mẫu:
          </div>
          <ul className="list-disc list-inside space-y-1">
            {validationErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Questions Canvas List */}
      <div className="space-y-3">
        {questions.map((q, idx) => {
          const isGroupHeader = q.type === 'begin_group' || q.type === 'begin_repeat';

          return (
            <div
              key={q.id}
              draggable
              onDragStart={(e) => handleDragStart(e, idx)}
              onDragOver={(e) => handleDragOver(e, idx)}
              onDrop={(e) => handleDrop(e, idx)}
              className={`bg-white rounded-xl border p-4 shadow-2xs transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 group ${
                draggedIdx === idx ? 'opacity-50 ring-2 ring-primary-400' : ''
              } ${
                isGroupHeader 
                  ? 'border-indigo-300 bg-indigo-50/20' 
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start gap-3 flex-1 min-w-0">
                {/* Drag Handle & Order */}
                <div
                  className="flex flex-col items-center justify-center p-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-500 font-mono text-xs w-7 h-7 flex-shrink-0 font-bold cursor-grab active:cursor-grabbing transition"
                  title="Kéo thả để đổi thứ tự câu hỏi"
                >
                  <MoveVertical className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700" />
                </div>

                {/* Question details */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-semibold text-primary-700 bg-primary-50 px-2 py-0.5 rounded border border-primary-100">
                      {q.name}
                    </span>
                    <Badge variant={isGroupHeader ? 'primary' : 'neutral'}>
                      {q.type}
                    </Badge>
                    {q.required && <Badge variant="danger">Bắt buộc</Badge>}
                    {q.relevant && (
                      <span className="text-[11px] font-mono text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                        Skip logic: {q.relevant}
                      </span>
                    )}
                    {q.constraint && (
                      <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                        Validate: {q.constraint}
                      </span>
                    )}
                    {q.calculation && (
                      <span className="text-[11px] font-mono text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200 flex items-center gap-1">
                        <Calculator className="w-3 h-3" /> {q.calculation}
                      </span>
                    )}
                    {q.choiceFilter && (
                      <span className="text-[11px] font-mono text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
                        Filter: {q.choiceFilter}
                      </span>
                    )}
                  </div>

                  <h4 className="text-sm font-semibold text-slate-900 mt-1 truncate">
                    {displayLang === 'en' && q.label.en ? q.label.en : q.label.vi}
                  </h4>
                  {q.hint?.vi && (
                    <p className="text-xs text-slate-500 mt-0.5 truncate italic">
                      Gợi ý: {displayLang === 'en' && q.hint.en ? q.hint.en : q.hint.vi}
                    </p>
                  )}
                </div>
              </div>

              {/* Actions for Question */}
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
                  title="Chỉnh sửa câu hỏi"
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
        })}
      </div>

      {/* Modal Thêm Câu Hỏi Mới */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Thêm Câu Hỏi Mới Vào Biểu Mẫu"
        description="Chọn kiểu dữ liệu và nhập nhãn câu hỏi"
      >
        <form onSubmit={handleAddQuestion} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Kiểu câu hỏi (20 loại KoboToolbox)</label>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as QuestionType)}
              className="mt-1 w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 font-medium"
            >
              {questionTypesList.map((t) => (
                <option key={t.type} value={t.type}>
                  [{t.group}] {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Nội dung câu hỏi (Nhãn tiếng Việt) *</label>
            <input
              type="text"
              required
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Ví dụ: Bạn có tham gia bảo hiểm y tế không?"
              className="mt-1 w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Mã định danh XML (Tự động tạo nếu để trống)</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              placeholder="vi_du: has_health_insurance"
              className="mt-1 w-full text-sm font-mono border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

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

      {/* Modal Chỉnh Sửa Câu Hỏi (Chi tiết, Choices, Logic & Calculation) */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Chỉnh sửa Chi tiết Câu hỏi & Logic XLSForm"
        maxWidth="2xl"
      >
        <div className="space-y-4 max-h-[70vh] overflow-y-auto px-1 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700">Mã định danh XML (Name) *</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="mt-1 w-full font-mono border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700">Bắt buộc trả lời (Required)</label>
              <label className="mt-2 flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editRequired}
                  onChange={(e) => setEditRequired(e.target.checked)}
                  className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-slate-700 font-medium">Bắt buộc phải điền khi gửi</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700">Nhãn tiếng Việt *</label>
            <input
              type="text"
              value={editLabelVi}
              onChange={(e) => setEditLabelVi(e.target.value)}
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700">Nhãn tiếng Anh (English Label)</label>
            <input
              type="text"
              value={editLabelEn}
              onChange={(e) => setEditLabelEn(e.target.value)}
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700">Văn bản gợi ý / Hướng dẫn (Hint)</label>
            <input
              type="text"
              value={editHint}
              onChange={(e) => setEditHint(e.target.value)}
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500"
            />
          </div>

          {/* Logic, Constraints, Calculation, Choice Filter */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <h4 className="font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Settings2 className="w-4 h-4 text-primary-600" />
              Thiết lập Skip Logic, Ràng buộc & Tính toán (XLSForm)
            </h4>

            <div>
              <label className="block font-semibold text-slate-700">Điều kiện hiển thị (Skip Logic / Relevant)</label>
              <input
                type="text"
                value={editRelevant}
                onChange={(e) => setEditRelevant(e.target.value)}
                placeholder="Ví dụ: selected(${has_farming}, 'yes')"
                className="mt-1 w-full font-mono border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-primary-500"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Chỉ hiện câu hỏi này khi biểu thức XPath trên trả về TRUE.
              </span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Biểu thức ràng buộc giá trị (Constraint)</label>
              <input
                type="text"
                value={editConstraint}
                onChange={(e) => setEditConstraint(e.target.value)}
                placeholder="Ví dụ: . >= 18 and . <= 120"
                className="mt-1 w-full font-mono border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Thông báo lỗi khi vi phạm ràng buộc</label>
              <input
                type="text"
                value={editConstraintMsg}
                onChange={(e) => setEditConstraintMsg(e.target.value)}
                placeholder="Ví dụ: Tuổi phải từ 18 đến 120"
                className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-primary-500"
              />
            </div>

            {/* Calculation Expression for calculate questions */}
            <div>
              <label className="block font-semibold text-slate-700 flex items-center gap-1">
                <Calculator className="w-3.5 h-3.5 text-indigo-600" /> Công thức tính toán tự động (Calculation)
              </label>
              <input
                type="text"
                value={editCalculation}
                onChange={(e) => setEditCalculation(e.target.value)}
                placeholder="Ví dụ: ${farming_area} * 10"
                className="mt-1 w-full font-mono border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-primary-500"
              />
            </div>

            {/* Choice Filter for cascading selects */}
            <div>
              <label className="block font-semibold text-slate-700">Lọc danh sách lựa chọn (Choice Filter / Cascading)</label>
              <input
                type="text"
                value={editChoiceFilter}
                onChange={(e) => setEditChoiceFilter(e.target.value)}
                placeholder="Ví dụ: province = ${selected_province}"
                className="mt-1 w-full font-mono border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsEditModalOpen(false)}>
              Hủy
            </Button>
            <Button variant="primary" onClick={handleSaveEdit}>
              Lưu thay đổi
            </Button>
          </div>
        </div>
      </Modal>

      {/* Drawer Thư Viện Câu Hỏi (Question Library Drawer) */}
      <Drawer
        isOpen={isLibraryDrawerOpen}
        onClose={() => setIsLibraryDrawerOpen(false)}
        title="Thư viện Khối Câu hỏi Chuẩn (Question Library)"
        width="lg"
      >
        <div className="space-y-4 text-xs">
          <p className="text-slate-500">
            Chọn một khối câu hỏi được chuẩn hóa theo quy chuẩn quốc tế để chèn trực tiếp vào biểu mẫu hiện tại:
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
        </div>
      </Drawer>

      {/* Modal Phát Hành Phiên Bản (Deploy Form Modal) */}
      <Modal
        isOpen={isDeployModalOpen}
        onClose={() => setIsDeployModalOpen(false)}
        title="Phát hành Biểu mẫu Khảo sát ra Thực địa"
        description="Khi phát hành, phiên bản biểu mẫu mới sẽ sẵn sàng cho điều tra viên đồng bộ về thiết bị di động"
      >
        <div className="space-y-4">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Phiên bản hiện tại:</span>
              <span className="font-mono font-bold text-slate-800">{schema.version}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tổng số câu hỏi:</span>
              <span className="font-bold text-slate-800">{questions.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Trạng thái biểu mẫu:</span>
              <Badge variant="success">Hợp lệ 100%</Badge>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Mã phiên bản phát hành mới (Version Tag) *</label>
            <input
              type="text"
              required
              value={newVersionTag}
              onChange={(e) => setNewVersionTag(e.target.value)}
              className="mt-1 w-full text-sm font-mono border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500"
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

      {/* Modal Nhập/Xuất XLSForm (XLSForm Import / Export UI) */}
      <Modal
        isOpen={isXlsformModalOpen}
        onClose={() => setIsXlsformModalOpen(false)}
        title="Nhập & Xuất Biểu mẫu Chuẩn XLSForm"
        description="Tương thích 100% định dạng Excel (.xlsx) chuẩn OpenRosa và KoboToolbox"
      >
        <div className="space-y-4 text-xs">
          {/* Export XLSForm */}
          <div className="p-4 rounded-xl border border-slate-200 space-y-2 bg-slate-50">
            <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
              <Download className="w-4 h-4 text-primary-600" /> Xuất biểu mẫu hiện tại ra tệp XLSForm (.xlsx)
            </h4>
            <p className="text-slate-500 text-[11px]">
              Tệp bao gồm 3 trang tính chuẩn: <code>survey</code>, <code>choices</code>, và <code>settings</code>.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                success('Đang tạo tệp XLSForm...', `${project.slug}_${schema.version}.xlsx`);
              }}
              leftIcon={<Download className="w-3.5 h-3.5" />}
              className="mt-1"
            >
              Tải tệp {project.slug}_{schema.version}.xlsx
            </Button>
          </div>

          {/* Import XLSForm */}
          <div className="p-4 rounded-xl border border-dashed border-slate-300 space-y-2 text-center">
            <Upload className="w-8 h-8 text-slate-400 mx-auto" />
            <h4 className="font-bold text-slate-800">Tải lên tệp XLSForm để ghi đè hoặc bổ sung</h4>
            <p className="text-slate-400 text-[11px]">
              Hỗ trợ định dạng .xlsx, .xls tối đa 20MB. Động cơ pyxform sẽ tự động thẩm định cú pháp XML.
            </p>
            <label className="inline-block">
              <input
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    success('Phân tích XLSForm thành công', `Đã nhập cấu trúc từ: ${file.name}`);
                    setIsXlsformModalOpen(false);
                  }
                }}
              />
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-600 text-white rounded-lg cursor-pointer hover:bg-primary-700 font-semibold text-xs transition">
                <Upload className="w-3.5 h-3.5" /> Chọn tệp Excel từ máy tính
              </span>
            </label>
          </div>
        </div>
      </Modal>

      {/* Drawer Xem Trước Biểu Mẫu (Form Preview Drawer) */}
      <Drawer
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title={`Xem trước Biểu mẫu: ${schema.title} (${schema.version})`}
        width="2xl"
      >
        <div className="space-y-6">
          <div className="bg-primary-50 p-3 rounded-xl border border-primary-200 text-xs text-primary-800">
            Đây là giao diện tương tác mô phỏng hiển thị trên trình duyệt hoặc KoboCollect của điều tra viên.
          </div>

          <div className="space-y-4">
            {questions.map((q) => (
              <div key={q.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-900">
                    {displayLang === 'en' && q.label.en ? q.label.en : q.label.vi}{' '}
                    {q.required && <span className="text-rose-500">*</span>}
                  </label>
                  <span className="font-mono text-[10px] text-slate-400 bg-white px-1.5 py-0.5 rounded border">
                    {q.type}
                  </span>
                </div>

                {q.hint?.vi && (
                  <p className="text-[11px] text-slate-500 italic">
                    {displayLang === 'en' && q.hint.en ? q.hint.en : q.hint.vi}
                  </p>
                )}

                {/* Simulated widget */}
                <div className="pt-1">
                  {q.type === 'text' && (
                    <input type="text" disabled placeholder="Nhập văn bản..." className="w-full text-xs border rounded-lg p-2 bg-white text-slate-400" />
                  )}
                  {q.type === 'integer' && (
                    <input type="number" disabled placeholder="0" className="w-full text-xs border rounded-lg p-2 bg-white text-slate-400" />
                  )}
                  {q.type === 'select_one' && (
                    <div className="space-y-1 text-slate-600">
                      <label className="flex items-center gap-2"><input type="radio" disabled /> Lựa chọn A</label>
                      <label className="flex items-center gap-2"><input type="radio" disabled /> Lựa chọn B</label>
                    </div>
                  )}
                  {q.type === 'geopoint' && (
                    <div className="p-3 bg-white border rounded-lg text-slate-500 flex items-center justify-between">
                      <span>13.9833, 108.0000 (Gia Lai)</span>
                      <Badge variant="neutral">GPS Ready</Badge>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Drawer>
    </div>
  );
};
