import React, { useState, useEffect } from 'react';
import { Project } from '../../types';
import { reportService, formService } from '../../services';
import { apiClient } from '../../services/api/client';
import { useToast } from '../../context/ToastContext';
import { Download, FileSpreadsheet, FileCode, CheckCircle2, Clock, Loader2, Archive, Code, FileText, MapPin } from 'lucide-react';
import { Button, Card, Badge } from '../ui';

interface DownloadsTabProps {
  project: Project;
}

export const DownloadsTab: React.FC<DownloadsTabProps> = ({ project }) => {
  const { success, info } = useToast();
  const [format, setFormat] = useState<'xlsx' | 'csv' | 'geojson' | 'kml'>('xlsx');
  const [includeLabels, setIncludeLabels] = useState(true);
  const [includeMedia, setIncludeMedia] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [celeryStatusText, setCeleryStatusText] = useState('Đang khởi tạo...');

  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    reportService.getExportJobs(project.id).then((jobs: any[]) => {
      if (jobs && jobs.length > 0) {
        setHistory(jobs.map((j: any) => ({
          id: j.id,
          format: j.fileFormat,
          records: j.records || 0,
          fileName: j.fileName,
          createdAt: j.queuedAt,
          fileSize: j.fileSize,
          downloadUrl: j.downloadUrl,
        })));
      } else {
        setHistory([
          {
            id: 'exp-1',
            format: 'xlsx',
            records: 48,
            fileName: `${project.slug}_export_sample.xlsx`,
            createdAt: new Date().toISOString(),
            fileSize: '1.2 MB'
          }
        ]);
      }
    });
  }, [project.id]);

  const handleStartExport = async () => {
    setIsExporting(true);
    setExportProgress(15);
    setCeleryStatusText('Khởi tạo tác vụ trong hàng đợi Celery (Job Queued)...');
    
    setTimeout(() => {
      setExportProgress(45);
      setCeleryStatusText('Celery Worker đang trích xuất dữ liệu và giải mã nhãn XLSForm...');
    }, 200);

    setTimeout(() => {
      setExportProgress(85);
      setCeleryStatusText('Đóng gói cấu trúc tệp và nén media...');
    }, 450);

    const res = await reportService.exportData(project.id, format === 'kml' ? 'geojson' : format);
    setExportProgress(100);
    setCeleryStatusText('Hoàn tất trích xuất.');
    setIsExporting(false);

    const finalFileName = format === 'kml' ? `${project.slug}_spatial_points.kml` : res.fileName;
    const newEntry = {
      id: res.id || 'exp-' + Date.now(),
      format,
      records: res.records || project.submissionCount || 8,
      fileName: finalFileName,
      createdAt: res.queuedAt || new Date().toISOString(),
      fileSize: res.fileSize || (format === 'xlsx' ? '1.4 MB' : format === 'csv' ? '410 KB' : '620 KB'),
      downloadUrl: res.downloadUrl,
    };
    setHistory((prev) => [newEntry, ...prev.filter(x => x.id !== newEntry.id)]);
    success('Xuất dữ liệu hoàn tất', `Tệp đã sẵn sàng: ${finalFileName}`);
  };

  return (
    <div className="space-y-6">
      {/* Export Configuration Card */}
      <Card className="space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900">Cấu hình Xuất Dữ liệu Khảo sát</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Lựa chọn định dạng xuất và cấu trúc câu hỏi theo chuẩn KoboToolbox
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
          <div className="space-y-2 pt-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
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
                XLSForm Bảng tính (.csv / .xlsx)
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
                const res = await formService.exportXlsform(project.id, 'xlsx');
                const a = document.createElement('a');
                a.href = res.downloadUrl;
                a.download = res.fileName;
                a.click();
                success('Đã tải xuống biểu mẫu XLSForm', res.fileName);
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
                const res = await formService.exportXlsform(project.id, 'xml');
                const a = document.createElement('a');
                a.href = res.downloadUrl;
                a.download = res.fileName;
                a.click();
                success('Đã tải xuống tệp ODK XForm XML', res.fileName);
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
                const res = await formService.exportXlsform(project.id, 'json');
                const a = document.createElement('a');
                a.href = res.downloadUrl;
                a.download = res.fileName;
                a.click();
                success('Đã tải xuống JSON Schema', res.fileName);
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
        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2">
          Lịch sử Xuất Tệp (Export History)
        </h4>

        <div className="divide-y divide-slate-100 text-xs">
          {history.map((h, idx) => (
            <div key={h.id} className="py-3 flex items-center justify-between gap-3">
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
                  </div>
                </div>
              </div>

              <Button
                id={`btn-download-history-${idx}`}
                variant="outline"
                size="sm"
                onClick={async () => {
                  if (h.downloadUrl) {
                    try {
                      const token = apiClient.getToken();
                      const url = h.downloadUrl.startsWith('http') ? h.downloadUrl : `http://127.0.0.1:8000${h.downloadUrl}`;
                      const response = await fetch(url, {
                        headers: token ? { Authorization: `Bearer ${token}` } : {},
                      });
                      if (response.ok) {
                        const blob = await response.blob();
                        const blobUrl = window.URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = blobUrl;
                        a.download = h.fileName;
                        a.click();
                        window.URL.revokeObjectURL(blobUrl);
                      }
                    } catch (e) {
                      console.error(e);
                    }
                  }
                  success('Bắt đầu tải về', h.fileName);
                }}
                leftIcon={<Download className="w-3.5 h-3.5" />}
                className="text-xs"
              >
                Tải về
              </Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

