import { Archive, Edit3, MessageSquare, Trash2 } from 'lucide-react';
import type { CouncilTask, NavSection, TaskStatus, UserRole } from '../../types/itsu';
import { getTaskStatusLabel, isTaskOverdue } from '../../utils/metrics';
import { canUpdateTaskStatus } from '../../utils/rbac';
import { groupTasksByTimeline } from '../../utils/taskTimeline';
import {
  calcTaskMilestoneProgress,
  canCancelTask,
  canHardDeleteTask,
  getAllowedNextTaskStatuses,
  isTaskParticipant,
} from '../../utils/taskWorkflow';
import { CommitteeMarker } from '../CommitteeMarker';
import { TaskCardItem, TASK_PRIORITY_LABELS } from './TaskCardItem';

interface TasksViewsCommonProps {
  filteredTasks: CouncilTask[];
  userUid: string | null;
  userRole: UserRole;
  hasCouncilAccess: boolean;
  canManageSpecificTask: (task: CouncilTask) => boolean;
  lifecycleBusy: boolean;
  onAcceptTask: (task: CouncilTask) => void;
  onOpenDetail: (taskId: string) => void;
  onStatusChange: (task: CouncilTask, status: TaskStatus) => void;
  onEdit: (task: CouncilTask) => void;
  onCancelTask: (task: CouncilTask) => void;
  onDelete: (task: CouncilTask) => void;
  onNavigate?: (section: NavSection) => void;
}

interface TasksBoardViewProps extends TasksViewsCommonProps {
  boardColumns: { status: TaskStatus; title: string; subtitle: string }[];
}

export function TasksBoardView({
  boardColumns,
  filteredTasks,
  userUid,
  userRole,
  hasCouncilAccess,
  canManageSpecificTask,
  lifecycleBusy,
  onAcceptTask,
  onOpenDetail,
  onStatusChange,
  onEdit,
  onCancelTask,
  onDelete,
  onNavigate,
}: TasksBoardViewProps) {
  return (
    <div
      className={`itsu-surface-card border rounded-xl overflow-hidden grid grid-cols-1 ${
        boardColumns.length === 1 ? '' : 'md:grid-cols-2 xl:grid-cols-4'
      } divide-y xl:divide-y-0 xl:divide-x xl:divide-x-reverse divide-[#D4E3EF] dark:divide-[#203959]`}
    >
      {boardColumns.map((col) => {
        const colTasks = filteredTasks.filter((t) => t.status === col.status);
        return (
          <section key={col.status} className="p-5 flex flex-col gap-4">
            <div className="flex items-start justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-3.5">
              <div>
                <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {col.title}
                </h2>
                <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
                  {col.subtitle}
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {colTasks.length}
              </span>
            </div>

            {colTasks.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                لا توجد مهام في هذه المرحلة.
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                {colTasks.map((task) => {
                  const editable =
                    userUid !== null &&
                    canUpdateTaskStatus({
                      role: userRole,
                      userUid,
                      assigneeUid: task.assigneeUid,
                      coAssigneeUids: task.coAssigneeUids,
                      currentStatus: task.status,
                    });
                  return (
                    <TaskCardItem
                      key={task.id}
                      task={task}
                      userRole={userRole}
                      editable={editable}
                      canManage={canManageSpecificTask(task)}
                      hasCouncilAccess={hasCouncilAccess}
                      canQuickAccept={Boolean(
                        userUid &&
                          task.status === 'pending' &&
                          isTaskParticipant(task, userUid)
                      )}
                      acceptBusy={lifecycleBusy}
                      onQuickAccept={(item) => onAcceptTask(item)}
                      onOpenDetail={(item) => onOpenDetail(item.id)}
                      onStatusChange={(item, st) => onStatusChange(item, st)}
                      onEdit={onEdit}
                      onCancelTask={(item) => onCancelTask(item)}
                      onDelete={(item) => onDelete(item)}
                      onOpenActivity={
                        onNavigate
                          ? (kind) => onNavigate(kind === 'event' ? 'events' : 'initiatives')
                          : undefined
                      }
                    />
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

export function TasksTimelineView({
  filteredTasks,
  userUid,
  userRole,
  hasCouncilAccess,
  canManageSpecificTask,
  lifecycleBusy,
  onAcceptTask,
  onOpenDetail,
  onStatusChange,
  onEdit,
  onCancelTask,
  onDelete,
  onNavigate,
}: TasksViewsCommonProps) {
  const buckets = groupTasksByTimeline(filteredTasks);
  return (
    <div className="space-y-4">
      {buckets.length === 0 ? (
        <div className="itsu-glass-card border rounded-xl p-10 text-center text-xs itsu-neutral-text">
          لا توجد مهام مطابقة لعرض الجدول الزمني حالياً.
        </div>
      ) : (
        buckets.map((bucket) => (
          <section
            key={bucket.id}
            className="itsu-glass-card border rounded-2xl overflow-hidden"
          >
            <div
              className={`px-5 py-3 border-b itsu-border-theme flex items-center justify-between gap-2 ${
                bucket.id === 'overdue'
                  ? 'bg-[#FEF2F2]/80 dark:bg-[#3A161D]/50'
                  : bucket.id === 'today'
                    ? 'bg-[#EFF6FF]/90 dark:bg-[#0D2842]/70'
                    : 'bg-[#F8FAFC]/80 dark:bg-[#0B1726]/60'
              }`}
            >
              <div>
                <h2
                  className={`font-display text-sm font-extrabold ${
                    bucket.id === 'overdue'
                      ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                      : 'itsu-primary-text'
                  }`}
                >
                  {bucket.label}
                </h2>
                <p className="text-[11px] itsu-neutral-text">{bucket.hint}</p>
              </div>
              <span className="font-mono-tabular px-2.5 py-0.5 rounded-md bg-white/85 dark:bg-[#0E1C2F] border itsu-border-theme text-xs font-bold itsu-primary-text">
                {bucket.tasks.length}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 gap-0 p-2 sm:p-3 md:gap-3">
              {bucket.tasks.map((task) => {
                const editable =
                  userUid !== null &&
                  canUpdateTaskStatus({
                    role: userRole,
                    userUid,
                    assigneeUid: task.assigneeUid,
                    coAssigneeUids: task.coAssigneeUids,
                    currentStatus: task.status,
                  });
                return (
                  <div
                    key={task.id}
                    className="rounded-xl border itsu-border-theme bg-white/85 dark:bg-[#0B1726]/75 px-3"
                  >
                    <TaskCardItem
                      task={task}
                      userRole={userRole}
                      editable={editable}
                      canManage={canManageSpecificTask(task)}
                      hasCouncilAccess={hasCouncilAccess}
                      canQuickAccept={Boolean(
                        userUid &&
                          task.status === 'pending' &&
                          isTaskParticipant(task, userUid)
                      )}
                      acceptBusy={lifecycleBusy}
                      onQuickAccept={(item) => onAcceptTask(item)}
                      onOpenDetail={(item) => onOpenDetail(item.id)}
                      onStatusChange={(item, st) => onStatusChange(item, st)}
                      onEdit={onEdit}
                      onCancelTask={(item) => onCancelTask(item)}
                      onDelete={(item) => onDelete(item)}
                      onOpenActivity={
                        onNavigate
                          ? (kind) => onNavigate(kind === 'event' ? 'events' : 'initiatives')
                          : undefined
                      }
                    />
                  </div>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

interface TasksTableViewProps {
  filteredTasks: CouncilTask[];
  userUid: string | null;
  userRole: UserRole;
  canManageTasks: boolean;
  canManageSpecificTask: (task: CouncilTask) => boolean;
  onOpenDetail: (taskId: string) => void;
  onStatusChange: (task: CouncilTask, status: TaskStatus) => void;
  onEdit: (task: CouncilTask) => void;
  onCancelTask: (task: CouncilTask) => void;
  onDelete: (task: CouncilTask) => void;
}

export function TasksTableView({
  filteredTasks,
  userUid,
  userRole,
  canManageTasks,
  canManageSpecificTask,
  onOpenDetail,
  onStatusChange,
  onEdit,
  onCancelTask,
  onDelete,
}: TasksTableViewProps) {
  return (
    <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl overflow-x-auto">
      <table className="w-full text-right text-sm border-collapse">
        <thead>
          <tr className="border-b border-[#E2E8F0] dark:border-[#203959] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
            <th className="py-3.5 px-5">عنوان المهمة</th>
            <th className="py-3.5 px-4">اللجنة المسؤولة</th>
            <th className="py-3.5 px-4">العضو المكلف</th>
            <th className="py-3.5 px-4">بنود الإنجاز</th>
            <th className="py-3.5 px-4">تاريخ التسليم</th>
            <th className="py-3.5 px-4">الحالة</th>
            {canManageTasks && <th className="py-3.5 px-5">الإجراء</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
          {filteredTasks.map((task) => {
            const editable =
              userUid !== null &&
              canUpdateTaskStatus({
                role: userRole,
                userUid,
                assigneeUid: task.assigneeUid,
                coAssigneeUids: task.coAssigneeUids,
                currentStatus: task.status,
              });
            const ms = calcTaskMilestoneProgress(task.milestones);
            const allowedStatuses = getAllowedNextTaskStatuses(task.status, userRole);
            const canDeleteHard =
              canManageSpecificTask(task) && canHardDeleteTask(task.status, userRole);
            const canArchive =
              canManageSpecificTask(task) && canCancelTask(task.status, userRole);

            return (
              <tr key={task.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]">
                <td className="py-3.5 px-5 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  <button
                    type="button"
                    onClick={() => onOpenDetail(task.id)}
                    className="text-right hover:text-[#0369A1] dark:hover:text-[#38BDF8] transition-colors"
                  >
                    {task.title}
                  </button>
                  <div className="text-[11px] font-normal text-[#475569] dark:text-[#94A3B8]">
                    {TASK_PRIORITY_LABELS[task.priority]}
                  </div>
                </td>
                <td className="py-3.5 px-4">
                  <CommitteeMarker
                    committeeId={task.committeeId}
                    committeeName={task.committeeName}
                    compact
                  />
                </td>
                <td className="py-3.5 px-4 text-[#0F172A] dark:text-[#F1F5F9]">
                  {task.assigneeName}
                </td>
                <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#475569] dark:text-[#CBD5E1]">
                  {ms.total > 0 ? `${ms.done}/${ms.total} (${ms.percent}%)` : '—'}
                </td>
                <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#475569] dark:text-[#CBD5E1]">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={
                        isTaskOverdue(task.dueDate, task.status)
                          ? 'text-[#B91C1C] dark:text-[#FCA5A5] font-semibold'
                          : ''
                      }
                    >
                      {task.dueDate}
                    </span>
                    {isTaskOverdue(task.dueDate, task.status) && (
                      <span className="text-[11px] font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
                        (متأخرة)
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-3.5 px-4 text-xs font-semibold">
                  {editable && allowedStatuses.length > 1 ? (
                    <select
                      aria-label={`تغيير حالة مهمة ${task.title}`}
                      value={task.status}
                      onChange={(e) => onStatusChange(task, e.target.value as TaskStatus)}
                      className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-2 py-1 text-xs bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                    >
                      {allowedStatuses.map((st) => (
                        <option key={st} value={st}>
                          {getTaskStatusLabel(st)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span
                      className={
                        task.status === 'completed'
                          ? 'text-[#047857] dark:text-[#34D399]'
                          : task.status === 'in_progress'
                            ? 'text-[#0369A1] dark:text-[#38BDF8]'
                            : task.status === 'cancelled'
                              ? 'text-[#64748B] dark:text-[#94A3B8]'
                              : 'text-[#B45309] dark:text-[#FBBF24]'
                      }
                    >
                      {getTaskStatusLabel(task.status)}
                    </span>
                  )}
                </td>
                {canManageTasks && (
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenDetail(task.id)}
                        className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#0C263B]"
                        aria-label={`تفاصيل وتعليقات ${task.title}`}
                      >
                        <MessageSquare className="w-4 h-4" aria-hidden="true" />
                      </button>
                      {canManageSpecificTask(task) && (
                        <>
                          <button
                            type="button"
                            onClick={() => onEdit(task)}
                            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
                            aria-label={`تعديل ${task.title}`}
                          >
                            <Edit3 className="w-4 h-4" aria-hidden="true" />
                          </button>
                          {canArchive && (
                            <button
                              type="button"
                              onClick={() => onCancelTask(task)}
                              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#B45309] dark:text-[#FBBF24] hover:bg-[#FFFBEB] dark:hover:bg-[#2F2107]"
                              aria-label={`أرشفة ${task.title}`}
                            >
                              <Archive className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                          {canDeleteHard && (
                            <button
                              type="button"
                              onClick={() => onDelete(task)}
                              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D]"
                              aria-label={`حذف ${task.title}`}
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
