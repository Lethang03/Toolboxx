import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useOrg } from '../context/OrgContext';
import { useToast } from '../context/ToastContext';
import { projectService, auditService } from '../services';
import { Project, AuditLog } from '../types';
import { 
  Plus, Search, FolderKanban, FileSpreadsheet, Users, 
  CheckCircle2, Clock, MapPin, BarChart3, Copy, Trash2, 
  ArrowUpRight, Sprout, HeartPulse, TreePine, Droplets, Globe2
} from 'lucide-react';
import { Button, Badge, Card, Modal } from '../components/ui';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { currentOrg } = useOrg();
  const { success, error, info } = useToast();
  const navigate = useNavigate();

  const [projects, setProjects] = useState<Project[]>([]);
  const [recentLogs, setRecentLogs] = useState<AuditLog[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCloneModalOpen, setIsCloneModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  // New project form state
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newSector, setNewSector] = useState('agriculture');
  const [cloneTitle, setCloneTitle] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const loadData = async () => {
    const list = await projectService.getProjects(currentOrg?.id, searchQuery, filterStatus);
    setProjects(list);
    const logs = await auditService.getAuditLogs();
    setRecentLogs(logs.slice(0, 5));
  };

  useEffect(() => {
    loadData();
  }, [currentOrg, filterStatus, searchQuery]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      error('Vui lòng nhập tên dự án');
      return;
    }
    setIsLoading(true);
    try {
      const created = await projectService.createProject(
        newTitle,
        newDescription,
        newSector,
        currentOrg?.id || 'org-1'
      );
      success('Tạo dự án thành công', `Dự án "${created.title}" đã được khởi tạo`);
      setIsCreateModalOpen(false);
      setNewTitle('');
      setNewDescription('');
      loadData();
      navigate(`/projects/${created.id}`);
    } catch {
      error('Không thể tạo dự án');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCloneProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !cloneTitle.trim()) return;
    setIsLoading(true);
    try {
      await projectService.cloneProject(selectedProject.id, cloneTitle);
      success('Sao chép dự án thành công', `Đã nhân bản thành "${cloneTitle}"`);
      setIsCloneModalOpen(false);
      loadData();
    } catch {
      error('Lỗi khi sao chép dự án');
    } finally {
      setIsLoading(false);
    }
  };

  const totalSubmissions = projects.reduce((acc, p) => acc + p.submissionCount, 0);

  const getSectorIcon = (sector: string) => {
    switch (sector) {
      case 'agriculture': return <Sprout className="w-5 h-5 text-emerald-600" />;
      case 'health': return <HeartPulse className="w-5 h-5 text-rose-600" />;
      case 'forestry': return <TreePine className="w-5 h-5 text-emerald-700" />;
      case 'environment': return <Droplets className="w-5 h-5 text-sky-600" />;
      default: return <Globe2 className="w-5 h-5 text-indigo-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Welcome */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-primary-900 to-slate-900 rounded-2xl p-6 text-white shadow-md">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-primary-300">
            Hệ thống Quản trị Khảo sát Munashi
          </span>
          <h1 className="text-2xl font-bold mt-1 tracking-tight">
            Xin chào, {user?.fullName || 'Quản trị viên'}
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Tổ chức đang hoạt động: <strong className="text-white">{currentOrg?.name}</strong>. Quản lý biểu mẫu, thu thập dữ liệu hiện trường và phân tích báo cáo thống kê.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="primary"
            onClick={() => setIsCreateModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
            className="bg-primary-500 hover:bg-primary-400 text-white shadow-lg"
          >
            Tạo dự án mới
          </Button>
        </div>
      </div>

      {/* Summary Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
            <FolderKanban className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Tổng số Dự án</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{projects.length}</div>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Phiếu đã thu thập</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{totalSubmissions}</div>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Thành viên tham gia</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{currentOrg?.memberCount || 3}</div>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Trạng thái OpenRosa</div>
            <div className="text-xs font-bold text-emerald-600 mt-1 uppercase flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              Đồng bộ Sẵn sàng
            </div>
          </div>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          {[
            { label: 'Tất cả dự án', value: 'all' },
            { label: 'Đang hoạt động', value: 'deployed' },
            { label: 'Bản nháp', value: 'draft' },
            { label: 'Đã lưu trữ', value: 'archived' },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => setFilterStatus(tab.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                filterStatus === tab.value
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Tìm kiếm dự án..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary-500 focus:bg-white"
          />
        </div>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {projects.map((proj) => (
          <div
            key={proj.id}
            className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group"
          >
            <div className="p-5">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0">
                  {getSectorIcon(proj.sector)}
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge
                    variant={
                      proj.status === 'deployed'
                        ? 'success'
                        : proj.status === 'draft'
                        ? 'warning'
                        : 'neutral'
                    }
                  >
                    {proj.status === 'deployed'
                      ? 'Đang chạy'
                      : proj.status === 'draft'
                      ? 'Bản nháp'
                      : 'Lưu trữ'}
                  </Badge>
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                    {proj.formVersion}
                  </span>
                </div>
              </div>

              <h3 
                onClick={() => navigate(`/projects/${proj.id}`)}
                className="text-base font-bold text-slate-900 group-hover:text-primary-600 cursor-pointer line-clamp-1 transition"
              >
                {proj.title}
              </h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                {proj.description || 'Chưa có mô tả chi tiết cho dự án này.'}
              </p>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-slate-800">
                  {proj.submissionCount} <span className="font-normal text-slate-500">phiếu</span>
                </span>
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {proj.lastSubmissionAt
                    ? new Date(proj.lastSubmissionAt).toLocaleDateString('vi-VN')
                    : 'Chưa có gửi'}
                </span>
              </div>
            </div>

            {/* Bottom Actions Bar */}
            <div className="bg-slate-50 px-5 py-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`/projects/${proj.id}`)}
                className="flex-1 text-xs"
              >
                Quản lý dự án
              </Button>
              {proj.status === 'deployed' && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => window.open(`/forms/${proj.id}/fill`, '_blank')}
                  className="text-xs"
                  title="Mở link điền phiếu khảo sát"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Button>
              )}
              <button
                onClick={() => {
                  setSelectedProject(proj);
                  setCloneTitle(`${proj.title} (Bản sao)`);
                  setIsCloneModalOpen(true);
                }}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition"
                title="Sao chép dự án"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {projects.length === 0 && (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <FolderKanban className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">Không tìm thấy dự án nào</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Không có dự án phù hợp với bộ lọc hiện tại. Bấm nút dưới để tạo dự án khảo sát mới.
          </p>
          <Button
            variant="primary"
            onClick={() => setIsCreateModalOpen(true)}
            className="mt-4"
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Tạo dự án mới
          </Button>
        </div>
      )}

      {/* Modal Tạo Dự Án Mới */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Khởi tạo Dự án Khảo sát Mới"
        description="Thiết lập thông tin chung cho dự án trước khi thiết kế biểu mẫu"
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Tên dự án *</label>
            <input
              id="input-project-title"
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Ví dụ: Khảo sát Hộ gia đình Xã Ayun 2026"
              className="mt-1 w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Lĩnh vực hoạt động</label>
            <select
              id="select-project-sector"
              value={newSector}
              onChange={(e) => setNewSector(e.target.value)}
              className="mt-1 w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="agriculture">Nông nghiệp & Nông thôn</option>
              <option value="health">Y tế & Dinh dưỡng</option>
              <option value="forestry">Lâm nghiệp & Bảo tồn rừng</option>
              <option value="environment">Môi trường & Nguồn nước</option>
              <option value="education">Giáo dục & Đào tạo</option>
              <option value="humanitarian">Cứu trợ nhân đạo</option>
              <option value="other">Lĩnh vực khác</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Mô tả mục tiêu dự án</label>
            <textarea
              id="input-project-desc"
              rows={3}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Mô tả phạm vi, địa bàn và mục tiêu nghiên cứu của cuộc khảo sát..."
              className="mt-1 w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Hủy
            </Button>
            <Button id="btn-submit-create-project" type="submit" variant="primary" isLoading={isLoading}>
              Tạo và bắt đầu thiết kế
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Sao Chép Dự Án */}
      <Modal
        isOpen={isCloneModalOpen}
        onClose={() => setIsCloneModalOpen(false)}
        title="Sao chép Dự án Khảo sát"
        description="Toàn bộ cấu trúc câu hỏi, nhóm và thiết lập logic sẽ được nhân bản"
      >
        <form onSubmit={handleCloneProject} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Tên dự án mới *</label>
            <input
              type="text"
              required
              value={cloneTitle}
              onChange={(e) => setCloneTitle(e.target.value)}
              className="mt-1 w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsCloneModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" isLoading={isLoading}>
              Nhân bản dự án
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
