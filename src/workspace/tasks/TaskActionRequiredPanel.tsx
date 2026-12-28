/**
 * مساحة فريق الاتحاد · المهام والأنشطة المرتبطة
 * أبرز الصادرات: TaskActionQueueData، TaskActionRequiredPanel
 */
import { AlertCircle, CheckCircle2, Play } from 'lucide-react';
import type { CouncilTask } from '../../types/itsu';
import { isTaskOverdue } from '../../utils/management/metrics';

export interface TaskActionQueueData {
  totalCount: number;
  unaccepted: CouncilTask[];
  awaitingReview: CouncilTask[];
  urgentOrOverdue: CouncilTask[];
}

interface TaskActionRequiredPanelProps {
  actionQueue: TaskActionQueueData;
  lifecycleBusy: boolean;
  onAcceptTask: (task: CouncilTask) => void;
  onApproveTask: (task: CouncilTask) => void;
  onOpenDetail: (taskId: string) => void;
}

export function TaskActionRequiredPanel({
  actionQueue,
  lifecycleBusy,
  onAcceptTask,
  onApproveTask,
  onOpenDetail,
}: TaskActionRequiredPanelProps) {
  return (
    <section
      aria-label="مطلوب منك الآن"
      className="bg-white dark:bg-[#0E1C2F] border border-[#0284C7]/45 dark:border-[#38BDF8]/40 rounded-xl p-4 sm:p-5 space-y-3 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0] dark:border-[#203959]">
        <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          <AlertCircle className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
          <span>مطلوب منك الآن ({actionQueue.totalCount})</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold">
          {actionQueue.unaccepted.length > 0 && (
            <span className="text-[#047857] dark:text-[#34D399]">
              بانتظار استلامك: <span className="font-mono-tabular">{actionQueue.unaccepted.length}</span>
            </span>
          )}
          {actionQueue.awaitingReview.length > 0 && (
            <span className="text-[#7C3AED] dark:text-[#C4B5FD]">
              بانتظار اعتمادك: <span className="font-mono-tabular">{actionQueue.awaitingReview.length}</span>
            </span>
          )}
          {actionQueue.urgentOrOverdue.length > 0 && (
            <span className="text-[#B91C1C] dark:text-[#FCA5A5]">
              عاجلة / متأخرة: <span className="font-mono-tabular">{actionQueue.urgentOrOverdue.length}</span>
            </span>
          )}
        </div>
      </div>

      <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
        {actionQueue.unaccepted.slice(0, 4).map((task) => (
          <div
            key={`accept-${task.id}`}
            className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2.5 text-xs"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#047857] dark:text-[#34D399]">
                تكليف جديد بانتظار الاستلام · {task.committeeName}
              </div>
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                {task.title}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={lifecycleBusy}
                onClick={() => onAcceptTask(task)}
                className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#047857] text-white text-[11px] font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
              >
                <Play className="w-3 h-3" aria-hidden="true" />
                <span>استلمت المهمة — بدء</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenDetail(task.id)}
                className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap"
              >
                التفاصيل
              </button>
            </div>
          </div>
        ))}

        {actionQueue.awaitingReview.slice(0, 4).map((task) => (
          <div
            key={`review-${task.id}`}
            className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2.5 text-xs"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#7C3AED] dark:text-[#C4B5FD]">
                مخرجات جاهزة للمراجعة · {task.assigneeName}
              </div>
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                {task.title}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={lifecycleBusy}
                onClick={() => onApproveTask(task)}
                className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#047857] text-white text-[11px] font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
              >
                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                <span>اعتماد الإنجاز</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenDetail(task.id)}
                className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] whitespace-nowrap"
              >
                مراجعة المخرجات
              </button>
            </div>
          </div>
        ))}

        {actionQueue.urgentOrOverdue.slice(0, 3).map((task) => (
          <div
            key={`urgent-${task.id}`}
            className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2.5 text-xs"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                {isTaskOverdue(task.dueDate, task.status)
                  ? `متأخرة (${task.dueDate})`
                  : `أولوية عالية (${task.dueDate})`}{' '}
                · {task.assigneeName}
              </div>
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                {task.title}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenDetail(task.id)}
              className="min-h-[34px] px-3 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap shrink-0"
            >
              فتح المهمة
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
