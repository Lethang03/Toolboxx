import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { projectService, formService, submissionService } from '../services';
import { Project, FormSchema, Question, ChoiceOption } from '../types';
import { useToast } from '../context/ToastContext';
import { 
  partitionQuestionsIntoSections, 
  evaluateRelevant, 
  SurveySection, 
  SurveyDraftData 
} from '../components/survey/surveyUtils';
import { SurveyHeader } from '../components/survey/SurveyHeader';
import { SurveyProgress } from '../components/survey/SurveyProgress';
import { QuestionRenderer } from '../components/survey/QuestionRenderer';
import { SurveyNavigation } from '../components/survey/SurveyNavigation';
import { SurveyReviewScreen } from '../components/survey/SurveyReviewScreen';
import { SurveySuccessScreen } from '../components/survey/SurveySuccessScreen';
import { AlertCircle, RotateCcw, Sparkles } from 'lucide-react';

export const PublicSurveyPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { success, error, info } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [schema, setSchema] = useState<FormSchema | null>(null);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [location, setLocation] = useState<{ latitude: number; longitude: number; altitude?: number; accuracy: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedUuid, setSubmittedUuid] = useState<string | null>(null);
  const [submittedAt, setSubmittedAt] = useState<string>(new Date().toISOString());
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Redesign state additions
  const [viewMode, setViewMode] = useState<'step_by_step' | 'full_form'>('step_by_step');
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [maxVisitedStep, setMaxVisitedStep] = useState(0);
  const [isReviewing, setIsReviewing] = useState(false);
  const [displayLang, setDisplayLang] = useState<'vi' | 'en'>('vi');
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [draftBanner, setDraftBanner] = useState<{ timestamp: number } | null>(null);

  const draftKey = `munashi_survey_draft_${id || 'default'}`;

  // Network state listeners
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

  // Load project & schema
  useEffect(() => {
    if (!id) return;
    projectService.getProjectById(id).then(setProject);
    formService.getSchema(id).then((sc: FormSchema) => {
      setSchema(sc);

      // Check if draft exists
      try {
        const savedDraft = localStorage.getItem(draftKey);
        if (savedDraft) {
          const parsed: SurveyDraftData = JSON.parse(savedDraft);
          if (parsed && Object.keys(parsed.answers || {}).length > 0) {
            setDraftBanner({ timestamp: parsed.timestamp });
          } else {
            // Default pre-fill
            setAnswers({
              survey_date: new Date().toISOString().split('T')[0],
              surveyor_name: 'Nguyễn Văn An (Điều tra viên)',
            });
          }
        } else {
          // Default pre-fill
          setAnswers({
            survey_date: new Date().toISOString().split('T')[0],
            surveyor_name: 'Nguyễn Văn An (Điều tra viên)',
          });
        }
      } catch {
        // Fallback pre-fill
        setAnswers({
          survey_date: new Date().toISOString().split('T')[0],
          surveyor_name: 'Nguyễn Văn An (Điều tra viên)',
        });
      }
    });
  }, [id, draftKey]);

  // Partition questions into logical sections
  const sections: SurveySection[] = useMemo(() => {
    if (!schema) return [];
    return partitionQuestionsIntoSections(schema.questions);
  }, [schema]);

  // Handle draft restore
  const handleRestoreDraft = () => {
    try {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft) {
        const parsed: SurveyDraftData = JSON.parse(savedDraft);
        setAnswers(parsed.answers || {});
        if (parsed.location) setLocation(parsed.location);
        if (typeof parsed.currentStepIndex === 'number') {
          setCurrentStepIndex(parsed.currentStepIndex);
          setMaxVisitedStep(Math.max(parsed.currentStepIndex, maxVisitedStep));
        }
        setDraftBanner(null);
        success('Đã khôi phục dữ liệu bản nháp thành công');
      }
    } catch {
      error('Không thể khôi phục bản nháp');
    }
  };

  const handleDiscardDraft = () => {
    localStorage.removeItem(draftKey);
    setDraftBanner(null);
    setAnswers({
      survey_date: new Date().toISOString().split('T')[0],
      surveyor_name: 'Nguyễn Văn An (Điều tra viên)',
    });
    info('Đã khởi tạo biểu mẫu mới');
  };

  // Auto-save draft effect
  useEffect(() => {
    if (!id || Object.keys(answers).length === 0) return;
    const timer = setTimeout(() => {
      setIsSaving(true);
      const draftData: SurveyDraftData = {
        answers,
        location,
        currentStepIndex,
        timestamp: Date.now(),
      };
      try {
        localStorage.setItem(draftKey, JSON.stringify(draftData));
        const now = new Date();
        setLastSavedTime(
          now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        );
      } catch (e) {
        console.error('Lỗi lưu nháp:', e);
      } finally {
        setIsSaving(false);
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [answers, location, currentStepIndex, id, draftKey]);

  // Manual save draft handler
  const handleManualSaveDraft = () => {
    setIsSaving(true);
    const draftData: SurveyDraftData = {
      answers,
      location,
      currentStepIndex,
      timestamp: Date.now(),
    };
    try {
      localStorage.setItem(draftKey, JSON.stringify(draftData));
      const now = new Date();
      const timeStr = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastSavedTime(timeStr);
      success('Đã lưu bản nháp an toàn', `Thời gian: ${timeStr}`);
    } catch {
      error('Lỗi khi lưu bản nháp vào bộ nhớ');
    } finally {
      setIsSaving(false);
    }
  };

  // Calculate dynamic progress percent (only counting applicable questions)
  const { progressPercent } = useMemo(() => {
    if (!schema) return { progressPercent: 0 };
    const applicableQuestions = schema.questions.filter(q => {
      // Ignore structural questions like begin/end group, calculate, note
      if (['begin_group', 'end_group', 'begin_repeat', 'end_repeat', 'calculate', 'note'].includes(q.type)) {
        return false;
      }
      return evaluateRelevant(q.relevant, answers);
    });

    if (applicableQuestions.length === 0) return { progressPercent: 100 };

    const answeredCount = applicableQuestions.filter(q => {
      if (q.type === 'geopoint') return !!location;
      const val = answers[q.name];
      return val !== undefined && val !== '' && val !== null;
    }).length;

    const percent = Math.round((answeredCount / applicableQuestions.length) * 100);
    return { progressPercent: Math.min(100, percent) };
  }, [schema, answers, location]);

  // Answer change handler
  const handleAnswerChange = (name: string, value: any) => {
    setAnswers(prev => ({ ...prev, [name]: value }));
    if (validationErrors[name]) {
      setValidationErrors(prev => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  // Real GPS Capture
  const handleCaptureGps = () => {
    setIsLocating(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            altitude: pos.coords.altitude ? Math.round(pos.coords.altitude) : 740,
            accuracy: Math.round(pos.coords.accuracy),
          };
          setLocation(loc);
          setAnswers(prev => ({ ...prev, gps_location: `${loc.latitude},${loc.longitude}` }));
          setIsLocating(false);
          success('Đã lấy tọa độ GPS chính xác', `${loc.latitude.toFixed(5)}, ${loc.longitude.toFixed(5)} (±${loc.accuracy}m)`);
        },
        () => {
          // Fallback simulation for Gia Lai
          const loc = { latitude: 13.9833, longitude: 108.0000, altitude: 740, accuracy: 4.2 };
          setLocation(loc);
          setAnswers(prev => ({ ...prev, gps_location: `${loc.latitude},${loc.longitude}` }));
          setIsLocating(false);
          info('Sử dụng tọa độ thực địa mô phỏng', '13.9833, 108.0000 (Gia Lai)');
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );
    } else {
      const loc = { latitude: 13.9833, longitude: 108.0000, altitude: 740, accuracy: 5.0 };
      setLocation(loc);
      setAnswers(prev => ({ ...prev, gps_location: `${loc.latitude},${loc.longitude}` }));
      setIsLocating(false);
    }
  };

  // Validate only questions belonging to a specific step
  const validateStep = (stepIdx: number): boolean => {
    if (!sections[stepIdx]) return true;
    const targetQuestions = sections[stepIdx].questions;
    const errors: Record<string, string> = {};

    for (const q of targetQuestions) {
      if (!evaluateRelevant(q.relevant, answers)) continue;

      // Required check
      if (q.required) {
        if (q.type === 'geopoint') {
          if (!location) {
            errors[q.name] = 'Vui lòng lấy tọa độ GPS của địa điểm khảo sát.';
          }
        } else if (answers[q.name] === undefined || answers[q.name] === '' || answers[q.name] === null) {
          errors[q.name] = 'Câu hỏi này bắt buộc phải trả lời.';
        }
      }

      // Numeric constraint check (e.g. head_age between 18 and 120)
      if (q.name === 'head_age' && answers['head_age'] !== undefined && answers['head_age'] !== '') {
        const age = Number(answers['head_age']);
        if (age < 18 || age > 120) {
          errors[q.name] = q.constraintMessage?.vi || 'Tuổi chủ hộ phải từ 18 đến 120 tuổi.';
        }
      }

      // Farming area constraint (e.g. > 0)
      if (q.name === 'farming_area' && answers['farming_area'] !== undefined && answers['farming_area'] !== '') {
        const area = Number(answers['farming_area']);
        if (area <= 0) {
          errors[q.name] = q.constraintMessage?.vi || 'Diện tích canh tác phải lớn hơn 0.';
        }
      }
    }

    setValidationErrors(prev => ({ ...prev, ...errors }));

    if (Object.keys(errors).length > 0) {
      // Scroll to the first error element smoothly
      const firstErrorName = Object.keys(errors)[0];
      const el = document.getElementById(`q-card-${firstErrorName}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      error('Chưa hoàn thành đầy đủ mục này', 'Vui lòng kiểm tra các câu hỏi có viền đỏ.');
      return false;
    }

    return true;
  };

  // Validate entire form (for full form mode & review)
  const validateEntireForm = (): boolean => {
    if (!schema) return false;
    const errors: Record<string, string> = {};

    for (const q of schema.questions) {
      if (!evaluateRelevant(q.relevant, answers)) continue;
      if (q.required) {
        if (q.type === 'geopoint') {
          if (!location) {
            errors[q.name] = 'Vui lòng lấy tọa độ GPS của địa điểm khảo sát.';
          }
        } else if (answers[q.name] === undefined || answers[q.name] === '' || answers[q.name] === null) {
          errors[q.name] = 'Câu hỏi này bắt buộc phải trả lời.';
        }
      }
      if (q.name === 'head_age' && answers['head_age'] !== undefined && answers['head_age'] !== '') {
        const age = Number(answers['head_age']);
        if (age < 18 || age > 120) {
          errors[q.name] = q.constraintMessage?.vi || 'Tuổi chủ hộ phải từ 18 đến 120 tuổi.';
        }
      }
    }

    setValidationErrors(errors);
    if (Object.keys(errors).length > 0) {
      const firstErrorName = Object.keys(errors)[0];
      const el = document.getElementById(`q-card-${firstErrorName}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      error('Chưa hoàn thành đầy đủ biểu mẫu', 'Vui lòng hoàn thành các câu hỏi bắt buộc.');
      return false;
    }
    return true;
  };

  // Step navigation handlers
  const handleNextStep = () => {
    if (!validateStep(currentStepIndex)) return;
    const nextIdx = currentStepIndex + 1;
    setCurrentStepIndex(nextIdx);
    setMaxVisitedStep(Math.max(nextIdx, maxVisitedStep));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePreviousStep = () => {
    if (isReviewing) {
      setIsReviewing(false);
      return;
    }
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectStep = (targetIdx: number) => {
    if (targetIdx <= maxVisitedStep) {
      setCurrentStepIndex(targetIdx);
      setIsReviewing(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenReview = () => {
    if (viewMode === 'step_by_step') {
      if (!validateStep(currentStepIndex)) return;
    } else {
      if (!validateEntireForm()) return;
    }
    setIsReviewing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Submit Handler
  const handleSubmitForm = async () => {
    if (!validateEntireForm()) {
      setIsReviewing(false);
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
      setSubmittedAt(sub.submittedAt);
      localStorage.removeItem(draftKey);
      success('Gửi phiếu khảo sát thành công!', `Mã số phiếu: ${sub.submissionUuid}`);
    } catch {
      setIsSubmitting(false);
      error('Lỗi khi gửi phiếu, vui lòng thử lại');
    }
  };

  const handleResetForm = () => {
    setSubmittedUuid(null);
    setAnswers({
      survey_date: new Date().toISOString().split('T')[0],
      surveyor_name: 'Nguyễn Văn An (Điều tra viên)',
    });
    setLocation(null);
    setCurrentStepIndex(0);
    setMaxVisitedStep(0);
    setIsReviewing(false);
    localStorage.removeItem(draftKey);
  };

  // Loading state
  if (!project || !schema) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 text-xs text-slate-500 space-y-3">
        <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
        <p className="font-medium text-slate-700">Đang khởi tạo biểu mẫu khảo sát...</p>
      </div>
    );
  }

  // Success Confirmation Screen
  if (submittedUuid) {
    return (
      <div className="min-h-screen bg-slate-50/70 py-8 px-4">
        <SurveySuccessScreen
          submissionUuid={submittedUuid}
          projectId={project.id}
          projectTitle={project.title}
          formTitle={schema.title}
          submittedAt={submittedAt}
          onReset={handleResetForm}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/70 flex flex-col justify-between">
      {/* Top Survey Header */}
      <div>
        <SurveyHeader
          formTitle={schema.title}
          projectTitle={project.title}
          version={schema.version}
          isOnline={isOnline}
          lastSavedTime={lastSavedTime}
          isSaving={isSaving}
          viewMode={viewMode}
          onToggleViewMode={() => {
            setViewMode(v => v === 'step_by_step' ? 'full_form' : 'step_by_step');
            setIsReviewing(false);
          }}
          onSaveDraft={handleManualSaveDraft}
          onResetDraft={handleDiscardDraft}
          displayLang={displayLang}
          onToggleLang={() => setDisplayLang(l => l === 'vi' ? 'en' : 'vi')}
        />

        {/* Draft Recovery Notification Banner */}
        {draftBanner && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 shadow-2xs">
            <div className="max-w-4xl mx-auto flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-xs text-amber-900">
                <Sparkles className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>
                  Phát hiện bản nháp chưa gửi lưu lúc <strong>{new Date(draftBanner.timestamp).toLocaleTimeString('vi-VN')}</strong>.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRestoreDraft}
                  className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition shadow-xs"
                >
                  Khôi phục bản nháp
                </button>
                <button
                  type="button"
                  onClick={handleDiscardDraft}
                  className="px-3 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-amber-300 rounded-lg text-xs font-semibold transition"
                >
                  Bỏ qua
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Progress Bar (Hidden in Review mode) */}
        {!isReviewing && (
          <SurveyProgress
            sections={sections}
            currentStepIndex={currentStepIndex}
            progressPercent={progressPercent}
            onSelectStep={handleSelectStep}
            maxVisitedStep={maxVisitedStep}
          />
        )}

        {/* Main Content Area */}
        <main className="max-w-4xl mx-auto px-4 py-6 sm:py-8 flex-1">
          {isReviewing ? (
            <SurveyReviewScreen
              sections={sections}
              answers={answers}
              location={location}
              schema={schema}
              displayLang={displayLang}
              onEditSection={(stepIdx) => {
                setCurrentStepIndex(stepIdx);
                setIsReviewing(false);
                setViewMode('step_by_step');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSubmit={handleSubmitForm}
              isSubmitting={isSubmitting}
              onBackToForm={() => setIsReviewing(false)}
            />
          ) : viewMode === 'step_by_step' ? (
            /* STEP-BY-STEP MODE */
            <div className="space-y-5">
              {sections[currentStepIndex]?.questions.map((q) => {
                // Dynamic Skip Logic evaluation
                if (!evaluateRelevant(q.relevant, answers)) {
                  return null;
                }

                return (
                  <QuestionRenderer
                    key={q.id}
                    question={q}
                    choiceOptions={schema.choiceLists[q.choiceListName || ''] || []}
                    value={answers[q.name]}
                    onChange={(val) => handleAnswerChange(q.name, val)}
                    error={validationErrors[q.name]}
                    displayLang={displayLang}
                    location={location}
                    onCaptureGps={handleCaptureGps}
                    isLocating={isLocating}
                  />
                );
              })}
            </div>
          ) : (
            /* FULL FORM MODE (VIEW ALL QUESTIONS) */
            <div className="space-y-8">
              {sections.map((sec, secIdx) => {
                return (
                  <div key={sec.id} className="space-y-4">
                    {/* Section Separation Banner */}
                    <div className="border-b border-slate-200/80 pb-2 pt-2">
                      <span className="text-[11px] font-bold text-primary-600 uppercase tracking-wider block">
                        Phần {secIdx + 1}
                      </span>
                      <h3 className="text-base font-bold text-slate-900">
                        {sec.title}
                      </h3>
                      {sec.description && (
                        <p className="text-xs text-slate-500 mt-0.5">{sec.description}</p>
                      )}
                    </div>

                    <div className="space-y-5">
                      {sec.questions.map((q) => {
                        if (!evaluateRelevant(q.relevant, answers)) {
                          return null;
                        }

                        return (
                          <QuestionRenderer
                            key={q.id}
                            question={q}
                            choiceOptions={schema.choiceLists[q.choiceListName || ''] || []}
                            value={answers[q.name]}
                            onChange={(val) => handleAnswerChange(q.name, val)}
                            error={validationErrors[q.name]}
                            displayLang={displayLang}
                            location={location}
                            onCaptureGps={handleCaptureGps}
                            isLocating={isLocating}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {/* Sticky Bottom Navigation */}
      <SurveyNavigation
        currentStepIndex={currentStepIndex}
        totalSteps={sections.length}
        isReviewing={isReviewing}
        isSubmitting={isSubmitting}
        onPrevious={handlePreviousStep}
        onNext={handleNextStep}
        onSaveDraft={handleManualSaveDraft}
        onSubmit={handleSubmitForm}
        onOpenReview={handleOpenReview}
        viewMode={viewMode}
      />
    </div>
  );
};
