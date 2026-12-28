/**
 * مساحة فريق الاتحاد · أدوات اللجان التخصصية
 * أبرز الصادرات: StudioEmptyState
 */
import type { StudioId } from '../../types/itsu';
import { getStudioEmptyStateHint } from '../../utils/committees/studioCollaboration';
import { STUDIO_MAP } from '../../utils/committees/studioCore';

interface StudioEmptyStateProps {
  studioId: StudioId;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function StudioEmptyState({
  studioId,
  title,
  description,
  actionLabel,
  onAction,
}: StudioEmptyStateProps) {
  const studio = STUDIO_MAP[studioId];

  return (
    <div
      className={`rounded-xl border border-dashed ${studio.borderAccentClass} ${studio.surfaceTintClass} p-8 text-center space-y-2.5`}
    >
      <div className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
        {title}
      </div>
      <p className="text-xs text-[#475569] dark:text-[#CBD5E1] max-w-md mx-auto leading-relaxed">
        {description || getStudioEmptyStateHint(studioId)}
      </p>
      {actionLabel && onAction && (
        <div className="pt-1">
          <button
            type="button"
            onClick={onAction}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-bold ${studio.primaryBtnClass}`}
          >
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}
