import React, { useState, useEffect } from 'react';
import { Project, ProjectCollaborator, OwnershipTransferRecord, User } from '../../types';
import { projectService, authService } from '../../services';
import { useToast } from '../../context/ToastContext';
import { 
  Users, UserPlus, Shield, Trash2, Mail, CheckCircle2, 
  Globe, Lock, Copy, KeyRound, AlertTriangle, ArrowRightLeft, 
  History, Check, Eye, EyeOff, Sliders
} from 'lucide-react';
import { Button, Card, Badge, Modal } from '../ui';

interface SharingTabProps {
  project: Project;
}

export const SharingTab: React.FC<SharingTabProps> = ({ project: initialProject }) => {
  const { success, error } = useToast();
  const [project, setProject] = useState<Project>(initialProject);
  const [collaborators, setCollaborators] = useState<ProjectCollaborator[]>([]);
  const [ownershipHistory, setOwnershipHistory] = useState<OwnershipTransferRecord[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Modals state
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'manager' | 'form_designer' | 'analyst' | 'collector' | 'viewer'>('collector');
  const [rowLevelRestriction, setRowLevelRestriction] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Ownership transfer state
  const [newOwnerId, setNewOwnerId] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const [confirmationText, setConfirmationText] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Public access states
  const [isPublic, setIsPublic] = useState(project.isPublic);
  const [allowAnonymous, setAllowAnonymous] = useState(project.allowAnonymous ?? true);
  const [requirePassword, setRequirePassword] = useState(project.requirePassword ?? false);
  const [accessPassword, setAccessPassword] = useState(project.accessPassword || '');

  const loadData = async () => {
    const user = await authService.getCurrentUser();
    setCurrentUser(user);
    const list = await projectService.getCollaborators(project.id);
    setCollaborators(list);
    const history = await projectService.getOwnershipHistory(project.id);
    setOwnershipHistory(history);
  };

  useEffect(() => {
    loadData();
  }, [project.id]);

  // Handle Public Access Settings update
  const handleSavePublicSettings = async () => {
    try {
      const updated = await projectService.updateProject(project.id, {
        isPublic,
        allowAnonymous,
        requirePassword,
        accessPassword: requirePassword ? accessPassword : '',
      });
      setProject(updated);
      success('Đã lưu cài đặt chia sẻ công khai');
    } catch {
      error('Lỗi khi cập nhật cài đặt');
    }
  };

  const handleCopyPublicLink = () => {
    const url = `${window.location.origin}/forms/${project.id}/fill`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    success('Đã sao chép liên kết phiếu khảo sát');
  };

  const handleAddCollaborator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setIsLoading(true);
    try {
      const added = await projectService.addCollaborator(project.id, inviteEmail, inviteRole, rowLevelRestriction);
      setCollaborators([added, ...collaborators]);
      setIsInviteModalOpen(false);
      setInviteEmail('');
      setRowLevelRestriction(false);
      success('Đã thêm cộng tác viên', `${inviteEmail} với vai trò ${inviteRole}`);
    } catch {
      error('Lỗi khi thêm thành viên');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleRowLevel = async (col: ProjectCollaborator) => {
    const updated = await projectService.updateCollaborator(project.id, col.id, {
      rowLevelRestriction: !col.rowLevelRestriction,
    });
    setCollaborators(collaborators.map((c) => (c.id === col.id ? updated : c)));
    success('Đã cập nhật phạm vi dữ liệu (Row-level Permission)');
  };

  const handleRemove = async (id: string, name: string) => {
    if (!confirm(`Bạn có chắc muốn thu hồi quyền truy cập của ${name}?`)) return;
    await projectService.removeCollaborator(project.id, id);
    setCollaborators(collaborators.filter((c) => c.id !== id));
    success('Đã thu hồi quyền', name);
  };

  const handleTransferOwnership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOwnerId) {
      error('Vui lòng chọn chủ sở hữu mới');
      return;
    }
    if (confirmationText !== 'CHUYỂN QUYỀN SỞ HỮU') {
      error('Vui lòng nhập chính xác văn bản xác nhận');
      return;
    }

    setIsLoading(true);
    try {
      const record = await projectService.transferOwnership(project.id, newOwnerId, transferReason);
      setOwnershipHistory([record, ...ownershipHistory]);
      setProject({ ...project, createdById: newOwnerId });
      setIsTransferModalOpen(false);
      setConfirmationText('');
      setTransferReason('');
      success('Chuyển giao quyền sở hữu thành công', `Chủ sở hữu mới: ${record.newOwnerName}`);
    } catch {
      error('Lỗi khi chuyển giao quyền sở hữu');
    } finally {
      setIsLoading(false);
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'manager':
        return <Badge variant="primary">Quản trị viên (Manager)</Badge>;
      case 'form_designer':
        return <Badge variant="info">Thiết kế mẫu (Designer)</Badge>;
      case 'analyst':
        return <Badge variant="success">Chuyên viên Dữ liệu (Analyst)</Badge>;
      case 'collector':
        return <Badge variant="warning">Điều tra viên (Collector)</Badge>;
      default:
        return <Badge variant="neutral">Người xem (Viewer)</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. PUBLIC ACCESS & ANONYMOUS LINK SETTINGS (MODULE F) */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary-100 text-primary-700 flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Truy cập Công khai & Nộp bài Ẩn danh (Public Access)</h3>
              <p className="text-xs text-slate-500">
                Cho phép người dân hoặc điều tra viên ngoài tổ chức gửi phản hồi trực tuyến qua Web Form
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyPublicLink}
              leftIcon={copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            >
              {copiedLink ? 'Đã chép link' : 'Sao chép link Web Form'}
            </Button>
            <Button variant="primary" size="sm" onClick={handleSavePublicSettings}>
              Lưu cấu hình
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-1">
          <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="mt-0.5 rounded text-primary-600 focus:ring-primary-500"
            />
            <div>
              <strong className="block text-slate-900">Mở liên kết công khai</strong>
              <span className="text-slate-500 text-[11px]">Bất kỳ ai có đường dẫn đều có thể xem biểu mẫu</span>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition">
            <input
              type="checkbox"
              checked={allowAnonymous}
              onChange={(e) => setAllowAnonymous(e.target.checked)}
              className="mt-0.5 rounded text-primary-600 focus:ring-primary-500"
            />
            <div>
              <strong className="block text-slate-900">Cho phép nộp bài ẩn danh</strong>
              <span className="text-slate-500 text-[11px]">Người điền không bắt buộc phải đăng nhập Munashi</span>
            </div>
          </label>

          <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={requirePassword}
                onChange={(e) => setRequirePassword(e.target.checked)}
                className="rounded text-primary-600 focus:ring-primary-500"
              />
              <strong className="text-slate-900">Bảo vệ bằng mật khẩu</strong>
            </label>
            {requirePassword && (
              <input
                type="password"
                placeholder="Nhập mã PIN / Mật khẩu truy cập"
                value={accessPassword}
                onChange={(e) => setAccessPassword(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg px-2.5 py-1 bg-white"
              />
            )}
          </div>
        </div>
      </Card>

      {/* 2. COLLABORATORS TABLE WITH ROW-LEVEL PERMISSIONS */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
        <div>
          <h3 className="font-bold text-slate-900 text-sm">Cộng tác viên Dự án & Phân quyền Hàng (Row-Level)</h3>
          <p className="text-slate-500 mt-0.5">
            Chỉ định quyền hạn cụ thể cho từng thành viên và giới hạn phạm vi truy cập dữ liệu thực địa
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsInviteModalOpen(true)}
          leftIcon={<UserPlus className="w-4 h-4" />}
        >
          Thêm cộng tác viên
        </Button>
      </div>

      <Card className="p-0 overflow-hidden">
        <table id="table-collaborators" className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
              <th className="p-4">Người dùng</th>
              <th className="p-4">Email</th>
              <th className="p-4">Vai trò</th>
              <th className="p-4">Giới hạn Hàng (Row-level)</th>
              <th className="p-4">Ngày cấp quyền</th>
              <th className="p-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {collaborators.map((col) => (
              <tr key={col.id} className="hover:bg-slate-50/80 transition">
                <td className="p-4 font-semibold text-slate-900 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 font-bold flex items-center justify-center text-xs">
                    {col.user.fullName.charAt(0)}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">{col.user.fullName}</div>
                    <span className="text-[10px] text-slate-400 font-mono">@{col.user.username}</span>
                  </div>
                </td>
                <td className="p-4 text-slate-600 font-mono">{col.user.email}</td>
                <td className="p-4">{getRoleBadge(col.permissionLevel)}</td>
                <td className="p-4">
                  <button
                    onClick={() => handleToggleRowLevel(col)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition flex items-center gap-1.5 ${
                      col.rowLevelRestriction
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                    title="Bấm để bật/tắt giới hạn chỉ xem bản ghi của chính mình"
                  >
                    <Sliders className="w-3 h-3" />
                    <span>{col.rowLevelRestriction ? 'Chỉ xem bài của mình' : 'Xem toàn bộ dữ liệu'}</span>
                  </button>
                </td>
                <td className="p-4 text-slate-500">{new Date(col.grantedAt).toLocaleDateString('vi-VN')}</td>
                <td className="p-4 text-right">
                  {col.permissionLevel !== 'manager' && (
                    <button
                      onClick={() => handleRemove(col.id, col.user.fullName)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      title="Thu hồi quyền"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* 3. GRANULAR PERMISSION MATRIX (KOBOTOOLBOX STYLE) */}
      <Card className="p-5 space-y-4">
        <div>
          <h4 className="font-bold text-slate-900 text-sm">Ma trận Phân quyền Cấp độ Hệ thống (Permission Matrix)</h4>
          <p className="text-xs text-slate-500">Đối chiếu chi tiết quyền thao tác giữa các nhóm vai trò trong Munashi Toolbox</p>
        </div>

        <div className="overflow-x-auto">
          <table id="table-collaborators" className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <th className="p-3">Quyền Hạn / Nghiệp Vụ</th>
                <th className="p-3 text-center">Manager</th>
                <th className="p-3 text-center">Designer</th>
                <th className="p-3 text-center">Analyst</th>
                <th className="p-3 text-center">Collector</th>
                <th className="p-3 text-center">Viewer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[
                { name: 'Xem thông tin & bản đồ khảo sát', roles: [true, true, true, true, true] },
                { name: 'Soạn thảo biểu mẫu & Deploy (Form Builder)', roles: [true, true, false, false, false] },
                { name: 'Gửi phiếu khảo sát thực địa (Submit Data)', roles: [true, false, false, true, false] },
                { name: 'Xem toàn bộ bảng dữ liệu & tệp đính kèm', roles: [true, true, true, false, true] },
                { name: 'Thẩm tra & Phê duyệt bài nộp (Validate)', roles: [true, false, true, false, false] },
                { name: 'Xuất dữ liệu báo cáo (XLSX, CSV, GeoJSON)', roles: [true, false, true, false, false] },
                { name: 'Quản trị viên & Chuyển giao quyền sở hữu', roles: [true, false, false, false, false] },
              ].map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/50">
                  <td className="p-3 font-medium text-slate-800">{row.name}</td>
                  {row.roles.map((hasPerm, rIdx) => (
                    <td key={rIdx} className="p-3 text-center">
                      {hasPerm ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto" />
                      ) : (
                        <span className="text-slate-300 font-mono text-sm">&mdash;</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* 4. PROJECT OWNERSHIP TRANSFER SECTION (MODULE G) */}
      <Card className="p-5 border-amber-200 bg-amber-50/20 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Chuyển giao Quyền sở hữu Dự án (Ownership Transfer)</h3>
              <p className="text-xs text-slate-500">
                Chủ sở hữu có toàn quyền xóa dự án, quản lý gói cước và chỉ định quyền sở hữu tiếp theo
              </p>
            </div>
          </div>

          <Button
            variant="danger"
            size="sm"
            onClick={() => setIsTransferModalOpen(true)}
            leftIcon={<ArrowRightLeft className="w-4 h-4" />}
          >
            Chuyển quyền sở hữu
          </Button>
        </div>

        {/* Ownership Transfer History Trail */}
        {ownershipHistory.length > 0 && (
          <div className="pt-3 border-t border-amber-200/60 space-y-2">
            <h5 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-slate-500" />
              <span>Lịch sử Bàn giao Quyền sở hữu</span>
            </h5>
            <div className="space-y-1.5">
              {ownershipHistory.map((h) => (
                <div key={h.id} className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-slate-900">{h.previousOwnerName}</span>
                    <span className="text-slate-400 mx-1.5">&rarr;</span>
                    <span className="font-bold text-primary-700">{h.newOwnerName}</span>
                    {h.reason && <span className="text-slate-500 text-[11px] block mt-0.5">{h.reason}</span>}
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {new Date(h.transferredAt).toLocaleDateString('vi-VN')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* MODAL: THÊM CỘNG TÁC VIÊN */}
      <Modal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        title="Thêm Cộng tác viên vào Dự án"
        description="Chỉ định quyền hạn và giới hạn phạm vi truy cập dữ liệu"
      >
        <form onSubmit={handleAddCollaborator} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700">Email người nhận *</label>
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="dong_nghiep@munashi.org"
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700">Cấp độ vai trò</label>
            <select
              id="invite-role-select"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as any)}
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white font-medium"
            >
              <option value="manager">Quản trị viên (Manager)</option>
              <option value="form_designer">Thiết kế mẫu (Form Designer)</option>
              <option value="analyst">Chuyên viên Dữ liệu (Analyst)</option>
              <option value="collector">Điều tra viên (Collector)</option>
              <option value="viewer">Người xem (Viewer)</option>
            </select>
          </div>

          <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={rowLevelRestriction}
              onChange={(e) => setRowLevelRestriction(e.target.checked)}
              className="rounded text-primary-600 focus:ring-primary-500"
            />
            <div>
              <strong className="block text-slate-800">Giới hạn hàng (Row-level Permission)</strong>
              <span className="text-[11px] text-slate-500">Chỉ cho phép người dùng xem bài nộp do chính họ thu thập</span>
            </div>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsInviteModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" isLoading={isLoading}>
              Cấp quyền ngay
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: CHUYỂN GIAO QUYỀN SỞ HỮU (MODULE G) */}
      <Modal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        title="Xác nhận Chuyển giao Quyền sở hữu Dự án"
        description="Hành động này sẽ bàn giao toàn bộ quyền kiểm soát dự án cho tài khoản khác"
      >
        <form onSubmit={handleTransferOwnership} className="space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 space-y-1.5">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>CẢNH BÁO BẢO MẬT QUAN TRỌNG</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              Sau khi chuyển giao, bạn sẽ không còn là Chủ sở hữu của dự án này nữa. Chủ sở hữu mới sẽ có quyền xóa dự án hoặc thu hồi quyền truy cập của bạn bất cứ lúc nào.
            </p>
          </div>

          <div>
            <label className="block font-semibold text-slate-700">Chọn Chủ sở hữu mới *</label>
            <select
              id="transfer-new-owner-select"
              value={newOwnerId}
              onChange={(e) => setNewOwnerId(e.target.value)}
              required
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white font-medium"
            >
              <option value="">-- Chọn thành viên nhận quyền sở hữu --</option>
              {collaborators
                .filter((c) => c.userId !== currentUser?.id)
                .map((c) => (
                  <option key={c.userId} value={c.userId}>
                    {c.user.fullName} ({c.user.email}) &bull; Vai trò hiện tại: {c.permissionLevel}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700">Lý do bàn giao (Tùy chọn)</label>
            <input
              type="text"
              value={transferReason}
              onChange={(e) => setTransferReason(e.target.value)}
              placeholder="Ví dụ: Hoàn thành giai đoạn thu thập dữ liệu, bàn giao sang nhóm phân tích"
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700">
              Nhập chữ <span className="font-mono text-rose-600 select-all">CHUYỂN QUYỀN SỞ HỮU</span> để xác nhận:
            </label>
            <input
              type="text"
              required
              value={confirmationText}
              onChange={(e) => setConfirmationText(e.target.value)}
              placeholder="CHUYỂN QUYỀN SỞ HỮU"
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2 font-mono uppercase"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsTransferModalOpen(false)}>
              Hủy bỏ
            </Button>
            <Button
              type="submit"
              variant="danger"
              isLoading={isLoading}
              disabled={confirmationText !== 'CHUYỂN QUYỀN SỞ HỮU' || !newOwnerId}
            >
              Xác nhận Chuyển quyền
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
