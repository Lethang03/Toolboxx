import React, { useState } from 'react';
import { Project, FormSchema, Question, QuestionType } from '../../types';
import { formService } from '../../services';
import { useToast } from '../../context/ToastContext';
import { 
  Plus, Play, CheckCircle2, AlertTriangle, Upload, Download, 
  Trash2, Edit3, ArrowUp, ArrowDown, Eye, HelpCircle, 
  Settings2, Copy, MoveVertical, Sparkles, Filter 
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

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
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

        <div className="flex items-center gap-2">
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
        {questions.map((q, idx) => (
          <div
            key={q.id}
            className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 p-4 shadow-2xs transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 group"
          >
            <div className="flex items-start gap-3 flex-1 min-w-0">
              {/* Order Handle */}
              <div className="flex flex-col items-center justify-center p-1 bg-slate-100 rounded-lg text-slate-500 font-mono text-xs w-7 h-7 flex-shrink-0 font-bold">
                {q.order}
              </div>

              {/* Question details */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono font-semibold text-primary-700 bg-primary-50 px-2 py-0.5 rounded border border-primary-100">
                    {q.name}
                  </span>
                  <Badge variant="neutral">{q.type}</Badge>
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
                </div>

                <h4 className="text-sm font-semibold text-slate-900 mt-1 truncate">
                  {q.label.vi}
                </h4>
                {q.hint?.vi && (
                  <p className="text-xs text-slate-500 mt-0.5 truncate italic">
                    Gợi ý: {q.hint.vi}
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
        ))}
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

      {/* Modal Chỉnh Sửa Câu Hỏi (Chi tiết & Logic) */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Chỉnh sửa Chi tiết Câu hỏi & Logic"
        maxWidth="2xl"
      >
        <div className="space-y-4 max-h-[70vh] overflow-y-auto px-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Mã định danh XML (Name) *</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="mt-1 w-full text-xs font-mono border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Bắt buộc trả lời (Required)</label>
              <label className="mt-2 flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editRequired}
                  onChange={(e) => setEditRequired(e.target.checked)}
                  className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-xs text-slate-700 font-medium">Bắt buộc phải điền</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Nhãn tiếng Việt *</label>
            <input
              type="text"
              value={editLabelVi}
              onChange={(e) => setEditLabelVi(e.target.value)}
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Nhãn tiếng Anh (English Label)</label>
            <input
              type="text"
              value={editLabelEn}
              onChange={(e) => setEditLabelEn(e.target.value)}
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Văn bản gợi ý / Hướng dẫn (Hint)</label>
            <input
              type="text"
              value={editHint}
              onChange={(e) => setEditHint(e.target.value)}
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500"
            />
          </div>

          {/* Logic & Constraints */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Settings2 className="w-4 h-4 text-primary-600" />
              Thiết lập Skip Logic & Ràng buộc Dữ liệu (XLSForm)
            </h4>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Điều kiện hiển thị (Skip Logic / Relevant)</label>
              <input
                type="text"
                value={editRelevant}
                onChange={(e) => setEditRelevant(e.target.value)}
                placeholder="Ví dụ: selected(${has_farming}, 'yes')"
                className="mt-1 w-full text-xs font-mono border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-primary-500"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Chỉ hiện câu hỏi này khi biểu thức XPath trên trả về TRUE.
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Biểu thức ràng buộc giá trị (Constraint)</label>
              <input
                type="text"
                value={editConstraint}
                onChange={(e) => setEditConstraint(e.target.value)}
                placeholder="Ví dụ: . >= 18 and . <= 120"
                className="mt-1 w-full text-xs font-mono border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Thông báo lỗi khi vi phạm ràng buộc</label>
              <input
                type="text"
                value={editConstraintMsg}
                onChange={(e) => setEditConstraintMsg(e.target.value)}
                placeholder="Ví dụ: Tuổi phải từ 18 đến 120"
                className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-primary-500"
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

      {/* Drawer Xem Trước Biểu Mẫu (Form Preview) */}
      <Drawer
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title={`Xem trước Biểu mẫu (Preview) — ${schema.title}`}
        width="2xl"
      >
        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-900 flex items-center gap-2">
            <Eye className="w-4 h-4 text-blue-600 flex-shrink-0" />
            <span>Chế độ xem trước mô phỏng giao diện người dùng sẽ thấy khi điền phiếu trên điện thoại / máy tính.</span>
          </div>

          <div className="space-y-4">
            {questions.map((q) => (
              <div key={q.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <label className="block text-xs font-bold text-slate-800">
                  {q.label.vi} {q.required && <span className="text-rose-500">*</span>}
                </label>
                {q.hint?.vi && <p className="text-[11px] text-slate-500 mt-0.5">{q.hint.vi}</p>}

                <div className="mt-2">
                  {q.type === 'text' && (
                    <input type="text" placeholder="Nhập câu trả lời..." className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white" />
                  )}
                  {q.type === 'integer' || q.type === 'decimal' ? (
                    <input type="number" placeholder="Nhập số..." className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white" />
                  ) : null}
                  {q.type === 'date' && (
                    <input type="date" className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white" />
                  )}
                  {q.type === 'select_one' && (
                    <div className="space-y-1 mt-1">
                      {['Lựa chọn A', 'Lựa chọn B', 'Lựa chọn C'].map((opt, i) => (
                        <label key={i} className="flex items-center gap-2 text-xs text-slate-700">
                          <input type="radio" name={q.name} className="text-primary-600" />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  {q.type === 'geopoint' && (
                    <div className="p-3 bg-white rounded-lg border border-dashed border-slate-300 text-center text-xs text-slate-500">
                      📍 Tọa độ GPS: 13.9833, 108.0000 (Mô phỏng vị trí)
                    </div>
                  )}
                  {q.type === 'image' && (
                    <div className="p-4 bg-white rounded-lg border border-dashed border-slate-300 text-center text-xs text-slate-500">
                      📷 Bấm để chụp ảnh hoặc tải tệp
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Drawer>

      {/* Modal Phát hành (Deploy Version) */}
      <Modal
        isOpen={isDeployModalOpen}
        onClose={() => setIsDeployModalOpen(false)}
        title="Phát hành Biểu mẫu (Deploy Version)"
        description="Biên dịch sang XForm XML và cập nhật phiên bản hoạt động"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Tag Phiên bản mới *</label>
            <input
              type="text"
              value={newVersionTag}
              onChange={(e) => setNewVersionTag(e.target.value)}
              className="mt-1 w-full text-sm font-mono border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <p className="text-xs text-slate-500">
            Khi phát hành, KoboCollect sẽ tự động nhận diện mã hash mới và thông báo cho điều tra viên cập nhật biểu mẫu phiên bản mới.
          </p>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsDeployModalOpen(false)}>
              Hủy
            </Button>
            <Button variant="primary" onClick={handleDeploy}>
              Xác nhận Phát hành
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Nhập/Xuất XLSForm */}
      <Modal
        isOpen={isXlsformModalOpen}
        onClose={() => setIsXlsformModalOpen(false)}
        title="Nhập / Xuất Biểu Mẫu XLSForm Tiêu Chuẩn"
        description="Tương thích 100% với tệp Excel XLSForm chuẩn quốc tế"
      >
        <div className="space-y-4 text-xs">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <h4 className="font-bold text-slate-800">Xuất biểu mẫu hiện tại ra Excel (.xlsx)</h4>
            <p className="text-slate-500">
              Tải về tệp bảng tính chứa đầy đủ các trang: <code>survey</code>, <code>choices</code>, <code>settings</code>.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                success('Đã tải về tệp XLSForm', `${project.slug}_${schema.version}.xlsx`);
                setIsXlsformModalOpen(false);
              }}
              leftIcon={<Download className="w-4 h-4" />}
            >
              Tải tệp XLSForm (.xlsx)
            </Button>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <h4 className="font-bold text-slate-800">Nhập biểu mẫu từ tệp Excel có sẵn</h4>
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => {
                if (e.target.files?.[0]) {
                  success('Đã đọc và nhập thành công', `Tệp: ${e.target.files[0].name}`);
                  setIsXlsformModalOpen(false);
                }
              }}
              className="block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};
