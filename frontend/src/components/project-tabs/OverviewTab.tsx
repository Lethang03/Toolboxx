import React, { useState } from 'react';
import { Project, FormSchema } from '../../types';
import { useToast } from '../../context/ToastContext';
import { 
  Globe2, Copy, Check, QrCode, Smartphone, ExternalLink, 
  Share2, ShieldCheck, FileCode, CheckCircle2 
} from 'lucide-react';
import { Button, Card, Badge } from '../ui';

interface OverviewTabProps {
  project: Project;
  schema: FormSchema;
  onNavigateToBuilder: () => void;
  onNavigateToData: () => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  project,
  schema,
  onNavigateToBuilder,
  onNavigateToData,
}) => {
  const { success } = useToast();
  const [copied, setCopied] = useState(false);

  const webFormUrl = `${window.location.origin}/forms/${project.id}/fill`;
  const openRosaUrl = `${window.location.origin}/openrosa/forms/${project.id}/form.xml`;

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    success('Đã sao chép liên kết', url);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="flex items-center gap-4 bg-gradient-to-br from-white to-blue-50/50">
          <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg">
            {project.submissionCount}
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Phiếu đã thu thập</div>
            <div className="text-base font-bold text-slate-900 mt-0.5">Dữ liệu thực địa</div>
          </div>
        </Card>

        <Card className="flex items-center gap-4 bg-gradient-to-br from-white to-emerald-50/50">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-lg">
            {schema.questions.length}
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Số lượng câu hỏi</div>
            <div className="text-base font-bold text-slate-900 mt-0.5">Phiên bản {schema.version}</div>
          </div>
        </Card>

        <Card className="flex items-center gap-4 bg-gradient-to-br from-white to-indigo-50/50">
          <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
            <Smartphone className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Giao thức KoboCollect</div>
            <div className="text-xs font-bold text-emerald-600 mt-0.5 flex items-center gap-1 uppercase">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              OpenRosa v1.0 Sẵn sàng
            </div>
          </div>
        </Card>
      </div>

      {/* Direct Data Collection Link */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Globe2 className="w-5 h-5 text-primary-600" />
            <h3 className="text-sm font-bold text-slate-900">Liên kết Thu thập Dữ liệu Trực tuyến (Web Form)</h3>
          </div>
          <Badge variant={project.status === 'deployed' ? 'success' : 'warning'}>
            {project.status === 'deployed' ? 'Sẵn sàng nhận dữ liệu' : 'Chưa phát hành (Bản nháp)'}
          </Badge>
        </div>

        <p className="text-xs text-slate-600">
          Cung cấp đường link này cho điều tra viên hoặc người dân để điền phiếu trực tiếp qua trình duyệt web trên điện thoại hoặc máy tính.
        </p>

        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={webFormUrl}
            className="flex-1 bg-slate-100 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-800"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleCopyUrl(webFormUrl)}
            leftIcon={copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
          >
            {copied ? 'Đã sao chép' : 'Sao chép'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => window.open(webFormUrl, '_blank')}
            leftIcon={<ExternalLink className="w-4 h-4" />}
          >
            Mở phiếu
          </Button>
        </div>
      </Card>

      {/* KoboCollect Android Sync Instructions */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Smartphone className="w-5 h-5 text-emerald-600" />
          <h3 className="text-sm font-bold text-slate-900">Đồng bộ Ứng dụng Di động KoboCollect / ODK Collect (Android)</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600">
          <div className="space-y-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="font-bold text-slate-900 flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-primary-600 text-white flex items-center justify-center text-[10px]">1</span>
              Cấu hình Máy chủ trên KoboCollect
            </div>
            <p>Mở ứng dụng KoboCollect trên Android &rarr; <strong>Cài đặt dự án</strong> &rarr; <strong>Cài đặt máy chủ</strong>:</p>
            <ul className="list-disc list-inside space-y-1 font-mono text-slate-700 bg-white p-2 rounded border border-slate-200 text-[11px]">
              <li>URL: {window.location.origin}/openrosa</li>
              <li>Tên đăng nhập: surveyor_gialai</li>
              <li>Mật khẩu: password123</li>
            </ul>
          </div>

          <div className="space-y-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="font-bold text-slate-900 flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px]">2</span>
              Tải Biểu mẫu & Thu thập Ngoại tuyến
            </div>
            <p>Bấm <strong>Tải biểu mẫu trống</strong> để đồng bộ biểu mẫu về máy. Điều tra viên có thể tắt hoàn toàn 4G/Wifi và tiến hành phỏng vấn ghi nhận tọa độ GPS tại nương rẫy.</p>
            <div className="pt-1 flex items-center gap-2 text-emerald-700 font-semibold">
              <CheckCircle2 className="w-4 h-4" /> Hỗ trợ lưu trữ ngoại tuyến 100%
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};
