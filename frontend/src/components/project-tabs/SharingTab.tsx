import React, { useState, useEffect } from 'react';
import { Project, ProjectCollaborator } from '../../types';
import { projectService } from '../../services';
import { useToast } from '../../context/ToastContext';
import { Users, UserPlus, Shield, Trash2, Mail, CheckCircle2 } from 'lucide-react';
import { Button, Card, Badge, Modal } from '../ui';

interface SharingTabProps {
  project: Project;
}

export const SharingTab: React.FC<SharingTabProps> = ({ project }) => {
  const { success, error } = useToast();
  const [collaborators, setCollaborators] = useState<ProjectCollaborator[]>([]);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'manager' | 'form_designer' | 'analyst' | 'collector' | 'viewer'>('collector');
  const [isLoading, setIsLoading] = useState(false);

  const loadCollaborators = async () => {
    const list = await projectService.getCollaborators(project.id);
    setCollaborators(list);
  };

  useEffect(() => {
    loadCollaborators();
  }, [project.id]);

  const handleAddCollaborator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setIsLoading(true);
    try {
      const added = await projectService.addCollaborator(project.id, inviteEmail, inviteRole);
      setCollaborators([added, ...collaborators]);
      setIsInviteModalOpen(false);
      setInviteEmail('');
      success('Đã thêm cộng tác viên', `${inviteEmail} với vai trò ${inviteRole}`);
    } catch {
      error('Lỗi khi thêm thành viên');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemove = async (id: string, name: string) => {
    if (!confirm(`Bạn có chắc muốn thu hồi quyền truy cập của ${name}?`)) return;
    setCollaborators(collaborators.filter(c => c.id !== id));
    success('Đã thu hồi quyền', name);
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'manager': return <Badge variant="primary">Quản trị viên (Manager)</Badge>;
      case 'form_designer': return <Badge variant="info">Thiết kế mẫu (Designer)</Badge>;
      case 'analyst': return <Badge variant="success">Chuyên viên Dữ liệu (Analyst)</Badge>;
      case 'collector': return <Badge variant="warning">Điều tra viên (Collector)</Badge>;
      default: return <Badge variant="neutral">Người xem (Viewer)</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
        <div>
          <h3 className="font-bold text-slate-900 text-sm">Phân quyền Dự án & Cộng tác viên</h3>
          <p className="text-slate-500 mt-0.5">
            Quản lý quyền truy cập dữ liệu, biểu mẫu và giới hạn theo cấp độ vai trò (Row & Form Permissions)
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

      {/* Collaborators List Table */}
      <Card className="p-0 overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
              <th className="p-4">Người dùng</th>
              <th className="p-4">Địa chỉ Email</th>
              <th className="p-4">Vai trò & Quyền hạn</th>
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

      {/* Modal Thêm Cộng Tác Viên */}
      <Modal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        title="Thêm Cộng tác viên vào Dự án"
        description="Chỉ định quyền hạn tương ứng với nhiệm vụ khảo sát"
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
            <label className="block font-semibold text-slate-700">Cấp độ quyền hạn</label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as any)}
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white font-medium"
            >
              <option value="manager">Quản trị viên (Toàn quyền quản lý)</option>
              <option value="form_designer">Thiết kế mẫu (Soạn câu hỏi & Deploy)</option>
              <option value="analyst">Chuyên viên Dữ liệu (Xem và xuất số liệu)</option>
              <option value="collector">Điều tra viên (Chỉ gửi bài phỏng vấn)</option>
              <option value="viewer">Người xem (Chỉ đọc)</option>
            </select>
          </div>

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
    </div>
  );
};

