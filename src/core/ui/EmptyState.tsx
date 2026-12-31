/**
 * الأساس المشترك · عناصر الواجهة المشتركة
 * أبرز الصادرات: EmptyState
 */
import type { LucideIcon } from 'lucide-react';
import {
  EmptyStateIllustration,
  type EmptyIllustrationVariant,
} from './ExplanatoryVisuals';

interface EmptyStateProps {
  icon: LucideIcon;
  illustration?: EmptyIllustrationVariant;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  compact?: boolean;
}

export function EmptyState({
  icon: Icon,
  illustration = 'default',
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={`relative overflow-hidden bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl text-center ${
        compact ? 'p-6 sm:p-8' : 'p-8 sm:p-11'
      }`}
    >
      <div
        className="pointer-events-none absolute top-0 left-0 w-40 h-40 itsu-hex-grid-sky opacity-60"
        aria-hidden="true"
      />
      <div className="relative max-w-md mx-auto space-y-3">
        <div className="relative inline-flex items-center justify-center">
          <EmptyStateIllustration variant={illustration} />
          <div
            className="w-8 h-8 rounded-lg bg-white dark:bg-[#0C263B] border border-[#BAE6FD] dark:border-[#1E496D] text-[#0284C7] dark:text-[#38BDF8] flex items-center justify-center shadow-xs -mr-4 -mb-14"
            aria-hidden="true"
          >
            <Icon className="w-4 h-4" />
          </div>
        </div>
        <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">{title}</h3>
        <p className="text-[13px] sm:text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">{description}</p>
        {(actionLabel || secondaryActionLabel) && (
          <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-2.5">
            {actionLabel && onAction && (
              <button
                type="button"
                onClick={onAction}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0284C7] text-white text-[13px] font-semibold hover:bg-[#0369A1] active:scale-[0.98] transition-[background-color,transform] whitespace-nowrap"
              >
                {actionLabel}
              </button>
            )}
            {secondaryActionLabel && onSecondaryAction && (
              <button
                type="button"
                onClick={onSecondaryAction}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#E2E8F0] text-[13px] font-semibold hover:border-[#0F172A] dark:hover:border-[#38BDF8] active:scale-[0.98] transition-[border-color,transform] whitespace-nowrap"
              >
                {secondaryActionLabel}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
