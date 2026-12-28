/**
 * مساحة فريق الاتحاد · المهام والأنشطة المرتبطة
 * أبرز الصادرات: TasksViewMode، TASKS_VIEW_STORAGE_KEY، readStoredTasksView، STATUS_COLUMNS
 */
import type { TaskStatus } from '../../types/itsu';

export type TasksViewMode = 'board' | 'table' | 'timeline';

export const TASKS_VIEW_STORAGE_KEY = 'itsu_tasks_view_mode';

export function readStoredTasksView(): TasksViewMode {
  if (typeof window === 'undefined') return 'board';
  try {
    const val = window.localStorage.getItem(TASKS_VIEW_STORAGE_KEY);
    if (val === 'board' || val === 'table' || val === 'timeline') return val;
  } catch {
    // ignore storage errors
  }
  return 'board';
}

export const STATUS_COLUMNS: { status: TaskStatus; title: string; subtitle: string }[] = [
  {
    status: 'pending',
    title: 'قيد الإعداد',
    subtitle: 'المهام المسندة بانتظار استلام المكلف وبدء التنفيذ',
  },
  {
    status: 'in_progress',
    title: 'قيد التنفيذ',
    subtitle: 'المهام الجاري العمل عليها فعلياً',
  },
  {
    status: 'submitted_review',
    title: 'بانتظار الاعتماد',
    subtitle: 'مخرجات مسلّمة من الفريق وتنتظر اعتماد القيادة',
  },
  {
    status: 'completed',
    title: 'مكتملة ومعتمدة',
    subtitle: 'المهام التي تم إنجازها واعتمادها رسمياً',
  },
];
