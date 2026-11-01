import React from 'react';
import { Wifi, WifiOff, CloudCheck, Layers, FileText, RotateCcw, Save, CloudUpload, HardDriveDownload, Check } from 'lucide-react';
import { Button } from '../ui';

interface SurveyHeaderProps {
  formTitle: string;
  projectTitle: string;
  version: string;
  isOnline: boolean;
  lastSavedTime: string | null;
  isSaving: boolean;
  viewMode: 'step_by_step' | 'full_form';
  onToggleViewMode: () => void;
  onSaveDraft: () => void;
  onResetDraft: () => void;
  displayLang: 'vi' | 'en';
  onToggleLang: () => void;
  onToggleOfflineMode?: () => void;
  offlineQueueCount?: number;
  onOpenOfflineQueue?: () => void;
  isAvailableOffline?: boolean;
  onMakeAvailableOffline?: () => void;
}

export const SurveyHeader: React.FC<SurveyHeaderProps> = ({
  formTitle,
  projectTitle,
  version,
  isOnline,
  lastSavedTime,
  isSaving,
  viewMode,
  onToggleViewMode,
  onSaveDraft,
  onResetDraft,
  displayLang,
  onToggleLang,
  onToggleOfflineMode,
  offlineQueueCount = 0,
  onOpenOfflineQueue,
  isAvailableOffline = false,
  onMakeAvailableOffline,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="max-w-4xl mx-auto px-4 py-2.5 sm:py-3">
        <div className="flex items-center justify-between gap-3">
          {/* Brand & Form Title */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary-600 to-indigo-700 text-white font-bold flex items-center justify-center text-xs shadow-sm shadow-primary-500/20 flex-shrink-0">
              M
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-xs sm:text-sm font-bold text-slate-900 leading-tight truncate max-w-[200px] sm:max-w-md">
                  {formTitle}
                </h1>
                <span className="text-[10px] font-mono px-1.5 py-0.2 bg-slate-100 text-slate-600 rounded font-semibold border border-slate-200">
                  {version}
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-500 truncate max-w-[220px] sm:max-w-md">
                {projectTitle}
              </p>
            </div>
          </div>

          {/* Controls: Online, Save Status, View Mode, Language */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            {/* Auto-save status */}
            <div className="hidden sm:flex items-center gap-1 text-[11px] text-slate-600 bg-slate-50 px-2.5 py-1 rounded-full border border-slate-200">
              <CloudCheck className={`w-3.5 h-3.5 ${isSaving ? 'text-amber-500 animate-spin' : 'text-emerald-600'}`} />
              <span>
                {isSaving 
                  ? 'Đang lưu...' 
                  : lastSavedTime 
                    ? `Đã lưu ${lastSavedTime}` 
                    : 'Bản nháp tự động'}
              </span>
            </div>

            {/* Offline Queue Badge Button */}
            {offlineQueueCount > 0 && (
              <button
                id="btn-open-offline-queue"
                type="button"
                onClick={onOpenOfflineQueue}
                className="flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-100 hover:bg-amber-200 px-2.5 py-0.5 rounded-full border border-amber-300 transition animate-pulse"
                title="Xem hàng đợi ngoại tuyến"
              >
                <CloudUpload className="w-3.5 h-3.5 text-amber-700 flex-shrink-0" />
                <span>{offlineQueueCount} chờ nộp</span>
              </button>
            )}

            {/* Available Offline Download / Status Button */}
            {onMakeAvailableOffline && (
              <button
                id="btn-available-offline"
                type="button"
                onClick={onMakeAvailableOffline}
                className={`flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border transition ${
                  isAvailableOffline
                    ? 'text-teal-700 bg-teal-50 border-teal-200'
                    : 'text-slate-600 bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`}
                title={isAvailableOffline ? 'Biểu mẫu đã được lưu trữ sẵn sàng ngoại tuyến' : 'Tải xuống biểu mẫu để điền khi không có mạng'}
              >
                {isAvailableOffline ? (
                  <>
                    <Check className="w-3 h-3 text-teal-600 flex-shrink-0" />
                    <span className="hidden sm:inline">Sẵn sàng Offline</span>
                  </>
                ) : (
                  <>
                    <HardDriveDownload className="w-3 h-3 text-slate-500 flex-shrink-0" />
                    <span className="hidden sm:inline">Tải Offline</span>
                  </>
                )}
              </button>
            )}

            {/* Online / Offline Status Toggle Button */}
            <button
              id="btn-toggle-offline-mode"
              type="button"
              onClick={onToggleOfflineMode}
              className={`flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border transition cursor-pointer ${
                isOnline
                  ? 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                  : 'text-amber-700 bg-amber-50 border-amber-200 hover:bg-amber-100'
              }`}
              title={isOnline ? 'Nhấp để chuyển sang chế độ Ngoại tuyến (Offline)' : 'Nhấp để kết nối lại Trực tuyến (Online)'}
            >
              {isOnline ? (
                <>
                  <Wifi className="w-3 h-3 text-emerald-600 flex-shrink-0" />
                  <span className="hidden md:inline">Trực tuyến</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3 text-amber-600 flex-shrink-0" />
                  <span className="hidden md:inline">Ngoại tuyến</span>
                </>
              )}
            </button>

            {/* View Mode Toggle Button */}
            <button
              type="button"
              onClick={onToggleViewMode}
              className="flex items-center gap-1 text-[11px] font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg transition"
              title={viewMode === 'step_by_step' ? 'Chuyển sang xem toàn bộ câu hỏi trên 1 trang' : 'Chuyển sang chế độ từng bước'}
            >
              {viewMode === 'step_by_step' ? (
                <>
                  <FileText className="w-3.5 h-3.5 text-primary-600" />
                  <span className="hidden sm:inline">Toàn bộ</span>
                </>
              ) : (
                <>
                  <Layers className="w-3.5 h-3.5 text-indigo-600" />
                  <span className="hidden sm:inline">Từng bước</span>
                </>
              )}
            </button>

            {/* Quick Manual Save */}
            <button
              type="button"
              onClick={onSaveDraft}
              className="p-1 sm:px-2 sm:py-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition text-[11px] flex items-center gap-1"
              title="Lưu bản nháp ngay lập tức"
            >
              <Save className="w-3.5 h-3.5 text-slate-600" />
              <span className="hidden lg:inline">Lưu nháp</span>
            </button>

            {/* Language Switcher */}
            <button
              type="button"
              onClick={onToggleLang}
              className="px-2 py-0.5 text-[11px] font-mono font-bold text-slate-700 hover:text-primary-600 bg-white border border-slate-300 rounded-md shadow-2xs hover:border-primary-400 transition"
              title="Chuyển đổi ngôn ngữ hiển thị (VI / EN)"
            >
              {displayLang.toUpperCase()}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

