import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { projectService, formService, submissionService } from '../services';
import { Project, FormSchema, Question, ChoiceOption } from '../types';
import { useToast } from '../context/ToastContext';
import { 
  CheckCircle2, AlertCircle, MapPin, Camera, 
  Send, Wifi, WifiOff 
} from 'lucide-react';
import { Button, Card } from '../components/ui';

export const PublicSurveyPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { success, error, info } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [schema, setSchema] = useState<FormSchema | null>(null);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [location, setLocation] = useState<{ latitude: number; longitude: number; accuracy: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedUuid, setSubmittedUuid] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!id) return;
    projectService.getProjectById(id).then(setProject);
    formService.getSchema(id).then((sc: FormSchema) => {
      setSchema(sc);
      // Pre-fill default answers
      setAnswers({
        survey_date: new Date().toISOString().split('T')[0],
        surveyor_name: 'Nguyễn Văn An (Điều tra viên)',
      });
    });
  }, [id]);

  const handleCaptureGps = () => {
    setIsLocating(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocation({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: Math.round(pos.coords.accuracy),
          });
          setIsLocating(false);
          success('Đã lấy tọa độ GPS chính xác', `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`);
        },
        () => {
          // Fallback simulation for Gia Lai
          setLocation({ latitude: 13.9833, longitude: 108.0000, accuracy: 4.5 });
          setIsLocating(false);
          info('Sử dụng tọa độ thực địa mô phỏng', '13.9833, 108.0000 (Gia Lai)');
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    } else {
      setLocation({ latitude: 13.9833, longitude: 108.0000, accuracy: 5.0 });
      setIsLocating(false);
    }
  };

  const handleAnswerChange = (name: string, value: any) => {
    setAnswers(prev => ({ ...prev, [name]: value }));
    // Clear validation error on change
    if (validationErrors[name]) {
      setValidationErrors(prev => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const validateForm = () => {
    if (!schema) return false;
    const errors: Record<string, string> = {};

    for (const q of schema.questions) {
      // Check Skip Logic: if relevant expression is not met, skip validation
      if (q.relevant && q.relevant.includes("selected(${has_farming}, 'yes')")) {
        if (answers['has_farming'] !== 'yes') continue;
      }

      // Check Required
      if (q.required && (answers[q.name] === undefined || answers[q.name] === '')) {
        errors[q.name] = 'Câu hỏi này bắt buộc phải trả lời.';
      }

      // Check Constraints (e.g. age between 18 and 120)
      if (q.name === 'head_age' && answers['head_age'] !== undefined) {
        const age = Number(answers['head_age']);
        if (age < 18 || age > 120) {
          errors[q.name] = q.constraintMessage?.vi || 'Tuổi chủ hộ phải từ 18 đến 120 tuổi.';
        }
      }

      if (q.name === 'gps_location' && q.required && !location) {
        errors['gps_location'] = 'Vui lòng bấm nút lấy tọa độ GPS của hộ dân.';
      }
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      error('Chưa hoàn thành đầy đủ biểu mẫu', 'Vui lòng kiểm tra các câu hỏi có viền đỏ bên dưới.');
      return;
    }

    setIsSubmitting(true);
    try {
      const sub = await submissionService.createSubmission(
        id || 'proj-1',
        schema?.id || 'form-proj-1',
        answers,
        location
      );
      setIsSubmitting(false);
      setSubmittedUuid(sub.submissionUuid);
      success('Gửi phiếu khảo sát thành công!', `Mã số phiếu: ${sub.submissionUuid}`);
    } catch {
      setIsSubmitting(false);
      error('Lỗi khi gửi phiếu, vui lòng thử lại');
    }
  };

  if (!project || !schema) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-xs text-slate-500">
        Đang tải biểu mẫu khảo sát...
      </div>
    );
  }

  // Success Confirmation Screen
  if (submittedUuid) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center p-8 space-y-4">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Gửi Phiếu Thành Công!</h2>
          <p className="text-xs text-slate-600">
            Dữ liệu khảo sát đã được hệ thống ghi nhận an toàn vào cơ sở dữ liệu.
          </p>
          <div className="bg-slate-100 p-3 rounded-lg font-mono text-xs text-slate-700 break-all">
            Mã định danh: <strong>{submittedUuid}</strong>
          </div>
          <div className="pt-4 flex flex-col gap-2">
            <Button
              variant="primary"
              onClick={() => {
                setSubmittedUuid(null);
                setAnswers({});
                setLocation(null);
              }}
            >
              Điền phiếu khảo sát mới
            </Button>
            <Link to="/dashboard">
              <Button variant="outline" className="w-full">
                Quay về Bảng điều khiển
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/60 pb-16">
      {/* Top Banner Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary-600 text-white font-bold flex items-center justify-center text-xs">
              M
            </div>
            <div>
              <h1 className="text-xs font-bold text-slate-900 leading-tight truncate max-w-xs sm:max-w-md">
                {schema.title}
              </h1>
              <span className="text-[10px] text-slate-500 font-mono">{project.title} • {schema.version}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isOnline ? (
              <span className="flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                <Wifi className="w-3 h-3 text-emerald-600" /> Trực tuyến
              </span>
            ) : (
              <span className="flex items-center gap-1 text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                <WifiOff className="w-3 h-3 text-amber-600" /> Ngoại tuyến (Offline)
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Form Body */}
      <main className="max-w-2xl mx-auto px-4 pt-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          {schema.questions.map((q: Question) => {
            // Check Skip Logic dynamically!
            if (q.relevant && q.relevant.includes("selected(${has_farming}, 'yes')")) {
              if (answers['has_farming'] !== 'yes') {
                return null; // Skip rendering this question!
              }
            }

            const hasError = !!validationErrors[q.name];

            return (
              <div
                key={q.id}
                className={`bg-white rounded-xl border p-5 shadow-xs transition-all ${
                  hasError ? 'border-rose-400 bg-rose-50/20 ring-1 ring-rose-400' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <label className="block text-xs font-bold text-slate-900">
                    {q.label.vi} {q.required && <span className="text-rose-500">*</span>}
                  </label>
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded">
                    {q.type}
                  </span>
                </div>

                {q.hint?.vi && (
                  <p className="text-[11px] text-slate-500 mt-1 italic">
                    {q.hint.vi}
                  </p>
                )}

                {/* Input Widget by Type */}
                <div className="mt-3">
                  {q.type === 'text' && (
                    <input
                      type="text"
                      value={answers[q.name] || ''}
                      onChange={(e) => handleAnswerChange(q.name, e.target.value)}
                      placeholder="Nhập câu trả lời..."
                      className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
                    />
                  )}

                  {q.type === 'integer' && (
                    <input
                      type="number"
                      step="1"
                      value={answers[q.name] ?? ''}
                      onChange={(e) => handleAnswerChange(q.name, e.target.value)}
                      placeholder="Nhập số nguyên..."
                      className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
                    />
                  )}

                  {q.type === 'decimal' && (
                    <input
                      type="number"
                      step="0.01"
                      value={answers[q.name] ?? ''}
                      onChange={(e) => handleAnswerChange(q.name, e.target.value)}
                      placeholder="Nhập số thập phân..."
                      className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
                    />
                  )}

                  {q.type === 'date' && (
                    <input
                      type="date"
                      value={answers[q.name] || ''}
                      onChange={(e) => handleAnswerChange(q.name, e.target.value)}
                      className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white"
                    />
                  )}

                  {q.type === 'time' && (
                    <input
                      type="time"
                      value={answers[q.name] || ''}
                      onChange={(e) => handleAnswerChange(q.name, e.target.value)}
                      className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white"
                    />
                  )}

                  {q.type === 'select_one' && (
                    <div className="space-y-1.5">
                      {(schema.choiceLists[q.choiceListName || ''] || []).map((opt: ChoiceOption) => (
                        <label
                          key={opt.id}
                          className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer text-xs transition ${
                            answers[q.name] === opt.name
                              ? 'border-primary-500 bg-primary-50/50 text-primary-900 font-semibold'
                              : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name={q.name}
                            value={opt.name}
                            checked={answers[q.name] === opt.name}
                            onChange={() => handleAnswerChange(q.name, opt.name)}
                            className="text-primary-600 focus:ring-primary-500"
                          />
                          <span>{opt.label.vi}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {q.type === 'select_multiple' && (
                    <div className="space-y-1.5">
                      {(schema.choiceLists[q.choiceListName || ''] || []).map((opt: ChoiceOption) => {
                        const currentArr: string[] = answers[q.name] || [];
                        const checked = currentArr.includes(opt.name);
                        return (
                          <label
                            key={opt.id}
                            className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer text-xs transition ${
                              checked
                                ? 'border-primary-500 bg-primary-50/50 text-primary-900 font-semibold'
                                : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const next = e.target.checked
                                  ? [...currentArr, opt.name]
                                  : currentArr.filter(x => x !== opt.name);
                                handleAnswerChange(q.name, next);
                              }}
                              className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                            />
                            <span>{opt.label.vi}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {q.type === 'geopoint' && (
                    <div className="space-y-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleCaptureGps}
                        isLoading={isLocating}
                        leftIcon={<MapPin className="w-4 h-4 text-primary-600" />}
                      >
                        {location ? 'Cập nhật lại tọa độ GPS' : 'Lấy tọa độ GPS hiện tại'}
                      </Button>
                      {location && (
                        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 font-mono">
                          📍 Vĩ độ: {location.latitude.toFixed(5)}, Kinh độ: {location.longitude.toFixed(5)} (Độ chính xác: {location.accuracy}m)
                        </div>
                      )}
                    </div>
                  )}

                  {q.type === 'image' && (
                    <div className="border border-dashed border-slate-300 rounded-xl p-6 text-center text-xs space-y-2 bg-slate-50">
                      <Camera className="w-8 h-8 text-slate-400 mx-auto" />
                      <div className="text-slate-600 font-medium">Bấm để chụp ảnh hoặc tải tệp ảnh từ máy</div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files?.[0]) {
                            handleAnswerChange(q.name, e.target.files[0].name);
                            success('Đã tải ảnh lên', e.target.files[0].name);
                          }
                        }}
                        className="text-[11px] text-slate-500"
                      />
                      {answers[q.name] && (
                        <div className="text-emerald-600 font-semibold pt-1">
                          ✓ Đã đính kèm: {answers[q.name]}
                        </div>
                      )}
                    </div>
                  )}

                  {q.type === 'acknowledge' && (
                    <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer pt-1 font-semibold">
                      <input
                        type="checkbox"
                        checked={answers[q.name] === 'true' || answers[q.name] === true}
                        onChange={(e) => handleAnswerChange(q.name, e.target.checked ? 'true' : '')}
                        className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                      />
                      <span>Tôi xác nhận chủ hộ đã đồng ý cung cấp thông tin.</span>
                    </label>
                  )}
                </div>

                {/* Validation Error Message */}
                {hasError && (
                  <p className="text-xs text-rose-600 font-semibold mt-2 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    {validationErrors[q.name]}
                  </p>
                )}
              </div>
            );
          })}

          {/* Submit Button Bar */}
          <div className="pt-4">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full shadow-lg"
              isLoading={isSubmitting}
              leftIcon={<Send className="w-5 h-5" />}
            >
              Gửi Phiếu Khảo Sát
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
};
