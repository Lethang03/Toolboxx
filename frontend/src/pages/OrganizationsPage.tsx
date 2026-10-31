import React, { useState } from 'react';
import { useOrg } from '../context/OrgContext';
import { orgService } from '../services';
import { Organization } from '../types';
import { useToast } from '../context/ToastContext';
import { 
  Building2, Plus, Users, FolderKanban, Trash2, Link as LinkIcon, 
  Copy, Check, Shield, HardDrive, Send, AlertTriangle, Key
} from 'lucide-react';
import { Button, Card, Badge, Modal } from '../components/ui';

interface Member {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'admin' | 'member' | 'viewer';
  joinedAt: string;
}

export const OrganizationsPage: React.FC = () => {
  const { organizations, currentOrg, setCurrentOrg, refreshOrgs } = useOrg();
  const { success, error, info } = useToast();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [orgDesc, setOrgDesc] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'member' | 'viewer'>('member');
  const [copiedLink, setCopiedLink] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const inviteLink = `https://munashi.org/join/org-${currentOrg?.id || 'default'}-${Math.random().toString(36).substring(7)}`;

  const [members, setMembers] = useState<Member[]>([
    { id: 'm-1', name: 'Lê Đức Thắng', email: 'admin@munashi.org', role: 'owner', joinedAt: '2026-01-15' },
    { id: 'm-2', name: 'Nguyễn Văn An', email: 'surveyor.gialai@munashi.org', role: 'member', joinedAt: '2026-03-10' },
    { id: 'm-3', name: 'Trần Thị Mai', email: 'analyst@munashi.org', role: 'admin', joinedAt: '2026-04-01' },
    { id: 'm-4', name: 'Phạm Quốc Bảo', email: 'auditor@munashi.org', role: 'viewer', joinedAt: '2026-05-20' },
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
    const newMember: Member = {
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

  const handleChangeMemberRole = (id: string, newRole: 'owner' | 'admin' | 'member' | 'viewer') => {
    setMembers(prev => prev.map(m => m.id === id ? { ...m, role: newRole } : m));
    success('Đã cập nhật vai trò', `Thành viên ID ${id} chuyển sang ${newRole}`);
  };

  const handleCopyInviteLink = () => {
    navigator.clipboard?.writeText(inviteLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
    success('Đã sao chép liên kết mời', inviteLink);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Quản trị Tổ chức & Không gian Nhóm (Organization Management)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản lý các tổ chức nghiên cứu, định mức tài nguyên và phân quyền thành viên theo tiêu chuẩn KoboToolbox
          </p>
        </div>
        <Button
          id="btn-open-create-org"
          variant="primary"
          onClick={() => setIsCreateModalOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
          className="text-xs"
        >
          Tạo tổ chức mới
        </Button>
      </div>

      {/* Organization Resource Quota Summary Card */}
      <Card id="org-usage-summary" className="p-4 bg-gradient-to-r from-slate-900 via-slate-800 to-primary-950 text-white rounded-2xl border-none shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary-400" />
              <h2 className="font-bold text-sm text-white">Định mức Tài nguyên Tổ chức: {currentOrg?.name}</h2>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">Giới hạn định ngạch áp dụng cho tất cả thành viên trong không gian làm việc</p>
          </div>
          <Badge variant="primary" className="bg-primary-500 text-white border-none">
            Gói Pro Non-Profit
          </Badge>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-3 text-xs">
          <div id="org-metric-submissions" className="p-2.5 rounded-xl bg-white/5 border border-white/10">
            <div className="text-slate-400 flex items-center gap-1.5"><Send className="w-3.5 h-3.5 text-primary-400" /> Phiếu gửi tháng</div>
            <div className="text-base font-bold text-white mt-1">3.420 / 10.000</div>
            <div className="text-[10px] text-emerald-400 mt-0.5">Còn 65.8% hạn ngạch</div>
          </div>

          <div id="org-metric-storage" className="p-2.5 rounded-xl bg-white/5 border border-white/10">
            <div className="text-slate-400 flex items-center gap-1.5"><HardDrive className="w-3.5 h-3.5 text-emerald-400" /> Dung lượng tệp đính kèm</div>
            <div className="text-base font-bold text-white mt-1">1.84 GB / 10 GB</div>
            <div className="text-[10px] text-emerald-400 mt-0.5">Còn 8.16 GB trống</div>
          </div>

          <div id="org-metric-projects" className="p-2.5 rounded-xl bg-white/5 border border-white/10">
            <div className="text-slate-400 flex items-center gap-1.5"><FolderKanban className="w-3.5 h-3.5 text-amber-400" /> Dự án biểu mẫu</div>
            <div className="text-base font-bold text-white mt-1">{currentOrg?.projectCount || 4} / 25 dự án</div>
            <div className="text-[10px] text-slate-300 mt-0.5">Tối đa 25 dự án hoạt động</div>
          </div>

          <div id="org-metric-members" className="p-2.5 rounded-xl bg-white/5 border border-white/10">
            <div className="text-slate-400 flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-sky-400" /> Thành viên nhóm</div>
            <div className="text-base font-bold text-white mt-1">{members.length} / 50 người</div>
            <div className="text-[10px] text-slate-300 mt-0.5">Đã thêm {members.length} tài khoản</div>
          </div>
        </div>
      </Card>

      {/* Organizations Switcher Cards */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Tổ chức trực thuộc tài khoản của bạn</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {organizations.map((org: Organization) => {
            const isSelected = currentOrg?.id === org.id;
            return (
              <Card
                id={`org-card-${org.id}`}
                key={org.id}
                className={`cursor-pointer transition-all ${
                  isSelected
                    ? 'border-primary-500 bg-primary-50/20 ring-2 ring-primary-500/20 shadow-xs'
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
                      id={`btn-select-org-${org.id}`}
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
      </div>

      {/* Members Section */}
      <Card id="card-org-members" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-primary-600" />
              Thành viên trong Tổ chức: <span className="text-primary-700">{currentOrg?.name}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Danh sách các cá nhân có quyền truy cập vào các dự án của tổ chức này</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              id="btn-open-invite-modal"
              variant="primary"
              size="sm"
              onClick={() => setIsInviteModalOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
              className="text-xs"
            >
              Mời thành viên
            </Button>
          </div>
        </div>

        {/* Quick Invite Link Banner */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <LinkIcon className="w-4 h-4 text-primary-600 flex-shrink-0" />
            <span>Liên kết tham gia nhanh cho thành viên:</span>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <input
              id="input-invite-link"
              type="text"
              readOnly
              value={inviteLink}
              className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-slate-600 font-mono text-[11px] w-full sm:w-64 select-all"
            />
            <Button
              id="btn-copy-invite-link"
              variant="outline"
              size="sm"
              onClick={handleCopyInviteLink}
              leftIcon={copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              className="text-xs flex-shrink-0"
            >
              {copiedLink ? 'Đã sao chép' : 'Sao chép'}
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table id="table-org-members" className="w-full text-left text-xs border-collapse">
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
                <tr id={`org-member-${m.id}`} key={m.id} className="hover:bg-slate-50/80 transition">
                  <td className="p-3 font-semibold text-slate-900">{m.name}</td>
                  <td className="p-3 text-slate-600 font-mono">{m.email}</td>
                  <td className="p-3">
                    {m.role === 'owner' ? (
                      <Badge variant="primary">Chủ sở hữu (Owner)</Badge>
                    ) : (
                      <select
                        id={`select-member-role-${m.id}`}
                        value={m.role}
                        onChange={(e) => handleChangeMemberRole(m.id, e.target.value as any)}
                        className="text-xs border border-slate-300 rounded-md px-2 py-1 bg-white font-medium text-slate-800"
                      >
                        <option value="admin">Quản trị viên (Admin)</option>
                        <option value="member">Thành viên (Member)</option>
                        <option value="viewer">Chỉ xem (Viewer)</option>
                      </select>
                    )}
                  </td>
                  <td className="p-3 text-slate-500">{m.joinedAt}</td>
                  <td className="p-3 text-right">
                    {m.role !== 'owner' && (
                      <button
                        id={`btn-delete-member-${m.id}`}
                        onClick={() => {
                          setMembers(members.filter(x => x.id !== m.id));
                          success('Đã xóa thành viên', m.name);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 transition"
                        title="Xóa thành viên khỏi tổ chức"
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
              id="input-org-name"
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
              id="input-org-desc"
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
            <Button id="btn-submit-create-org" type="submit" variant="primary" isLoading={isLoading}>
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
              id="input-invite-email"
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
              id="select-invite-role"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as any)}
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white"
            >
              <option value="member">Thành viên (Xem và tham gia dự án được chỉ định)</option>
              <option value="admin">Quản trị viên (Toàn quyền quản lý tổ chức)</option>
              <option value="viewer">Chỉ xem (Chỉ được quyền đọc báo cáo dữ liệu)</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsInviteModalOpen(false)}>
              Hủy
            </Button>
            <Button id="btn-submit-invite" type="submit" variant="primary">
              Gửi lời mời
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
