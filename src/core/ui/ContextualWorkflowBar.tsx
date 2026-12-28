/**
 * الأساس المشترك · عناصر الواجهة المشتركة
 * أبرز الصادرات: WorkflowNextStep، ContextualWorkflowBar
 */
import { ArrowLeft, Compass, type LucideIcon } from 'lucide-react';

export interface WorkflowNextStep {
  id: string;
  label: string;
  hint?: string;
  Icon?: LucideIcon;
  onClick: () => void;
  primary?: boolean;
}

interface ContextualWorkflowBarProps {
  stageLabel: string;
  summary: string;
  steps: WorkflowNextStep[];
  className?: string;
}

export function ContextualWorkflowBar({
  stageLabel,
  summary,
  steps,
  className = '',
}: ContextualWorkflowBarProps) {
  if (steps.length === 0) return null;

  return (
    <section
      aria-label={`الخطوة التالية: ${stageLabel}`}
      className={`itsu-glass-card border rounded-2xl p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 print:hidden ${className}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <span className="w-8 h-8 rounded-lg bg-[#E0F2FE] dark:bg-[#0C2A44] text-[#0369A1] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
          <Compass className="w-4 h-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <div className="text-[11px] font-bold itsu-accent-text">
            الخطوة التالية · {stageLabel}
          </div>
          <p className="text-xs itsu-neutral-text leading-relaxed">{summary}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {steps.map((step) => {
          const StepIcon = step.Icon;
          return (
            <button
              key={step.id}
              type="button"
              onClick={step.onClick}
              title={step.hint}
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                step.primary
                  ? 'itsu-btn-theme shadow-sm'
                  : 'border border-[#CBD5E1] dark:border-[#244062] bg-white/85 dark:bg-[#0E1C2F] text-[#0F172A] dark:text-[#E2E8F0] hover:border-[#0284C7] hover:text-[#0369A1] dark:hover:text-[#38BDF8]'
              }`}
            >
              {StepIcon && <StepIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
              <span>{step.label}</span>
              <ArrowLeft className="w-3.5 h-3.5 shrink-0 opacity-80" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </section>
  );
}
