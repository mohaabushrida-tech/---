import { ArrowLeft, CheckSquare, Search, Users } from 'lucide-react';
import type { NavSection, StudioId, UserRole } from '../../types/itsu';
import { canAccessStudio, STUDIO_MAP } from '../../utils/studioCore';
import { CommitteeEmblem } from '../CommitteeEmblem';

interface MemberDailyStripProps {
  userName?: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  hasMediaPermission?: boolean;
  pendingTasksCount?: number;
  onNavigate: (section: NavSection) => void;
  onOpenQuickJump?: () => void;
}

export function MemberDailyStrip({
  userName,
  userRole,
  userCommitteeId,
  hasMediaPermission = false,
  pendingTasksCount = 0,
  onNavigate,
  onOpenQuickJump,
}: MemberDailyStripProps) {
  const normalized = (userCommitteeId ?? '').trim().toLowerCase() as StudioId;
  const assignedStudio =
    STUDIO_MAP[normalized] &&
    canAccessStudio({
      studioId: normalized,
      role: userRole,
      userCommitteeId,
      hasMediaPermission,
    })
      ? STUDIO_MAP[normalized]
      : userRole === 'super_admin' || userRole === 'executive'
        ? STUDIO_MAP.presidency
        : null;

  return (
    <section
      aria-label="ملخص اليوم السريع"
      data-studio-theme={assignedStudio?.id}
      className="rounded-xl border border-[#CBD5E1] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] px-4 py-3.5 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5"
    >
      <div className="flex items-center gap-3 min-w-0">
        {assignedStudio && (
          <CommitteeEmblem
            committeeId={assignedStudio.id}
            committeeName={assignedStudio.label}
            size={38}
          />
        )}
        <div className="min-w-0 space-y-0.5">
          <div className="text-xs sm:text-sm font-extrabold text-[#0F172A] dark:text-[#F1F5F9] truncate">
            أهلاً {userName?.trim() || 'بعودتك'}
          </div>
          <div className="text-[11px] sm:text-xs text-[#475569] dark:text-[#94A3B8] flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            {assignedStudio && (
              <span className={`font-semibold ${assignedStudio.textAccentClass}`}>
                {assignedStudio.label}
              </span>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {pendingTasksCount > 0
                ? `${pendingTasksCount} مهام بحاجة لإجراء`
                : 'لا توجد مهام متأخرة عليك'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {assignedStudio && (
          <button
            type="button"
            onClick={() => onNavigate(assignedStudio.section)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-bold itsu-studio-btn-active whitespace-nowrap transition-colors"
          >
            <span>فتح الاستوديو</span>
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={() => onNavigate('committee_hub')}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] whitespace-nowrap"
        >
          <Users className="w-3.5 h-3.5" aria-hidden="true" />
          <span>فريق لجنتي</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('tasks')}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] whitespace-nowrap"
        >
          <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
          <span>المهام</span>
          {pendingTasksCount > 0 && (
            <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-[#0284C7] text-white text-[10px] leading-none">
              {pendingTasksCount}
            </span>
          )}
        </button>
        {onOpenQuickJump && (
          <button
            type="button"
            onClick={onOpenQuickJump}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1728] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white whitespace-nowrap"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span>بحث سريع</span>
          </button>
        )}
      </div>
    </section>
  );
}
