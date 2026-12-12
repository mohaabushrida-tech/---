import { Edit3, ExternalLink, MessageSquare, Trash2 } from 'lucide-react';
import type { CouncilTask, TaskPriority, TaskStatus } from '../../types/itsu';
import { isTaskOverdue } from '../../utils/metrics';
import { CommitteeMarker } from '../CommitteeMarker';

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  high: 'أولوية عالية',
  medium: 'أولوية متوسطة',
  low: 'أولوية اعتيادية',
};

interface TaskCardItemProps {
  task: CouncilTask;
  editable: boolean;
  canManage: boolean;
  hasCouncilAccess: boolean;
  onOpenDetail: (task: CouncilTask) => void;
  onStatusChange: (task: CouncilTask, nextStatus: TaskStatus) => void;
  onEdit: (task: CouncilTask) => void;
  onDelete: (task: CouncilTask) => void;
}

export function TaskCardItem({
  task,
  editable,
  canManage,
  hasCouncilAccess,
  onOpenDetail,
  onStatusChange,
  onEdit,
  onDelete,
}: TaskCardItemProps) {
  const overdue = isTaskOverdue(task.dueDate, task.status);

  return (
    <article className="py-4 first:pt-0 last:pb-0 space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
        <CommitteeMarker
          committeeId={task.committeeId}
          committeeName={task.committeeName}
          compact
        />
        <div className="flex items-center gap-1.5 shrink-0">
          {overdue && <span className="font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">متأخرة</span>}
          <span className={`font-mono-tabular ${overdue ? 'text-[#B91C1C] dark:text-[#FCA5A5] font-semibold' : ''}`}>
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
        <p className="text-[13px] text-[#475569] dark:text-[#CBD5E1] leading-relaxed">{task.description}</p>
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
        </span>
        <div className="flex items-center gap-1.5">
          {hasCouncilAccess && (
            <button
              type="button"
              onClick={() => onOpenDetail(task)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#0C263B]"
              aria-label={`التفاصيل والتعليقات لمهمة ${task.title}`}
            >
              <MessageSquare className="w-3 h-3" aria-hidden="true" />
              <span>التفاصيل</span>
            </button>
          )}
          {editable && (
            <select
              aria-label={`تغيير حالة مهمة ${task.title}`}
              value={task.status}
              onChange={(e) => onStatusChange(task, e.target.value as TaskStatus)}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-2 py-1 text-[11px] bg-[#F8FAFC] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
            >
              <option value="pending">قيد الإعداد</option>
              <option value="in_progress">قيد التنفيذ</option>
              <option value="completed">مكتملة</option>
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
              <button
                type="button"
                onClick={() => onDelete(task)}
                className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D]"
                aria-label={`حذف مهمة ${task.title}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
