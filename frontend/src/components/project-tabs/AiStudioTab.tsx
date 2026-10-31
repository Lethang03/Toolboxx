import React, { useState, useEffect } from 'react';
import { Project, AiProcessingJob } from '../../types';
import { aiService } from '../../services';
import { useToast } from '../../context/ToastContext';
import { 
  Sparkles, Headphones, Play, Pause, CheckCircle2, 
  Languages, FileText, Bot, ArrowRight, Loader2 
} from 'lucide-react';
import { Button, Card, Badge } from '../ui';

interface AiStudioTabProps {
  project: Project;
}

export const AiStudioTab: React.FC<AiStudioTabProps> = ({ project }) => {
  const { success, info } = useToast();
  const [jobs, setJobs] = useState<AiProcessingJob[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [translationText, setTranslationText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);

  useEffect(() => {
    aiService.getJobs().then(setJobs);
  }, []);

  const handleTranscribeNew = async () => {
    setIsProcessing(true);
    const newJob = await aiService.transcribeAudio('sub-2', 'att-2');
    setJobs([newJob, ...jobs]);
    setIsProcessing(false);
    success('AI Xử lý Hoàn tất', 'Đã chuyển đổi 100% âm thanh sang văn bản tiếng Việt');
  };

  const handleTranslate = () => {
    setIsTranslating(true);
    setTimeout(() => {
      setTranslationText(
        'The villagers in Dek Jieng village hope to have electricity extended to their coffee fields, and to receive drought-resistant rice seeds. The domestic water source in March and April is very dry, requiring them to haul water 3 kilometers away.'
      );
      setIsTranslating(false);
      success('Dịch tự động hoàn tất', 'Đã chuyển đổi sang tiếng Anh chuẩn');
    }, 400);
  };

  const handleAcceptResult = async (jobId: string) => {
    await aiService.reviewAiJob(jobId, true);
    success('Đã chấp nhận kết quả AI', 'Dữ liệu văn bản đã được ghi nhận vào phiếu khảo sát sub-2');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-indigo-900 to-slate-900 rounded-2xl p-6 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            Munashi AI Studio & Qualitative Analysis
          </span>
          <h2 className="text-xl font-bold mt-1 tracking-tight">
            Xử lý Âm thanh Phỏng vấn & Dịch thuật Tự động
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Tự động chuyển đổi các đoạn ghi âm khảo sát hiện trường thành văn bản có cấu trúc và dịch thuật đa ngôn ngữ (Whisper & LLM).
          </p>
        </div>

        <Button
          variant="primary"
          onClick={handleTranscribeNew}
          isLoading={isProcessing}
          leftIcon={<Sparkles className="w-4 h-4" />}
          className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg flex-shrink-0"
        >
          Xử lý tệp ghi âm mới
        </Button>
      </div>

      {/* Main Studio Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Audio Player & Meta */}
        <Card className="space-y-4">
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
            <Headphones className="w-4 h-4 text-primary-600" />
            Tệp Ghi âm Hiện trường (Audio Source)
          </h4>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-3">
            <div className="font-semibold text-slate-900 truncate">
              ghi_am_phong_van_siu_ksor.mp3
            </div>
            <div className="text-[11px] text-slate-500 space-y-1">
              <div>Phiếu khảo sát: <strong className="text-slate-700">sub-2</strong></div>
              <div>Người trả lời: <strong className="text-slate-700">Siu Ksor BLun (Làng Dek Jieng)</strong></div>
              <div>Thời lượng: <strong className="text-slate-700">2 phút 45 giây</strong></div>
            </div>

            {/* Simulated Audio Waveform Bar */}
            <div className="pt-2">
              <audio 
                controls 
                className="w-full h-8" 
                src="https://actions.google.com/sounds/v1/ambiences/outdoor_ambience.ogg" 
              />
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between text-slate-500">
              <span>Độ chính xác mô hình:</span>
              <Badge variant="success">96% Confidence</Badge>
            </div>
            <div className="flex items-center justify-between text-slate-500">
              <span>Mô hình Speech-to-Text:</span>
              <span className="font-mono text-slate-800">Whisper-Large-v3</span>
            </div>
          </div>
        </Card>

        {/* Right: AI Output & Translation */}
        <Card className="lg:col-span-2 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Văn bản Chuyển đổi Từ Giọng nói (Transcription)
              </h3>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleTranslate}
              isLoading={isTranslating}
              leftIcon={<Languages className="w-3.5 h-3.5 text-blue-600" />}
              className="text-xs"
            >
              Dịch sang tiếng Anh
            </Button>
          </div>

          {/* Transcript Box */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs leading-relaxed text-slate-800 font-medium">
            "{jobs[0]?.resultText || 'Đang tải kết quả xử lý...'}"
          </div>

          {/* Translation Result Box */}
          {translationText && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-xs space-y-1">
              <div className="font-bold text-blue-900 flex items-center gap-1.5">
                <Languages className="w-4 h-4 text-blue-600" /> Bản dịch tiếng Anh (English Translation):
              </div>
              <p className="text-blue-800 italic">"{translationText}"</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              variant="primary"
              onClick={() => handleAcceptResult(jobs[0]?.id || 'ai-1')}
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
            >
              Chấp nhận và Lưu vào Phiếu Khảo sát
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

