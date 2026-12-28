/**
 * مساحة فريق الاتحاد · فريق لجنتي وإدارة اللجان
 * أبرز الصادرات: CoordinatorDeskPanel
 */
import {
  AlertTriangle,
  CalendarClock,
  CheckSquare,
  ClipboardCheck,
  ShieldAlert,
} from 'lucide-react';
import { useMemo } from 'react';
import type {
  AcademicEvent,
  CouncilTask,
  Initiative,
  InitiativeApplication,
  NavSection,
  PermissionKey,
  SupportTicket,
  UserRole,
} from '../../types/itsu';
import { isTaskOverdue } from '../../utils/management/metrics';
import {
  getEffectiveScopedCommitteeId,
  hasAnySupportUnitAccess,
  hasMinRole,
  hasSupportChannelAccess,
} from '../../utils/rbac/rbac';

interface CoordinatorDeskPanelProps {
  tasks: CouncilTask[];
  events: AcademicEvent[];
  initiatives: Initiative[];
  initiativeApplications: InitiativeApplication[];
  supportTickets: SupportTicket[];
  userUid: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  grantedPermissions: PermissionKey[];
  onFilterPendingTasks?: () => void;
  onNavigate?: (section: NavSection) => void;
}

export function CoordinatorDeskPanel({
  tasks,
  events,
  initiatives,
  initiativeApplications,
  supportTickets,
  userUid,
  userRole,
  userCommitteeId,
  grantedPermissions,
  onFilterPendingTasks,
  onNavigate,
}: CoordinatorDeskPanelProps) {
  const isCoordinator = hasMinRole(userRole, 'council_member');
  const isExecutiveOrAbove = hasMinRole(userRole, 'executive');
  const scopedCommitteeId = getEffectiveScopedCommitteeId(userRole, userCommitteeId);

  const summary = useMemo(() => {
    const myOrCommitteeTasks = tasks.filter((t) => {
      if (isExecutiveOrAbove) return true;
      if (scopedCommitteeId) return t.committeeId === scopedCommitteeId;
      return Boolean(userUid && t.assigneeUid === userUid);
    });
    const openTasks = myOrCommitteeTasks.filter(
      (t) => t.status !== 'completed' && t.status !== 'cancelled'
    );
    const overdueTasks = openTasks.filter((t) => isTaskOverdue(t.dueDate, t.status));

    const allowedInitiativeIds = new Set(
      initiatives
        .filter((i) => !scopedCommitteeId || i.committeeId === scopedCommitteeId)
        .map((i) => i.id)
    );
    const pendingApps = initiativeApplications.filter(
      (app) => app.status === 'pending' && allowedInitiativeIds.has(app.initiativeId)
    );

    const activeEvents = events.filter((ev) => {
      if (ev.status === 'completed') return false;
      if (scopedCommitteeId && ev.committeeId !== scopedCommitteeId) return false;
      return true;
    });

    const canAccessSupport = hasAnySupportUnitAccess(userRole, grantedPermissions);
    const openSupport = canAccessSupport
      ? supportTickets.filter(
          (t) =>
            t.status !== 'resolved' &&
            hasSupportChannelAccess(userRole, grantedPermissions, t.channelType)
        )
      : [];

    return {
      openTasksCount: openTasks.length,
      overdueTasksCount: overdueTasks.length,
      pendingAppsCount: pendingApps.length,
      activeEventsCount: activeEvents.length,
      canAccessSupport,
      openSupportCount: openSupport.length,
    };
  }, [
    tasks,
    events,
    initiatives,
    initiativeApplications,
    supportTickets,
    userUid,
    userRole,
    grantedPermissions,
    isExecutiveOrAbove,
    scopedCommitteeId,
  ]);

  if (!isCoordinator) return null;

  return (
    <section
      aria-label="مكتب متابعة المنسق اليومي"
      className="itsu-surface-card border rounded-xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            مكتب المنسق — الأولويات التشغيلية اليومية
          </h2>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-0.5">
            {scopedCommitteeId
              ? 'متابعة فورية للمهام وطلبات اللجان والفعاليات الخاصة بلجنتك'
              : 'متابعة التكليفات والفعاليات وقنوات الخدمة النشطة في المجلس'}
          </p>
        </div>
        {summary.overdueTasksCount > 0 && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-[#B91C1C] dark:text-[#FCA5A5] text-xs font-bold">
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="font-mono-tabular">{summary.overdueTasksCount}</span>
            <span>مهام متجاوزة للموعد</span>
          </span>
        )}
      </div>

      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          summary.canAccessSupport ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
        } gap-3.5`}
      >
        <div className="rounded-lg border itsu-panel-tinted p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">مهام تتطلب إنجازاً</span>
            <CheckSquare className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono-tabular text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
              {summary.openTasksCount}
            </span>
            {summary.overdueTasksCount > 0 && (
              <span className="text-[11px] font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
                ({summary.overdueTasksCount} متأخرة)
              </span>
            )}
          </div>
          {onFilterPendingTasks && (
            <button
              type="button"
              onClick={onFilterPendingTasks}
              className="text-right text-xs font-bold text-[#0369A1] dark:text-[#38BDF8] hover:underline"
            >
              تصفية المهام غير المكتملة ←
            </button>
          )}
        </div>

        <div className="rounded-lg border itsu-panel-tinted p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">طلبات مبادرات بانتظار البت</span>
            <ClipboardCheck className="w-4 h-4 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
          </div>
          <div className="font-mono-tabular text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            {summary.pendingAppsCount}
          </div>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('initiatives')}
              className="text-right text-xs font-bold text-[#047857] dark:text-[#34D399] hover:underline"
            >
              الانتقال لمراجعة الطلبات ←
            </button>
          )}
        </div>

        <div className="rounded-lg border itsu-panel-tinted p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">فعاليات نشطة أو قادمة</span>
            <CalendarClock className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
          </div>
          <div className="font-mono-tabular text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            {summary.activeEventsCount}
          </div>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('events')}
              className="text-right text-xs font-bold text-[#0369A1] dark:text-[#38BDF8] hover:underline"
            >
              إدارة الفعاليات ورصد الحضور ←
            </button>
          )}
        </div>

        {summary.canAccessSupport && (
          <div className="rounded-lg border itsu-panel-tinted p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">بلاغات سرية مفتوحة</span>
              <ShieldAlert className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
            </div>
            <div className="font-mono-tabular text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
              {summary.openSupportCount}
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('support')}
                className="text-right text-xs font-bold text-[#B45309] dark:text-[#FBBF24] hover:underline"
              >
                فتح وحدة الدعم المصرح بها ←
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
