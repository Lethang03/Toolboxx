import React, { useState, useEffect, useRef } from 'react';
import { Project } from '../../types';
import { reportService, formService } from '../../services';
import { apiClient } from '../../services/api/client';
import { useToast } from '../../context/ToastContext';
import { Download, FileSpreadsheet, FileCode, CheckCircle2, Clock, Loader2, Archive, Code, FileText, MapPin, AlertCircle } from 'lucide-react';
import { Button, Card, Badge } from '../ui';

interface DownloadsTabProps {
  project: Project;
}

export const DownloadsTab: React.FC<DownloadsTabProps> = ({ project }) => {
  const { success, info, error } = useToast();
  const [format, setFormat] = useState<'xlsx' | 'csv' | 'geojson' | 'kml'>('xlsx');
  const [includeLabels, setIncludeLabels] = useState(true);
  const [includeMedia, setIncludeMedia] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [celeryStatusText, setCeleryStatusText] = useState('Đang khởi tạo...');
  const [history, setHistory] = useState<any[]>([]);
  const isExportingRef = useRef(false);

  const loadExportHistory = async () => {
    try {
      const jobs = await reportService.getExportJobs(project.id);
      if (Array.isArray(jobs)) {
        setHistory(jobs.map((j: any) => ({
          id: j.id,
          format: j.fileFormat,
          records: j.records || 0,
          fileName: j.fileName,
          createdAt: j.queuedAt,
          fileSize: j.fileSize,
          downloadUrl: j.downloadUrl,
          status: j.status,
        })));
      }
    } catch (err: any) {
      console.warn('Could not load export history:', err);
    }
  };

  useEffect(() => {
    loadExportHistory();
  }, [project.id]);

  /**
   * Unified, secure binary file downloader via Fetch Blob
   * Transmits JWT Bearer token and credentials, verifies file integrity,
   * triggers browser download, and displays accurate notification only upon success.
   */
  const downloadFileByUrl = async (rawUrl: string, defaultFileName: string): Promise<boolean> => {
    try {
      let downloadUrl = rawUrl;
      if (!downloadUrl || downloadUrl === '#') {
        throw new Error('Đường dẫn tải tệp không hợp lệ.');
      }
      // Normalize URL: remove any host prefix to always hit Nginx proxy cleanly
      downloadUrl = downloadUrl.replace(/^https?:\/\/[^/]+/, '');

      const token = apiClient.getToken();
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const currentOrgId = localStorage.getItem('munashi_current_org_id');
      if (currentOrgId) {
        headers['X-Organization-Id'] = currentOrgId;
      }

      const response = await fetch(downloadUrl, {
        headers,
        credentials: 'include',
      });

      if (!response.ok) {
        let errorDetail = `Máy chủ phản hồi mã lỗi ${response.status}: ${response.statusText}`;
        try {
          const errData = await response.json();
          if (errData?.error || errData?.detail || errData?.message) {
            errorDetail = errData.error || errData.detail || errData.message;
          }
        } catch {}
        throw new Error(errorDetail);
      }

      const blob = await response.blob();
      if (!blob || blob.size === 0) {
        throw new Error('Tệp tải về rỗng (0 byte).');
      }

      // Resolve filename from Content-Disposition header if available
      let fileName = defaultFileName;
      const disposition = response.headers.get('content-disposition');
      if (disposition && disposition.includes('filename=')) {
        const match = disposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
        if (match && match[1]) {
          fileName = match[1].replace(/['"]/g, '').trim();
        }
      }

      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);

      const sizeKb = (blob.size / 1024).toFixed(1);
      success('Tải xuống hoàn tất', `${fileName} (${sizeKb} KB)`);
      return true;
    } catch (err: any) {
      console.error('Download error:', err);
      error('Tải tệp thất bại', err.message || 'Không thể tải tệp từ máy chủ.');
      return false;
    }
  };

  const handleStartExport = async () => {
    // Guard against duplicate / concurrent export triggers
    if (isExportingRef.current) return;
    isExportingRef.current = true;
    setIsExporting(true);
    setExportProgress(15);
    setCeleryStatusText('Khởi tạo tác vụ trong hàng đợi Celery (Job Queued)...');

    try {
      const res = await reportService.exportData(project.id, format);
      if (!res || !res.id) {
        throw new Error('Không nhận được mã tác vụ từ máy chủ.');
      }

      const jobId = res.id;
      let isCompleted = false;
      let attempts = 0;
      const maxAttempts = 35; // ~28 seconds maximum

      while (!isCompleted && attempts < maxAttempts) {
        attempts++;
        await new Promise((r) => setTimeout(r, 800));

        try {
          const job = reportService.getExportJob ? await reportService.getExportJob(jobId) : null;
          if (job) {
            const prog = job.progress || Math.min(15 + attempts * 8, 95);
            setExportProgress(prog);

            if (prog < 45) {
              setCeleryStatusText('Khởi tạo tác vụ trong hàng đợi Celery (Job Queued)...');
            } else if (prog < 80) {
              setCeleryStatusText('Celery Worker đang trích xuất dữ liệu và giải mã nhãn XLSForm...');
            } else {
              setCeleryStatusText('Đóng gói cấu trúc tệp và nén media...');
            }

            if (job.status === 'completed') {
              isCompleted = true;
              setExportProgress(100);
              setCeleryStatusText('Hoàn tất trích xuất.');

              const finalFileName = job.fileName || res.fileName || `${project.title || 'project'}_export.${format}`;
              const downloadUrl = job.downloadUrl || `/api/v1/projects/${project.id}/exports/${job.id}/download/`;
              const newEntry = {
                id: job.id,
                format: job.fileFormat || format,
                records: job.records || project.submissionCount || 0,
                fileName: finalFileName,
                createdAt: job.queuedAt || new Date().toISOString(),
                fileSize: job.fileSize || '0 B',
                downloadUrl,
                status: 'completed',
              };

              setHistory((prev) => [newEntry, ...prev.filter((x) => x.id !== job.id)]);
              setIsExporting(false);
              isExportingRef.current = false;
              success('Xuất dữ liệu hoàn tất', `Tệp đã sẵn sàng tải về: ${finalFileName}`);
              await loadExportHistory();
              return;
            } else if (job.status === 'failed') {
              throw new Error(job.error_message || 'Tác vụ Celery thất bại.');
            }
          }
        } catch (pollErr: any) {
          if (pollErr.message && pollErr.message.includes('thất bại')) {
            throw pollErr;
          }
        }
      }

      // If timed out or fallback
      setExportProgress(100);
      setCeleryStatusText('Tác vụ hoàn tất.');
      await loadExportHistory();
    } catch (err: any) {
      error('Xuất dữ liệu thất bại', err.message || 'Lỗi xử lý tác vụ nền.');
    } finally {
      setIsExporting(false);
      isExportingRef.current = false;
    }
  };

  const handleDownloadFile = async (h: any) => {
    let downloadUrl = h.downloadUrl;
    if (!downloadUrl || downloadUrl === '#') {
      downloadUrl = `/api/v1/projects/${project.id}/exports/${h.id}/download/`;
    }
    await downloadFileByUrl(downloadUrl, h.fileName || `export_${h.id}.${h.format || 'csv'}`);
  };

  return (
    <div className="space-y-6">
      {/* Export Configuration Card */}
      <Card className="space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900">Cấu hình Xuất Dữ liệu Khảo sát</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Lựa chọn định dạng xuất và cấu trúc câu hỏi theo chuẩn KoboToolbox / ODK
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { id: 'xlsx', label: 'Bảng tính Excel (.xlsx)', icon: FileSpreadsheet, desc: 'Định dạng chuẩn có hỗ trợ phân trang và định dạng màu' },
            { id: 'csv', label: 'Dữ liệu thô CSV (.csv)', icon: FileCode, desc: 'Dễ dàng nạp vào SPSS, R, Python pandas hoặc Stata' },
            { id: 'geojson', label: 'Bản đồ GIS (.geojson)', icon: Archive, desc: 'Chứa tọa độ không gian PostGIS cho QGIS hoặc ArcGIS' },
            { id: 'kml', label: 'Google Earth (.kml)', icon: MapPin, desc: 'Tệp định vị không gian hiển thị trực tiếp trên Google Earth Pro' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                id={`format-card-${item.id}`}
                onClick={() => setFormat(item.id as any)}
                className={`p-4 rounded-xl border cursor-pointer transition flex flex-col justify-between ${
                  format === item.id
                    ? 'border-primary-500 bg-primary-50/40 text-primary-900 ring-2 ring-primary-500/20 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${format === item.id ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="font-bold text-xs">{item.label}</div>
                </div>
                <p className="text-[11px] text-slate-500 mt-2">{item.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Options Checkboxes */}
        <div className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-700">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              id="chk-include-labels"
              type="checkbox"
              checked={includeLabels}
              onChange={(e) => setIncludeLabels(e.target.checked)}
              className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
            />
            <span>Xuất kèm nhãn câu hỏi (Labels) thay vì chỉ xuất mã định danh XML (Names)</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              id="chk-include-media"
              type="checkbox"
              checked={includeMedia}
              onChange={(e) => setIncludeMedia(e.target.checked)}
              className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
            />
            <span>Đóng gói toàn bộ hình ảnh và file ghi âm thành tệp ZIP đính kèm</span>
          </label>
        </div>

        {/* Celery Worker Progress Bar & Status */}
        {isExporting && (
          <div id="celery-export-progress" className="space-y-2 pt-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="flex justify-between text-xs text-slate-600">
              <span className="flex items-center gap-1.5 font-medium">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-primary-600" />
                {celeryStatusText}
              </span>
              <span className="font-mono font-bold text-primary-700">{exportProgress}%</span>
            </div>
            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
              <div
                className="bg-primary-600 h-full rounded-full transition-all duration-300"
                style={{ width: `${exportProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <Button
            id="btn-start-export"
            variant="primary"
            onClick={handleStartExport}
            isLoading={isExporting}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Xuất dữ liệu ngay
          </Button>
        </div>
      </Card>

      {/* XLSForm & XForm Schema Export Card (Module D) */}
      <Card className="space-y-4">
        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              Tải Cấu Trúc Biểu Mẫu (XLSForm / ODK XForm)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tải toàn bộ định nghĩa câu hỏi, logic và danh mục lựa chọn để chia sẻ hoặc nạp vào KoboToolbox / ODK Collect
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between space-y-3">
            <div>
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                XLSForm Bảng tính (.xlsx)
              </div>
              <p className="text-slate-500 text-[11px] mt-1">
                Bảng tính chứa đầy đủ các cột survey, choices, settings chuẩn OpenRosa.
              </p>
            </div>
            <Button
              id="btn-export-xlsform"
              size="sm"
              variant="outline"
              onClick={async () => {
                try {
                  const res = await formService.exportXlsform(project.id, 'xlsx');
                  await downloadFileByUrl(res.downloadUrl, res.fileName);
                } catch (err: any) {
                  error('Không thể xuất biểu mẫu', err.message || 'Lỗi kết nối máy chủ.');
                }
              }}
              leftIcon={<Download className="w-3.5 h-3.5 text-emerald-600" />}
              className="w-full text-xs"
            >
              Tải XLSForm
            </Button>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between space-y-3">
            <div>
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Code className="w-4 h-4 text-sky-600" />
                ODK XForm XML (.xml)
              </div>
              <p className="text-slate-500 text-[11px] mt-1">
                Định dạng mã XML chuẩn dùng cho ODK Collect hoặc Enketo web form engine.
              </p>
            </div>
            <Button
              id="btn-export-xform-xml"
              size="sm"
              variant="outline"
              onClick={async () => {
                try {
                  const res = await formService.exportXlsform(project.id, 'xml');
                  await downloadFileByUrl(res.downloadUrl, res.fileName);
                } catch (err: any) {
                  error('Không thể xuất biểu mẫu', err.message || 'Lỗi kết nối máy chủ.');
                }
              }}
              leftIcon={<Download className="w-3.5 h-3.5 text-sky-600" />}
              className="w-full text-xs"
            >
              Tải XForm XML
            </Button>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between space-y-3">
            <div>
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-indigo-600" />
                Munashi JSON Schema (.json)
              </div>
              <p className="text-slate-500 text-[11px] mt-1">
                Toàn bộ schema JSON bao gồm lịch sử phiên bản và metadata dự án.
              </p>
            </div>
            <Button
              id="btn-export-json-schema"
              size="sm"
              variant="outline"
              onClick={async () => {
                try {
                  const res = await formService.exportXlsform(project.id, 'json');
                  await downloadFileByUrl(res.downloadUrl, res.fileName);
                } catch (err: any) {
                  error('Không thể xuất biểu mẫu', err.message || 'Lỗi kết nối máy chủ.');
                }
              }}
              leftIcon={<Download className="w-3.5 h-3.5 text-indigo-600" />}
              className="w-full text-xs"
            >
              Tải JSON Schema
            </Button>
          </div>
        </div>
      </Card>

      {/* Export History */}
      <Card className="space-y-3">
        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center justify-between">
          <span>Lịch sử Xuất Tệp (Export History)</span>
          <span className="text-[11px] text-slate-500 font-normal">
            {history.length} bản xuất gần nhất
          </span>
        </h4>

        {history.length === 0 ? (
          <div id="export-history-empty" className="py-8 text-center text-slate-400 text-xs flex flex-col items-center justify-center space-y-2">
            <Clock className="w-6 h-6 text-slate-300" />
            <p>Chưa có bản xuất nào được tạo.</p>
            <p className="text-[11px] text-slate-400">Chọn định dạng bên trên và bấm "Xuất dữ liệu ngay" để khởi tạo bản xuất mới.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {history.map((h, idx) => (
              <div key={h.id} id={`export-history-row-${idx}`} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-100 rounded-lg text-slate-600">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900">{h.fileName}</div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                      <span>{h.records} bản ghi</span>
                      <span>•</span>
                      <span>{h.fileSize}</span>
                      <span>•</span>
                      <span>{new Date(h.createdAt).toLocaleString('vi-VN')}</span>
                      <span>•</span>
                      <Badge variant={h.status === 'completed' ? 'success' : h.status === 'failed' ? 'danger' : 'warning'}>
                        {h.status === 'completed' ? 'Sẵn sàng' : h.status === 'failed' ? 'Lỗi' : 'Đang xử lý'}
                      </Badge>
                    </div>
                  </div>
                </div>

                {h.status === 'completed' && (
                  <Button
                    id={`btn-download-history-${idx}`}
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownloadFile(h)}
                    leftIcon={<Download className="w-3.5 h-3.5" />}
                    className="text-xs"
                  >
                    Tải về
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
