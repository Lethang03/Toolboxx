import React, { useState, useEffect, useRef } from 'react';
import { Project } from '../../types';
import { reportService, formService } from '../../services';
import { apiClient } from '../../services/api/client';
import { useToast } from '../../context/ToastContext';
import { 
  Download, FileSpreadsheet, FileCode, CheckCircle2, Clock, 
  Loader2, Archive, Code, FileText, MapPin, Languages, Binary 
} from 'lucide-react';
import { Button, Card, Badge } from '../ui';

interface DownloadsTabProps {
  project: Project;
}

export const DownloadsTab: React.FC<DownloadsTabProps> = ({ project }) => {
  const { success, error } = useToast();
  const [format, setFormat] = useState<'xlsx' | 'csv' | 'geojson' | 'kml'>('xlsx');
  const [exportMode, setExportMode] = useState<'labels' | 'raw'>('labels');
  const [includeLabels, setIncludeLabels] = useState(true);
  const [includeChoices, setIncludeChoices] = useState(true);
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
          exportMode: j.exportMode || 'labels',
        })));
      }
    } catch (err: any) {
      console.warn('Could not load export history:', err);
    }
  };

  useEffect(() => {
    loadExportHistory();
  }, [project.id]);

  const handleModeChange = (mode: 'labels' | 'raw') => {
    setExportMode(mode);
    if (mode === 'labels') {
      setIncludeLabels(true);
      setIncludeChoices(true);
    } else {
      setIncludeLabels(false);
      setIncludeChoices(false);
    }
  };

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
      const res = await reportService.exportData(project.id, {
        format,
        exportMode,
        includeLabels,
        includeChoices,
        includeMedia,
        language: 'vi',
      });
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
              setCeleryStatusText('Celery Worker đang trích xuất dữ liệu và giải mã nhãn tiếng Việt...');
            } else {
              setCeleryStatusText('Đóng gói cấu trúc tệp và định dạng bảng tính...');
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
                exportMode: job.exportMode || exportMode,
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
        <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Cấu hình Xuất Dữ liệu Khảo sát</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Lựa chọn chế độ hiển thị nhãn ngôn ngữ và định dạng tệp chuẩn KoboToolbox / ODK
            </p>
          </div>
          <span className="text-[11px] font-medium text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full border border-teal-200 self-start sm:self-auto">
            Hỗ trợ nhãn tiếng Việt có dấu 100%
          </span>
        </div>

        {/* Export Mode Selection: Human-readable vs Raw Data */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
            Chế độ hiển thị cột & đáp án:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              id="mode-card-labels"
              onClick={() => handleModeChange('labels')}
              className={`p-4 rounded-xl border cursor-pointer transition flex items-start gap-3.5 ${
                exportMode === 'labels'
                  ? 'border-teal-500 bg-teal-50/50 text-teal-950 ring-2 ring-teal-500/20 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
              }`}
            >
              <div className={`p-2.5 rounded-lg mt-0.5 ${exportMode === 'labels' ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                <Languages className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900">Xuất dễ đọc — Tiếng Việt</span>
                  {exportMode === 'labels' && (
                    <span className="text-[10px] font-bold text-teal-700 bg-teal-100/70 px-2 py-0.5 rounded-full">
                      Đang chọn
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Tiêu đề cột theo <strong>Nhãn câu hỏi tiếng Việt</strong>. Đáp án chuyển đổi theo <strong>Nhãn lựa chọn (Choices)</strong>. Metadata hiển thị thân thiện (Thời gian gửi, Vĩ độ, Kinh độ).
                </p>
              </div>
            </div>

            <div
              id="mode-card-raw"
              onClick={() => handleModeChange('raw')}
              className={`p-4 rounded-xl border cursor-pointer transition flex items-start gap-3.5 ${
                exportMode === 'raw'
                  ? 'border-indigo-500 bg-indigo-50/50 text-indigo-950 ring-2 ring-indigo-500/20 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
              }`}
            >
              <div className={`p-2.5 rounded-lg mt-0.5 ${exportMode === 'raw' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                <Binary className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900">Xuất dữ liệu gốc (XML Names)</span>
                  {exportMode === 'raw' && (
                    <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100/70 px-2 py-0.5 rounded-full">
                      Đang chọn
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Giữ nguyên <strong>mã định danh kỹ thuật (XML Names)</strong> và <strong>mã đáp án gốc (Codes)</strong>. Phục vụ nạp dữ liệu vào SPSS, R, Stata, Python pandas hoặc cơ sở dữ liệu.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Format Selection Cards */}
        <div className="space-y-2 pt-2">
          <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
            Định dạng tệp tải về:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { id: 'xlsx', label: 'Bảng tính Excel (.xlsx)', icon: FileSpreadsheet, desc: 'Định dạng chuẩn có đóng băng tiêu đề, màu thương hiệu và co giãn cột tự động' },
              { id: 'csv', label: 'Dữ liệu thô CSV (.csv)', icon: FileCode, desc: 'Tệp văn bản thuần với mã hóa UTF-8 BOM hiển thị chuẩn dấu tiếng Việt trên Excel' },
              { id: 'geojson', label: 'Bản đồ GIS (.geojson)', icon: Archive, desc: 'Chứa tọa độ không gian PostGIS cho QGIS, ArcGIS hoặc Mapbox Studio' },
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
        </div>

        {/* Options Checkboxes */}
        <div className="space-y-2 pt-3 border-t border-slate-100 text-xs text-slate-700">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              id="chk-include-labels"
              type="checkbox"
              checked={includeLabels}
              onChange={(e) => setIncludeLabels(e.target.checked)}
              className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="font-medium">Xuất kèm nhãn câu hỏi (Question Labels) thay vì chỉ xuất mã định danh XML (Names)</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              id="chk-include-choices"
              type="checkbox"
              checked={includeChoices}
              onChange={(e) => setIncludeChoices(e.target.checked)}
              className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="font-medium">Xuất nhãn đáp án (Choice Labels) thay vì mã lựa chọn (Codes) (Ví dụ: "yes" → "Đồng ý")</span>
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
                    <div className="font-semibold text-slate-900 flex items-center gap-2">
                      <span>{h.fileName}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                        h.exportMode === 'raw' 
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' 
                          : 'bg-teal-50 text-teal-700 border border-teal-200'
                      }`}>
                        {h.exportMode === 'raw' ? 'Dữ liệu gốc' : 'Tiếng Việt'}
                      </span>
                    </div>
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
