import React from 'react';
import { CheckCircle2, AlertTriangle, Edit3, ArrowLeft, Send, MapPin, Check } from 'lucide-react';
import { SurveySection, evaluateRelevant } from './surveyUtils';
import { FormSchema, Question } from '../../types';
import { Button } from '../ui';

interface SurveyReviewScreenProps {
  sections: SurveySection[];
  answers: Record<string, any>;
  location: { latitude: number; longitude: number; altitude?: number; accuracy: number } | null;
  schema: FormSchema;
  displayLang: 'vi' | 'en';
  onEditSection: (stepIndex: number) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  onBackToForm: () => void;
}

export const SurveyReviewScreen: React.FC<SurveyReviewScreenProps> = ({
  sections,
  answers,
  location,
  schema,
  displayLang,
  onEditSection,
  onSubmit,
  isSubmitting,
  onBackToForm,
}) => {
  // Find missing required fields
  const missingRequiredQuestions: Question[] = [];

  for (const q of schema.questions) {
    if (!evaluateRelevant(q.relevant, answers)) continue;
    if (q.required) {
      if (q.type === 'geopoint') {
        const val = answers[q.name];
        const hasGps = (val && typeof val === 'object' && typeof val.latitude === 'number') ||
                       (location && typeof location.latitude === 'number');
        if (!hasGps) {
          missingRequiredQuestions.push(q);
        }
      } else if (answers[q.name] === undefined || answers[q.name] === '' || answers[q.name] === null || (Array.isArray(answers[q.name]) && answers[q.name].length === 0)) {
        missingRequiredQuestions.push(q);
      }
    }
  }

  const hasMissing = missingRequiredQuestions.length > 0;

  // Helper to format answer representation
  const formatAnswerValue = (q: Question, val: any) => {
    if (q.type === 'geopoint') {
      const loc = (val && typeof val === 'object' && typeof val.latitude === 'number')
        ? val
        : (location && typeof location.latitude === 'number' ? location : null);
      if (loc && loc.latitude !== undefined && loc.longitude !== undefined) {
        return (
          <span className="font-mono text-emerald-700 font-semibold flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-emerald-600 inline shrink-0" />
            <span>{Number(loc.latitude).toFixed(6)}, {Number(loc.longitude).toFixed(6)} (±{loc.accuracy ?? 5}m)</span>
          </span>
        );
      }
      return <span className="text-slate-400 italic">Chưa ghi nhận GPS</span>;
    }
    if (val === undefined || val === null || val === '') {
      return <span className="text-slate-400 italic">Chưa trả lời</span>;
    }
    if (q.type === 'select_one' && q.choiceListName) {
      const opts = schema.choiceLists[q.choiceListName] || [];
      const found = opts.find(o => o.name === val);
      return found ? found.label[displayLang] || found.label.vi : String(val);
    }
    if (q.type === 'select_multiple' && Array.isArray(val) && q.choiceListName) {
      const opts = schema.choiceLists[q.choiceListName] || [];
      const labels = val.map(v => {
        const found = opts.find(o => o.name === v);
        return found ? found.label[displayLang] || found.label.vi : v;
      });
      return labels.join(', ');
    }
    if (q.type === 'image') {
      return typeof val === 'object' ? `📷 ${val.name || 'Ảnh đã đính kèm'}` : `📷 ${val}`;
    }
    if (q.type === 'audio') {
      return `🎙️ Bản ghi âm (${val.duration || 12}s)`;
    }
    if (q.type === 'video') {
      return typeof val === 'object' ? `📹 ${val.name || 'Video đã đính kèm'}` : `📹 ${val}`;
    }
    if (q.type === 'begin_repeat' && Array.isArray(val)) {
      return `🔁 ${val.length} mục đã khai báo`;
    }
    if (q.type === 'calculate') {
      return <span className="font-mono font-bold text-indigo-700">{String(val)}</span>;
    }
    if (q.type === 'acknowledge') {
      return val === 'true' || val === true ? '✓ Đã đồng ý' : 'Chưa đồng ý';
    }
    return String(val);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-10">
      {/* Review Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-primary-600 uppercase tracking-wider block mb-1">
              Rà soát & Kiểm tra thông tin
            </span>
            <h2 className="text-xl font-bold text-slate-900">
              Kiểm tra câu trả lời trước khi gửi
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Vui lòng xem lại các thông tin đã thu thập. Bạn có thể bấm "Chỉnh sửa" ở từng mục nếu cần bổ sung hoặc thay đổi.
            </p>
          </div>
          <div className="flex-shrink-0">
            {hasMissing ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                Thiếu {missingRequiredQuestions.length} câu bắt buộc
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Hợp lệ & Sẵn sàng gửi
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Section Cards */}
      <div className="space-y-4">
        {sections.map((sec, secIdx) => {
          // Questions in this section that are relevant
          const activeQuestions = sec.questions.filter(q => evaluateRelevant(q.relevant, answers));

          return (
            <div key={sec.id} className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
              {/* Card Header */}
              <div className="bg-slate-50/70 px-5 py-3.5 border-b border-slate-200/80 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {sec.title}
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    {activeQuestions.length} câu hỏi đang áp dụng
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onEditSection(secIdx)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:text-primary-900 hover:bg-primary-50 px-2.5 py-1 rounded-lg transition"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Chỉnh sửa
                </button>
              </div>

              {/* Answers Grid */}
              <div className="divide-y divide-slate-100">
                {activeQuestions.map(q => {
                  const val = answers[q.name];
                  const hasGps = (val && typeof val === 'object' && typeof val.latitude === 'number') ||
                                 (location && typeof location.latitude === 'number');
                  const isMissing = q.required && (
                    q.type === 'geopoint' ? !hasGps : (val === undefined || val === '' || val === null || (Array.isArray(val) && val.length === 0))
                  );
                  const qLabel = displayLang === 'en' && q.label.en ? q.label.en : q.label.vi;

                  return (
                    <div
                      key={q.id}
                      id={`review-row-${q.name}`}
                      className={`px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs ${
                        isMissing ? 'bg-rose-50/50' : ''
                      }`}
                    >
                      <div className="sm:w-1/2">
                        <span className="font-semibold text-slate-800">
                          {qLabel}
                          {q.required && <span className="text-rose-500 ml-0.5">*</span>}
                        </span>
                      </div>
                      <div className="sm:w-1/2 sm:text-right font-medium text-slate-900">
                        {isMissing ? (
                          <span className="text-rose-600 font-bold bg-rose-50 px-2 py-0.5 rounded border border-rose-200 inline-flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Chưa điền (Bắt buộc)
                          </span>
                        ) : (
                          formatAnswerValue(q, val)
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Action Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={onBackToForm}
          leftIcon={<ArrowLeft className="w-4 h-4" />}
        >
          Quay lại biểu mẫu
        </Button>

        <Button
          type="button"
          variant="primary"
          size="lg"
          disabled={hasMissing}
          isLoading={isSubmitting}
          onClick={onSubmit}
          leftIcon={<Send className="w-4 h-4" />}
          className="bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20 px-8"
        >
          {hasMissing ? 'Vui lòng điền đủ các mục bắt buộc' : 'Gửi Phiếu Khảo Sát'}
        </Button>
      </div>
    </div>
  );
};

