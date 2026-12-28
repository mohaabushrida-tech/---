/**
 * مساحة فريق الاتحاد · المهام والأنشطة المرتبطة
 * أبرز الصادرات: ActivityLifecycleStrip
 */
import { Check } from 'lucide-react';
import type { ActivityLifecycleStage } from '../../utils/activities/activityPlaybook';

interface ActivityLifecycleStripProps {
  stages: ActivityLifecycleStage[];
}

export function ActivityLifecycleStrip({ stages }: ActivityLifecycleStripProps) {
  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2"
      aria-label="مراحل تنفيذ النشاط"
    >
      {stages.map((stage) => {
        const isDone = stage.status === 'completed';
        const isActive = stage.status === 'active';
        return (
          <div
            key={stage.number}
            className={`rounded-lg border px-2.5 py-2 text-right transition-colors ${
              isDone
                ? 'border-[#A7F3D0] dark:border-[#165948] bg-[#ECFDF5] dark:bg-[#0A2922]'
                : isActive
                  ? 'border-[#BAE6FD] dark:border-[#1E466C] bg-[#F0F9FF] dark:bg-[#0B2238]'
                  : 'border-[#E2E8F0] dark:border-[#1E3A5F] bg-white dark:bg-[#0B192C]'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span
                className={`text-[11px] font-bold truncate ${
                  isDone
                    ? 'text-[#047857] dark:text-[#6EE7B7]'
                    : isActive
                      ? 'text-[#0369A1] dark:text-[#38BDF8]'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                {stage.number}. {stage.label}
              </span>
              {isDone && (
                <Check
                  className="w-3.5 h-3.5 text-[#047857] dark:text-[#6EE7B7] shrink-0"
                  aria-hidden="true"
                />
              )}
            </div>
            <div className="mt-0.5 text-[10px] text-[#475569] dark:text-[#94A3B8] truncate">
              {stage.detail}
            </div>
          </div>
        );
      })}
    </div>
  );
}
