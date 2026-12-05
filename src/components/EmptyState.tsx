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
      className={`relative overflow-hidden bg-white border border-[#E2E8F0] rounded-xl text-center ${
        compact ? 'p-6 sm:p-8' : 'p-8 sm:p-11'
      }`}
    >
      <div
        className="pointer-events-none absolute top-0 left-0 w-24 h-24 itsu-dot-grid-dark opacity-50"
        aria-hidden="true"
      />
      <div className="relative max-w-md mx-auto space-y-3">
        <div className="relative inline-flex items-center justify-center">
          <EmptyStateIllustration variant={illustration} />
          <div
            className="w-8 h-8 rounded-lg bg-white border border-[#BAE6FD] text-[#0284C7] flex items-center justify-center shadow-xs -mr-4 -mb-14"
            aria-hidden="true"
          >
            <Icon className="w-4 h-4" />
          </div>
        </div>
        <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A]">{title}</h3>
        <p className="text-[13px] sm:text-sm text-[#475569] leading-relaxed">{description}</p>
        {(actionLabel || secondaryActionLabel) && (
          <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-2.5">
            {actionLabel && onAction && (
              <button
                type="button"
                onClick={onAction}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0284C7] text-white text-[13px] font-semibold hover:bg-[#0369A1] transition-colors whitespace-nowrap"
              >
                {actionLabel}
              </button>
            )}
            {secondaryActionLabel && onSecondaryAction && (
              <button
                type="button"
                onClick={onSecondaryAction}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] text-[13px] font-semibold hover:border-[#0F172A] transition-colors whitespace-nowrap"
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
