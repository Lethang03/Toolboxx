import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOrg } from '../../context/OrgContext';
import { projectService } from '../../services';
import { Project } from '../../types';
import { useToast } from '../../context/ToastContext';
import { 
  FolderKanban, Plus, Search, Filter, Clock, 
  ExternalLink, Trash2, Copy, FileText, Archive, 
  RotateCcw, AlertTriangle, CheckSquare, Square, 
  Layers, CheckCircle2, MoreVertical
} from 'lucide-react';
import { Button, Badge, Card, Modal } from '../../components/ui';

export const ProjectsListPage: React.FC = () => {
  const { currentOrg } = useOrg();
  const { success, error } = useToast();
  const navigate = useNavigate();

  const [projects, setProjects] = useState<Project[]>([]);
  const [trashProjects, setTrashProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sectorFilter, setSectorFilter] = useState('all');
  const [viewTab, setViewTab] = useState<'all' | 'deployed' | 'draft' | 'archived' | 'trash'>('all');

  // Modals state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isCloneModalOpen, setIsCloneModalOpen] = useState(false);
  const [projectToProcess, setProjectToProcess] = useState<Project | null>(null);
  const [cloneTitle, setCloneTitle] = useState('');
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadProjects = async () => {
    const list = await projectService.getProjects(currentOrg?.id, search, statusFilter);
    setProjects(list);
    const trash = await projectService.getTrashProjects();
    setTrashProjects(trash);
  };

  useEffect(() => {
    loadProjects();
  }, [currentOrg, search, statusFilter]);

  // Filtered list based on viewTab & sector
  const displayProjects = React.useMemo(() => {
    if (viewTab === 'trash') {
      return trashProjects.filter((p) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
      });
    }

    return projects.filter((p) => {
      // Tab filter
      if (viewTab !== 'all' && p.status !== viewTab) return false;

      // Sector filter
      if (sectorFilter !== 'all' && p.sector !== sectorFilter) return false;

      return true;
    });
  }, [projects, trashProjects, viewTab, sectorFilter, search]);

  // Counts for tabs
  const counts = React.useMemo(() => {
    return {
      all: projects.length,
      deployed: projects.filter((p) => p.status === 'deployed').length,
      draft: projects.filter((p) => p.status === 'draft').length,
      archived: projects.filter((p) => p.status === 'archived').length,
      trash: trashProjects.length,
    };
  }, [projects, trashProjects]);

  // Handlers for Archive / Restore
  const handleArchive = async (proj: Project) => {
    await projectService.archiveProject(proj.id);
    success('Đã lưu trữ dự án', proj.title);
    loadProjects();
  };

  const handleRestore = async (proj: Project) => {
    await projectService.restoreProject(proj.id);
    success('Đã khôi phục hoạt động dự án', proj.title);
    loadProjects();
  };

  // Handlers for Trash / Permanent Delete
  const handleSoftDelete = async () => {
    if (!projectToProcess) return;
    await projectService.softDeleteProject(projectToProcess.id);
    success('Đã chuyển dự án vào Thùng rác', projectToProcess.title);
    setIsDeleteModalOpen(false);
    setProjectToProcess(null);
    loadProjects();
  };

  const handleRestoreFromTrash = async (proj: Project) => {
    await projectService.restoreFromTrash(proj.id);
    success('Đã khôi phục dự án từ Thùng rác', proj.title);
    loadProjects();
  };

  const handlePermanentDelete = async (proj: Project) => {
    if (!confirm(`CẢNH BÁO: Bạn có chắc muốn xóa VĨNH VIỄN dự án "${proj.title}"? Dữ liệu không thể khôi phục!`)) return;
    await projectService.permanentDeleteProject(proj.id);
    success('Đã xóa vĩnh viễn dự án', proj.title);
    loadProjects();
  };

  // Handler for Clone Project
  const handleClone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectToProcess || !cloneTitle.trim()) return;
    setIsLoading(true);
    try {
      const cloned = await projectService.cloneProject(projectToProcess.id, cloneTitle);
      success('Đã nhân bản dự án thành công', cloned.title);
      setIsCloneModalOpen(false);
      setProjectToProcess(null);
      setCloneTitle('');
      loadProjects();
    } catch {
      error('Lỗi khi nhân bản dự án');
    } finally {
      setIsLoading(false);
    }
  };

  // Bulk Selection Handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedProjectIds(displayProjects.map((p) => p.id));
    } else {
      setSelectedProjectIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    if (selectedProjectIds.includes(id)) {
      setSelectedProjectIds(selectedProjectIds.filter((item) => item !== id));
    } else {
      setSelectedProjectIds([...selectedProjectIds, id]);
    }
  };

  const handleBulkArchive = async () => {
    for (const id of selectedProjectIds) {
      await projectService.archiveProject(id);
    }
    success(`Đã lưu trữ ${selectedProjectIds.length} dự án`);
    setSelectedProjectIds([]);
    loadProjects();
  };

  const handleBulkSoftDelete = async () => {
    for (const id of selectedProjectIds) {
      await projectService.softDeleteProject(id);
    }
    success(`Đã chuyển ${selectedProjectIds.length} dự án vào Thùng rác`);
    setSelectedProjectIds([]);
    loadProjects();
  };

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Quản lý Dự án Khảo sát (Project Views)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Lọc theo trạng thái, lưu trữ, thùng rác và quản lý toàn bộ biểu mẫu điều tra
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

      {/* Saved View Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200 pb-2 overflow-x-auto text-xs">
        {[
          { id: 'all', label: 'Tất cả Dự án', count: counts.all },
          { id: 'deployed', label: 'Đang hoạt động', count: counts.deployed },
          { id: 'draft', label: 'Bản nháp', count: counts.draft },
          { id: 'archived', label: 'Đã lưu trữ', count: counts.archived },
          { id: 'trash', label: 'Thùng rác', count: counts.trash },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setViewTab(tab.id as any);
              setSelectedProjectIds([]);
            }}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition ${
              viewTab === tab.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                viewTab === tab.id ? 'bg-slate-700 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Filter and Search Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 text-xs">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Tìm theo tên dự án hoặc mô tả..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary-500"
          />
        </div>

        {viewTab !== 'trash' && (
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium">Lĩnh vực:</span>
            <select
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5"
            >
              <option value="all">Tất cả lĩnh vực</option>
              <option value="agriculture">Nông nghiệp</option>
              <option value="forestry">Lâm nghiệp & Rừng</option>
              <option value="health">Y tế</option>
              <option value="education">Giáo dục</option>
              <option value="environment">Môi trường</option>
            </select>
          </div>
        )}
      </div>

      {/* Table List of Projects */}
      <Card className="p-0 overflow-hidden relative">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
              <th className="p-4 w-10 text-center">
                <input
                  type="checkbox"
                  checked={displayProjects.length > 0 && selectedProjectIds.length === displayProjects.length}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="rounded text-primary-600 focus:ring-primary-500"
                />
              </th>
              <th className="p-4">Tên Dự án</th>
              <th className="p-4">Lĩnh vực</th>
              <th className="p-4">Trạng thái</th>
              <th className="p-4">Phiếu khảo sát</th>
              <th className="p-4">Phiên bản</th>
              <th className="p-4">Cập nhật</th>
              <th className="p-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {displayProjects.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-500">
                  <FolderKanban className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  <p className="font-semibold text-slate-700">Không có dự án nào trong mục này</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Thử chuyển tab hoặc tạo dự án mới.</p>
                </td>
              </tr>
            ) : (
              displayProjects.map((proj) => {
                const isSelected = selectedProjectIds.includes(proj.id);
                return (
                  <tr
                    key={proj.id}
                    className={`transition ${isSelected ? 'bg-primary-50/40' : 'hover:bg-slate-50/80'}`}
                  >
                    <td className="p-4 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelect(proj.id)}
                        className="rounded text-primary-600 focus:ring-primary-500"
                      />
                    </td>
                    <td className="p-4">
                      <div
                        className="font-bold text-slate-900 cursor-pointer hover:text-primary-600"
                        onClick={() => navigate(`/projects/${proj.id}`)}
                      >
                        {proj.title}
                      </div>
                      <span className="text-[11px] text-slate-500 truncate block max-w-xs">{proj.description}</span>
                    </td>
                    <td className="p-4 text-slate-600 capitalize">{proj.sector}</td>
                    <td className="p-4">
                      <Badge
                        variant={
                          proj.status === 'deployed'
                            ? 'success'
                            : proj.status === 'draft'
                            ? 'warning'
                            : 'neutral'
                        }
                      >
                        {proj.status === 'deployed' ? 'Đang chạy' : proj.status === 'draft' ? 'Bản nháp' : 'Đã lưu trữ'}
                      </Badge>
                    </td>
                    <td className="p-4 font-semibold text-slate-900">{proj.submissionCount} phiếu</td>
                    <td className="p-4 font-mono text-[11px] text-slate-500">{proj.formVersion}</td>
                    <td className="p-4 text-slate-500">{new Date(proj.updatedAt).toLocaleDateString('vi-VN')}</td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {viewTab !== 'trash' ? (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => navigate(`/projects/${proj.id}`)}
                              className="text-xs"
                            >
                              Chi tiết
                            </Button>

                            {/* Clone Button */}
                            <button
                              onClick={() => {
                                setProjectToProcess(proj);
                                setCloneTitle(`${proj.title} (Bản sao)`);
                                setIsCloneModalOpen(true);
                              }}
                              className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-slate-100 rounded-lg transition"
                              title="Sao chép dự án (Clone)"
                            >
                              <Copy className="w-4 h-4" />
                            </button>

                            {/* Archive / Restore Button */}
                            {proj.status === 'archived' ? (
                              <button
                                onClick={() => handleRestore(proj)}
                                className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                                title="Khôi phục trạng thái hoạt động"
                              >
                                <RotateCcw className="w-4 h-4" />
                              </button>
                            ) : (
                              <button
                                onClick={() => handleArchive(proj)}
                                className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
                                title="Lưu trữ dự án"
                              >
                                <Archive className="w-4 h-4" />
                              </button>
                            )}

                            {/* Move to Trash Button */}
                            <button
                              onClick={() => {
                                setProjectToProcess(proj);
                                setIsDeleteModalOpen(true);
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                              title="Chuyển vào Thùng rác"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            {/* In Trash Actions */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleRestoreFromTrash(proj)}
                              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                              className="text-xs text-emerald-700 hover:bg-emerald-50"
                            >
                              Khôi phục
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => handlePermanentDelete(proj)}
                              leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                              className="text-xs"
                            >
                              Xóa vĩnh viễn
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* Floating Bulk Action Bar */}
        {selectedProjectIds.length > 0 && (
          <div className="sticky bottom-0 left-0 right-0 bg-slate-900 text-white p-3 flex items-center justify-between text-xs shadow-xl animate-slide-up z-20">
            <span className="font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Đã chọn <strong>{selectedProjectIds.length}</strong> dự án</span>
            </span>

            <div className="flex items-center gap-2">
              {viewTab !== 'trash' && (
                <>
                  <Button variant="secondary" size="sm" onClick={handleBulkArchive} className="text-xs bg-slate-800 border-slate-700">
                    Lưu trữ đã chọn
                  </Button>
                  <Button variant="danger" size="sm" onClick={handleBulkSoftDelete} className="text-xs">
                    Xóa vào thùng rác
                  </Button>
                </>
              )}
              <button
                onClick={() => setSelectedProjectIds([])}
                className="text-slate-400 hover:text-white px-2 py-1 text-xs"
              >
                Bỏ chọn
              </button>
            </div>
          </div>
        )}
      </Card>

      {/* Delete / Move to Trash Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Chuyển Dự Án vào Thùng Rác"
        description="Dự án sẽ được đưa vào Thùng rác và có thể khôi phục bất cứ lúc nào"
      >
        <p className="text-xs text-slate-600 mb-4">
          Bạn có chắc chắn muốn chuyển dự án: <strong className="text-slate-900">{projectToProcess?.title}</strong> vào Thùng rác?
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)}>
            Hủy
          </Button>
          <Button variant="danger" onClick={handleSoftDelete}>
            Chuyển vào Thùng rác
          </Button>
        </div>
      </Modal>

      {/* Clone Project Modal */}
      <Modal
        isOpen={isCloneModalOpen}
        onClose={() => setIsCloneModalOpen(false)}
        title="Sao chép Dự án Khảo sát (Clone Project)"
        description="Nhân bản toàn bộ biểu mẫu, câu hỏi và cấu hình khảo sát sang một dự án mới"
      >
        <form onSubmit={handleClone} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700">Tên dự án mới *</label>
            <input
              type="text"
              required
              value={cloneTitle}
              onChange={(e) => setCloneTitle(e.target.value)}
              placeholder="Nhập tên dự án sao chép..."
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsCloneModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" isLoading={isLoading}>
              Sao chép ngay
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
