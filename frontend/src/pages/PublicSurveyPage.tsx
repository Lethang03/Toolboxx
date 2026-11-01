import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { projectService, formService, submissionService } from '../services';
import { Project, FormSchema, Question, ChoiceOption } from '../types';
import { useToast } from '../context/ToastContext';
import { 
  partitionQuestionsIntoSections, 
  evaluateRelevant, 
  evaluateConstraint,
  SurveySection, 
  SurveyDraftData 
} from '../components/survey/surveyUtils';
import { SurveyHeader } from '../components/survey/SurveyHeader';
import { SurveyProgress } from '../components/survey/SurveyProgress';
import { QuestionRenderer } from '../components/survey/QuestionRenderer';
import { SurveyNavigation } from '../components/survey/SurveyNavigation';
import { SurveyReviewScreen } from '../components/survey/SurveyReviewScreen';
import { SurveySuccessScreen } from '../components/survey/SurveySuccessScreen';
import { AlertCircle, RotateCcw, Sparkles, CloudUpload, CheckCircle2, Trash2, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { Button, Modal, Badge } from '../components/ui';
import { offlineDb, syncEngine, OfflineSubmission, OfflineDraft } from '../services/offline';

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
  const submissionKeyRef = useRef<string>(crypto.randomUUID());
  const startTimeRef = useRef<string>(new Date().toISOString());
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

  // Field Data Collection: Offline Queue & Sync States
  const [offlineQueue, setOfflineQueue] = useState<OfflineSubmission[]>([]);
  const [isOfflineQueueModalOpen, setIsOfflineQueueModalOpen] = useState(false);
  const [isOfflineConfirmModalOpen, setIsOfflineConfirmModalOpen] = useState(false);
  const [lastOfflineSubmission, setLastOfflineSubmission] = useState<OfflineSubmission | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isAvailableOffline, setIsAvailableOffline] = useState(false);

  const draftKey = `munashi_survey_draft_${id || 'default'}`;

  // Sync with IndexedDB offline queue and syncEngine events
  useEffect(() => {
    offlineDb.getAllSubmissions().then(items => {
      setOfflineQueue(items);
    });

    const unsubscribe = syncEngine.subscribe(status => {
      setIsSyncing(status.isSyncing);
      offlineDb.getAllSubmissions().then(items => {
        setOfflineQueue(items);
      });
    });

    return () => unsubscribe();
  }, []);

  // Network state listeners
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      syncEngine.checkReachability().then(reachable => {
        if (reachable) syncEngine.syncNow();
      });
    };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Load project & schema (with offline fallback & cache check)
  useEffect(() => {
    if (!id) return;

    // Check if form is cached offline
    offlineDb.getCachedForm(id).then(cached => {
      if (cached) {
        setIsAvailableOffline(true);
      }
    });

    projectService.getProjectById(id)
      .then(setProject)
      .catch(async () => {
        const cached = await offlineDb.getCachedForm(id);
        if (cached) {
          setProject({
            id: cached.projectId,
            title: cached.projectTitle || 'Dự án (Ngoại tuyến)',
            description: '',
            status: 'active',
            createdAt: '',
            updatedAt: '',
            submissionCount: 0,
            organizationId: '',
          } as any);
        }
      });

    formService.getPublishedSchema(id)
      .then(async (sc: FormSchema) => {
        setSchema(sc);

        const getDefaultPreFill = (qList: Question[]) => {
          const defaults: Record<string, any> = {};
          if (qList.some(q => q.name === 'survey_date')) {
            defaults.survey_date = new Date().toISOString().split('T')[0];
          }
          if (qList.some(q => q.name === 'surveyor_name')) {
            defaults.surveyor_name = 'Nguyễn Văn An (Điều tra viên)';
          }
          return defaults;
        };

        // Check if draft exists in IndexedDB first, then localStorage
        try {
          const idbDraft = await offlineDb.getDraft(id || 'default');
          if (idbDraft && Object.keys(idbDraft.answers || {}).length > 0) {
            setDraftBanner({ timestamp: idbDraft.timestamp });
          } else {
            const savedDraft = localStorage.getItem(draftKey);
            if (savedDraft) {
              const parsed: SurveyDraftData = JSON.parse(savedDraft);
              if (parsed && Object.keys(parsed.answers || {}).length > 0) {
                setDraftBanner({ timestamp: parsed.timestamp });
              } else {
                setAnswers(getDefaultPreFill(sc.questions));
              }
            } else {
              setAnswers(getDefaultPreFill(sc.questions));
            }
          }
        } catch {
          setAnswers(getDefaultPreFill(sc.questions));
        }
      })
      .catch(async () => {
        // Offline fallback for schema
        const cached = await offlineDb.getCachedForm(id);
        if (cached && cached.schema) {
          setSchema(cached.schema);
        }
      });
  }, [id, draftKey]);

  // Partition questions into logical sections
  const sections: SurveySection[] = useMemo(() => {
    if (!schema) return [];
    return partitionQuestionsIntoSections(schema.questions);
  }, [schema]);

  // Handle draft restore
  const handleRestoreDraft = async () => {
    try {
      let answersToRestore: any = null;
      let locationToRestore: any = null;
      let stepToRestore: number | null = null;

      const idbDraft = await offlineDb.getDraft(id || 'default');
      if (idbDraft && idbDraft.answers) {
        answersToRestore = idbDraft.answers;
        locationToRestore = idbDraft.location;
        stepToRestore = idbDraft.currentStepIndex ?? null;
      } else {
        const savedDraft = localStorage.getItem(draftKey);
        if (savedDraft) {
          const parsed: SurveyDraftData = JSON.parse(savedDraft);
          answersToRestore = parsed.answers;
          locationToRestore = parsed.location;
          stepToRestore = parsed.currentStepIndex ?? null;
        }
      }

      if (answersToRestore) {
        setAnswers(answersToRestore);
        if (locationToRestore) setLocation(locationToRestore);
        if (typeof stepToRestore === 'number') {
          setCurrentStepIndex(stepToRestore);
          setMaxVisitedStep(Math.max(stepToRestore, maxVisitedStep));
        }
        setDraftBanner(null);
        success('Đã khôi phục dữ liệu bản nháp thành công');
      }
    } catch {
      error('Không thể khôi phục bản nháp');
    }
  };

  const handleDiscardDraft = async () => {
    if (id) await offlineDb.deleteDraft(id);
    localStorage.removeItem(draftKey);
    setDraftBanner(null);
    setAnswers({
      survey_date: new Date().toISOString().split('T')[0],
      surveyor_name: 'Nguyễn Văn An (Điều tra viên)',
    });
    info('Đã khởi tạo biểu mẫu mới');
  };

  // Auto-save draft effect (persisting to IndexedDB & localStorage)
  useEffect(() => {
    if (!id || Object.keys(answers).length === 0) return;
    const timer = setTimeout(async () => {
      setIsSaving(true);
      const timestamp = Date.now();
      const draftData: SurveyDraftData = {
        answers,
        location,
        currentStepIndex,
        timestamp,
      };
      try {
        await offlineDb.saveDraft({
          id: id || 'default',
          projectId: id || 'default',
          formId: schema?.id || 'default',
          answers,
          location,
          currentStepIndex,
          timestamp,
        });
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
  }, [answers, location, currentStepIndex, id, schema, draftKey]);

  // Manual save draft handler
  const handleManualSaveDraft = async () => {
    setIsSaving(true);
    const timestamp = Date.now();
    const draftData: SurveyDraftData = {
      answers,
      location,
      currentStepIndex,
      timestamp,
    };
    try {
      await offlineDb.saveDraft({
        id: id || 'default',
        projectId: id || 'default',
        formId: schema?.id || 'default',
        answers,
        location,
        currentStepIndex,
        timestamp,
      });
      localStorage.setItem(draftKey, JSON.stringify(draftData));
      const now = new Date();
      const timeStr = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastSavedTime(timeStr);
      success('Đã lưu bản nháp an toàn vào IndexedDB', `Thời gian: ${timeStr}`);
    } catch {
      error('Lỗi khi lưu bản nháp vào bộ nhớ');
    } finally {
      setIsSaving(false);
    }
  };

  const handleMakeAvailableOffline = async () => {
    if (!project || !schema || !id) return;
    try {
      await offlineDb.saveCachedForm({
        id,
        projectId: id,
        formId: schema.id,
        version: schema.version,
        schema,
        projectTitle: project.title,
        downloadedAt: Date.now(),
      });
      setIsAvailableOffline(true);
      success('Đã lưu biểu mẫu ngoại tuyến thành công', 'Bạn có thể mở và thu thập số liệu ngay cả khi ngắt kết nối mạng');
    } catch {
      error('Không thể lưu trữ biểu mẫu ngoại tuyến');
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
  const handleCaptureGps = (targetQuestionName?: string) => {
    setIsLocating(true);

    const applyLocation = (loc: { latitude: number; longitude: number; altitude: number; accuracy: number }) => {
      setLocation(loc);
      const qName = targetQuestionName || schema?.questions.find(q => q.type === 'geopoint')?.name || 'gps_location';
      setAnswers(prev => ({
        ...prev,
        [qName]: loc,
        ...(qName !== 'gps_location' ? {} : { gps_location: `${loc.latitude},${loc.longitude}` })
      }));
      setValidationErrors(prev => {
        const next = { ...prev };
        delete next[qName];
        return next;
      });
      setIsLocating(false);
    };

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = {
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6)),
            altitude: pos.coords.altitude ? Math.round(pos.coords.altitude) : 740,
            accuracy: Math.round(pos.coords.accuracy),
          };
          applyLocation(loc);
          success('Đã lấy tọa độ GPS chính xác', `${loc.latitude.toFixed(5)}, ${loc.longitude.toFixed(5)} (±${loc.accuracy}m)`);
        },
        () => {
          // Fallback simulation for Gia Lai
          const loc = { latitude: 13.9833, longitude: 108.0000, altitude: 740, accuracy: 4.2 };
          applyLocation(loc);
          info('Sử dụng tọa độ thực địa mô phỏng', '13.9833, 108.0000 (Gia Lai)');
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );
    } else {
      const loc = { latitude: 13.9833, longitude: 108.0000, altitude: 740, accuracy: 5.0 };
      applyLocation(loc);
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
          const val = answers[q.name];
          const hasGps = (val && typeof val === 'object' && typeof val.latitude === 'number') ||
                         (location && typeof location.latitude === 'number');
          if (!hasGps) {
            errors[q.name] = 'Vui lòng lấy tọa độ GPS của địa điểm khảo sát.';
          }
        } else if (answers[q.name] === undefined || answers[q.name] === '' || answers[q.name] === null || (Array.isArray(answers[q.name]) && answers[q.name].length === 0)) {
          errors[q.name] = 'Câu hỏi này bắt buộc phải trả lời.';
        }
      }

      // Generic XLSForm constraint evaluation
      if (q.constraint && answers[q.name] !== undefined && answers[q.name] !== '') {
        const isValid = evaluateConstraint(q.constraint, answers, answers[q.name]);
        if (!isValid) {
          errors[q.name] = q.constraintMessage?.[displayLang] || q.constraintMessage?.vi || 'Dữ liệu không thỏa mãn điều kiện ràng buộc.';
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
          const val = answers[q.name];
          const hasGps = (val && typeof val === 'object' && typeof val.latitude === 'number') ||
                         (location && typeof location.latitude === 'number');
          if (!hasGps) {
            errors[q.name] = 'Vui lòng lấy tọa độ GPS của địa điểm khảo sát.';
          }
        } else if (answers[q.name] === undefined || answers[q.name] === '' || answers[q.name] === null || (Array.isArray(answers[q.name]) && answers[q.name].length === 0)) {
          errors[q.name] = 'Câu hỏi này bắt buộc phải trả lời.';
        }
      }
      // Generic XLSForm constraint evaluation
      if (q.constraint && answers[q.name] !== undefined && answers[q.name] !== '') {
        const isValid = evaluateConstraint(q.constraint, answers, answers[q.name]);
        if (!isValid) {
          errors[q.name] = q.constraintMessage?.[displayLang] || q.constraintMessage?.vi || 'Dữ liệu không thỏa mãn điều kiện ràng buộc.';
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

    const submissionUuid = crypto.randomUUID();
    const nowIso = new Date().toISOString();

    // Attach runtime metadata
    const finalAnswers = { ...answers };
    finalAnswers.start = startTimeRef.current;
    finalAnswers.end = nowIso;
    finalAnswers.today = nowIso.split('T')[0];
    if (!finalAnswers.deviceid) {
      finalAnswers.deviceid = 'web-' + (localStorage.getItem('munashi_client_id') || 'browser');
    }

    // Check reachability if isOnline is true
    let reachable = isOnline;
    if (reachable) {
      reachable = await syncEngine.checkReachability();
    }

    // Offline mode or server unreachable: save to IndexedDB local queue
    if (!reachable) {
      const offlineItem: OfflineSubmission = {
        id: submissionUuid,
        submissionUuid,
        idempotencyKey: submissionUuid,
        projectId: id || 'proj-1',
        formId: schema?.id || 'form-proj-1',
        formVersion: schema?.version || 'v1.0.0',
        submittedAt: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso,
        data: { ...finalAnswers },
        location,
        status: 'READY_TO_SEND',
        retryCount: 0,
      };

      await offlineDb.saveSubmission(offlineItem);
      if (id) await offlineDb.deleteDraft(id);
      localStorage.removeItem(draftKey);

      const updated = await offlineDb.getAllSubmissions();
      setOfflineQueue(updated);
      setLastOfflineSubmission(offlineItem);
      setIsOfflineConfirmModalOpen(true);
      info('Đã lưu bài khảo sát vào Hàng đợi Ngoại tuyến (IndexedDB)');
      return;
    }

    setIsSubmitting(true);
    try {
      const sub = await submissionService.createSubmission(
        id || 'proj-1',
        schema?.id || 'form-proj-1',
        finalAnswers,
        location,
        submissionKeyRef.current
      );
      setIsSubmitting(false);
      setSubmittedUuid(sub.submissionUuid);
      setSubmittedAt(sub.submittedAt);
      if (id) await offlineDb.deleteDraft(id);
      localStorage.removeItem(draftKey);
      submissionKeyRef.current = crypto.randomUUID();
      success('Gửi phiếu khảo sát thành công!', `Mã số phiếu: ${sub.submissionUuid}`);
    } catch (err: any) {
      setIsSubmitting(false);
      // If network failed midway, save to offline queue as fallback
      const offlineItem: OfflineSubmission = {
        id: submissionUuid,
        submissionUuid,
        idempotencyKey: submissionUuid,
        projectId: id || 'proj-1',
        formId: schema?.id || 'form-proj-1',
        formVersion: schema?.version || 'v1.0.0',
        submittedAt: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso,
        data: { ...finalAnswers },
        location,
        status: 'READY_TO_SEND',
        retryCount: 0,
        lastError: err?.message,
      };
      await offlineDb.saveSubmission(offlineItem);
      const updated = await offlineDb.getAllSubmissions();
      setOfflineQueue(updated);
      setLastOfflineSubmission(offlineItem);
      setIsOfflineConfirmModalOpen(true);
      info('Máy chủ mất kết nối, đã bảo vệ phiếu vào Hàng đợi Ngoại tuyến');
    }
  };

  const handleSyncOfflineQueue = async () => {
    setIsSyncing(true);
    try {
      const result = await syncEngine.syncNow(true);
      const updated = await offlineDb.getAllSubmissions();
      setOfflineQueue(updated);
      if (result.synced > 0) {
        success('Đồng bộ thành công!', `Đã gửi ${result.synced} phiếu khảo sát ngoại tuyến lên máy chủ`);
      } else if (result.failed > 0) {
        error('Một số phiếu đồng bộ thất bại, vui lòng kiểm tra trạng thái từng phiếu');
      } else {
        info('Không có phiếu nào cần đồng bộ');
      }
    } catch {
      error('Lỗi khi đồng bộ dữ liệu ngoại tuyến');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleClearOfflineQueue = async () => {
    await offlineDb.clearAllSubmissions();
    localStorage.removeItem('munashi_offline_queue');
    setOfflineQueue([]);
    setIsOfflineQueueModalOpen(false);
    info('Đã xóa sạch hàng đợi ngoại tuyến');
  };

  const handleResetForm = () => {
    setSubmittedUuid(null);
    setIsOfflineConfirmModalOpen(false);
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
          onToggleOfflineMode={() => {
            setIsOnline(prev => !prev);
            info(!isOnline ? 'Đã kích hoạt chế độ Trực tuyến' : 'Đã kích hoạt chế độ Ngoại tuyến (Offline)');
          }}
          offlineQueueCount={offlineQueue.length}
          onOpenOfflineQueue={() => setIsOfflineQueueModalOpen(true)}
          isAvailableOffline={isAvailableOffline}
          onMakeAvailableOffline={handleMakeAvailableOffline}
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
                    location={answers[q.name] || location}
                    onCaptureGps={() => handleCaptureGps(q.name)}
                    isLocating={isLocating}
                    allAnswers={answers}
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
                            location={answers[q.name] || location}
                            onCaptureGps={() => handleCaptureGps(q.name)}
                            isLocating={isLocating}
                            allAnswers={answers}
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

      {/* Offline Submissions Queue Modal */}
      <Modal
        isOpen={isOfflineQueueModalOpen}
        onClose={() => setIsOfflineQueueModalOpen(false)}
        title="Hàng đợi Khảo sát Ngoại tuyến (Offline Queue)"
        description="Danh sách các phiếu khảo sát được thu thập cục bộ trên thiết bị và đồng bộ tự động"
      >
        <div className="space-y-4 text-xs">
          <div className="flex items-center justify-between bg-amber-50 p-3 rounded-xl border border-amber-200">
            <div className="flex items-center gap-2">
              <CloudUpload className="w-5 h-5 text-amber-600" />
              <div>
                <span className="font-bold text-slate-800">Hiện có {offlineQueue.length} phiếu trong hàng đợi</span>
                <p className="text-[11px] text-slate-500">Các phiếu được lưu an toàn trong IndexedDB của trình duyệt</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                id="btn-sync-all-offline"
                size="sm"
                variant="primary"
                disabled={offlineQueue.length === 0 || isSyncing}
                onClick={handleSyncOfflineQueue}
                leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />}
              >
                {isSyncing ? 'Đang gửi...' : 'Đồng bộ ngay'}
              </Button>
            </div>
          </div>

          {offlineQueue.length === 0 ? (
            <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-xl border border-slate-200">
              Không có phiếu khảo sát nào đang chờ trong hàng đợi.
            </div>
          ) : (
            <div className="max-h-60 overflow-y-auto space-y-2">
              {offlineQueue.map((item, idx) => {
                const getStatusBadge = () => {
                  switch (item.status) {
                    case 'READY_TO_SEND':
                      return <Badge variant="warning">Chờ đồng bộ</Badge>;
                    case 'SYNCING':
                      return <Badge variant="info">Đang gửi...</Badge>;
                    case 'SERVER_CONFIRMED':
                      return <Badge variant="success">Đã gửi máy chủ</Badge>;
                    case 'FAILED_RETRYABLE':
                      return <Badge variant="danger">{`Thử lại (${item.retryCount || 1})`}</Badge>;
                    case 'BLOCKED':
                      return <Badge variant="danger">Lỗi dữ liệu</Badge>;
                    case 'REQUIRES_LOGIN':
                      return <Badge variant="warning">Cần đăng nhập</Badge>;
                    case 'CONFLICT':
                      return <Badge variant="danger">Xung đột</Badge>;
                    default:
                      return <Badge variant="neutral">{item.status}</Badge>;
                  }
                };

                return (
                  <div key={item.id || idx} className="p-3 bg-white rounded-lg border border-slate-200 flex items-center justify-between shadow-2xs">
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-semibold text-slate-800 text-[11px]">{item.submissionUuid}</span>
                        {getStatusBadge()}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                        <span>Chủ hộ: <strong>{item.data?.household_head || 'Chưa nhập'}</strong></span>
                        <span>•</span>
                        <span>Lưu lúc: {new Date(item.submittedAt).toLocaleTimeString('vi-VN')}</span>
                      </div>
                      {item.lastError && (
                        <p className="text-[10px] text-rose-600 mt-0.5 truncate">{item.lastError}</p>
                      )}
                    </div>
                    {item.status !== 'SERVER_CONFIRMED' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await syncEngine.syncSingle(item.id);
                          const updated = await offlineDb.getAllSubmissions();
                          setOfflineQueue(updated);
                        }}
                        disabled={isSyncing}
                        className="p-1.5 text-slate-500 hover:text-primary-600 hover:bg-slate-50 rounded border border-slate-200 transition"
                        title="Thử gửi lại phiếu này"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex justify-between items-center pt-3 border-t border-slate-100">
            <Button
              id="btn-clear-offline-queue"
              variant="outline"
              size="sm"
              disabled={offlineQueue.length === 0}
              onClick={handleClearOfflineQueue}
              className="text-rose-600 hover:bg-rose-50 border-rose-200 text-xs"
              leftIcon={<Trash2 className="w-3.5 h-3.5" />}
            >
              Xóa sạch hàng đợi
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsOfflineQueueModalOpen(false)}
            >
              Đóng
            </Button>
          </div>
        </div>
      </Modal>

      {/* Offline Submitted Success Modal */}
      <Modal
        isOpen={isOfflineConfirmModalOpen}
        onClose={() => setIsOfflineConfirmModalOpen(false)}
        title="Đã lưu vào Hàng đợi Ngoại tuyến Thành công!"
        description="Phiếu khảo sát được bảo vệ an toàn trên thiết bị và sẽ đồng bộ khi có mạng"
      >
        <div className="space-y-4 text-xs">
          <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-emerald-900 text-sm">Ghi nhận phiếu ngoại tuyến</h4>
              <p className="text-emerald-700 mt-1">
                Thiết bị hiện đang ở chế độ ngoại tuyến. Dữ liệu đã được lưu trữ cục bộ với mã định danh duy nhất:
              </p>
              <div className="mt-2 font-mono text-[11px] bg-white px-2 py-1 rounded border border-emerald-300 text-slate-800 inline-block font-semibold">
                {lastOfflineSubmission?.submissionUuid}
              </div>
            </div>
          </div>

          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1 text-slate-600">
            <div>Chủ hộ: <strong className="text-slate-800">{lastOfflineSubmission?.data?.household_head || 'Chưa nhập'}</strong></div>
            <div>Điều tra viên: <strong className="text-slate-800">{lastOfflineSubmission?.data?.surveyor_name || 'Vô danh'}</strong></div>
            <div>Tọa độ GPS: <strong className="text-slate-800">{lastOfflineSubmission?.location ? `${lastOfflineSubmission.location.latitude.toFixed(4)}, ${lastOfflineSubmission.location.longitude.toFixed(4)}` : 'Chưa có'}</strong></div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              id="btn-view-queue-now"
              variant="outline"
              onClick={() => {
                setIsOfflineConfirmModalOpen(false);
                setIsOfflineQueueModalOpen(true);
              }}
            >
              Xem hàng đợi ({offlineQueue.length})
            </Button>
            <Button
              id="btn-next-offline-interview"
              variant="primary"
              onClick={handleResetForm}
            >
              Phỏng vấn phiếu mới tiếp theo
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
