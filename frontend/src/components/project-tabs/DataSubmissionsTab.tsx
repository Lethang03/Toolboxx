import React, { useState, useEffect } from 'react';
import { Project, Submission, ValidationStatus } from '../../types';
import { submissionService } from '../../services';
import { useToast } from '../../context/ToastContext';
import { 
  Search, Filter, CheckCircle2, XCircle, AlertTriangle, 
  Trash2, Eye, Download, Check, RefreshCw, FileText, 
  MapPin, Image, Headphones, Edit 
} from 'lucide-react';
import { Button, Badge, Drawer, Modal } from '../ui';

interface DataSubmissionsTabProps {
  project: Project;
}

export const DataSubmissionsTab: React.FC<DataSubmissionsTabProps> = ({ project }) => {
  const { success, error, info } = useToast();

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeSub, setActiveSub] = useState<Submission | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editHeadName, setEditHeadName] = useState('');
  const [editAge, setEditAge] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const loadSubmissions = async () => {
    setIsLoading(true);
    const data = await submissionService.getSubmissions(project.id, {
      status: statusFilter,
      search,
    });
    setSubmissions(data);
    setIsLoading(false);
  };

  useEffect(() => {
    loadSubmissions();
  }, [project.id, statusFilter, search]);

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(submissions.map(s => s.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleBulkStatus = async (status: ValidationStatus) => {
    if (selectedIds.length === 0) return;
    await submissionService.bulkUpdateStatus(selectedIds, status);
    success('Cập nhật trạng thái hàng loạt', `Đã cập nhật ${selectedIds.length} phiếu sang "${status}"`);
    setSelectedIds([]);
    loadSubmissions();
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Bạn có chắc muốn xóa vĩnh viễn ${selectedIds.length} phiếu khảo sát đã chọn?`)) return;
    await submissionService.bulkDelete(selectedIds);
    success('Đã xóa dữ liệu thành công', `Đã xóa ${selectedIds.length} bản ghi`);
    setSelectedIds([]);
    loadSubmissions();
  };

  const handleUpdateSingleStatus = async (id: string, status: ValidationStatus) => {
    const updated = await submissionService.updateValidationStatus(id, status);
    setActiveSub(updated);
    success('Cập nhật thẩm định', `Phiếu được chuyển sang trạng thái "${status}"`);
    loadSubmissions();
  };

  const handleSaveEdit = async () => {
    if (!activeSub) return;
    const updated = await submissionService.updateSubmission(activeSub.id, {
      household_head: editHeadName,
      head_age: editAge,
    });
    setActiveSub(updated);
    setIsEditModalOpen(false);
    success('Đã lưu chỉnh sửa phiếu', updated.submissionUuid);
    loadSubmissions();
  };

  const getStatusBadge = (status: ValidationStatus) => {
    switch (status) {
      case 'approved': return <Badge variant="success">Đã duyệt (Approved)</Badge>;
      case 'rejected': return <Badge variant="danger">Bị từ chối (Rejected)</Badge>;
      case 'flagged': return <Badge variant="warning">Cần xem xét (Flagged)</Badge>;
      default: return <Badge variant="primary">Chờ duyệt (Submitted)</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Filter & Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search & Filter */}
        <div className="flex items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm theo mã UUID, tên chủ hộ, ghi chú..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary-500 focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary-500"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="submitted">Chờ duyệt (Submitted)</option>
            <option value="approved">Đã duyệt (Approved)</option>
            <option value="flagged">Cần xem xét (Flagged)</option>
            <option value="rejected">Bị từ chối (Rejected)</option>
          </select>
        </div>

        {/* Refresh & Quick Counts */}
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>Tổng số: <strong className="text-slate-800">{submissions.length}</strong> phiếu</span>
          <button
            onClick={loadSubmissions}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 transition"
            title="Làm mới"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bulk Actions Floating Toolbar */}
      {selectedIds.length > 0 && (
        <div className="bg-slate-900 text-white p-3 rounded-xl shadow-lg flex items-center justify-between animate-fade-in text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold bg-primary-600 px-2 py-0.5 rounded-full text-white text-[11px]">
              {selectedIds.length}
            </span>
            <span>phiếu đang được chọn</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleBulkStatus('approved')}
              className="bg-emerald-600 hover:bg-emerald-700 text-white border-transparent text-xs"
              leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
            >
              Duyệt tất cả
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleBulkStatus('rejected')}
              className="bg-rose-600 hover:bg-rose-700 text-white border-transparent text-xs"
              leftIcon={<XCircle className="w-3.5 h-3.5" />}
            >
              Từ chối tất cả
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleBulkDelete}
              className="text-xs"
              leftIcon={<Trash2 className="w-3.5 h-3.5" />}
            >
              Xóa đã chọn
            </Button>
          </div>
        </div>
      )}

      {/* Submissions Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                <th className="p-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === submissions.length && submissions.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                  />
                </th>
                <th className="p-3">Mã phiếu (UUID)</th>
                <th className="p-3">Chủ hộ</th>
                <th className="p-3">Tuổi</th>
                <th className="p-3">Đất canh tác</th>
                <th className="p-3">Tọa độ GPS</th>
                <th className="p-3">Trạng thái thẩm định</th>
                <th className="p-3">Ngày gửi</th>
                <th className="p-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {submissions.map((sub) => (
                <tr
                  key={sub.id}
                  className={`hover:bg-slate-50/80 transition ${
                    selectedIds.includes(sub.id) ? 'bg-primary-50/40' : ''
                  }`}
                >
                  <td className="p-3 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(sub.id)}
                      onChange={() => handleToggleSelect(sub.id)}
                      className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                    />
                  </td>
                  <td className="p-3 font-mono text-[11px] font-semibold text-slate-700">
                    {sub.submissionUuid.substring(0, 18)}...
                  </td>
                  <td className="p-3 font-semibold text-slate-900">
                    {sub.data.household_head || 'Chưa nhập'}
                  </td>
                  <td className="p-3 text-slate-600">
                    {sub.data.head_age || '—'}
                  </td>
                  <td className="p-3 text-slate-600">
                    {sub.data.farming_area ? `${sub.data.farming_area.toLocaleString()} m²` : 'Không có'}
                  </td>
                  <td className="p-3 text-slate-600 font-mono text-[11px]">
                    {sub.location ? (
                      <span className="flex items-center gap-1 text-primary-700">
                        <MapPin className="w-3 h-3 text-primary-500 flex-shrink-0" />
                        {sub.location.latitude.toFixed(4)}, {sub.location.longitude.toFixed(4)}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="p-3">
                    {getStatusBadge(sub.validationStatus)}
                  </td>
                  <td className="p-3 text-slate-500">
                    {new Date(sub.submittedAt).toLocaleString('vi-VN')}
                  </td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() => setActiveSub(sub)}
                      className="p-1.5 text-primary-600 hover:bg-primary-50 rounded-lg transition"
                      title="Xem chi tiết phiếu"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {submissions.length === 0 && (
          <div className="p-10 text-center text-slate-400 text-xs">
            Không có phiếu khảo sát nào thỏa mãn điều kiện tìm kiếm.
          </div>
        )}
      </div>

      {/* Drawer Chi Tiết Phiếu (Detail Drawer) */}
      <Drawer
        isOpen={!!activeSub}
        onClose={() => setActiveSub(null)}
        title={`Chi tiết Phiếu: ${activeSub?.submissionUuid.substring(0, 16)}...`}
        width="2xl"
      >
        {activeSub && (
          <div className="space-y-6">
            {/* Status Changer Header */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Trạng thái phê duyệt
                </span>
                <div className="mt-1">{getStatusBadge(activeSub.validationStatus)}</div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleUpdateSingleStatus(activeSub.id, 'approved')}
                  className="bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100 text-xs"
                  leftIcon={<CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                >
                  Duyệt (Approve)
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleUpdateSingleStatus(activeSub.id, 'rejected')}
                  className="bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-100 text-xs"
                  leftIcon={<XCircle className="w-3.5 h-3.5 text-rose-600" />}
                >
                  Từ chối
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditHeadName(activeSub.data.household_head || '');
                    setEditAge(activeSub.data.head_age || 0);
                    setIsEditModalOpen(true);
                  }}
                  leftIcon={<Edit className="w-3.5 h-3.5" />}
                  className="text-xs"
                >
                  Sửa dữ liệu
                </Button>
              </div>
            </div>

            {/* Answers Breakdown */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-200 pb-2">
                Dữ liệu câu trả lời khảo sát
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {Object.entries(activeSub.data).map(([key, val]) => (
                  <div key={key} className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <span className="text-slate-500 font-mono text-[11px] block">{key}</span>
                    <span className="font-semibold text-slate-900 mt-0.5 block break-words">
                      {Array.isArray(val) ? val.join(', ') : String(val)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* GPS & Media Attachments */}
            {activeSub.location && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl space-y-1 text-xs">
                <span className="font-bold text-blue-900 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-blue-600" /> Tọa độ GPS đã thu thập:
                </span>
                <p className="font-mono text-blue-800">
                  Vĩ độ: {activeSub.location.latitude}, Kinh độ: {activeSub.location.longitude} (Độ chính xác: {activeSub.location.accuracy}m)
                </p>
              </div>
            )}

            {/* Attachments Section */}
            {activeSub.attachments.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Tệp đính kèm ({activeSub.attachments.length})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeSub.attachments.map((att) => (
                    <div key={att.id} className="p-3 bg-white border border-slate-200 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 truncate">
                        {att.fileType === 'image' ? <Image className="w-4 h-4 text-blue-600" /> : <Headphones className="w-4 h-4 text-emerald-600" />}
                        <span className="truncate">{att.fileName}</span>
                      </div>
                      {att.fileType === 'image' ? (
                        <img src={att.url} alt="Ảnh đính kèm" className="w-full h-36 object-cover rounded-lg border border-slate-100" />
                      ) : (
                        <audio controls src={att.url} className="w-full h-8" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Modal Chỉnh Sửa Phiếu */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Chỉnh sửa Dữ liệu Phiếu Khảo sát"
        description="Các thay đổi sẽ được ghi nhận vào lịch sử Audit Log"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Tên chủ hộ</label>
            <input
              type="text"
              value={editHeadName}
              onChange={(e) => setEditHeadName(e.target.value)}
              className="mt-1 w-full text-sm border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Tuổi chủ hộ</label>
            <input
              type="number"
              value={editAge}
              onChange={(e) => setEditAge(parseInt(e.target.value) || 0)}
              className="mt-1 w-full text-sm border border-slate-300 rounded-lg px-3 py-2"
            />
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
    </div>
  );
};
