/**
 * بوابة الطلبة العامة · العضوية والبطاقة الرقمية
 * أبرز الصادرات: MembershipJourneyTimeline
 */
import { AlertCircle, CheckCircle2, Clock3 } from 'lucide-react';
import type { JourneyTimelineStep } from '../../utils/management/membershipJourney';

interface MembershipJourneyTimelineProps {
  steps: JourneyTimelineStep[];
  ariaLabel: string;
  compact?: boolean;
}

export function MembershipJourneyTimeline({
  steps,
  ariaLabel,
  compact = false,
}: MembershipJourneyTimelineProps) {
  const colsClass =
    steps.length === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

  if (compact) {
    return (
      <ol
        aria-label={ariaLabel}
        className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]"
      >
        {steps.map((step, idx) => {
          const colorClass =
            step.state === 'done'
              ? 'text-[#047857] dark:text-[#34D399] font-semibold'
              : step.state === 'current'
                ? 'text-[#0369A1] dark:text-[#38BDF8] font-bold'
                : step.state === 'attention'
                  ? 'text-[#B91C1C] dark:text-[#FCA5A5] font-bold'
                  : 'text-[#64748B] dark:text-[#94A3B8]';
          return (
            <li key={step.id} className="inline-flex items-center gap-1.5">
              <span className={colorClass}>
                {step.state === 'done'
                  ? `✓ ${step.title}`
                  : step.state === 'attention'
                    ? `! ${step.title}`
                    : `${step.stepNumber}. ${step.title}`}
              </span>
              {idx < steps.length - 1 && (
                <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#334155]">
                  ←
                </span>
              )}
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <ol aria-label={ariaLabel} className={`grid ${colsClass} gap-2.5 text-xs`}>
      {steps.map((step) => {
        const containerClass =
          step.state === 'done'
            ? 'bg-[#ECFDF5] dark:bg-[#0B2922] border-[#A7F3D0] dark:border-[#155E4B] text-[#047857] dark:text-[#6EE7B7]'
            : step.state === 'current'
              ? 'bg-[#F0F9FF] dark:bg-[#0C263B] border-[#BAE6FD] dark:border-[#1E496D] text-[#0369A1] dark:text-[#7DD3FC]'
              : step.state === 'attention'
                ? 'bg-[#FEF2F2] dark:bg-[#3A161D] border-[#FECACA] dark:border-[#7F1D1D] text-[#B91C1C] dark:text-[#FCA5A5]'
                : 'bg-[#F8FAFC] dark:bg-[#102238] border-[#E2E8F0] dark:border-[#203959] text-[#475569] dark:text-[#CBD5E1]';

        return (
          <li
            key={step.id}
            aria-current={step.state === 'current' ? 'step' : undefined}
            className={`p-3 rounded-lg border space-y-1 ${containerClass}`}
          >
            <div className="flex items-center gap-1.5 font-bold">
              {step.state === 'done' ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : step.state === 'attention' ? (
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : step.state === 'current' ? (
                <Clock3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <span
                  aria-hidden="true"
                  className="font-mono-tabular text-[11px] opacity-80"
                >
                  {step.stepNumber}.
                </span>
              )}
              <span>{step.title}</span>
            </div>
            <p className="text-[11px] leading-relaxed opacity-90">{step.description}</p>
          </li>
        );
      })}
    </ol>
  );
}
