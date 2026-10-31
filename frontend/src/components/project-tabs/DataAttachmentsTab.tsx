import React, { useState, useEffect } from 'react';
import { Project, FormSchema, DynamicDataAttachment, StaticMediaAttachment } from '../../types';
import { attachmentService, projectService, formService } from '../../services';
import { useToast } from '../../context/ToastContext';
import { 
  Link2, RefreshCw, Plus, FileCode, CheckCircle2, 
  AlertCircle, Upload, Trash2, Database, Search, 
  ExternalLink, Code, Layers, FileSpreadsheet, ArrowRight
} from 'lucide-react';
import { Button, Card, Badge, Modal } from '../ui';

interface DataAttachmentsTabProps {
  project: Project;
  schema: FormSchema;
}

export const DataAttachmentsTab: React.FC<DataAttachmentsTabProps> = ({ project, schema }) => {
  const { success, error, info } = useToast();

  const [attachments, setAttachments] = useState<DynamicDataAttachment[]>([]);
  const [staticMedia, setStaticMedia] = useState<StaticMediaAttachment[]>([]);
  const [availableProjects, setAvailableProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal 1: Add Dynamic Attachment
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedSourceProjectId, setSelectedSourceProjectId] = useState('');
  const [attachmentFileName, setAttachmentFileName] = useState('');
  const [keyField, setKeyField] = useState('_id');
  const [availableSourceFields, setAvailableSourceFields] = useState<string[]>([]);
  const [selectedFields, setSelectedFields] = useState<string[]>([]);
  const [autoSync, setAutoSync] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modal 2: pulldata Lookup Simulator
  const [isLookupModalOpen, setIsLookupModalOpen] = useState(false);
  const [activeAttachment, setActiveAttachment] = useState<DynamicDataAttachment | null>(null);
  const [lookupQuery, setLookupQuery] = useState('sub-1');
  const [lookupResult, setLookupResult] = useState<{ found: boolean; rowData?: Record<string, any>; xpathExpression: string } | null>(null);
  const [isLookingUp, setIsLookingUp] = useState(false);

  // Modal 3: Upload Static Media
  const [isUploadMediaModalOpen, setIsUploadMediaModalOpen] = useState(false);
  const [mediaFileName, setMediaFileName] = useState('');
  const [mediaFileType, setMediaFileType] = useState('csv');
  const [mediaFileSizeKb, setMediaFileSizeKb] = useState(24);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [atts, media, allProjects] = await Promise.all([
        attachmentService.getAttachments(project.id),
        attachmentService.getStaticMedia(project.id),
        projectService.getProjects(),
      ]);
      setAttachments(atts);
      setStaticMedia(media);
      // Filter out current project from sources
      setAvailableProjects(allProjects.filter(p => p.id !== project.id));
    } catch {
      error('Lỗi khi tải dữ liệu đính kèm');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [project.id]);

  // When source project changes in Add Modal, load its schema fields
  useEffect(() => {
    if (!selectedSourceProjectId) {
      setAvailableSourceFields([]);
      setSelectedFields([]);
      return;
    }
    const fetchFields = async () => {
      const srcSchema = await formService.getSchema(selectedSourceProjectId);
      const fields = ['_id', ...srcSchema.questions.map(q => q.name)];
      setAvailableSourceFields(fields);
      setSelectedFields(fields.slice(0, 4));
      const sourceProj = availableProjects.find(p => p.id === selectedSourceProjectId);
      if (sourceProj && !attachmentFileName) {
        setAttachmentFileName(`${sourceProj.slug || 'data'}.csv`);
      }
    };
    fetchFields();
  }, [selectedSourceProjectId]);

  const handleSyncAttachment = async (attachment: DynamicDataAttachment) => {
    try {
      info('Đang đồng bộ dữ liệu liên kết...', attachment.name);
      const updated = await attachmentService.syncAttachment(project.id, attachment.id);
      setAttachments(prev => prev.map(a => a.id === updated.id ? updated : a));
      success('Đã đồng bộ thành công', `${updated.name} • ${updated.recordCount} bản ghi`);
    } catch {
      error('Lỗi khi đồng bộ dữ liệu');
    }
  };

  const handleDeleteAttachment = async (id: string, name: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa liên kết dữ liệu "${name}"?`)) return;
    try {
      await attachmentService.deleteAttachment(project.id, id);
      setAttachments(prev => prev.filter(a => a.id !== id));
      success('Đã xóa liên kết dữ liệu', name);
    } catch {
      error('Lỗi khi xóa tệp đính kèm');
    }
  };

  const handleCreateAttachment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSourceProjectId || !attachmentFileName.trim()) return;

    setIsSubmitting(true);
    try {
      const newAtt = await attachmentService.createAttachment({
        projectId: project.id,
        name: attachmentFileName.trim().endsWith('.csv') ? attachmentFileName.trim() : `${attachmentFileName.trim()}.csv`,
        sourceProjectId: selectedSourceProjectId,
        exportFormat: 'csv',
        selectedFields: selectedFields.length > 0 ? selectedFields : ['_id'],
        keyField: keyField.trim() || '_id',
        autoSync,
        recordCount: 0,
      });

      setAttachments(prev => [...prev, newAtt]);
      setIsAddModalOpen(false);
      setSelectedSourceProjectId('');
      setAttachmentFileName('');
      success('Thiết lập liên kết dữ liệu động thành công', newAtt.name);
    } catch {
      error('Lỗi khi tạo liên kết dữ liệu');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenLookupSimulator = (att: DynamicDataAttachment) => {
    setActiveAttachment(att);
    setLookupQuery('sub-1');
    setLookupResult(null);
    setIsLookupModalOpen(true);
  };

  const handleRunLookup = async () => {
    if (!activeAttachment || !lookupQuery.trim()) return;
    setIsLookingUp(true);
    try {
      const res = await attachmentService.testPulldataLookup(activeAttachment.id, lookupQuery);
      setLookupResult(res);
    } catch {
      error('Lỗi khi thực hiện tra cứu');
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleUploadStaticMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaFileName.trim()) return;
    try {
      const newMedia = await attachmentService.uploadStaticMedia(
        project.id,
        mediaFileName.trim(),
        mediaFileType,
        mediaFileSizeKb * 1024
      );
      setStaticMedia(prev => [newMedia, ...prev]);
      setIsUploadMediaModalOpen(false);
      setMediaFileName('');
      success('Tải lên tệp đính kèm thành công', newMedia.fileName);
    } catch {
      error('Lỗi khi tải tệp lên');
    }
  };

  const handleDeleteStaticMedia = async (id: string, name: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa tệp "${name}"?`)) return;
    try {
      await attachmentService.deleteStaticMedia(project.id, id);
      setStaticMedia(prev => prev.filter(m => m.id !== id));
      success('Đã xóa tệp đính kèm', name);
    } catch {
      error('Lỗi khi xóa tệp');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-600 border border-emerald-100">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                Liên kết Dữ liệu Động & Tệp Đính kèm (Dynamic Data Attachments)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 max-w-2xl">
                Kết nối dữ liệu giữa các dự án (Parent-Child Projects), chia sẻ danh mục và tra cứu bằng hàm <code className="text-primary-700 bg-primary-50 px-1 py-0.5 rounded font-mono">pulldata()</code> theo chuẩn KoboToolbox / OpenRosa.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsUploadMediaModalOpen(true)}
            leftIcon={<Upload className="w-4 h-4 text-slate-600" />}
            className="text-xs"
          >
            Tải Tệp Lên (Media)
          </Button>

          <Button
            size="sm"
            variant="primary"
            onClick={() => setIsAddModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
            className="text-xs"
          >
            Thêm Liên kết Dữ liệu
          </Button>
        </div>
      </div>

      {/* SECTION 1: DYNAMIC DATA ATTACHMENTS (LINKED PROJECTS) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-600" />
            Danh sách Dữ liệu Liên kết Động ({attachments.length})
          </h3>
          <span className="text-[11px] text-slate-400">Tự động đồng bộ theo thời gian thực</span>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-xs text-slate-400">Đang tải cấu hình liên kết...</div>
        ) : attachments.length === 0 ? (
          <Card className="py-10 text-center space-y-3 bg-slate-50 border-dashed">
            <Link2 className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="text-xs text-slate-600 font-semibold">Chưa có liên kết dữ liệu động nào</div>
            <p className="text-[11px] text-slate-400 max-w-md mx-auto">
              Bạn có thể liên kết bản ghi từ các dự án khác (như danh sách doanh nghiệp, hộ dân, trường học) để điền tự động trong biểu mẫu khảo sát.
            </p>
            <Button size="sm" variant="outline" onClick={() => setIsAddModalOpen(true)} className="text-xs">
              Thêm liên kết đầu tiên
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {attachments.map((att) => (
              <Card key={att.id} className="hover:border-emerald-300 transition space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="p-3 bg-emerald-50 rounded-xl text-emerald-700 font-mono text-xs font-bold border border-emerald-100 flex flex-col items-center justify-center">
                      <FileSpreadsheet className="w-5 h-5 mb-1" />
                      <span>CSV</span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900">{att.name}</span>
                        <Badge variant="success" size="sm">
                          <CheckCircle2 className="w-3 h-3 mr-1 inline" />
                          {att.syncStatus === 'synced' ? 'Đã đồng bộ' : 'Chờ đồng bộ'}
                        </Badge>
                        <Badge variant="neutral" size="sm">
                          {att.recordCount} bản ghi
                        </Badge>
                        {att.autoSync && (
                          <Badge variant="info" size="sm">Auto-sync</Badge>
                        )}
                      </div>

                      <div className="text-xs text-slate-600 flex items-center gap-1.5">
                        <span className="text-slate-400">Dự án nguồn:</span>
                        <strong className="text-slate-700">{att.sourceProjectTitle || att.sourceProjectId}</strong>
                        <span className="text-slate-400">• Khóa tra cứu:</span>
                        <code className="bg-slate-100 text-slate-700 px-1 py-0.5 rounded font-mono text-[11px]">
                          ${`{${att.keyField}}`}
                        </code>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start lg:self-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenLookupSimulator(att)}
                      leftIcon={<Search className="w-3.5 h-3.5 text-primary-600" />}
                      className="text-xs"
                    >
                      Thử pulldata()
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSyncAttachment(att)}
                      leftIcon={<RefreshCw className="w-3.5 h-3.5 text-emerald-600" />}
                      className="text-xs"
                      title="Lấy dữ liệu nộp mới nhất từ dự án nguồn"
                    >
                      Đồng bộ
                    </Button>

                    <button
                      onClick={() => handleDeleteAttachment(att.id, att.name)}
                      className="text-slate-400 hover:text-rose-600 p-2 rounded-lg hover:bg-rose-50 transition"
                      title="Xóa liên kết này"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Columns mapped */}
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-slate-400 text-[11px] font-semibold">Các cột dữ liệu đính kèm:</span>
                    {att.selectedFields.map((f, i) => (
                      <span key={i} className="font-mono text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200">
                        {f}
                      </span>
                    ))}
                  </div>

                  <span className="text-[11px] text-slate-400">
                    Cập nhật lần cuối: {new Date(att.lastSyncedAt).toLocaleString('vi-VN')}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 2: STATIC MEDIA ATTACHMENTS */}
      <div className="space-y-3 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            Tệp Đính kèm Cố định (Static Media & Reference Files) ({staticMedia.length})
          </h3>
          <span className="text-[11px] text-slate-400">CSV danh mục cố định, GeoJSON ranh giới, tài liệu hướng dẫn</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold text-[11px]">
              <tr>
                <th className="py-3 px-4">Tên tệp</th>
                <th className="py-3 px-4">Loại tệp</th>
                <th className="py-3 px-4">Kích thước</th>
                <th className="py-3 px-4">Người tải lên</th>
                <th className="py-3 px-4">Ngày tải lên</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staticMedia.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 px-4 font-bold text-slate-900 flex items-center gap-2">
                    <FileCode className="w-4 h-4 text-slate-400" />
                    <span>{m.fileName}</span>
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant="neutral" size="sm">{m.fileType.toUpperCase()}</Badge>
                  </td>
                  <td className="py-3 px-4 text-slate-500">
                    {(m.fileSize / 1024).toFixed(1)} KB
                  </td>
                  <td className="py-3 px-4 text-slate-600">{m.uploadedBy}</td>
                  <td className="py-3 px-4 text-slate-500 text-[11px]">
                    {new Date(m.uploadedAt).toLocaleDateString('vi-VN')}
                  </td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      onClick={() => handleDeleteStaticMedia(m.id, m.fileName)}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded transition"
                      title="Xóa tệp"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: ADD DYNAMIC DATA ATTACHMENT */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Thêm Liên kết Dữ liệu Động Liên Dự án"
        description="Kết nối các phiếu nộp từ dự án khác làm nguồn dữ liệu tra cứu cho biểu mẫu hiện tại"
        maxWidth="xl"
      >
        <form onSubmit={handleCreateAttachment} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Chọn Dự án Nguồn *</label>
            <select
              id="source-project-select"
              required
              value={selectedSourceProjectId}
              onChange={(e) => setSelectedSourceProjectId(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-primary-500 bg-white"
            >
              <option value="">-- Chọn dự án trong tổ chức --</option>
              {availableProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.submissionCount} bản ghi)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tên tệp đính kèm (filename.csv) *</label>
              <input
                type="text"
                required
                placeholder="Ví dụ: enterprises.csv"
                value={attachmentFileName}
                onChange={(e) => setAttachmentFileName(e.target.value)}
                className="w-full text-sm font-mono border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Trường khóa định danh (Key Column) *</label>
              <input
                type="text"
                required
                placeholder="Ví dụ: _id hoặc code"
                value={keyField}
                onChange={(e) => setKeyField(e.target.value)}
                className="w-full text-sm font-mono border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          {availableSourceFields.length > 0 && (
            <div className="space-y-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <span className="font-semibold text-slate-700 block">
                Chọn các cột dữ liệu từ dự án nguồn cần đưa vào tệp CSV:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                {availableSourceFields.map((field) => (
                  <label key={field} className="flex items-center gap-2 p-1.5 bg-white rounded border border-slate-200 cursor-pointer hover:border-primary-400">
                    <input
                      type="checkbox"
                      checked={selectedFields.includes(field)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedFields(prev => [...prev, field]);
                        } else {
                          setSelectedFields(prev => prev.filter(f => f !== field));
                        }
                      }}
                      className="rounded text-primary-600 focus:ring-primary-500"
                    />
                    <span className="font-mono text-[11px] text-slate-800">{field}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="autoSync"
              checked={autoSync}
              onChange={(e) => setAutoSync(e.target.checked)}
              className="rounded text-primary-600 focus:ring-primary-500"
            />
            <label htmlFor="autoSync" className="text-xs text-slate-700 font-medium cursor-pointer">
              Tự động cập nhật tệp khi dự án nguồn nhận được phiếu nộp mới
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting} leftIcon={<Link2 className="w-4 h-4" />}>
              Kích hoạt Liên kết Dữ liệu
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: PULLDATA LOOKUP SIMULATOR */}
      <Modal
        isOpen={isLookupModalOpen}
        onClose={() => setIsLookupModalOpen(false)}
        title="Trình Thử Nghiệm Tra Cứu pulldata() (Lookup Simulator)"
        description={`Kiểm tra câu lệnh truy vấn dữ liệu từ tệp ${activeAttachment?.name || ''}`}
        maxWidth="xl"
      >
        {activeAttachment && (
          <div className="space-y-4 text-xs">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <label className="block font-semibold text-slate-700">
                Nhập giá trị khóa tra cứu (Key Value) để thử nghiệm:
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Ví dụ: sub-1, SUB-001 hoặc tên cơ sở..."
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  className="flex-1 text-sm border border-slate-300 rounded-xl px-3.5 py-2 focus:ring-2 focus:ring-primary-500 bg-white"
                />
                <Button variant="primary" size="sm" onClick={handleRunLookup} isLoading={isLookingUp} leftIcon={<Search className="w-3.5 h-3.5" />}>
                  Chạy Tra Cứu
                </Button>
              </div>
            </div>

            {lookupResult && (
              <div className="space-y-3 animate-in fade-in duration-200">
                <div className="bg-slate-900 text-slate-100 p-3.5 rounded-xl space-y-1.5 font-mono text-[11px]">
                  <div className="flex items-center justify-between text-slate-400 text-[10px]">
                    <span className="flex items-center gap-1">
                      <Code className="w-3.5 h-3.5" /> Cú pháp XLSForm / OpenRosa XPath:
                    </span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(lookupResult.xpathExpression);
                        success('Đã sao chép biểu thức pulldata');
                      }}
                      className="text-sky-400 hover:text-sky-300 transition"
                    >
                      Sao chép
                    </button>
                  </div>
                  <div className="text-emerald-400 font-bold">{lookupResult.xpathExpression}</div>
                </div>

                <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">Dữ liệu hàng khớp được (Matched Row):</span>
                    <Badge variant={lookupResult.found ? 'success' : 'danger'}>
                      {lookupResult.found ? 'Tìm thấy bản ghi' : 'Không tìm thấy'}
                    </Badge>
                  </div>

                  {lookupResult.rowData ? (
                    <div className="grid grid-cols-2 gap-2 pt-2">
                      {Object.entries(lookupResult.rowData).map(([k, v]) => (
                        <div key={k} className="p-2 bg-slate-50 rounded border border-slate-100 text-[11px]">
                          <span className="text-slate-400 font-mono block">{k}:</span>
                          <span className="font-semibold text-slate-900 truncate block">
                            {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-400 text-center py-4">Không có bản ghi nào khớp với khóa tra cứu trên.</p>
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <Button variant="outline" onClick={() => setIsLookupModalOpen(false)}>
                Đóng
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL 3: UPLOAD STATIC MEDIA */}
      <Modal
        isOpen={isUploadMediaModalOpen}
        onClose={() => setIsUploadMediaModalOpen(false)}
        title="Tải Lên Tệp Đính Kèm Cố Định (Media Attachment)"
        description="Đính kèm tệp CSV danh mục mã, GeoJSON bản đồ ranh giới hoặc tài liệu hướng dẫn"
      >
        <form onSubmit={handleUploadStaticMedia} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Tên tệp đính kèm *</label>
            <input
              type="text"
              required
              placeholder="Ví dụ: vietnam_communes.csv"
              value={mediaFileName}
              onChange={(e) => setMediaFileName(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Định dạng tệp</label>
              <select
                id="media-file-type-select"
                value={mediaFileType}
                onChange={(e) => setMediaFileType(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-primary-500 bg-white"
              >
                <option value="csv">CSV Table (.csv)</option>
                <option value="geojson">GeoJSON Layer (.geojson)</option>
                <option value="xml">XML Document (.xml)</option>
                <option value="other">Tài liệu khác (.pdf, .zip)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Dung lượng ước tính (KB)</label>
              <input
                type="number"
                min="1"
                value={mediaFileSizeKb}
                onChange={(e) => setMediaFileSizeKb(Number(e.target.value))}
                className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsUploadMediaModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" leftIcon={<Upload className="w-4 h-4" />}>
              Tải Lên Ngay
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
