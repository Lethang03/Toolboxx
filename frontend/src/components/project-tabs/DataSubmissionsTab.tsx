import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Project, Submission, ValidationStatus, FormSchema } from '../../types';
import { submissionService } from '../../services';
import { useToast } from '../../context/ToastContext';
import { 
  Search, Filter, CheckCircle2, XCircle, AlertTriangle, 
  Trash2, Eye, Download, Check, RefreshCw, FileText, 
  MapPin, Image, Headphones, Edit, ArrowUpDown, ChevronLeft, ChevronRight,
  Columns, Copy, Layers, SlidersHorizontal
} from 'lucide-react';
import { Button, Badge, Drawer, Modal } from '../ui';

interface DataSubmissionsTabProps {
  project: Project;
  schema?: FormSchema | null;
}

interface ColumnDef {
  id: string;
  label: string;
  type: string;
  choiceListName?: string;
}

export const DataSubmissionsTab: React.FC<DataSubmissionsTabProps> = ({ project, schema }) => {
  const { success, error, info } = useToast();

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [gpsFilter, setGpsFilter] = useState<'all' | 'has_gps' | 'no_gps'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeSub, setActiveSub] = useState<Submission | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editAnswers, setEditAnswers] = useState<Record<string, any>>({});
  const [isLoading, setIsLoading] = useState(false);

  // Derive dynamic question columns from schema
  const questionColumns = useMemo<ColumnDef[]>(() => {
    if (schema?.questions && schema.questions.length > 0) {
      return schema.questions
        .filter((q) => !['note', 'begin_group', 'end_group', 'begin_repeat', 'end_repeat', 'calculate', 'start', 'end', 'today', 'deviceid', 'imei', 'phonenumber', 'username', 'email', 'audit'].includes(q.type))
        .map((q) => {
          let label = q.name;
          if (typeof q.label === 'object' && q.label !== null) {
            label = (q.label as any).vi || (q.label as any).en || Object.values(q.label)[0] || q.name;
          } else if (typeof q.label === 'string') {
            label = q.label || q.name;
          }
          return {
            id: q.name,
            label,
            type: q.type,
            choiceListName: q.choiceListName,
          };
        });
    }

    // Fallback: discover columns dynamically from submissions
    const keys = new Set<string>();
    submissions.forEach((s) => {
      if (s.data && typeof s.data === 'object') {
        Object.keys(s.data).forEach((k) => {
          if (!k.startsWith('_') && !['start', 'end', 'today', 'deviceid', 'imei', 'username', 'email'].includes(k)) {
            keys.add(k);
          }
        });
      }
    });

    return Array.from(keys).map((k) => ({
      id: k,
      label: k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      type: k.includes('gps') || k.includes('loc') ? 'geopoint' : 'text',
    }));
  }, [schema, submissions]);

  // Column Visibility Controls
  const [isColumnMenuOpen, setIsColumnMenuOpen] = useState(false);
  const columnMenuRef = useRef<HTMLDivElement>(null);
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    uuid: true,
    location: true,
    validationStatus: true,
    submittedAt: true,
  });

  // Ensure dynamic columns default to visible
  useEffect(() => {
    if (questionColumns.length > 0) {
      setVisibleColumns((prev) => {
        const next = { ...prev };
        questionColumns.forEach((col) => {
          if (next[col.id] === undefined) {
            next[col.id] = true;
          }
        });
        return next;
      });
    }
  }, [questionColumns]);

  const toggleColumn = (key: string) => {
    setVisibleColumns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const showAllColumns = () => {
    const next: Record<string, boolean> = {
      uuid: true,
      location: true,
      validationStatus: true,
      submittedAt: true,
    };
    questionColumns.forEach((col) => {
      next[col.id] = true;
    });
    setVisibleColumns(next);
  };

  const resetColumns = () => {
    const next: Record<string, boolean> = {
      uuid: true,
      location: true,
      validationStatus: true,
      submittedAt: true,
    };
    // Keep first 5 question columns
    questionColumns.forEach((col, idx) => {
      next[col.id] = idx < 5;
    });
    setVisibleColumns(next);
  };

  // Close column dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (columnMenuRef.current && !columnMenuRef.current.contains(event.target as Node)) {
        setIsColumnMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sorting & Pagination
  const [sortField, setSortField] = useState<string>('submittedAt');
  const [sortAsc, setSortAsc] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const loadSubmissions = async () => {
    setIsLoading(true);
    const data = await submissionService.getSubmissions(project.id, {
      status: statusFilter,
      search,
      gps: gpsFilter,
    });
    setSubmissions(data);
    setIsLoading(false);
  };

  useEffect(() => {
    loadSubmissions();
    setCurrentPage(1);
  }, [project.id, statusFilter, search, gpsFilter]);

  // Sort and paginate
  const sortedSubmissions = useMemo(() => {
    return [...submissions].sort((a, b) => {
      let valA: any = (a as any)[sortField];
      let valB: any = (b as any)[sortField];

      if (valA === undefined && a.data) {
        valA = a.data[sortField];
      }
      if (valB === undefined && b.data) {
        valB = b.data[sortField];
      }

      if (valA === undefined || valA === null) valA = '';
      if (valB === undefined || valB === null) valB = '';

      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortAsc ? valA - valB : valB - valA;
      }

      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      if (strA < strB) return sortAsc ? -1 : 1;
      if (strA > strB) return sortAsc ? 1 : -1;
      return 0;
    });
  }, [submissions, sortField, sortAsc]);

  const totalPages = Math.ceil(sortedSubmissions.length / pageSize) || 1;
  const paginatedSubmissions = sortedSubmissions.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(paginatedSubmissions.map((s) => s.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleDuplicateSubmission = async (id: string) => {
    try {
      const duplicated = await submissionService.duplicateSubmission(id);
      success('Nhân bản phiếu thành công', `Bản sao: ${duplicated.submissionUuid.substring(0, 18)}...`);
      await loadSubmissions();
    } catch {
      error('Lỗi khi nhân bản phiếu khảo sát');
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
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

  const handleOpenEdit = (sub: Submission) => {
    setActiveSub(sub);
    setEditAnswers({ ...sub.data });
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!activeSub) return;
    try {
      const updated = await submissionService.updateSubmission(activeSub.id, {
        ...activeSub.data,
        ...editAnswers,
      });
      setActiveSub(updated);
      setIsEditModalOpen(false);
      success('Đã lưu chỉnh sửa phiếu', updated.submissionUuid);
      loadSubmissions();
    } catch {
      error('Lỗi khi lưu chỉnh sửa');
    }
  };

  const handleExportQuickCsv = () => {
    success('Đang kết xuất tệp CSV...', `submissions_${project.slug}.csv`);
  };

  const getStatusBadge = (status: ValidationStatus) => {
    switch (status) {
      case 'approved': return <Badge variant="success">Đã duyệt (Approved)</Badge>;
      case 'rejected': return <Badge variant="danger">Bị từ chối (Rejected)</Badge>;
      case 'flagged': return <Badge variant="warning">Cần xem xét (Flagged)</Badge>;
      default: return <Badge variant="primary">Chờ duyệt (Submitted)</Badge>;
    }
  };

  // Helper to format cell values dynamically
  const getCellValue = (sub: Submission, col: ColumnDef) => {
    const val = sub.data?.[col.id];

    // Geopoint column
    if (col.type === 'geopoint' || col.id.includes('gps') || col.id.includes('location')) {
      const loc = (val && typeof val === 'object' && typeof val.latitude === 'number')
        ? val
        : (sub.location && typeof sub.location.latitude === 'number' ? sub.location : null);
      if (loc) {
        return (
          <span className="flex items-center gap-1 text-emerald-700 font-mono text-[11px] font-medium">
            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{Number(loc.latitude).toFixed(4)}, {Number(loc.longitude).toFixed(4)}</span>
          </span>
        );
      }
      return <span className="text-slate-400">—</span>;
    }

    // Choice option mapping
    if (col.choiceListName && schema?.choiceLists?.[col.choiceListName]) {
      const choices = schema.choiceLists[col.choiceListName];
      if (Array.isArray(val)) {
        const labels = val.map((v) => {
          const item = choices.find((c) => c.name === v);
          return item ? (item.label.vi || item.label.en || item.name) : v;
        });
        return labels.join(', ') || <span className="text-slate-400">—</span>;
      }
      const item = choices.find((c) => c.name === val);
      if (item) {
        return item.label.vi || item.label.en || item.name;
      }
    }

    // Array / Object formatting
    if (Array.isArray(val)) {
      return val.length > 0 ? `[${val.length} mục]` : <span className="text-slate-400">—</span>;
    }
    if (val && typeof val === 'object') {
      if (val.name) return `📷 ${val.name}`;
      if (typeof val.latitude === 'number') {
        return (
          <span className="flex items-center gap-1 text-emerald-700 font-mono text-[11px] font-medium">
            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{Number(val.latitude).toFixed(4)}, {Number(val.longitude).toFixed(4)}</span>
          </span>
        );
      }
      return JSON.stringify(val);
    }

    if (val === undefined || val === null || val === '') {
      return <span className="text-slate-400">—</span>;
    }

    return String(val);
  };

  // Helper for GPS summary cell
  const getLocationCell = (sub: Submission) => {
    let loc = sub.location;
    if (!loc || typeof loc.latitude !== 'number') {
      const found = Object.values(sub.data || {}).find(
        (v: any) => v && typeof v === 'object' && typeof v.latitude === 'number'
      );
      if (found) loc = found as any;
    }

    if (loc && typeof loc.latitude === 'number') {
      return (
        <span className="flex items-center gap-1 text-emerald-700 font-mono text-[11px] font-medium">
          <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>{Number(loc.latitude).toFixed(4)}, {Number(loc.longitude).toFixed(4)}</span>
        </span>
      );
    }
    return <span className="text-slate-400">—</span>;
  };

  return (
    <div className="space-y-4">
      {/* Top Filter & Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search & Filter */}
        <div className="flex items-center gap-2.5 flex-1 flex-wrap">
          <div className="relative flex-1 min-w-[180px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm theo mã UUID, nội dung câu trả lời..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary-500 focus:bg-white"
            />
          </div>

          {/* Validation Status Filter */}
          <select
            id="submission-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary-500 font-medium"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="submitted">Chờ duyệt (Submitted)</option>
            <option value="approved">Đã duyệt (Approved)</option>
            <option value="flagged">Cần xem xét (Flagged)</option>
            <option value="rejected">Bị từ chối (Rejected)</option>
          </select>

          {/* GPS Location Presence Filter */}
          <select
            id="submission-gps-filter"
            value={gpsFilter}
            onChange={(e) => setGpsFilter(e.target.value as any)}
            className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary-500 font-medium text-slate-700"
          >
            <option value="all">Tất cả vị trí GPS</option>
            <option value="has_gps">Có tọa độ GPS</option>
            <option value="no_gps">Không có GPS</option>
          </select>

          {/* Column Visibility Selector Dropdown */}
          <div className="relative" ref={columnMenuRef}>
            <button
              id="btn-column-visibility"
              type="button"
              onClick={() => setIsColumnMenuOpen(!isColumnMenuOpen)}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 transition"
              title="Tùy chọn cột hiển thị trên bảng"
            >
              <Columns className="w-3.5 h-3.5 text-slate-600" />
              <span>Cột hiển thị</span>
              <span className="bg-slate-100 text-slate-700 font-bold px-1.5 py-0.2 rounded text-[10px]">
                {Object.values(visibleColumns).filter(Boolean).length}
              </span>
            </button>

            {isColumnMenuOpen && (
              <div className="absolute left-0 mt-1.5 w-72 bg-white rounded-xl shadow-xl border border-slate-200 z-50 p-3 space-y-2.5 animate-in fade-in zoom-in-95">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-bold text-slate-800">Cấu hình Cột Hiển thị</span>
                  <div className="flex items-center gap-1 text-[11px]">
                    <button
                      onClick={showAllColumns}
                      className="text-primary-600 hover:underline font-semibold"
                    >
                      Hiện tất cả
                    </button>
                    <span>•</span>
                    <button
                      onClick={resetColumns}
                      className="text-slate-500 hover:underline"
                    >
                      Mặc định
                    </button>
                  </div>
                </div>

                <div className="max-h-64 overflow-y-auto space-y-1.5 text-xs text-slate-700 pr-1">
                  {/* System Columns */}
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pt-1 pb-0.5">
                    Trường hệ thống
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded">
                    <input
                      id="col-toggle-uuid"
                      type="checkbox"
                      checked={!!visibleColumns.uuid}
                      onChange={() => toggleColumn('uuid')}
                      className="rounded border-slate-300 text-primary-600"
                    />
                    <span>Mã phiếu (UUID)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded">
                    <input
                      id="col-toggle-location"
                      type="checkbox"
                      checked={!!visibleColumns.location}
                      onChange={() => toggleColumn('location')}
                      className="rounded border-slate-300 text-primary-600"
                    />
                    <span>Tọa độ GPS chung</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded">
                    <input
                      id="col-toggle-validationStatus"
                      type="checkbox"
                      checked={!!visibleColumns.validationStatus}
                      onChange={() => toggleColumn('validationStatus')}
                      className="rounded border-slate-300 text-primary-600"
                    />
                    <span>Trạng thái thẩm định</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded">
                    <input
                      id="col-toggle-submittedAt"
                      type="checkbox"
                      checked={!!visibleColumns.submittedAt}
                      onChange={() => toggleColumn('submittedAt')}
                      className="rounded border-slate-300 text-primary-600"
                    />
                    <span>Ngày gửi</span>
                  </label>

                  {/* Dynamic Survey Question Columns */}
                  {questionColumns.length > 0 && (
                    <>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pt-2 pb-0.5 border-t border-slate-100">
                        Câu hỏi khảo sát ({questionColumns.length})
                      </div>
                      {questionColumns.map((col) => (
                        <label key={col.id} className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded">
                          <input
                            id={`col-toggle-${col.id}`}
                            type="checkbox"
                            checked={!!visibleColumns[col.id]}
                            onChange={() => toggleColumn(col.id)}
                            className="rounded border-slate-300 text-primary-600"
                          />
                          <span className="truncate" title={col.label}>
                            {col.label} <span className="text-[10px] text-slate-400 font-mono">({col.id})</span>
                          </span>
                        </label>
                      ))}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportQuickCsv}
            leftIcon={<Download className="w-3.5 h-3.5 text-slate-600" />}
            className="text-xs"
          >
            Xuất CSV nhanh
          </Button>
        </div>

        {/* Refresh & Quick Counts */}
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>Tổng số: <strong className="text-slate-800">{submissions.length}</strong> phiếu</span>
          <button
            onClick={loadSubmissions}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 transition"
            title="Làm mới dữ liệu"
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

      {/* Submissions Table with Dynamic Column Visibility & Sorting */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table id="table-submissions" className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider select-none">
                <th className="p-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === paginatedSubmissions.length && paginatedSubmissions.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                  />
                </th>
                {visibleColumns.uuid && <th className="p-3 whitespace-nowrap">Mã phiếu (UUID)</th>}

                {/* Dynamic Survey Question Headers */}
                {questionColumns.map((col) => {
                  if (!visibleColumns[col.id]) return null;
                  return (
                    <th
                      key={col.id}
                      className="p-3 cursor-pointer hover:bg-slate-100 transition whitespace-nowrap"
                      onClick={() => handleSort(col.id)}
                    >
                      <span className="flex items-center gap-1">
                        {col.label}
                        <ArrowUpDown className="w-3 h-3 text-slate-400 shrink-0" />
                      </span>
                    </th>
                  );
                })}

                {visibleColumns.location && <th className="p-3 whitespace-nowrap">Tọa độ GPS</th>}
                {visibleColumns.validationStatus && (
                  <th className="p-3 cursor-pointer hover:bg-slate-100 transition whitespace-nowrap" onClick={() => handleSort('validationStatus')}>
                    <span className="flex items-center gap-1">Trạng thái thẩm định <ArrowUpDown className="w-3 h-3 text-slate-400" /></span>
                  </th>
                )}
                {visibleColumns.submittedAt && (
                  <th className="p-3 cursor-pointer hover:bg-slate-100 transition whitespace-nowrap" onClick={() => handleSort('submittedAt')}>
                    <span className="flex items-center gap-1">Ngày gửi <ArrowUpDown className="w-3 h-3 text-slate-400" /></span>
                  </th>
                )}
                <th className="p-3 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedSubmissions.map((sub) => (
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
                  {visibleColumns.uuid && (
                    <td className="p-3 font-mono text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                      {sub.submissionUuid.substring(0, 18)}...
                    </td>
                  )}

                  {/* Dynamic Survey Question Cells */}
                  {questionColumns.map((col) => {
                    if (!visibleColumns[col.id]) return null;
                    return (
                      <td key={col.id} className="p-3 text-slate-700 whitespace-nowrap max-w-xs truncate">
                        {getCellValue(sub, col)}
                      </td>
                    );
                  })}

                  {visibleColumns.location && (
                    <td className="p-3 text-slate-600 font-mono text-[11px] whitespace-nowrap">
                      {getLocationCell(sub)}
                    </td>
                  )}
                  {visibleColumns.validationStatus && (
                    <td className="p-3 whitespace-nowrap">
                      {getStatusBadge(sub.validationStatus)}
                    </td>
                  )}
                  {visibleColumns.submittedAt && (
                    <td className="p-3 text-slate-500 whitespace-nowrap">
                      {new Date(sub.submittedAt).toLocaleString('vi-VN')}
                    </td>
                  )}
                  <td className="p-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        id={`btn-duplicate-row-${sub.id}`}
                        onClick={() => handleDuplicateSubmission(sub.id)}
                        className="p-1.5 text-slate-500 hover:text-primary-600 hover:bg-slate-100 rounded-lg transition"
                        title="Nhân bản phiếu khảo sát"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        id={`btn-view-sub-${sub.id}`}
                        onClick={() => setActiveSub(sub)}
                        className="p-1.5 text-primary-600 hover:bg-primary-50 rounded-lg transition"
                        title="Xem chi tiết phiếu"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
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

        {/* Pagination Bar */}
        {sortedSubmissions.length > 0 && (
          <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <div>
              Đang hiển thị <strong>{Math.min((currentPage - 1) * pageSize + 1, sortedSubmissions.length)}</strong> - <strong>{Math.min(currentPage * pageSize, sortedSubmissions.length)}</strong> trong số <strong>{sortedSubmissions.length}</strong> phiếu
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                className="text-xs px-2 py-1"
                leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
              >
                Trước
              </Button>
              <span className="text-slate-800 font-bold px-2">
                Trang {currentPage} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                className="text-xs px-2 py-1"
                rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
              >
                Sau
              </Button>
            </div>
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
                  Phê duyệt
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
                  id="btn-duplicate-drawer"
                  onClick={() => {
                    handleDuplicateSubmission(activeSub.id);
                    setActiveSub(null);
                  }}
                  className="text-xs"
                  leftIcon={<Copy className="w-3.5 h-3.5" />}
                >
                  Nhân bản
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleOpenEdit(activeSub)}
                  className="text-xs"
                  leftIcon={<Edit className="w-3.5 h-3.5" />}
                >
                  Chỉnh sửa
                </Button>
              </div>
            </div>

            {/* General Submission Metadata */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[11px]">Điều tra viên / Thiết bị:</span>
                <strong className="text-slate-800">{activeSub.data.deviceid || activeSub.data.username || 'Web Collector'}</strong>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[11px]">Phiên bản biểu mẫu:</span>
                <strong className="text-slate-800 font-mono">{activeSub.formVersion}</strong>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[11px]">Thời gian gửi:</span>
                <strong className="text-slate-800">{new Date(activeSub.submittedAt).toLocaleTimeString('vi-VN')} {new Date(activeSub.submittedAt).toLocaleDateString('vi-VN')}</strong>
              </div>
            </div>

            {/* Answer Payload Table */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-primary-600" />
                Dữ liệu Câu trả lời Thu thập Được
              </h4>
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <tbody className="divide-y divide-slate-100">
                    {Object.entries(activeSub.data)
                      .filter(([key, val]) => !key.startsWith('_') && (!Array.isArray(val) || val.length === 0 || typeof val[0] !== 'object'))
                      .map(([key, val]) => {
                        const col = questionColumns.find((c) => c.id === key);
                        const label = col ? col.label : key;
                        return (
                          <tr key={key} className="hover:bg-slate-50">
                            <td className="p-3 text-slate-600 font-semibold w-1/3 bg-slate-50/50">
                              <div>{label}</div>
                              <span className="font-mono text-[10px] text-slate-400 font-normal">{key}</span>
                            </td>
                            <td className="p-3 text-slate-800 font-medium">
                              {col ? getCellValue(activeSub, col) : (Array.isArray(val) ? val.join(', ') : (typeof val === 'object' ? JSON.stringify(val) : String(val)))}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Repeat Group Section (Dynamic for any repeated array of objects) */}
            {Object.entries(activeSub.data)
              .filter(([_, val]) => Array.isArray(val) && val.length > 0 && typeof val[0] === 'object')
              .map(([groupKey, groupItems]: [string, any]) => (
                <div key={groupKey} className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-primary-600" />
                      Nhóm lặp: {groupKey} ({groupItems.length} mục)
                    </h4>
                    <Badge variant="primary">{groupItems.length} mục</Badge>
                  </div>
                  <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-xs">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                        <tr>
                          <th className="p-2.5 w-10 text-center">#</th>
                          {Object.keys(groupItems[0] || {}).map((col) => (
                            <th key={col} className="p-2.5 font-semibold text-slate-700 capitalize">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {groupItems.map((item: any, idx: number) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="p-2.5 text-center font-bold text-slate-400">{idx + 1}</td>
                            {Object.keys(groupItems[0] || {}).map((col) => (
                              <td key={col} className="p-2.5 text-slate-700">
                                {String(item[col] ?? '—')}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}

            {/* GPS Location Details */}
            {activeSub.location && (
              <div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-primary-600" />
                  Tọa độ GPS Hiện trường (PostGIS Geometry Point)
                </h4>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-mono space-y-1">
                  <div>Vĩ độ (Latitude): <strong>{activeSub.location.latitude.toFixed(6)}°</strong></div>
                  <div>Kinh độ (Longitude): <strong>{activeSub.location.longitude.toFixed(6)}°</strong></div>
                  <div>Bán kính chính xác: <strong>{activeSub.location.accuracy || 5} mét</strong></div>
                </div>
              </div>
            )}

            {/* Attachments preview */}
            {activeSub.attachments && activeSub.attachments.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Image className="w-4 h-4 text-primary-600" />
                  Tệp Đính kèm Đa phương tiện ({activeSub.attachments.length})
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  {activeSub.attachments.map((att) => (
                    <div key={att.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-800 truncate max-w-[140px]">{att.fileName}</span>
                        <Badge variant="neutral">{att.fileType}</Badge>
                      </div>
                      {att.fileType === 'image' && (
                        <img src={att.url} alt={att.fileName} className="w-full h-32 object-cover rounded-lg border" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Modal Sửa Dữ Liệu Phiếu (Edit Modal) */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Chỉnh sửa Thông tin Phiếu Khảo sát"
        description="Dữ liệu chỉnh sửa sẽ được ghi vết vào nhật ký Audit Log của hệ thống"
      >
        <div className="space-y-4 text-xs">
          {questionColumns.slice(0, 8).map((col) => {
            if (col.type === 'geopoint' || col.id.includes('gps')) return null;
            return (
              <div key={col.id}>
                <label className="block font-semibold text-slate-700">
                  {col.label} <span className="font-mono text-[10px] text-slate-400">({col.id})</span>
                </label>
                <input
                  type={col.type === 'integer' || col.type === 'decimal' ? 'number' : 'text'}
                  value={editAnswers[col.id] !== undefined ? editAnswers[col.id] : ''}
                  onChange={(e) => {
                    const val = (col.type === 'integer' || col.type === 'decimal') ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value;
                    setEditAnswers((prev) => ({ ...prev, [col.id]: val }));
                  }}
                  className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500"
                />
              </div>
            );
          })}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsEditModalOpen(false)}>
              Hủy
            </Button>
            <Button variant="primary" onClick={handleSaveEdit}>
              Lưu thay đổi vào Database
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
