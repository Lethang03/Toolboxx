import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Copy, Check, Plus, ArrowLeft, Database, Clock, Calendar } from 'lucide-react';
import { Button, Card } from '../ui';

interface SurveySuccessScreenProps {
  submissionUuid: string;
  projectId: string;
  projectTitle: string;
  formTitle: string;
  submittedAt: string;
  onReset: () => void;
}

export const SurveySuccessScreen: React.FC<SurveySuccessScreenProps> = ({
  submissionUuid,
  projectId,
  projectTitle,
  formTitle,
  submittedAt,
  onReset,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(submissionUuid);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formattedTime = new Date(submittedAt).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const formattedDate = new Date(submittedAt).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <Card className="max-w-xl w-full text-center p-6 sm:p-10 space-y-6 shadow-xl border border-slate-200/90 rounded-3xl bg-white">
        {/* Animated Checkmark Badge */}
        <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md shadow-emerald-500/20 ring-8 ring-emerald-50">
          <CheckCircle2 className="w-12 h-12 stroke-[2.5]" />
        </div>

        {/* Heading */}
        <div className="space-y-1.5">
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Gửi Phiếu Khảo Sát Thành Công!
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            Dữ liệu khảo sát đã được hệ thống lưu trữ an toàn trong kho dữ liệu cục bộ (Mock Store) và sẵn sàng xuất bản.
          </p>
        </div>

        {/* Metadata Details Card */}
        <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4 text-left space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 pb-2 border-b border-slate-200/60">
            <span className="font-semibold">{formTitle}</span>
            <span className="flex items-center gap-1 font-mono text-[11px]">
              <Database className="w-3.5 h-3.5 text-primary-600" /> Cục bộ (Ready)
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              MÃ ĐỊNH DANH PHIẾU (UUID)
            </span>
            <div className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs text-slate-800 break-all">
              <span className="font-semibold">{submissionUuid}</span>
              <button
                type="button"
                onClick={handleCopy}
                className="ml-2 text-slate-400 hover:text-primary-600 p-1 transition flex-shrink-0"
                title="Sao chép mã UUID"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
            <div className="flex items-center gap-1.5 text-slate-600">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>{formattedDate}</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-600 justify-end">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>{formattedTime}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={onReset}
            leftIcon={<Plus className="w-5 h-5" />}
            className="w-full sm:w-auto shadow-md"
          >
            Điền phiếu khảo sát mới
          </Button>

          <Link to={`/projects/${projectId}`} className="w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              size="lg"
              leftIcon={<ArrowLeft className="w-4 h-4" />}
              className="w-full sm:w-auto"
            >
              Về trang dự án
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
};

