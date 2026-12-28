/**
 * بوابة الطلبة العامة · الصفحة الرئيسية والترحيب
 * أبرز الصادرات: MemberDailyActionSummary، MemberDailyStrip
 */
import { ArrowLeft, CheckCircle2, CheckSquare, Compass, Search, Users } from 'lucide-react';
import type { NavSection, StudioId, UserRole } from '../../types/itsu';
import { canAccessStudio, STUDIO_MAP } from '../../utils/committees/studioCore';
import { CommitteeEmblem } from '../../core/ui/CommitteeEmblem';

export interface MemberDailyActionSummary {
  unacceptedCount: number;
  awaitingReviewCount: number;
  urgentOrOverdueCount: number;
  nextTaskId?: string | null;
  nextTaskTitle?: string | null;
  totalCount: number;
}

interface MemberDailyStripProps {
  userName?: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  hasMediaPermission?: boolean;
  pendingTasksCount?: number;
  actionSummary?: MemberDailyActionSummary;
  canAccessCommitteeHub?: boolean;
  canAccessTasks?: boolean;
  onNavigate: (section: NavSection) => void;
  onOpenTask?: (taskId: string) => void;
  onOpenQuickJump?: () => void;
  onOpenOnboardingTour?: () => void;
}

export function MemberDailyStrip({
  userName,
  userRole,
  userCommitteeId,
  hasMediaPermission = false,
  pendingTasksCount = 0,
  actionSummary,
  canAccessCommitteeHub = true,
  canAccessTasks = true,
  onNavigate,
  onOpenTask,
  onOpenQuickJump,
  onOpenOnboardingTour,
}: MemberDailyStripProps) {
  const normalized = (userCommitteeId ?? '').trim().toLowerCase() as StudioId;
  const assignedStudio =
    normalized !== 'presidency' &&
    STUDIO_MAP[normalized] &&
    canAccessStudio({
      studioId: normalized,
      role: userRole,
      userCommitteeId,
      hasMediaPermission,
    })
      ? STUDIO_MAP[normalized]
      : null;

  const totalWaiting = actionSummary ? actionSummary.totalCount : pendingTasksCount;
  const statusSegments: { key: string; text: string; toneClass: string }[] = [];

  if (actionSummary) {
    if (actionSummary.unacceptedCount > 0) {
      statusSegments.push({
        key: 'unaccepted',
        text: `${actionSummary.unacceptedCount} بانتظار قبولك`,
        toneClass: 'text-[#0369A1] dark:text-[#38BDF8] font-semibold',
      });
    }
    if (actionSummary.awaitingReviewCount > 0) {
      statusSegments.push({
        key: 'review',
        text: `${actionSummary.awaitingReviewCount} للمراجعة والاعتماد`,
        toneClass: 'text-[#B45309] dark:text-[#FBBF24] font-semibold',
      });
    }
    if (actionSummary.urgentOrOverdueCount > 0) {
      statusSegments.push({
        key: 'urgent',
        text: `${actionSummary.urgentOrOverdueCount} عاجلة أو متأخرة`,
        toneClass: 'text-[#B91C1C] dark:text-[#FCA5A5] font-semibold',
      });
    }
  } else if (totalWaiting > 0) {
    statusSegments.push({
      key: 'total',
      text: `${totalWaiting} مهام بحاجة لإجراء`,
      toneClass: 'text-[#0369A1] dark:text-[#38BDF8] font-semibold',
    });
  }

  const nextTaskId = actionSummary?.nextTaskId ?? null;
  const nextTaskTitle = actionSummary?.nextTaskTitle?.trim() || null;

  return (
    <section
      aria-label="ملخص اليوم السريع"
      data-studio-theme={assignedStudio?.id}
      className="rounded-xl border border-[#CBD5E1] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] px-4 py-4 sm:px-5 space-y-3"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="flex items-center gap-3 min-w-0">
          {assignedStudio && (
            <CommitteeEmblem
              committeeId={assignedStudio.id}
              committeeName={assignedStudio.label}
              size={38}
            />
          )}
          <div className="min-w-0 space-y-1">
            <div className="text-xs sm:text-sm font-extrabold text-[#0F172A] dark:text-[#F1F5F9] truncate">
              أهلاً {userName?.trim() || 'بعودتك'}
            </div>
            <div className="text-[11px] sm:text-xs text-[#475569] dark:text-[#94A3B8] flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono-tabular">
              {assignedStudio && (
                <span className={`font-semibold ${assignedStudio.textAccentClass}`}>
                  {assignedStudio.label}
                </span>
              )}
              {statusSegments.length > 0 ? (
                statusSegments.map((seg, idx) => (
                  <span key={seg.key} className="inline-flex items-center gap-2">
                    {(idx > 0 || assignedStudio) && (
                      <span aria-hidden="true" className="opacity-45">
                        ·
                      </span>
                    )}
                    <span className={seg.toneClass}>{seg.text}</span>
                  </span>
                ))
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[#047857] dark:text-[#6EE7B7] font-semibold">
                  {assignedStudio && (
                    <span aria-hidden="true" className="text-[#475569] dark:text-[#94A3B8] opacity-45">
                      ·
                    </span>
                  )}
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>كل مهامك محدثة اليوم</span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {nextTaskId && onOpenTask && canAccessTasks ? (
            <button
              type="button"
              onClick={() => onOpenTask(nextTaskId)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-bold bg-[#0F172A] dark:bg-[#0284C7] text-white hover:bg-[#1E293B] dark:hover:bg-[#0369A1] whitespace-nowrap transition-colors"
            >
              <span>متابعة المهمة الأهم</span>
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : (
            assignedStudio && (
              <button
                type="button"
                onClick={() => onNavigate(assignedStudio.section)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-bold itsu-studio-btn-active whitespace-nowrap transition-colors"
              >
                <span>فتح أدوات اللجنة</span>
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )
          )}

          {canAccessTasks && (
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] whitespace-nowrap"
            >
              <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>المهام</span>
              {totalWaiting > 0 && (
                <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-[#0284C7] text-white text-[10px] leading-none">
                  {totalWaiting}
                </span>
              )}
            </button>
          )}

          {canAccessCommitteeHub && (
            <button
              type="button"
              onClick={() => onNavigate('committee_hub')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>فريق لجنتي</span>
            </button>
          )}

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

          {onOpenOnboardingTour && (
            <button
              type="button"
              onClick={onOpenOnboardingTour}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#BAE6FD] dark:border-[#1E466C] bg-[#F0F9FF] dark:bg-[#0C2238] text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#E0F2FE] dark:hover:bg-[#133254] whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>جولة تعريفية</span>
            </button>
          )}
        </div>
      </div>

      {nextTaskId && nextTaskTitle && canAccessTasks && (
        <div className="pt-2.5 border-t border-[#E2E8F0] dark:border-[#1E3350] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#475569] dark:text-[#CBD5E1] truncate min-w-0">
            ينتظرك الآن:{' '}
            <strong className="text-[#0F172A] dark:text-[#F1F5F9] font-semibold">
              {nextTaskTitle}
            </strong>
          </span>
          {onOpenTask && (
            <button
              type="button"
              onClick={() => onOpenTask(nextTaskId)}
              className="font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline shrink-0"
            >
              فتح مباشرة
            </button>
          )}
        </div>
      )}
    </section>
  );
}
