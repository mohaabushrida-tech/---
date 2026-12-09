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
      <div className="flex items-center justify-between gap-2 text-xs text-[#475569]">
        <CommitteeMarker
          committeeId={task.committeeId}
          committeeName={task.committeeName}
          compact
        />
        <div className="flex items-center gap-1.5 shrink-0">
          {overdue && <span className="font-semibold text-[#B91C1C]">متأخرة</span>}
          <span className={`font-mono-tabular ${overdue ? 'text-[#B91C1C] font-semibold' : ''}`}>
            {task.dueDate}
          </span>
        </div>
      </div>

      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpenDetail(task)}
          className="text-right font-display text-[15px] font-bold text-[#0F172A] hover:text-[#0369A1] transition-colors"
        >
          {task.title}
        </button>
        <span
          className={`text-xs font-semibold shrink-0 ${
            task.priority === 'high'
              ? 'text-[#B91C1C]'
              : task.priority === 'medium'
                ? 'text-[#B45309]'
                : 'text-[#475569]'
          }`}
        >
          {TASK_PRIORITY_LABELS[task.priority]}
        </span>
      </div>

      {task.description && (
        <p className="text-[13px] text-[#475569] leading-relaxed">{task.description}</p>
      )}

      {task.deliverableUrl && (
        <div className="text-[11px] text-[#047857] flex items-center gap-1">
          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span className="truncate">تم إرفاق مخرج التنفيذ</span>
        </div>
      )}

      <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[#475569]">
          المكلف: <strong className="text-[#0F172A]">{task.assigneeName}</strong>
        </span>
        <div className="flex items-center gap-1.5">
          {hasCouncilAccess && (
            <button
              type="button"
              onClick={() => onOpenDetail(task)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2E8F0] text-[11px] font-semibold text-[#0369A1] hover:bg-[#F0F9FF]"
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
              className="rounded-lg border border-[#CBD5E1] px-2 py-1 text-[11px] bg-[#F8FAFC]"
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
                className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC]"
                aria-label={`تعديل مهمة ${task.title}`}
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(task)}
                className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#B91C1C] hover:bg-[#FEF2F2]"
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
