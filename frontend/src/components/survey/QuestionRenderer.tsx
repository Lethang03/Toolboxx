import React, { useState, useRef, useEffect } from 'react';
import { 
  MapPin, Camera, Mic, MicOff, Play, Pause, Trash2, 
  Check, AlertCircle, Calendar, Clock, RefreshCw, Eye, 
  Plus, ChevronDown, ChevronUp, Sparkles, Image as ImageIcon,
  Calculator, CheckCircle2, Video, Info, FileText, Layers, Repeat
} from 'lucide-react';
import { Question, ChoiceOption } from '../../types';
import { Button } from '../ui';
import { filterChoices, evaluateCalculation } from './surveyUtils';
import { GpsMapPreview } from './GpsMapPreview';

interface QuestionRendererProps {
  question: Question;
  choiceOptions?: ChoiceOption[];
  value: any;
  onChange: (value: any) => void;
  error?: string;
  displayLang?: string;
  location?: { latitude: number; longitude: number; altitude?: number; accuracy: number } | null;
  onCaptureGps?: () => void;
  isLocating?: boolean;
  disabled?: boolean;
  allAnswers?: Record<string, any>;
}

const METADATA_TYPES = new Set([
  'start', 'end', 'today', 'deviceid', 'imei', 'phonenumber',
  'username', 'email', 'simserial', 'subscriberid', 'audit'
]);

export const QuestionRenderer: React.FC<QuestionRendererProps> = ({
  question,
  choiceOptions = [],
  value,
  onChange,
  error,
  displayLang = 'vi',
  location,
  onCaptureGps,
  isLocating = false,
  disabled = false,
  allAnswers = {},
}) => {
  if (METADATA_TYPES.has(question.type) || (question.type === 'text' && METADATA_TYPES.has(question.name))) {
    return null;
  }
  const [imagePreview, setImagePreview] = useState<string | null>(
    typeof value === 'string' && value.startsWith('data:image') ? value : null
  );
  const [imageMeta, setImageMeta] = useState<{ name: string; size: string } | null>(
    typeof value === 'object' && value?.name ? { name: value.name, size: value.size || '1.8 MB' } : null
  );

  // Audio simulation / recording states
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [showGpsMap, setShowGpsMap] = useState(true);
  const timerRef = useRef<any>(null);

  // Video state
  const [videoMeta, setVideoMeta] = useState<{ name: string; size: string } | null>(
    typeof value === 'object' && value?.name ? { name: value.name, size: value.size || '8.5 MB' } : null
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const label = question.label[displayLang] || question.label.vi || question.label.en || question.name;
  const hint = question.hint?.[displayLang] || question.hint?.vi || question.hint?.en;
  const hasError = !!error;

  // Filter choices dynamically if question has a choiceFilter
  const effectiveOptions = React.useMemo(() => {
    if (!question.choiceFilter) return choiceOptions;
    return filterChoices(question.choiceFilter, choiceOptions, allAnswers);
  }, [question.choiceFilter, choiceOptions, allAnswers]);

  // Evaluate calculation dynamically
  useEffect(() => {
    if (question.type === 'calculate' && question.calculation) {
      const calcResult = evaluateCalculation(question.calculation, allAnswers);
      if (calcResult !== value) {
        onChange(calcResult);
      }
    }
  }, [question.type, question.calculation, allAnswers, value, onChange]);

  // Handle Photo Upload
  const handleImageFile = (file: File) => {
    // Check file size (max 15MB)
    if (file.size > 15 * 1024 * 1024) {
      alert('Tệp ảnh vượt quá dung lượng tối đa cho phép (15MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setImagePreview(dataUrl);
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2) + ' MB';
      setImageMeta({ name: file.name, size: sizeMb });
      onChange({ name: file.name, size: sizeMb, dataUrl, type: file.type });
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    setImagePreview(null);
    setImageMeta(null);
    onChange(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  // Handle Video Upload
  const handleVideoFile = (file: File) => {
    if (file.size > 50 * 1024 * 1024) {
      alert('Tệp video vượt quá dung lượng tối đa cho phép (50MB).');
      return;
    }
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2) + ' MB';
    setVideoMeta({ name: file.name, size: sizeMb });
    onChange({ name: file.name, size: sizeMb, type: file.type });
  };

  const handleClearVideo = () => {
    setVideoMeta(null);
    onChange(null);
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  // Handle Audio Simulation
  const handleToggleRecord = () => {
    if (isRecording) {
      clearInterval(timerRef.current);
      setIsRecording(false);
      onChange({
        name: `ghi_am_${Date.now()}.mp3`,
        duration: recordSeconds || 15,
        recordedAt: new Date().toISOString()
      });
    } else {
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordSeconds(s => s + 1);
      }, 1000);
    }
  };

  const handleClearAudio = () => {
    setIsRecording(false);
    clearInterval(timerRef.current);
    setRecordSeconds(0);
    setIsPlayingAudio(false);
    onChange(null);
  };

  const handleAudioFile = (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      alert('Tệp âm thanh vượt quá dung lượng tối đa cho phép (10MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => onChange({
      name: file.name, type: file.type, size: file.size,
      dataUrl: event.target?.result as string,
    });
    reader.readAsDataURL(file);
  };

  // Handle Repeat Groups
  const repeatItems: Array<Record<string, any>> = Array.isArray(value) ? value : [{}];
  const handleAddRepeatItem = () => {
    onChange([...repeatItems, {}]);
  };
  const handleRemoveRepeatItem = (index: number) => {
    if (repeatItems.length <= 1) {
      onChange([{}]);
    } else {
      onChange(repeatItems.filter((_, i) => i !== index));
    }
  };
  const handleUpdateRepeatField = (index: number, field: string, val: any) => {
    const updated = [...repeatItems];
    updated[index] = { ...updated[index], [field]: val };
    onChange(updated);
  };

  // NOTE TYPE
  if (question.type === 'note') {
    return (
      <div id={`q-card-${question.name}`} className="p-4 sm:p-5 rounded-2xl bg-sky-50/80 border border-sky-200 text-sky-950 space-y-1.5 shadow-2xs">
        <div className="flex items-center gap-2">
          <Info className="w-5 h-5 text-sky-600 flex-shrink-0" />
          <h4 className="text-sm font-bold">{label}</h4>
        </div>
        {hint && <p className="text-xs text-sky-800 leading-relaxed pl-7">{hint}</p>}
      </div>
    );
  }

  // BEGIN_REPEAT (REPEAT GROUP CONTAINER)
  if (question.type === 'begin_repeat') {
    return (
      <div id={`q-card-${question.name}`} className="p-5 rounded-2xl bg-indigo-50/30 border border-indigo-200 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <Repeat className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">{label}</h4>
              <p className="text-[11px] text-slate-500">{hint || 'Nhóm câu hỏi lặp lại theo từng đối tượng'}</p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full">
            {repeatItems.length} mục
          </span>
        </div>

        {/* Iterations */}
        <div className="space-y-3">
          {repeatItems.map((item, idx) => (
            <div key={idx} className="bg-white rounded-xl border border-indigo-100 p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-indigo-900">
                  Mục lặp #{idx + 1}
                </span>
                {repeatItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveRepeatItem(idx)}
                    className="text-xs text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Xóa
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Tên đối tượng / Thành viên:</label>
                  <input
                    type="text"
                    value={item.name || ''}
                    onChange={(e) => handleUpdateRepeatField(idx, 'name', e.target.value)}
                    placeholder="Nhập tên..."
                    className="w-full border border-slate-300 rounded-lg p-2 text-xs bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Số lượng / Giá trị / Tuổi:</label>
                  <input
                    type="number"
                    value={item.value ?? ''}
                    onChange={(e) => handleUpdateRepeatField(idx, 'value', e.target.value)}
                    placeholder="0"
                    className="w-full border border-slate-300 rounded-lg p-2 text-xs bg-white font-mono"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleAddRepeatItem}
          leftIcon={<Plus className="w-4 h-4 text-indigo-600" />}
          className="border-indigo-300 text-indigo-800 hover:bg-indigo-50"
        >
          Thêm mục lặp mới (+ {label.replace(/^\d+[\.\)]\s*/, '')})
        </Button>
      </div>
    );
  }

  return (
    <div
      id={`q-card-${question.name}`}
      className={`bg-white rounded-2xl border transition-all duration-200 p-5 sm:p-6 shadow-xs ${
        hasError
          ? 'border-rose-400 bg-rose-50/15 ring-2 ring-rose-400/20'
          : 'border-slate-200/90 hover:border-slate-300'
      }`}
    >
      {/* Question Header: Label, Required badge, Type badge */}
      <div className="flex items-start justify-between gap-3">
        <label className="block text-sm sm:text-base font-bold text-slate-900 leading-snug">
          {label}
          {question.required && (
            <span className="text-rose-500 font-bold ml-1" title="Bắt buộc">*</span>
          )}
        </label>
        <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md font-semibold flex-shrink-0 border border-slate-200/70">
          {question.type}
        </span>
      </div>

      {/* Question Hint */}
      {hint && (
        <p className="text-xs text-slate-500 mt-1 italic leading-relaxed">
          {hint}
        </p>
      )}

      {/* Input Widgets by XLSForm Type */}
      <div className="mt-3.5">
        {/* TEXT */}
        {question.type === 'text' && (
          <input
            name={question.name}
            type="text"
            disabled={disabled}
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Nhập câu trả lời của bạn..."
            className="w-full text-sm text-slate-900 border border-slate-300 rounded-xl px-3.5 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition shadow-2xs"
          />
        )}

        {/* INTEGER */}
        {question.type === 'integer' && (
          <div className="relative">
            <input
              name={question.name}
              type="number"
              step="1"
              inputMode="numeric"
              disabled={disabled}
              value={value ?? ''}
              onChange={(e) => onChange(e.target.value === '' ? '' : parseInt(e.target.value, 10))}
              placeholder="0"
              className="w-full text-sm text-slate-900 border border-slate-300 rounded-xl px-3.5 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition shadow-2xs font-mono"
            />
          </div>
        )}

        {/* DECIMAL */}
        {question.type === 'decimal' && (
          <div className="relative">
            <input
              name={question.name}
              type="number"
              step="any"
              inputMode="decimal"
              disabled={disabled}
              value={value ?? ''}
              onChange={(e) => onChange(e.target.value === '' ? '' : parseFloat(e.target.value))}
              placeholder="0.00"
              className="w-full text-sm text-slate-900 border border-slate-300 rounded-xl px-3.5 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition shadow-2xs font-mono"
            />
          </div>
        )}

        {/* DATE */}
        {question.type === 'date' && (
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="date"
                disabled={disabled}
                value={value || ''}
                onChange={(e) => onChange(e.target.value)}
                className="w-full text-sm text-slate-900 border border-slate-300 rounded-xl px-3.5 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition shadow-2xs"
              />
            </div>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(new Date().toISOString().split('T')[0])}
              className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition flex items-center gap-1.5 shadow-2xs"
            >
              <Calendar className="w-3.5 h-3.5 text-primary-600" />
              <span>Hôm nay</span>
            </button>
          </div>
        )}

        {/* TIME */}
        {question.type === 'time' && (
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="time"
                disabled={disabled}
                value={value || ''}
                onChange={(e) => onChange(e.target.value)}
                className="w-full text-sm text-slate-900 border border-slate-300 rounded-xl px-3.5 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition shadow-2xs"
              />
            </div>
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                const now = new Date();
                const hh = String(now.getHours()).padStart(2, '0');
                const mm = String(now.getMinutes()).padStart(2, '0');
                onChange(`${hh}:${mm}`);
              }}
              className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition flex items-center gap-1.5 shadow-2xs"
            >
              <Clock className="w-3.5 h-3.5 text-indigo-600" />
              <span>Bây giờ</span>
            </button>
          </div>
        )}

        {/* DATETIME */}
        {question.type === 'datetime' && (
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="datetime-local"
                disabled={disabled}
                value={value || ''}
                onChange={(e) => onChange(e.target.value)}
                className="w-full text-sm text-slate-900 border border-slate-300 rounded-xl px-3.5 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition shadow-2xs"
              />
            </div>
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                const now = new Date();
                const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
                onChange(localIso);
              }}
              className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition flex items-center gap-1.5 shadow-2xs"
            >
              <Clock className="w-3.5 h-3.5 text-indigo-600" />
              <span>Hiện tại</span>
            </button>
          </div>
        )}

        {/* SELECT ONE (PREMIUM OPTION CARDS with CASCADING CHOICE FILTER) */}
        {question.type === 'select_one' && (
          <div className="grid grid-cols-1 gap-2.5">
            {effectiveOptions.length === 0 && question.choiceFilter ? (
              <div className="p-3 text-xs text-amber-700 bg-amber-50 rounded-xl border border-amber-200 italic">
                Vui lòng chọn thông tin mục phía trước để tải danh sách lựa chọn...
              </div>
            ) : (
              effectiveOptions.map((opt) => {
                const isSelected = value === opt.name;
                const optLabel = displayLang === 'en' && opt.label.en ? opt.label.en : opt.label.vi;
                return (
                  <div
                    key={opt.id}
                    onClick={() => !disabled && onChange(opt.name)}
                    className={`flex items-center justify-between p-3.5 sm:p-4 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-primary-600 bg-primary-50/40 text-primary-950 font-bold shadow-xs ring-1 ring-primary-500'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/80 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                          isSelected
                            ? 'border-primary-600 bg-primary-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                      </div>
                      <span className="text-sm font-medium">{optLabel}</span>
                    </div>
                    {isSelected && (
                      <span className="text-xs font-bold text-primary-600 flex items-center gap-1">
                        <Check className="w-4 h-4" />
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* SELECT MULTIPLE (PREMIUM CHECKBOX CARDS with CASCADING FILTER) */}
        {question.type === 'select_multiple' && (
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {effectiveOptions.map((opt) => {
                const currentArr: string[] = Array.isArray(value) ? value : [];
                const isChecked = currentArr.includes(opt.name);
                const optLabel = displayLang === 'en' && opt.label.en ? opt.label.en : opt.label.vi;
                return (
                  <div
                    key={opt.id}
                    onClick={() => {
                      if (disabled) return;
                      const next = isChecked
                        ? currentArr.filter(x => x !== opt.name)
                        : [...currentArr, opt.name];
                      onChange(next);
                    }}
                    className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                      isChecked
                        ? 'border-primary-600 bg-primary-50/40 text-primary-950 font-bold shadow-xs ring-1 ring-primary-500'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/80 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                          isChecked
                            ? 'border-primary-600 bg-primary-600 text-white shadow-2xs'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                      <span className="text-sm font-medium">{optLabel}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            {Array.isArray(value) && value.length > 0 && (
              <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
                <span>Đã chọn: <strong className="text-primary-700">{value.length}</strong> mục</span>
                <button
                  type="button"
                  onClick={() => onChange([])}
                  className="text-slate-400 hover:text-rose-600 transition"
                >
                  Bỏ chọn tất cả
                </button>
              </div>
            )}
          </div>
        )}

        {/* GEOPOINT (GPS LOCATION CARD) */}
        {question.type === 'geopoint' && (() => {
          const activeLoc = (value && typeof value === 'object' && typeof value.latitude === 'number')
            ? value
            : (location && typeof location.latitude === 'number' ? location : null);
          const acc = activeLoc?.accuracy ?? 0;
          let qualityText = '● Xuất sắc';
          let qualityColor = 'text-emerald-700';
          let accColor = 'text-emerald-600';
          if (acc <= 5) {
            qualityText = '● Xuất sắc';
            qualityColor = 'text-emerald-700';
            accColor = 'text-emerald-600';
          } else if (acc <= 15) {
            qualityText = '● Tốt (Đạt chuẩn)';
            qualityColor = 'text-teal-700';
            accColor = 'text-teal-600';
          } else if (acc <= 50) {
            qualityText = '● Trung bình';
            qualityColor = 'text-amber-700';
            accColor = 'text-amber-600';
          } else {
            qualityText = '● Sai số lớn';
            qualityColor = 'text-rose-700';
            accColor = 'text-rose-600';
          }

          return (
            <div className="space-y-3">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/80 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-primary-100 text-primary-700 flex items-center justify-center">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-slate-900">Tọa độ Vị trí Thực địa (Geopoint)</h5>
                      <p className="text-[11px] text-slate-500">Độ chính xác yêu cầu dưới 15 mét</p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant={activeLoc ? 'outline' : 'primary'}
                    isLoading={isLocating}
                    onClick={onCaptureGps}
                    leftIcon={activeLoc ? <RefreshCw className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                  >
                    {activeLoc ? 'Làm mới GPS' : 'Lấy tọa độ GPS'}
                  </Button>
                </div>

                {activeLoc ? (
                  <div className="space-y-2 pt-2 border-t border-slate-200">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <span className="text-[10px] text-slate-400 font-mono block">VĨ ĐỘ (LAT)</span>
                        <strong className="text-slate-900 font-mono text-sm">{activeLoc.latitude.toFixed(6)}</strong>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <span className="text-[10px] text-slate-400 font-mono block">KINH ĐỘ (LNG)</span>
                        <strong className="text-slate-900 font-mono text-sm">{activeLoc.longitude.toFixed(6)}</strong>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <span className="text-[10px] text-slate-400 font-mono block">ĐỘ CHÍNH XÁC</span>
                        <strong className={`font-mono text-sm ${accColor}`}>
                          ±{acc}m
                        </strong>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <span className="text-[10px] text-slate-400 font-mono block">CHẤT LƯỢNG</span>
                        <span className={`inline-block font-bold text-[11px] ${qualityColor}`}>
                          {qualityText}
                        </span>
                      </div>
                    </div>

                    {acc > 15 && (
                      <div className="flex items-center gap-1.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>Cảnh báo: Sai số GPS hiện tại (±{acc}m) vượt mức khuyến nghị 15m. Vui lòng di chuyển ra vị trí thông thoáng và bấm <strong>"Làm mới GPS"</strong> để có tọa độ chuẩn hơn.</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-1.5 text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Đã ghi nhận tọa độ GPS: {activeLoc.latitude.toFixed(5)}, {activeLoc.longitude.toFixed(5)}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowGpsMap(!showGpsMap)}
                        className="text-primary-700 hover:text-primary-900 font-semibold text-[11px] underline"
                      >
                        {showGpsMap ? 'Ẩn bản đồ' : 'Xem trên bản đồ'}
                      </button>
                    </div>

                    {showGpsMap && (
                      <GpsMapPreview
                        latitude={activeLoc.latitude}
                        longitude={activeLoc.longitude}
                        accuracy={activeLoc.accuracy}
                      />
                    )}
                  </div>
                ) : (
                  <div className="text-center py-4 text-xs text-slate-500 bg-white rounded-lg border border-dashed border-slate-300">
                    Chưa có tọa độ GPS. Hãy bấm nút <strong>"Lấy tọa độ GPS"</strong> để kích hoạt định vị.
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* IMAGE UPLOAD */}
        {question.type === 'image' && (
          <div className="space-y-3">
            {imagePreview || value ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-primary-600" />
                    <span className="text-xs font-semibold text-slate-800 truncate max-w-xs">
                      {imageMeta?.name || (typeof value === 'object' ? value.name : value)}
                    </span>
                    <span className="text-[10px] text-slate-500 bg-white px-1.5 py-0.5 rounded border">
                      {imageMeta?.size || '1.8 MB'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearImage}
                    className="text-rose-600 hover:text-rose-800 text-xs font-semibold flex items-center gap-1 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Xóa ảnh
                  </button>
                </div>

                {imagePreview ? (
                  <div className="relative rounded-lg overflow-hidden border border-slate-300 max-h-60 bg-black flex items-center justify-center">
                    <img src={imagePreview} alt="Xem trước ảnh chụp" className="object-contain max-h-60 w-full" />
                  </div>
                ) : (
                  <div className="p-3 bg-white rounded-lg border text-xs text-emerald-700 flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>Ảnh đã sẵn sàng đính kèm phiếu</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="border-2 border-dashed border-slate-300 hover:border-primary-400 rounded-2xl p-6 text-center space-y-3 bg-slate-50/50 transition">
                <div className="w-12 h-12 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center mx-auto shadow-xs">
                  <Camera className="w-6 h-6" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-slate-900">Chụp ảnh hiện trường hoặc Tải tệp lên</h5>
                  <p className="text-[11px] text-slate-500 mt-0.5">Hỗ trợ JPG, PNG định dạng tối đa 15MB</p>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleImageFile(e.target.files[0])}
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleImageFile(e.target.files[0])}
                />

                <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold transition shadow-sm"
                  >
                    <Camera className="w-3.5 h-3.5" /> Chụp từ Camera
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold transition"
                  >
                    <ImageIcon className="w-3.5 h-3.5" /> Chọn từ Thư viện
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VIDEO UPLOAD */}
        {question.type === 'video' && (
          <div className="space-y-3">
            {videoMeta || value ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Video className="w-4 h-4 text-primary-600" />
                    <span className="text-xs font-semibold text-slate-800 truncate max-w-xs">
                      {videoMeta?.name || (typeof value === 'object' ? value.name : value)}
                    </span>
                    <span className="text-[10px] text-slate-500 bg-white px-1.5 py-0.5 rounded border">
                      {videoMeta?.size || '8.5 MB'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearVideo}
                    className="text-rose-600 hover:text-rose-800 text-xs font-semibold flex items-center gap-1 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Xóa video
                  </button>
                </div>
                <div className="p-3 bg-white rounded-lg border text-xs text-emerald-700 flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Video hiện trường đã sẵn sàng đính kèm</span>
                </div>
              </div>
            ) : (
              <div className="border-2 border-dashed border-slate-300 hover:border-primary-400 rounded-2xl p-6 text-center space-y-3 bg-slate-50/50 transition">
                <div className="w-12 h-12 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center mx-auto shadow-xs">
                  <Video className="w-6 h-6" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-slate-900">Quay hoặc Tải lên Video Hiện trường</h5>
                  <p className="text-[11px] text-slate-500 mt-0.5">Hỗ trợ MP4, WebM dung lượng tối đa 50MB</p>
                </div>

                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleVideoFile(e.target.files[0])}
                />

                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold transition shadow-sm"
                  >
                    <Video className="w-3.5 h-3.5" /> Chọn hoặc Quay Video
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* AUDIO */}
        {question.type === 'audio' && (
          <div className="space-y-3">
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => e.target.files?.[0] && handleAudioFile(e.target.files[0])}
              className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:font-semibold file:text-indigo-700"
            />
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/80 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isRecording ? 'bg-rose-100 text-rose-600 animate-pulse' : 'bg-indigo-100 text-indigo-600'}`}>
                    <Mic className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900">Ghi âm Phỏng vấn</h5>
                    <p className="text-[11px] text-slate-500">
                      {isRecording ? `Đang ghi âm: 00:${String(recordSeconds).padStart(2, '0')}` : value ? 'Đã có bản ghi âm' : 'Bấm ghi âm trực tiếp'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleToggleRecord}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 shadow-xs ${
                      isRecording
                        ? 'bg-rose-600 hover:bg-rose-700 text-white'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                    }`}
                  >
                    {isRecording ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    <span>{isRecording ? 'Dừng ghi' : 'Bắt đầu ghi'}</span>
                  </button>
                </div>
              </div>

              {value && (
                <div className="p-3 bg-white rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsPlayingAudio(!isPlayingAudio)}
                      className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
                    >
                      {isPlayingAudio ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                    </button>
                    <div>
                      <span className="font-semibold text-slate-800 block">{value.name || 'phong_van_thuc_dia.mp3'}</span>
                      <span className="text-[10px] text-slate-400">Thời lượng: {value.duration || 15}s</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearAudio}
                    className="text-slate-400 hover:text-rose-600 p-1"
                    title="Xóa bản ghi âm"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ACKNOWLEDGE */}
        {question.type === 'acknowledge' && (
          <div
            onClick={() => !disabled && onChange(value === 'true' || value === true ? '' : 'true')}
            className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center gap-3.5 ${
              value === 'true' || value === true
                ? 'border-emerald-600 bg-emerald-50/50 text-emerald-950 font-bold shadow-xs'
                : 'border-slate-200 hover:bg-slate-50 text-slate-800'
            }`}
          >
            <div
              className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all ${
                value === 'true' || value === true
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-300 bg-white'
              }`}
            >
              {(value === 'true' || value === true) && <Check className="w-4 h-4 stroke-[3]" />}
            </div>
            <div className="text-xs sm:text-sm">
              <span className="font-bold">Tôi xác nhận đồng thuận:</span> {hint || 'Chủ hộ/Người đại diện hoàn toàn hiểu rõ mục đích khảo sát và tự nguyện cung cấp các thông tin trên.'}
            </div>
          </div>
        )}

        {/* CALCULATE */}
        {question.type === 'calculate' && (
          <div className="p-3.5 bg-indigo-50/60 rounded-xl border border-indigo-200 text-xs text-indigo-900 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-indigo-600" />
              <span>Giá trị tự động tính toán: <strong className="font-mono text-sm text-indigo-950">{value !== undefined && value !== '' ? String(value) : 'Đang tính toán...'}</strong></span>
            </div>
            <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-indigo-200 text-indigo-700">
              {question.calculation || 'auto-calc'}
            </span>
          </div>
        )}

        {/* BARCODE */}
        {question.type === 'barcode' && (
          <div className="flex items-center gap-2">
            <input
              type="text"
              disabled={disabled}
              value={value || ''}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Nhập hoặc quét mã vạch CCCD / BHYT..."
              className="w-full text-sm font-mono border border-slate-300 rounded-xl px-3.5 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30"
            />
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange('079' + Math.floor(100000000 + Math.random() * 900000000))}
              className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 whitespace-nowrap shadow-2xs"
            >
              Mô phỏng quét
            </button>
          </div>
        )}
      </div>

      {/* Validation Error Banner */}
      {hasError && (
        <div className="mt-3 flex items-center gap-1.5 text-xs text-rose-600 font-bold bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200 animate-shake">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
