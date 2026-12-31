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
      <svg
        viewBox="0 0 48 48"
        className="w-11 h-11 mx-auto text-[#0284C7] dark:text-[#38BDF8] opacity-85"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M24 5L40.5 14.5V33.5L24 43L7.5 33.5V14.5L24 5Z"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M24 14L32.5 19V29L24 34L15.5 29V19L24 14Z"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeDasharray="2.5 2.5"
          strokeLinejoin="round"
          opacity="0.6"
        />
        <path d="M24 5V14M40.5 33.5L32.5 29M7.5 33.5L15.5 29" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" opacity="0.5" />
        <circle cx="24" cy="24" r="2.25" className="fill-[#047857] dark:fill-[#34D399]" />
      </svg>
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
            className={`min-h-[38px] px-4 rounded-lg text-xs font-bold transition-transform active:scale-[0.98] ${studio.primaryBtnClass}`}
          >
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}
