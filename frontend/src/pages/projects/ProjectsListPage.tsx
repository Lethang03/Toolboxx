import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOrg } from '../../context/OrgContext';
import { projectService } from '../../services';
import { Project } from '../../types';
import { useToast } from '../../context/ToastContext';
import { 
  FolderKanban, Plus, Search, Filter, Clock, 
  ExternalLink, Trash2, Copy, FileText 
} from 'lucide-react';
import { Button, Badge, Card, Modal } from '../../components/ui';

export const ProjectsListPage: React.FC = () => {
  const { currentOrg } = useOrg();
  const { success, error } = useToast();
  const navigate = useNavigate();

  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);

  const loadProjects = async () => {
    const list = await projectService.getProjects(currentOrg?.id, search, statusFilter);
    setProjects(list);
  };

  useEffect(() => {
    loadProjects();
  }, [currentOrg, search, statusFilter]);

  const handleDelete = async () => {
    if (!projectToDelete) return;
    await projectService.deleteProject(projectToDelete.id);
    success('Đã xóa dự án', projectToDelete.title);
    setIsDeleteModalOpen(false);
    loadProjects();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Danh sách Dự án Khảo sát</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản lý toàn bộ các biểu mẫu, phiên bản và dữ liệu điều tra của tổ chức
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => navigate('/dashboard')}
          leftIcon={<Plus className="w-4 h-4" />}
          className="text-xs"
        >
          Tạo dự án mới
        </Button>
      </div>

      {/* Filter and search */}
      <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200 text-xs">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Tìm theo tên dự án..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="deployed">Đang hoạt động (Deployed)</option>
          <option value="draft">Bản nháp (Draft)</option>
          <option value="archived">Đã lưu trữ (Archived)</option>
        </select>
      </div>

      {/* Table List */}
      <Card className="p-0 overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
              <th className="p-4">Tên Dự án</th>
              <th className="p-4">Lĩnh vực</th>
              <th className="p-4">Trạng thái</th>
              <th className="p-4">Phiếu khảo sát</th>
              <th className="p-4">Phiên bản</th>
              <th className="p-4">Ngày cập nhật</th>
              <th className="p-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {projects.map((proj) => (
              <tr key={proj.id} className="hover:bg-slate-50/80 transition">
                <td className="p-4 font-bold text-slate-900 cursor-pointer hover:text-primary-600" onClick={() => navigate(`/projects/${proj.id}`)}>
                  {proj.title}
                </td>
                <td className="p-4 text-slate-600 capitalize">{proj.sector}</td>
                <td className="p-4">
                  <Badge variant={proj.status === 'deployed' ? 'success' : proj.status === 'draft' ? 'warning' : 'neutral'}>
                    {proj.status === 'deployed' ? 'Đang chạy' : proj.status === 'draft' ? 'Bản nháp' : 'Lưu trữ'}
                  </Badge>
                </td>
                <td className="p-4 font-semibold text-slate-900">{proj.submissionCount} phiếu</td>
                <td className="p-4 font-mono text-[11px] text-slate-500">{proj.formVersion}</td>
                <td className="p-4 text-slate-500">{new Date(proj.updatedAt).toLocaleDateString('vi-VN')}</td>
                <td className="p-4 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/projects/${proj.id}`)}
                      className="text-xs"
                    >
                      Chi tiết
                    </Button>
                    <button
                      onClick={() => {
                        setProjectToDelete(proj);
                        setIsDeleteModalOpen(true);
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition"
                      title="Xóa dự án"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Xác nhận Xóa Dự Án"
        description="Thao tác này sẽ xóa toàn bộ biểu mẫu và các phiếu khảo sát đính kèm"
      >
        <p className="text-xs text-slate-600 mb-4">
          Bạn có chắc chắn muốn xóa dự án: <strong className="text-slate-900">{projectToDelete?.title}</strong>?
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)}>
            Hủy
          </Button>
          <Button variant="danger" onClick={handleDelete}>
            Xác nhận Xóa
          </Button>
        </div>
      </Modal>
    </div>
  );
};

