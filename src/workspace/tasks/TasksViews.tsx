/**
 * مساحة فريق الاتحاد · المهام والأنشطة المرتبطة
 * أبرز الصادرات: TasksBoardView، TasksTimelineView، TasksTableView
 */
import { Archive, Edit3, MessageSquare, Trash2 } from 'lucide-react';
import { useState, type DragEvent } from 'react';
import type { CouncilTask, NavSection, TaskStatus, UserRole } from '../../types/itsu';
import { getTaskStatusLabel, isTaskOverdue } from '../../utils/management/metrics';
import { canUpdateTaskStatus } from '../../utils/rbac/rbac';
import { groupTasksByTimeline } from '../../utils/committees/taskTimeline';
import {
  calcTaskMilestoneProgress,
  canCancelTask,
  canHardDeleteTask,
  canMoveTaskToStatus,
  getAllowedNextTaskStatuses,
  isTaskDueWithin48Hours,
  isTaskParticipant,
} from '../../utils/committees/taskWorkflow';
import { CommitteeMarker } from '../../core/ui/CommitteeMarker';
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
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dropTargetStatus, setDropTargetStatus] = useState<TaskStatus | null>(null);

  const draggingTask = draggingTaskId
    ? filteredTasks.find((t) => t.id === draggingTaskId) ?? null
    : null;

  const canDropInto = (targetStatus: TaskStatus) =>
    Boolean(
      draggingTask &&
        canMoveTaskToStatus({
          task: draggingTask,
          targetStatus,
          userRole,
          userUid,
          canManageTask: canManageSpecificTask(draggingTask),
        })
    );

  const handleDragStart = (e: DragEvent<HTMLElement>, task: CouncilTask) => {
    setDraggingTaskId(task.id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', task.id);
  };

  const handleDragOver = (e: DragEvent<HTMLElement>, status: TaskStatus) => {
    if (!canDropInto(status)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dropTargetStatus !== status) {
      setDropTargetStatus(status);
    }
  };

  const handleDrop = (e: DragEvent<HTMLElement>, status: TaskStatus) => {
    e.preventDefault();
    const taskId = draggingTaskId || e.dataTransfer.getData('text/plain');
    const sourceTask = filteredTasks.find((t) => t.id === taskId);
    setDraggingTaskId(null);
    setDropTargetStatus(null);
    if (!sourceTask) return;
    if (
      canMoveTaskToStatus({
        task: sourceTask,
        targetStatus: status,
        userRole,
        userUid,
        canManageTask: canManageSpecificTask(sourceTask),
      })
    ) {
      onStatusChange(sourceTask, status);
    }
  };

  const handleDragEnd = () => {
    setDraggingTaskId(null);
    setDropTargetStatus(null);
  };

  return (
    <div
      className={`itsu-surface-card border rounded-xl overflow-hidden grid grid-cols-1 ${
        boardColumns.length === 1 ? '' : 'md:grid-cols-2 xl:grid-cols-4'
      } divide-y xl:divide-y-0 xl:divide-x xl:divide-x-reverse divide-[#D4E3EF] dark:divide-[#203959]`}
    >
      {boardColumns.map((col) => {
        const colTasks = filteredTasks.filter((t) => t.status === col.status);
        const isValidTarget = canDropInto(col.status);
        const isHoverTarget = dropTargetStatus === col.status && isValidTarget;
        return (
          <section
            key={col.status}
            data-column-status={col.status}
            onDragOver={(e) => handleDragOver(e, col.status)}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDropTargetStatus((prev) => (prev === col.status ? null : prev));
              }
            }}
            onDrop={(e) => handleDrop(e, col.status)}
            className={`p-5 flex flex-col gap-4 transition-colors ${
              isHoverTarget
                ? 'bg-[#EFF6FF] dark:bg-[#0D2842]/80 ring-2 ring-inset ring-[#0284C7] dark:ring-[#38BDF8]'
                : draggingTask && isValidTarget
                  ? 'bg-[#F8FAFC]/80 dark:bg-[#0C2035]/60'
                  : ''
            }`}
          >
            <div className="flex items-start justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-3.5">
              <div>
                <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {col.title}
                </h2>
                <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
                  {isHoverTarget ? 'أفلت المهمة هنا لنقلها' : col.subtitle}
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {colTasks.length}
              </span>
            </div>

            {colTasks.length === 0 ? (
              <div
                className={`py-10 text-center text-xs rounded-lg border border-dashed transition-colors ${
                  isHoverTarget
                    ? 'border-[#0284C7] dark:border-[#38BDF8] text-[#0369A1] dark:text-[#7DD3FC] font-semibold'
                    : 'border-transparent text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                {isHoverTarget ? 'أفلت لنقل المهمة إلى هذه المرحلة' : 'لا توجد مهام في هذه المرحلة.'}
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                {colTasks.map((task) => {
                  const canManageThis = canManageSpecificTask(task);
                  const editable =
                    userUid !== null &&
                    canUpdateTaskStatus({
                      role: userRole,
                      userUid,
                      assigneeUid: task.assigneeUid,
                      coAssigneeUids: task.coAssigneeUids,
                      currentStatus: task.status,
                      canManageTask: canManageThis,
                    });
                  const canDrag =
                    boardColumns.length > 1 &&
                    editable &&
                    task.status !== 'completed' &&
                    task.status !== 'cancelled' &&
                    getAllowedNextTaskStatuses(task.status, userRole, {
                      canManageTask: canManageThis,
                    }).length > 1;
                  return (
                    <TaskCardItem
                      key={task.id}
                      task={task}
                      userRole={userRole}
                      editable={editable}
                      canManage={canManageThis}
                      hasCouncilAccess={hasCouncilAccess}
                      canQuickAccept={Boolean(
                        userUid &&
                          task.status === 'pending' &&
                          isTaskParticipant(task, userUid)
                      )}
                      acceptBusy={lifecycleBusy}
                      draggable={canDrag}
                      isDragging={draggingTaskId === task.id}
                      onDragStart={handleDragStart}
                      onDragEnd={handleDragEnd}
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
  const overdueTotal = filteredTasks.filter((t) => isTaskOverdue(t.dueDate, t.status)).length;
  const due48hTotal = filteredTasks.filter(
    (t) => !isTaskOverdue(t.dueDate, t.status) && isTaskDueWithin48Hours(t.dueDate, t.status)
  ).length;

  return (
    <div className="space-y-4">
      {filteredTasks.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] text-xs text-[#475569] dark:text-[#CBD5E1]">
          <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">ملخص الاستحقاق:</span>
          <span className="font-mono-tabular">
            الإجمالي: <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{filteredTasks.length}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span
            className={`font-mono-tabular font-semibold ${
              overdueTotal > 0 ? 'text-[#B91C1C] dark:text-[#FCA5A5]' : ''
            }`}
          >
            متأخرة: {overdueTotal}
          </span>
          <span aria-hidden="true">·</span>
          <span
            className={`font-mono-tabular font-semibold ${
              due48hTotal > 0 ? 'text-[#B45309] dark:text-[#FBBF24]' : ''
            }`}
          >
            خلال 48 ساعة: {due48hTotal}
          </span>
        </div>
      )}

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
                  ? 'bg-[#FEF2F2]/85 dark:bg-[#3A161D]/55'
                  : bucket.id === 'today'
                    ? 'bg-[#FFFBEB]/90 dark:bg-[#2F2107]/55'
                    : bucket.id === 'this_week'
                      ? 'bg-[#EFF6FF]/85 dark:bg-[#0D2842]/65'
                      : 'bg-[#F8FAFC]/80 dark:bg-[#0B1726]/60'
              }`}
            >
              <div>
                <h2
                  className={`font-display text-sm font-extrabold ${
                    bucket.id === 'overdue'
                      ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                      : bucket.id === 'today'
                        ? 'text-[#B45309] dark:text-[#FBBF24]'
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 p-3">
              {bucket.tasks.map((task) => {
                const overdue = isTaskOverdue(task.dueDate, task.status);
                const dueSoon = !overdue && isTaskDueWithin48Hours(task.dueDate, task.status);
                const canManageThis = canManageSpecificTask(task);
                const editable =
                  userUid !== null &&
                  canUpdateTaskStatus({
                    role: userRole,
                    userUid,
                    assigneeUid: task.assigneeUid,
                    coAssigneeUids: task.coAssigneeUids,
                    currentStatus: task.status,
                    canManageTask: canManageThis,
                  });
                return (
                  <div
                    key={task.id}
                    className={`rounded-xl border bg-white/90 dark:bg-[#0B1726]/80 px-3.5 py-1 ${
                      overdue
                        ? 'border-[#FECACA] dark:border-[#7F1D1D] border-r-4 border-r-[#DC2626] dark:border-r-[#F87171]'
                        : dueSoon
                          ? 'border-[#FDE68A] dark:border-[#92400E] border-r-4 border-r-[#D97706] dark:border-r-[#FBBF24]'
                          : 'itsu-border-theme'
                    }`}
                  >
                    <TaskCardItem
                      task={task}
                      userRole={userRole}
                      editable={editable}
                      canManage={canManageThis}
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
            const canManageThis = canManageSpecificTask(task);
            const editable =
              userUid !== null &&
              canUpdateTaskStatus({
                role: userRole,
                userUid,
                assigneeUid: task.assigneeUid,
                coAssigneeUids: task.coAssigneeUids,
                currentStatus: task.status,
                canManageTask: canManageThis,
              });
            const ms = calcTaskMilestoneProgress(task.milestones);
            const allowedStatuses = getAllowedNextTaskStatuses(task.status, userRole, {
              canManageTask: canManageThis,
            });
            const canDeleteHard = canManageThis && canHardDeleteTask(task.status, userRole);
            const canArchive = canManageThis && canCancelTask(task.status, userRole);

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
                  {(() => {
                    const overdue = isTaskOverdue(task.dueDate, task.status);
                    const dueSoon = !overdue && isTaskDueWithin48Hours(task.dueDate, task.status);
                    return (
                      <div className="flex items-center gap-1.5">
                        <span
                          className={
                            overdue
                              ? 'text-[#B91C1C] dark:text-[#FCA5A5] font-semibold'
                              : dueSoon
                                ? 'text-[#B45309] dark:text-[#FBBF24] font-semibold'
                                : ''
                          }
                        >
                          {task.dueDate}
                        </span>
                        {overdue && (
                          <span className="text-[11px] font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
                            (متأخرة)
                          </span>
                        )}
                        {dueSoon && (
                          <span className="text-[11px] font-bold text-[#B45309] dark:text-[#FBBF24]">
                            (خلال 48 س)
                          </span>
                        )}
                      </div>
                    );
                  })()}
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
