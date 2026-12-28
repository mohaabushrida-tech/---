/**
 * مساحة فريق الاتحاد · المهام والأنشطة المرتبطة
 * أبرز الصادرات: TASK_PRIORITY_LABELS، TaskCardItem
 */
import {
  Archive,
  CheckCircle2,
  Edit3,
  ExternalLink,
  GripVertical,
  Link2,
  MessageSquare,
  Play,
  Trash2,
} from 'lucide-react';
import type { DragEvent } from 'react';
import type { CouncilTask, TaskPriority, TaskStatus, UserRole } from '../../types/itsu';
import { getTaskStatusLabel, isTaskOverdue } from '../../utils/management/metrics';
import {
  calcTaskMilestoneProgress,
  canCancelTask,
  canHardDeleteTask,
  getAllowedNextTaskStatuses,
  getTaskCapabilityLabel,
  isTaskDueWithin48Hours,
} from '../../utils/committees/taskWorkflow';
import { CommitteeMarker } from '../../core/ui/CommitteeMarker';

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  high: 'أولوية عالية',
  medium: 'أولوية متوسطة',
  low: 'أولوية اعتيادية',
};

interface TaskCardItemProps {
  task: CouncilTask;
  userRole: UserRole;
  editable: boolean;
  canManage: boolean;
  hasCouncilAccess: boolean;
  canQuickAccept?: boolean;
  acceptBusy?: boolean;
  onQuickAccept?: (task: CouncilTask) => void;
  onOpenDetail: (task: CouncilTask) => void;
  onStatusChange: (task: CouncilTask, nextStatus: TaskStatus) => void;
  onEdit: (task: CouncilTask) => void;
  onCancelTask: (task: CouncilTask) => void;
  onDelete: (task: CouncilTask) => void;
  onOpenActivity?: (kind: 'event' | 'initiative', id: string) => void;
  draggable?: boolean;
  isDragging?: boolean;
  onDragStart?: (e: DragEvent<HTMLElement>, task: CouncilTask) => void;
  onDragEnd?: () => void;
}

export function TaskCardItem({
  task,
  userRole,
  editable,
  canManage,
  hasCouncilAccess,
  canQuickAccept = false,
  acceptBusy = false,
  onQuickAccept,
  onOpenDetail,
  onStatusChange,
  onEdit,
  onCancelTask,
  onDelete,
  onOpenActivity,
  draggable = false,
  isDragging = false,
  onDragStart,
  onDragEnd,
}: TaskCardItemProps) {
  const overdue = isTaskOverdue(task.dueDate, task.status);
  const dueSoon = !overdue && isTaskDueWithin48Hours(task.dueDate, task.status);
  const milestoneStats = calcTaskMilestoneProgress(task.milestones);
  const allowedStatuses = getAllowedNextTaskStatuses(task.status, userRole, {
    canManageTask: canManage,
  });
  const canDeleteHard = canManage && canHardDeleteTask(task.status, userRole);
  const canArchive = canManage && canCancelTask(task.status, userRole);

  const linksSummary = [
    task.taskForceName ? `فريق: ${task.taskForceName}` : null,
    task.linkedEventTitle ? `فعالية: ${task.linkedEventTitle}` : null,
    task.linkedInitiativeTitle ? `مبادرة: ${task.linkedInitiativeTitle}` : null,
  ].filter(Boolean) as string[];

  return (
    <article
      draggable={draggable}
      onDragStart={draggable && onDragStart ? (e) => onDragStart(e, task) : undefined}
      onDragEnd={draggable && onDragEnd ? () => onDragEnd() : undefined}
      className={`py-4 first:pt-0 last:pb-0 space-y-2.5 transition-opacity ${
        draggable ? 'cursor-grab active:cursor-grabbing' : ''
      } ${isDragging ? 'opacity-45' : ''}`}
    >
      <div className="flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
        <div className="flex items-center gap-1 min-w-0">
          {draggable && (
            <GripVertical
              className="w-3.5 h-3.5 shrink-0 text-[#94A3B8] dark:text-[#64748B]"
              aria-hidden="true"
            />
          )}
          <CommitteeMarker
            committeeId={task.committeeId}
            committeeName={task.committeeName}
            compact
          />
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {overdue && <span className="font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">متأخرة</span>}
          {dueSoon && (
            <span className="font-semibold text-[#B45309] dark:text-[#FBBF24]">خلال 48 س</span>
          )}
          {task.status === 'cancelled' && (
            <span className="font-semibold text-[#64748B] dark:text-[#94A3B8]">مؤرشفة</span>
          )}
          <span
            className={`font-mono-tabular ${
              overdue
                ? 'text-[#B91C1C] dark:text-[#FCA5A5] font-semibold'
                : dueSoon
                  ? 'text-[#B45309] dark:text-[#FBBF24] font-semibold'
                  : ''
            }`}
          >
            {task.dueDate}
          </span>
        </div>
      </div>

      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpenDetail(task)}
          className="text-right font-display text-[15px] font-bold text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#0369A1] dark:hover:text-[#38BDF8] transition-colors"
        >
          {task.title}
        </button>
        <span
          className={`text-xs font-semibold shrink-0 ${
            task.priority === 'high'
              ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
              : task.priority === 'medium'
                ? 'text-[#B45309] dark:text-[#FBBF24]'
                : 'text-[#475569] dark:text-[#CBD5E1]'
          }`}
        >
          {TASK_PRIORITY_LABELS[task.priority]}
        </span>
      </div>

      {task.description && (
        <p className="text-[13px] text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
          {task.description}
        </p>
      )}

      {milestoneStats.total > 0 && (
        <div className="space-y-1 pt-0.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
              <span>نقاط الإنجاز:</span>
              <span className="font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]">
                {milestoneStats.done}/{milestoneStats.total}
              </span>
            </span>
            <span className="font-mono-tabular">{milestoneStats.percent}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden">
            <div
              className="h-full bg-[#047857] dark:bg-[#34D399] transition-all"
              style={{ width: `${milestoneStats.percent}%` }}
            />
          </div>
        </div>
      )}

      {(linksSummary.length > 0 || (task.grantedCapability && task.grantedCapability !== 'none')) && (
        <div className="text-[11px] flex flex-wrap items-center gap-x-2.5 gap-y-1">
          {task.grantedCapability && task.grantedCapability !== 'none' && (
            <span className="font-semibold text-[#047857] dark:text-[#34D399]">
              تخويل: {getTaskCapabilityLabel(task.grantedCapability)}
            </span>
          )}
          {task.taskForceName && (
            <span className="text-[#475569] dark:text-[#94A3B8] inline-flex items-center gap-1">
              <Link2 className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="truncate">فريق: {task.taskForceName}</span>
            </span>
          )}
          {task.linkedEventTitle &&
            (onOpenActivity && task.linkedEventId ? (
              <button
                type="button"
                onClick={() => onOpenActivity('event', task.linkedEventId!)}
                className="text-[#0369A1] dark:text-[#38BDF8] hover:underline inline-flex items-center gap-1 font-semibold"
              >
                <Link2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span className="truncate">فعالية: {task.linkedEventTitle}</span>
              </button>
            ) : (
              <span className="text-[#0369A1] dark:text-[#38BDF8] inline-flex items-center gap-1">
                <Link2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span className="truncate">فعالية: {task.linkedEventTitle}</span>
              </span>
            ))}
          {task.linkedInitiativeTitle &&
            (onOpenActivity && task.linkedInitiativeId ? (
              <button
                type="button"
                onClick={() => onOpenActivity('initiative', task.linkedInitiativeId!)}
                className="text-[#047857] dark:text-[#34D399] hover:underline inline-flex items-center gap-1 font-semibold"
              >
                <Link2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span className="truncate">مبادرة: {task.linkedInitiativeTitle}</span>
              </button>
            ) : (
              <span className="text-[#047857] dark:text-[#34D399] inline-flex items-center gap-1">
                <Link2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span className="truncate">مبادرة: {task.linkedInitiativeTitle}</span>
              </span>
            ))}
        </div>
      )}

      {task.deliverableUrl && (
        <div className="text-[11px] text-[#047857] dark:text-[#34D399] flex items-center gap-1">
          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span className="truncate">تم إرفاق مخرج التنفيذ</span>
        </div>
      )}

      <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[#475569] dark:text-[#94A3B8]">
          المكلف: <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{task.assigneeName}</strong>
          {(task.coAssigneeNames?.length ?? 0) > 0 && (
            <span
              className="mr-1 font-mono-tabular text-[11px] text-[#0369A1] dark:text-[#38BDF8]"
              title={task.coAssigneeNames!.join('، ')}
            >
              (+{task.coAssigneeNames!.length} مساند)
            </span>
          )}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {canQuickAccept && onQuickAccept && task.status === 'pending' && (
            <button
              type="button"
              disabled={acceptBusy}
              onClick={() => onQuickAccept(task)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#047857] text-white text-[11px] font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
            >
              <Play className="w-3 h-3" aria-hidden="true" />
              <span>{acceptBusy ? 'جارٍ الاستلام...' : 'استلام'}</span>
            </button>
          )}
          {(hasCouncilAccess || editable) && (
            <button
              type="button"
              onClick={() => onOpenDetail(task)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#0C263B] whitespace-nowrap"
              aria-label={`التفاصيل والتعليقات لمهمة ${task.title}`}
            >
              <MessageSquare className="w-3 h-3" aria-hidden="true" />
              <span>التفاصيل</span>
            </button>
          )}
          {editable && allowedStatuses.length > 1 && (
            <select
              aria-label={`تغيير حالة مهمة ${task.title}`}
              value={task.status}
              onChange={(e) => onStatusChange(task, e.target.value as TaskStatus)}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-2 py-1.5 text-[11px] bg-[#F8FAFC] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
            >
              {allowedStatuses.map((st) => (
                <option key={st} value={st}>
                  {getTaskStatusLabel(st)}
                </option>
              ))}
            </select>
          )}
          {canManage && (
            <>
              <button
                type="button"
                onClick={() => onEdit(task)}
                className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
                aria-label={`تعديل مهمة ${task.title}`}
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              {canArchive && (
                <button
                  type="button"
                  onClick={() => onCancelTask(task)}
                  title="إلغاء وأرشفة المهمة"
                  className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#B45309] dark:text-[#FBBF24] hover:bg-[#FFFBEB] dark:hover:bg-[#2F2107]"
                  aria-label={`أرشفة مهمة ${task.title}`}
                >
                  <Archive className="w-3.5 h-3.5" />
                </button>
              )}
              {canDeleteHard && (
                <button
                  type="button"
                  onClick={() => onDelete(task)}
                  className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D]"
                  aria-label={`حذف مهمة ${task.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}
