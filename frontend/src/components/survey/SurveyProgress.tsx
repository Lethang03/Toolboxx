import React from 'react';
import { Check } from 'lucide-react';
import { SurveySection } from './surveyUtils';

interface SurveyProgressProps {
  sections: SurveySection[];
  currentStepIndex: number;
  progressPercent: number;
  onSelectStep: (stepIndex: number) => void;
  maxVisitedStep: number;
}

export const SurveyProgress: React.FC<SurveyProgressProps> = ({
  sections,
  currentStepIndex,
  progressPercent,
  onSelectStep,
  maxVisitedStep,
}) => {
  const currentSection = sections[currentStepIndex] || sections[0];

  return (
    <div className="bg-white border-b border-slate-200/80 px-4 py-3 shadow-2xs">
      <div className="max-w-4xl mx-auto space-y-2.5">
        {/* Step Title & Progress Bar Info */}
        <div className="flex items-center justify-between gap-3 text-xs">
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-primary-600 uppercase tracking-wider">
              Bước {currentStepIndex + 1} / {sections.length}
            </span>
            <h2 className="text-sm font-bold text-slate-900 truncate">
              {currentSection.title}
            </h2>
            {currentSection.description && (
              <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                {currentSection.description}
              </p>
            )}
          </div>

          <div className="text-right flex-shrink-0">
            <span className="text-xs font-bold text-slate-900 font-mono">
              {progressPercent}%
            </span>
            <span className="text-[10px] text-slate-500 block">Hoàn thành</span>
          </div>
        </div>

        {/* Progress Bar Line */}
        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200/60 shadow-inner">
          <div
            className="bg-gradient-to-r from-primary-600 via-indigo-600 to-emerald-500 h-full rounded-full transition-all duration-300 ease-out"
            style={{ width: `${Math.max(4, Math.min(100, progressPercent))}%` }}
          />
        </div>

        {/* Interactive Step Pills (Desktop & Tablet) */}
        <div className="hidden md:flex items-center gap-1.5 pt-1 overflow-x-auto no-scrollbar">
          {sections.map((sec, idx) => {
            const isCurrent = idx === currentStepIndex;
            const isCompleted = idx < currentStepIndex;
            const isClickable = idx <= maxVisitedStep;

            return (
              <button
                key={sec.id}
                type="button"
                disabled={!isClickable}
                onClick={() => onSelectStep(idx)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all flex-shrink-0 ${
                  isCurrent
                    ? 'bg-primary-50 text-primary-900 border border-primary-300 shadow-2xs font-bold'
                    : isCompleted
                    ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100/70 border border-emerald-200'
                    : isClickable
                    ? 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
                    : 'opacity-40 text-slate-400 bg-slate-50 border border-transparent cursor-not-allowed'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold ${
                    isCurrent
                      ? 'bg-primary-600 text-white'
                      : isCompleted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isCompleted ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : idx + 1}
                </span>
                <span className="truncate max-w-[120px]">{sec.title.replace(/^Phần \d+:\s*/, '')}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

