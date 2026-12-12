import { Send, X } from 'lucide-react';
import type { FormEvent } from 'react';
import type { CouncilTask, TaskComment, TaskStatus, UserRole } from '../../types/itsu';
import { getTaskStatusLabel } from '../../utils/metrics';
import { canUpdateTaskStatus } from '../../utils/rbac';

interface TaskDetailModalProps {
  detailTask: CouncilTask | null;
  userUid: string | null;
  userRole: UserRole;
  hasCouncilAccess: boolean;
  taskComments: TaskComment[];
  commentBody: string;
  commentError: string | null;
  commentBusy: boolean;
  deliverableUrl: string;
  deliverableNote: string;
  deliverableStatus: TaskStatus;
  deliverableError: string | null;
  deliverableSuccess: string | null;
  deliverableBusy: boolean;
  onChangeDeliverableUrl: (val: string) => void;
  onChangeDeliverableNote: (val: string) => void;
  onChangeDeliverableStatus: (val: TaskStatus) => void;
  onChangeCommentBody: (val: string) => void;
  onSubmitDeliverable: (e: FormEvent) => void;
  onSubmitComment: (e: FormEvent) => void;
  onClose: () => void;
}

export function TaskDetailModal({
  detailTask,
  userUid,
  userRole,
  hasCouncilAccess,
  taskComments,
  commentBody,
  commentError,
  commentBusy,
  deliverableUrl,
  deliverableNote,
  deliverableStatus,
  deliverableError,
  deliverableSuccess,
  deliverableBusy,
  onChangeDeliverableUrl,
  onChangeDeliverableNote,
  onChangeDeliverableStatus,
  onChangeCommentBody,
  onSubmitDeliverable,
  onSubmitComment,
  onClose,
}: TaskDetailModalProps) {
  if (!detailTask) return null;

  const canEditDeliverable = Boolean(
    userUid &&
      canUpdateTaskStatus({
        role: userRole,
        userUid,
        assigneeUid: detailTask.assigneeUid,
        currentStatus: detailTask.status,
      })
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-detail-title"
      onClick={onClose}
    >
      <div
        className="itsu-sheet-enter bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-t-2xl sm:rounded-xl sm:max-w-2xl w-full p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-6 shadow-xl max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#334155] mx-auto -mt-1.5 sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#203959] pb-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
              {detailTask.committeeName} · الموعد:{' '}
              <span className="font-mono-tabular">{detailTask.dueDate}</span>
            </div>
            <h3 id="task-detail-title" className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {detailTask.title}
            </h3>
            <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              المكلّف بالتنفيذ: <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{detailTask.assigneeName}</strong>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
            aria-label="إغلاق تفاصيل المهمة"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {detailTask.description && (
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed bg-[#F8FAFC] dark:bg-[#102238] p-3.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959]">
            {detailTask.description}
          </p>
        )}

        <div className="space-y-3 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
          <h4 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            مخرجات المهمة وتسليم الإنجاز
          </h4>

          {deliverableError && (
            <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
              {deliverableError}
            </div>
          )}
          {deliverableSuccess && (
            <div role="status" className="p-3 rounded-lg bg-[#ECFDF5] dark:bg-[#0B2922] border border-[#A7F3D0] dark:border-[#155E4B] text-xs text-[#047857] dark:text-[#6EE7B7]">
              {deliverableSuccess}
            </div>
          )}

          {canEditDeliverable ? (
            <form onSubmit={onSubmitDeliverable} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="deliv-url" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    رابط المخرج أو الملف (اختياري)
                  </label>
                  <input
                    id="deliv-url"
                    type="url"
                    dir="ltr"
                    value={deliverableUrl}
                    onChange={(e) => onChangeDeliverableUrl(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular text-left"
                  />
                </div>
                <div>
                  <label htmlFor="deliv-status" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    تحديث الحالة
                  </label>
                  <select
                    id="deliv-status"
                    value={deliverableStatus}
                    onChange={(e) => onChangeDeliverableStatus(e.target.value as TaskStatus)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs bg-white"
                  >
                    <option value="pending">قيد الإعداد / متأخرة</option>
                    <option value="in_progress">قيد التنفيذ</option>
                    <option value="completed">مكتملة</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="deliv-note" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                  ملاحظة التسليم أو ملخص الإنجاز
                </label>
                <textarea
                  id="deliv-note"
                  rows={2}
                  value={deliverableNote}
                  onChange={(e) => onChangeDeliverableNote(e.target.value)}
                  placeholder="ملخص ما تم تنفيذه أو الملاحظات المرفقة..."
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={deliverableBusy}
                  className="px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
                >
                  {deliverableBusy ? 'جارٍ الحفظ...' : 'حفظ المخرج وتحديث المهمة'}
                </button>
              </div>
            </form>
          ) : (
            <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] text-xs space-y-1.5">
              <div>
                <span className="text-[#475569] dark:text-[#94A3B8]">الحالة: </span>
                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{getTaskStatusLabel(detailTask.status)}</strong>
              </div>
              {detailTask.deliverableUrl && (
                <div>
                  <span className="text-[#475569] dark:text-[#94A3B8]">رابط المخرج: </span>
                  <a
                    href={detailTask.deliverableUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono-tabular text-[#0369A1] dark:text-[#38BDF8] underline break-all"
                    dir="ltr"
                  >
                    {detailTask.deliverableUrl}
                  </a>
                </div>
              )}
              {detailTask.deliverableNote && (
                <div className="text-[#0F172A] dark:text-[#F1F5F9]">ملاحظة التسليم: {detailTask.deliverableNote}</div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-3 pt-4 border-t border-[#E2E8F0] dark:border-[#203959]">
          <h4 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            سجل التعليقات والمتابعة ({taskComments.length})
          </h4>

          {taskComments.length === 0 ? (
            <div className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] text-center text-xs text-[#475569] dark:text-[#94A3B8]">
              لا توجد تعليقات متابعة على هذه المهمة بعد.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-56 overflow-y-auto">
              {taskComments.map((comment) => (
                <div
                  key={comment.id}
                  className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {comment.authorName}{' '}
                      <span className="font-normal text-[#0369A1] dark:text-[#38BDF8]">({comment.authorRoleLabel})</span>
                    </span>
                    <span className="font-mono-tabular text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      {comment.createdAt.slice(0, 10)}
                    </span>
                  </div>
                  <p className="text-[#475569] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">{comment.body}</p>
                </div>
              ))}
            </div>
          )}

          {hasCouncilAccess && userUid && (
            <form onSubmit={onSubmitComment} className="space-y-2 pt-2">
              {commentError && (
                <div role="alert" className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                  {commentError}
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={commentBody}
                  onChange={(e) => onChangeCommentBody(e.target.value)}
                  placeholder="أضف تعليقاً أو تحديثاً حول سير المهمة..."
                  aria-label="إضافة تعليق على المهمة"
                  className="flex-1 rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={commentBusy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1] disabled:opacity-50 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>إرسال</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
