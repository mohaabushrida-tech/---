import { CheckSquare, X } from 'lucide-react';
import type { FormEvent } from 'react';
import type { Committee, CouncilTask, TaskPriority, TaskStatus } from '../../types/itsu';

export interface AssignableTaskMember {
  uid: string;
  name: string;
  label: string;
}

interface TaskEditorModalProps {
  open: boolean;
  editingTask: CouncilTask | null;
  committees: Committee[];
  scopedCommitteeId: string | null;
  assignableMembers: AssignableTaskMember[];
  formError: string | null;
  submitting: boolean;
  title: string;
  description: string;
  committeeId: string;
  assigneeId: string;
  dueDate: string;
  priority: TaskPriority;
  taskStatus: TaskStatus;
  onChangeTitle: (val: string) => void;
  onChangeDescription: (val: string) => void;
  onChangeCommitteeId: (val: string) => void;
  onChangeAssigneeId: (val: string) => void;
  onChangeDueDate: (val: string) => void;
  onChangePriority: (val: TaskPriority) => void;
  onChangeTaskStatus: (val: TaskStatus) => void;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
}

export function TaskEditorModal({
  open,
  editingTask,
  committees,
  scopedCommitteeId,
  assignableMembers,
  formError,
  submitting,
  title,
  description,
  committeeId,
  assigneeId,
  dueDate,
  priority,
  taskStatus,
  onChangeTitle,
  onChangeDescription,
  onChangeCommitteeId,
  onChangeAssigneeId,
  onChangeDueDate,
  onChangePriority,
  onChangeTaskStatus,
  onClose,
  onSubmit,
}: TaskEditorModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-task-title"
      onClick={onClose}
    >
      <form
        onSubmit={onSubmit}
        onClick={(e) => e.stopPropagation()}
        className="itsu-sheet-enter bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-t-2xl sm:rounded-xl sm:max-w-lg w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4 shadow-xl"
      >
        <div className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#334155] mx-auto -mt-1.5 sm:hidden" aria-hidden="true" />
        <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-3.5">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
            <h3 id="create-task-title" className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {editingTask ? 'تعديل بيانات المهمة' : 'إسناد مهمة جديدة لعضو مجلس'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {formError && (
          <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label htmlFor="tsk-title" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
              عنوان المهمة
            </label>
            <input
              id="tsk-title"
              type="text"
              value={title}
              onChange={(e) => onChangeTitle(e.target.value)}
              placeholder="مثال: تحديث بوابة الأرشفة السحابية"
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            />
          </div>

          <div>
            <label htmlFor="tsk-comm" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
              اللجنة المسؤولة
            </label>
            <select
              id="tsk-comm"
              value={scopedCommitteeId ?? committeeId}
              disabled={Boolean(scopedCommitteeId)}
              onChange={(e) => onChangeCommitteeId(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm bg-white disabled:bg-[#F8FAFC] dark:disabled:bg-[#13253E] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            >
              {committees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tsk-assignee" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
              العضو المكلف بالتنفيذ
            </label>
            <select
              id="tsk-assignee"
              value={assigneeId}
              onChange={(e) => onChangeAssigneeId(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            >
              {assignableMembers.length === 0 ? (
                <option value="">لا يوجد أعضاء مجلس نشطين حالياً</option>
              ) : (
                assignableMembers.map((m) => (
                  <option key={m.uid} value={m.uid}>
                    {m.label}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label htmlFor="tsk-due" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
              تاريخ التسليم / الموعد النهائي
            </label>
            <input
              id="tsk-due"
              type="date"
              dir="ltr"
              value={dueDate}
              onChange={(e) => onChangeDueDate(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3.5 py-2 text-sm font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            />
          </div>

          <div>
            <label htmlFor="tsk-prio" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
              الأولوية
            </label>
            <select
              id="tsk-prio"
              value={priority}
              onChange={(e) => onChangePriority(e.target.value as TaskPriority)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            >
              <option value="high">عالية</option>
              <option value="medium">متوسطة</option>
              <option value="low">اعتيادية</option>
            </select>
          </div>

          {editingTask && (
            <div className="sm:col-span-2">
              <label htmlFor="tsk-status" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                الحالة الحالية
              </label>
              <select
                id="tsk-status"
                value={taskStatus}
                onChange={(e) => onChangeTaskStatus(e.target.value as TaskStatus)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm bg-white"
              >
                <option value="pending">قيد الإعداد</option>
                <option value="in_progress">قيد التنفيذ</option>
                <option value="completed">مكتملة</option>
              </select>
            </div>
          )}

          <div className="sm:col-span-2">
            <label htmlFor="tsk-desc" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
              وصف المهمة (اختياري)
            </label>
            <textarea
              id="tsk-desc"
              rows={2}
              value={description}
              onChange={(e) => onChangeDescription(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-[#203959]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46]"
          >
            {editingTask ? 'حفظ التعديلات' : 'إسناد المهمة'}
          </button>
        </div>
      </form>
    </div>
  );
}
