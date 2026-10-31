import React from 'react';
import { ArrowLeft, ArrowRight, Save, CheckCircle, Send, Check } from 'lucide-react';
import { Button } from '../ui';

interface SurveyNavigationProps {
  currentStepIndex: number;
  totalSteps: number;
  isReviewing: boolean;
  isSubmitting: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onSaveDraft: () => void;
  onSubmit: () => void;
  onOpenReview: () => void;
  viewMode: 'step_by_step' | 'full_form';
}

export const SurveyNavigation: React.FC<SurveyNavigationProps> = ({
  currentStepIndex,
  totalSteps,
  isReviewing,
  isSubmitting,
  onPrevious,
  onNext,
  onSaveDraft,
  onSubmit,
  onOpenReview,
  viewMode,
}) => {
  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === totalSteps - 1;

  return (
    <div className="sticky bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 p-3 sm:p-4 shadow-lg">
      <div className="max-w-4xl mx-auto flex items-center justify-between gap-2 sm:gap-3">
        {/* Left Side: Back / Previous button */}
        <div>
          {isReviewing ? (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={onPrevious}
              leftIcon={<ArrowLeft className="w-4 h-4" />}
            >
              Quay lại sửa
            </Button>
          ) : viewMode === 'step_by_step' && !isFirstStep ? (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={onPrevious}
              leftIcon={<ArrowLeft className="w-4 h-4" />}
            >
              <span className="hidden sm:inline">Quay lại</span>
              <span className="sm:hidden">Trước</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={onSaveDraft}
              leftIcon={<Save className="w-4 h-4 text-slate-500" />}
              className="text-slate-600"
            >
              <span className="hidden sm:inline">Lưu nháp</span>
            </Button>
          )}
        </div>

        {/* Center: Save draft button on mobile */}
        {!isReviewing && viewMode === 'step_by_step' && !isFirstStep && (
          <button
            type="button"
            onClick={onSaveDraft}
            className="sm:hidden flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-1.5 rounded-lg active:bg-slate-200"
          >
            <Save className="w-3.5 h-3.5 text-slate-500" />
            <span>Lưu nháp</span>
          </button>
        )}

        {/* Right Side: Next / Review / Submit Button */}
        <div>
          {isReviewing ? (
            <Button
              type="button"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              onClick={onSubmit}
              leftIcon={<Send className="w-4 h-4" />}
              className="bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20 px-6"
            >
              Xác nhận & Gửi Phiếu
            </Button>
          ) : viewMode === 'step_by_step' ? (
            isLastStep ? (
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={onOpenReview}
                rightIcon={<CheckCircle className="w-4 h-4" />}
                className="bg-indigo-600 hover:bg-indigo-700"
              >
                Rà soát thông tin
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={onNext}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                <span>Tiếp tục</span>
              </Button>
            )
          ) : (
            // Full Form Mode
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={onOpenReview}
              rightIcon={<CheckCircle className="w-4 h-4" />}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              Rà soát & Gửi phiếu
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

