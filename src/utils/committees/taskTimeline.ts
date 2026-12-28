/**
 * المنطق المساعد · اللجان والمهام واستوديوهات العمل
 * أبرز الصادرات: TaskTimelineBucketId، TaskTimelineBucket، groupTasksByTimeline
 */
import type { CouncilTask } from '../../types/itsu';
import { normalizeDateInputValue } from '../management/metrics';

export type TaskTimelineBucketId = 'overdue' | 'today' | 'this_week' | 'later' | 'unscheduled';

export interface TaskTimelineBucket {
  id: TaskTimelineBucketId;
  label: string;
  hint: string;
  tasks: CouncilTask[];
}

const BUCKET_META: Record<TaskTimelineBucketId, { label: string; hint: string }> = {
  overdue: {
    label: 'متأخرة وتحتاج متابعة',
    hint: 'تجاوزت الموعد المحدد ولم تُعتمد بعد',
  },
  today: {
    label: 'مستحقة اليوم',
    hint: 'الأولوية القصوى للإنجاز اليوم',
  },
  this_week: {
    label: 'خلال هذا الأسبوع',
    hint: 'خلال الأيام السبعة القادمة',
  },
  later: {
    label: 'لاحقاً',
    hint: 'مهام مجدولة لما بعد هذا الأسبوع',
  },
  unscheduled: {
    label: 'بلا موعد محدد',
    hint: 'مهام مرنة أو قيد الجدولة',
  },
};

export function groupTasksByTimeline(
  tasks: CouncilTask[],
  referenceDate: Date = new Date()
): TaskTimelineBucket[] {
  const todayStr = `${referenceDate.getFullYear()}-${String(referenceDate.getMonth() + 1).padStart(2, '0')}-${String(referenceDate.getDate()).padStart(2, '0')}`;
  const todayMs = new Date(`${todayStr}T00:00:00`).getTime();
  const weekMs = todayMs + 7 * 24 * 60 * 60 * 1000;

  const grouped: Record<TaskTimelineBucketId, CouncilTask[]> = {
    overdue: [],
    today: [],
    this_week: [],
    later: [],
    unscheduled: [],
  };

  for (const task of tasks) {
    const normalized = normalizeDateInputValue(task.dueDate);
    if (!normalized) {
      grouped.unscheduled.push(task);
      continue;
    }
    const dueMs = new Date(`${normalized}T00:00:00`).getTime();
    if (Number.isNaN(dueMs)) {
      grouped.unscheduled.push(task);
      continue;
    }
    const isFinished = task.status === 'completed' || task.status === 'cancelled';
    if (dueMs < todayMs) {
      if (!isFinished) {
        grouped.overdue.push(task);
      } else {
        grouped.unscheduled.push(task);
      }
    } else if (dueMs === todayMs) {
      grouped.today.push(task);
    } else if (dueMs <= weekMs) {
      grouped.this_week.push(task);
    } else {
      grouped.later.push(task);
    }
  }

  const order: TaskTimelineBucketId[] = ['overdue', 'today', 'this_week', 'later', 'unscheduled'];
  return order
    .map((id) => ({
      id,
      label: BUCKET_META[id].label,
      hint: BUCKET_META[id].hint,
      tasks: [...grouped[id]].sort((a, b) =>
        (normalizeDateInputValue(a.dueDate) || '9999').localeCompare(
          normalizeDateInputValue(b.dueDate) || '9999'
        )
      ),
    }))
    .filter((bucket) => bucket.tasks.length > 0);
}
