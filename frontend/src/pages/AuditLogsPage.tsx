import React, { useState, useEffect } from 'react';
import { auditService } from '../services';
import { AuditLog } from '../types';
import { History, Shield, Search, Eye, Filter, ArrowRight } from 'lucide-react';
import { Card, Badge, Button, Modal } from '../components/ui';

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [filterAction, setFilterAction] = useState<string>('all');
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  useEffect(() => {
    auditService.getAuditLogs().then(setLogs);
  }, []);

  const filteredLogs = filterAction === 'all' 
    ? logs 
    : logs.filter(l => l.action === filterAction);

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'LOGIN': return <Badge variant="neutral">Đăng nhập</Badge>;
      case 'CREATE_PROJECT': return <Badge variant="primary">Tạo dự án</Badge>;
      case 'DEPLOY_FORM': return <Badge variant="success">Phát hành Form</Badge>;
      case 'VALIDATE_SUBMISSION': return <Badge variant="info">Duyệt phiếu</Badge>;
      case 'EDIT_SUBMISSION': return <Badge variant="warning">Sửa phiếu</Badge>;
      case 'EXPORT_DATA': return <Badge variant="neutral">Xuất file</Badge>;
      case 'UPDATE_PERMISSION': return <Badge variant="danger">Cấp quyền</Badge>;
      default: return <Badge variant="neutral">{action}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Nhật ký Thao tác & Kiểm toán Hệ thống (Audit Logs)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Lưu vết chi tiết 100% mọi hành động nhạy cảm: thay đổi dữ liệu, duyệt phiếu, xuất file, phân quyền
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="font-semibold text-slate-700">Lọc theo hành động:</span>
          <select
            id="select-audit-action"
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            className="border border-slate-300 rounded-lg px-2.5 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-primary-500 text-slate-800"
          >
            <option value="all">Tất cả hành động</option>
            <option value="LOGIN">Đăng nhập (LOGIN)</option>
            <option value="DEPLOY_FORM">Phát hành biểu mẫu (DEPLOY_FORM)</option>
            <option value="VALIDATE_SUBMISSION">Thẩm định phiếu (VALIDATE_SUBMISSION)</option>
            <option value="EDIT_SUBMISSION">Chỉnh sửa phiếu (EDIT_SUBMISSION)</option>
            <option value="EXPORT_DATA">Xuất dữ liệu (EXPORT_DATA)</option>
            <option value="UPDATE_PERMISSION">Phân quyền (UPDATE_PERMISSION)</option>
          </select>
        </div>

        <div className="text-slate-500">
          Tổng cộng: <strong>{filteredLogs.length}</strong> sự kiện ghi nhận
        </div>
      </div>

      {/* Audit Log Table */}
      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table id="table-audit-logs" className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                <th className="p-3.5">Thời gian</th>
                <th className="p-3.5">Người thực hiện</th>
                <th className="p-3.5">Hành động</th>
                <th className="p-3.5">Tài nguyên tác động</th>
                <th className="p-3.5">Địa chỉ IP</th>
                <th className="p-3.5 text-right">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map((log) => (
                <tr id={`audit-row-${log.id}`} key={log.id} className="hover:bg-slate-50/80 transition">
                  <td className="p-3.5 text-slate-500 font-mono text-[11px]">
                    {new Date(log.timestamp).toLocaleString('vi-VN')}
                  </td>
                  <td className="p-3.5 font-bold text-slate-800">{log.userName}</td>
                  <td className="p-3.5">{getActionBadge(log.action)}</td>
                  <td className="p-3.5 font-mono text-slate-600 text-[11px]">
                    {log.resourceType}: <strong className="text-slate-800">{log.resourceId}</strong>
                  </td>
                  <td className="p-3.5 font-mono text-slate-500 text-[11px]">{log.ipAddress}</td>
                  <td className="p-3.5 text-right">
                    {log.changesDiff ? (
                      <button
                        id={`btn-view-diff-${log.id}`}
                        onClick={() => setSelectedLog(log)}
                        className="p-1 text-primary-600 hover:bg-primary-50 rounded transition"
                        title="Xem biến động dữ liệu"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Diff Modal */}
      <Modal
        isOpen={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        title="Chi tiết Đột biến Dữ liệu (Mutation Diff)"
        description={`Sự kiện ${selectedLog?.action} trên tài nguyên ${selectedLog?.resourceId}`}
      >
        {selectedLog?.changesDiff && (
          <div id="audit-diff-container" className="space-y-3 text-xs">
            {Object.entries(selectedLog.changesDiff).map(([key, change]: [string, any]) => (
              <div key={key} className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
                <div className="font-bold text-slate-800 font-mono">{key}</div>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                  <div className="p-2 bg-rose-50 border border-rose-200 rounded text-rose-800">
                    <span className="font-bold block text-rose-600">Trước (Before):</span>
                    {JSON.stringify(change.before)}
                  </div>
                  <div className="p-2 bg-emerald-50 border border-emerald-200 rounded text-emerald-800">
                    <span className="font-bold block text-emerald-600">Sau (After):</span>
                    {JSON.stringify(change.after)}
                  </div>
                </div>
              </div>
            ))}
            <div className="flex justify-end pt-2">
              <Button id="btn-close-audit-diff" variant="outline" onClick={() => setSelectedLog(null)}>
                Đóng
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
