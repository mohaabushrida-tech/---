/**
 * مساحة فريق الاتحاد · أدوات اللجان التخصصية
 * أبرز الصادرات: StudioToolbarTab، StudioToolbar
 */
import type { ComponentType, ReactNode } from 'react';
import type { StudioId } from '../../types/itsu';
import { STUDIO_MAP } from '../../utils/committees/studioCore';

export interface StudioToolbarTab<T extends string> {
  id: T;
  label: string;
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

interface StudioToolbarProps<T extends string> {
  studioId: StudioId;
  ariaLabel: string;
  tabs: StudioToolbarTab<T>[];
  activeTab: T;
  onSelectTab: (tab: T) => void;
  rightSlot?: ReactNode;
}

export function StudioToolbar<T extends string>({
  studioId,
  ariaLabel,
  tabs,
  activeTab,
  onSelectTab,
  rightSlot,
}: StudioToolbarProps<T>) {
  const studio = STUDIO_MAP[studioId];

  if (tabs.length === 0 && !rightSlot) return null;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 pb-3 border-b ${studio.borderAccentClass}`}
    >
      {tabs.length > 0 && (
        <nav
          aria-label={ariaLabel}
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5 min-w-0"
        >
          {tabs.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  isActive ? studio.primaryBtnClass : studio.softBtnClass
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}
      {rightSlot && <div className="flex flex-wrap items-center gap-2 shrink-0">{rightSlot}</div>}
    </div>
  );
}
