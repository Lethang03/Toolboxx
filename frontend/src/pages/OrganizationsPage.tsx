import React, { useState } from 'react';
import { useOrg } from '../context/OrgContext';
import { orgService } from '../services';
import { Organization } from '../types';
import { useToast } from '../context/ToastContext';
import { 
  Building2, Plus, Users, FolderKanban, Trash2 
} from 'lucide-react';
import { Button, Card, Badge, Modal } from '../components/ui';

export const OrganizationsPage: React.FC = () => {
  const { organizations, currentOrg, setCurrentOrg, refreshOrgs } = useOrg();
  const { success, error } = useToast();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [orgDesc, setOrgDesc] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'member'>('member');
  const [isLoading, setIsLoading] = useState(false);

  const [members, setMembers] = useState([
    { id: 'm-1', name: 'Lê Đức Thắng', email: 'admin@munashi.org', role: 'owner', joinedAt: '2026-01-15' },
    { id: 'm-2', name: 'Nguyễn Văn An', email: 'surveyor.gialai@munashi.org', role: 'member', joinedAt: '2026-03-10' },
    { id: 'm-3', name: 'Trần Thị Mai', email: 'analyst@munashi.org', role: 'admin', joinedAt: '2026-04-01' },
  ]);

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim()) return;
    setIsLoading(true);
    try {
      const created = await orgService.createOrganization(orgName, orgDesc);
      await refreshOrgs();
      setCurrentOrg(created);
      setIsCreateModalOpen(false);
      setOrgName('');
      setOrgDesc('');
      success('Tạo tổ chức thành công', created.name);
    } catch {
      error('Lỗi khi tạo tổ chức');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInviteMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    const newMember = {
      id: 'm-' + Date.now(),
      name: inviteEmail.split('@')[0],
      email: inviteEmail,
      role: inviteRole,
      joinedAt: new Date().toISOString().split('T')[0]
    };
    setMembers([newMember, ...members]);
    setIsInviteModalOpen(false);
    setInviteEmail('');
    success('Đã gửi lời mời tham gia', `${inviteEmail} với vai trò ${inviteRole}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Quản trị Tổ chức & Không gian Nhóm</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản lý các tổ chức nghiên cứu, dự án trực thuộc và phân quyền thành viên
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => setIsCreateModalOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
          className="text-xs"
        >
          Tạo tổ chức mới
        </Button>
      </div>

      {/* Organizations Switcher Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {organizations.map((org: Organization) => {
          const isSelected = currentOrg?.id === org.id;
          return (
            <Card
              key={org.id}
              className={`cursor-pointer transition-all ${
                isSelected
                  ? 'border-primary-500 bg-primary-50/20 ring-2 ring-primary-500/20'
                  : 'hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-xl ${isSelected ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">{org.name}</h3>
                    <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{org.description}</p>
                  </div>
                </div>
                {isSelected && (
                  <Badge variant="primary">Đang chọn</Badge>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1">
                    <FolderKanban className="w-3.5 h-3.5" /> {org.projectCount} dự án
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> {org.memberCount} thành viên
                  </span>
                </div>
                {!isSelected && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setCurrentOrg(org);
                      success('Đã chuyển đổi tổ chức', org.name);
                    }}
                    className="text-xs"
                  >
                    Chọn làm việc
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Members Section */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Thành viên trong Tổ chức: <span className="text-primary-700">{currentOrg?.name}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Danh sách các cá nhân có quyền truy cập vào các dự án của tổ chức này</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsInviteModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
            className="text-xs"
          >
            Mời thành viên
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                <th className="p-3">Họ và tên</th>
                <th className="p-3">Email</th>
                <th className="p-3">Vai trò tổ chức</th>
                <th className="p-3">Ngày tham gia</th>
                <th className="p-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {members.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/80 transition">
                  <td className="p-3 font-semibold text-slate-900">{m.name}</td>
                  <td className="p-3 text-slate-600 font-mono">{m.email}</td>
                  <td className="p-3">
                    <Badge variant={m.role === 'owner' ? 'primary' : m.role === 'admin' ? 'success' : 'neutral'}>
                      {m.role === 'owner' ? 'Chủ sở hữu (Owner)' : m.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}
                    </Badge>
                  </td>
                  <td className="p-3 text-slate-500">{m.joinedAt}</td>
                  <td className="p-3 text-right">
                    {m.role !== 'owner' && (
                      <button
                        onClick={() => {
                          setMembers(members.filter(x => x.id !== m.id));
                          success('Đã xóa thành viên', m.name);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal Tạo Tổ Chức */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Thành lập Tổ chức Nghiên cứu Mới"
        description="Không gian làm việc chung để chia sẻ dự án và biểu mẫu"
      >
        <form onSubmit={handleCreateOrg} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700">Tên tổ chức *</label>
            <input
              type="text"
              required
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="Ví dụ: Trung tâm Bảo tồn Đa dạng Sinh học"
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700">Mô tả hoạt động</label>
            <textarea
              rows={3}
              value={orgDesc}
              onChange={(e) => setOrgDesc(e.target.value)}
              placeholder="Mô tả chức năng, nhiệm vụ..."
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" isLoading={isLoading}>
              Khởi tạo tổ chức
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Mời Thành Viên */}
      <Modal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        title="Mời Thành Viên Tham Gia Tổ Chức"
        description="Gửi email mời cộng tác viên gia nhập không gian làm việc"
      >
        <form onSubmit={handleInviteMember} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700">Địa chỉ email *</label>
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="nhan_su@munashi.org"
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700">Vai trò trong tổ chức</label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as any)}
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white"
            >
              <option value="member">Thành viên (Xem và tham gia dự án được chỉ định)</option>
              <option value="admin">Quản trị viên (Toàn quyền quản lý tổ chức)</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsInviteModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
              Gửi lời mời
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
