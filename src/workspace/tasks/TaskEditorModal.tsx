/**
 * مساحة فريق الاتحاد · المهام والأنشطة المرتبطة
 * أبرز الصادرات: AssignableTaskMember، TaskEditorModal
 */
import { CheckSquare, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { useAccessibleDialog } from '../../hooks/useAccessibleDialog';
import type {
  AcademicEvent,
  Committee,
  CouncilTask,
  Initiative,
  TaskCapability,
  TaskForce,
  TaskMilestone,
  TaskPriority,
  TaskStatus,
  UserRole,
} from '../../types/itsu';
import { getTaskStatusLabel } from '../../utils/management/metrics';
import {
  TASK_CAPABILITY_DEFINITIONS,
  getAllowedNextTaskStatuses,
  getTaskCapabilityMeta,
  getWorkloadLevelLabel,
  type MemberWorkloadStats,
} from '../../utils/committees/taskWorkflow';
import type { TaskPermissionDiagnosis } from '../../utils/committees/taskRuleDiagnostics';

export interface AssignableTaskMember {
  uid: string;
  name: string;
  label: string;
  committeeId?: string;
}

interface TaskEditorModalProps {
  open: boolean;
  editingTask: CouncilTask | null;
  committees: Committee[];
  taskForces: TaskForce[];
  events: AcademicEvent[];
  initiatives: Initiative[];
  scopedCommitteeId: string | null;
  userRole: UserRole;
  assignableMembers: AssignableTaskMember[];
  workloadMap?: Map<string, MemberWorkloadStats>;
  formError: string | null;
  formDiagnosis?: TaskPermissionDiagnosis | null;
  canRepairTask?: boolean;
  repairBusy?: boolean;
  onRepairTask?: () => void;
  submitting: boolean;
  title: string;
  description: string;
  committeeId: string;
  assigneeId: string;
  coAssigneeUids: string[];
  grantedCapability: TaskCapability;
  dueDate: string;
  priority: TaskPriority;
  taskStatus: TaskStatus;
  milestones: TaskMilestone[];
  taskForceId: string;
  linkedEventId: string;
  linkedInitiativeId: string;
  onChangeTitle: (val: string) => void;
  onChangeDescription: (val: string) => void;
  onChangeCommitteeId: (val: string) => void;
  onChangeAssigneeId: (val: string) => void;
  onChangeCoAssigneeUids: (uids: string[]) => void;
  onChangeGrantedCapability: (cap: TaskCapability) => void;
  onChangeDueDate: (val: string) => void;
  onChangePriority: (val: TaskPriority) => void;
  onChangeTaskStatus: (val: TaskStatus) => void;
  onChangeMilestones: (items: TaskMilestone[]) => void;
  onChangeTaskForceId: (val: string) => void;
  onChangeLinkedEventId: (val: string) => void;
  onChangeLinkedInitiativeId: (val: string) => void;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
}

export function TaskEditorModal({
  open,
  editingTask,
  committees,
  taskForces,
  events,
  initiatives,
  scopedCommitteeId,
  userRole,
  assignableMembers,
  workloadMap,
  formError,
  formDiagnosis = null,
  canRepairTask = false,
  repairBusy = false,
  onRepairTask,
  submitting,
  title,
  description,
  committeeId,
  assigneeId,
  coAssigneeUids,
  grantedCapability,
  dueDate,
  priority,
  taskStatus,
  milestones,
  taskForceId,
  linkedEventId,
  linkedInitiativeId,
  onChangeTitle,
  onChangeDescription,
  onChangeCommitteeId,
  onChangeAssigneeId,
  onChangeCoAssigneeUids,
  onChangeGrantedCapability,
  onChangeDueDate,
  onChangePriority,
  onChangeTaskStatus,
  onChangeMilestones,
  onChangeTaskForceId,
  onChangeLinkedEventId,
  onChangeLinkedInitiativeId,
  onClose,
  onSubmit,
}: TaskEditorModalProps) {
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [showOptionalLinks, setShowOptionalLinks] = useState(false);
  const dialogRef = useRef<HTMLFormElement>(null);
  useAccessibleDialog(open, dialogRef, onClose);

  if (!open) return null;

  const isLinksVisible =
    showOptionalLinks || Boolean(taskForceId || linkedEventId || linkedInitiativeId);
  const coAssigneeCandidates = assignableMembers.filter((m) => m.uid !== assigneeId);
  const capabilityMeta = getTaskCapabilityMeta(grantedCapability);

  const toggleCoAssignee = (uid: string) => {
    if (coAssigneeUids.includes(uid)) {
      onChangeCoAssigneeUids(coAssigneeUids.filter((id) => id !== uid));
    } else {
      onChangeCoAssigneeUids([...coAssigneeUids, uid]);
    }
  };

  const allowedStatuses = editingTask
    ? getAllowedNextTaskStatuses(editingTask.status, userRole)
    : (['pending'] as TaskStatus[]);

  const handleAddMilestone = () => {
    const clean = newMilestoneTitle.trim();
    if (clean.length < 2) return;
    onChangeMilestones([
      ...milestones,
      {
        id: `ms_${Date.now()}_${milestones.length + 1}`,
        title: clean,
        completed: false,
      },
    ]);
    setNewMilestoneTitle('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-task-title"
      onClick={onClose}
    >
      <form
        ref={dialogRef}
        tabIndex={-1}
        onSubmit={onSubmit}
        onClick={(e) => e.stopPropagation()}
        className="itsu-sheet-enter bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-t-2xl sm:rounded-xl sm:max-w-xl w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4 shadow-xl focus:outline-none"
      >
        <div
          className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#334155] mx-auto -mt-1.5 sm:hidden"
          aria-hidden="true"
        />
        <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-3.5">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
            <h3
              id="create-task-title"
              className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]"
            >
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
          <div
            role="alert"
            className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5] space-y-2"
          >
            <p>{formError}</p>
            {formDiagnosis && formDiagnosis.reasons.length > 0 && (
              <div className="pt-2 border-t border-[#FECACA] dark:border-[#7F1D1D] space-y-1.5">
                <p className="font-bold">نتيجة الفحص الفوري للمهمة:</p>
                <ul className="list-disc pr-4 space-y-1 leading-relaxed">
                  {formDiagnosis.reasons.map((reason, idx) => (
                    <li key={idx}>{reason}</li>
                  ))}
                </ul>
                {canRepairTask && formDiagnosis.isSchemaMismatch && onRepairTask && (
                  <button
                    type="button"
                    disabled={repairBusy}
                    onClick={onRepairTask}
                    className="mt-1.5 min-h-[36px] inline-flex items-center px-3.5 py-1.5 rounded-lg bg-[#B91C1C] text-white text-xs font-bold hover:bg-[#991B1B] disabled:opacity-50"
                  >
                    {repairBusy ? 'جارٍ إصلاح سجل المهمة...' : 'إصلاح وإعادة بناء سجل المهمة'}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label
              htmlFor="tsk-title"
              className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
            >
              عنوان المهمة
            </label>
            <input
              id="tsk-title"
              type="text"
              value={title}
              onChange={(e) => onChangeTitle(e.target.value)}
              placeholder="مثال: تجهيز وتنظيم ورشة الأمن السيبراني"
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            />
          </div>

          <div>
            <label
              htmlFor="tsk-assignee"
              className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
            >
              توكيل لشخص واحد (العضو المكلف)
            </label>
            <select
              id="tsk-assignee"
              value={assigneeId}
              onChange={(e) => onChangeAssigneeId(e.target.value)}
              className="w-full rounded-lg border border-[#0284C7]/60 dark:border-[#38BDF8]/50 bg-[#F0F9FF]/50 dark:bg-[#0C263B] dark:text-[#F1F5F9] px-3 py-2 text-sm font-medium focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            >
              {assignableMembers.length === 0 ? (
                <option value="">لا يوجد أعضاء مجلس نشطين حالياً</option>
              ) : (
                assignableMembers.map((m) => {
                  const wl = workloadMap?.get(m.uid);
                  const countText = wl ? ` · ${wl.activeCount} نشطة` : ' · متفرغ';
                  return (
                    <option key={m.uid} value={m.uid}>
                      {m.label}
                      {countText}
                    </option>
                  );
                })
              )}
            </select>
            {assigneeId && workloadMap && (() => {
              const wl = workloadMap.get(assigneeId) ?? {
                activeCount: 0,
                overdueCount: 0,
                highPriorityCount: 0,
                level: 'free' as const,
              };
              const toneClass =
                wl.level === 'overloaded'
                  ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                  : wl.level === 'busy'
                    ? 'text-[#B45309] dark:text-[#FBBF24]'
                    : 'text-[#047857] dark:text-[#34D399]';
              return (
                <p className={`text-[11px] font-semibold mt-1.5 font-mono-tabular ${toneClass}`}>
                  عبء العضو الحالي: {getWorkloadLevelLabel(wl.level)} ({wl.activeCount} مهمة نشطة
                  {wl.overdueCount > 0 ? ` · ${wl.overdueCount} متأخرة` : ''})
                  {wl.level === 'overloaded' ? ' — يُنصح بتوزيع المهمة' : ''}
                </p>
              );
            })()}
          </div>

          <div>
            <label
              htmlFor="tsk-comm"
              className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
            >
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

          {coAssigneeCandidates.length > 0 && (
            <div className="sm:col-span-2 space-y-1.5">
              <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                فريق مساند للمهمة (اختياري · {coAssigneeUids.length})
              </div>
              <div className="max-h-28 overflow-y-auto rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B1120] p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {coAssigneeCandidates.map((cand) => {
                  const wl = workloadMap?.get(cand.uid);
                  return (
                    <label
                      key={cand.uid}
                      className="flex items-center justify-between gap-2 text-xs text-[#0F172A] dark:text-[#E2E8F0] cursor-pointer px-2 py-1 rounded hover:bg-white dark:hover:bg-[#13253E]"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={coAssigneeUids.includes(cand.uid)}
                          onChange={() => toggleCoAssignee(cand.uid)}
                          className="rounded border-[#CBD5E1] shrink-0"
                        />
                        <span className="truncate">{cand.name}</span>
                      </span>
                      <span
                        className={`text-[11px] font-mono-tabular shrink-0 ${
                          wl?.level === 'overloaded'
                            ? 'text-[#B91C1C] dark:text-[#FCA5A5] font-bold'
                            : wl?.level === 'busy'
                              ? 'text-[#B45309] dark:text-[#FBBF24] font-semibold'
                              : 'text-[#64748B] dark:text-[#94A3B8]'
                        }`}
                      >
                        {wl ? `${wl.activeCount} نشطة` : '0'}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="sm:col-span-2 p-3.5 rounded-lg bg-[#F0F9FF]/70 dark:bg-[#0C263B]/60 border border-[#BAE6FD] dark:border-[#1E496D] space-y-2">
            <label
              htmlFor="tsk-capability"
              className="flex items-center gap-1.5 text-xs font-bold text-[#0369A1] dark:text-[#7DD3FC]"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>التخويل التشغيلي المؤقت أثناء المهمة</span>
            </label>
            <select
              id="tsk-capability"
              value={grantedCapability}
              onChange={(e) => onChangeGrantedCapability(e.target.value as TaskCapability)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs font-medium"
            >
              {TASK_CAPABILITY_DEFINITIONS.map((cap) => (
                <option key={cap.key} value={cap.key}>
                  {cap.label}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
              {capabilityMeta.description}
            </p>
            {(grantedCapability === 'event_attendance_qr' ||
              grantedCapability === 'initiative_review') &&
              !linkedEventId &&
              !linkedInitiativeId && (
                <p className="text-[11px] font-semibold text-[#B45309] dark:text-[#FBBF24]">
                  تنبيه: اختر الفعالية أو المبادرة المرتبطة أدناه لتوجيه الصلاحية المؤقتة إلى النشاط الصحيح.
                </p>
              )}
          </div>

          <div>
            <label
              htmlFor="tsk-due"
              className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
            >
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
            <label
              htmlFor="tsk-prio"
              className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
            >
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
              <label
                htmlFor="tsk-status"
                className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
              >
                الحالة الحالية
              </label>
              <select
                id="tsk-status"
                value={taskStatus}
                disabled={allowedStatuses.length <= 1}
                onChange={(e) => onChangeTaskStatus(e.target.value as TaskStatus)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm bg-white disabled:opacity-75"
              >
                {allowedStatuses.map((st) => (
                  <option key={st} value={st}>
                    {getTaskStatusLabel(st)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="sm:col-span-2">
            <label
              htmlFor="tsk-desc"
              className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
            >
              تفاصيل ونطاق المهمة (اختياري)
            </label>
            <textarea
              id="tsk-desc"
              rows={2}
              value={description}
              onChange={(e) => onChangeDescription(e.target.value)}
              placeholder="اكتب وصفاً واضحاً للمهمة والنتائج المطلوبة..."
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            />
          </div>

          <div className="sm:col-span-2 p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                نقاط التحقق والبنود التنفيذية ({milestones.length})
              </span>
              <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                تساعد العضو على تتبع ما تم إنجازه خطوة بخطوة
              </span>
            </div>

            {milestones.length > 0 && (
              <ul className="space-y-1.5">
                {milestones.map((ms, idx) => (
                  <li
                    key={ms.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#203959] px-3 py-1.5 text-xs"
                  >
                    <span className="text-[#0F172A] dark:text-[#F1F5F9] font-medium">
                      <span className="font-mono-tabular text-[#64748B] ml-1.5">{idx + 1}.</span>
                      {ms.title}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeMilestones(milestones.filter((item) => item.id !== ms.id))
                      }
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D]"
                      aria-label={`حذف البند ${ms.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newMilestoneTitle}
                onChange={(e) => setNewMilestoneTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddMilestone();
                  }
                }}
                placeholder="مثال: حجز القاعة وإصدار الإعلان..."
                aria-label="عنوان نقطة تحقق جديدة"
                className="flex-1 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={handleAddMilestone}
                className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold whitespace-nowrap hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة بند</span>
              </button>
            </div>
          </div>

          <div className="sm:col-span-2 pt-1">
            <button
              type="button"
              onClick={() => setShowOptionalLinks((prev) => !prev)}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:border-[#0284C7]"
            >
              <span>ربط بنشاط آخر أو لجنة مؤقتة (اختياري)</span>
              <span>{isLinksVisible ? 'إخفاء ▲' : 'عرض ▼'}</span>
            </button>

            {isLinksVisible && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-3">
                <div>
                  <label
                    htmlFor="tsk-tf"
                    className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1"
                  >
                    لجنة مؤقتة
                  </label>
                  <select
                    id="tsk-tf"
                    value={taskForceId}
                    onChange={(e) => onChangeTaskForceId(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2.5 py-2 text-xs bg-white"
                  >
                    <option value="">بدون ربط</option>
                    {taskForces.map((tf) => (
                      <option key={tf.id} value={tf.id}>
                        {tf.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="tsk-evt"
                    className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1"
                  >
                    فعالية
                  </label>
                  <select
                    id="tsk-evt"
                    value={linkedEventId}
                    onChange={(e) => onChangeLinkedEventId(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2.5 py-2 text-xs bg-white"
                  >
                    <option value="">بدون ربط</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="tsk-ini"
                    className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1"
                  >
                    مبادرة
                  </label>
                  <select
                    id="tsk-ini"
                    value={linkedInitiativeId}
                    onChange={(e) => onChangeLinkedInitiativeId(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2.5 py-2 text-xs bg-white"
                  >
                    <option value="">بدون ربط</option>
                    {initiatives.map((ini) => (
                      <option key={ini.id} value={ini.id}>
                        {ini.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-[#203959]">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
          >
            {editingTask ? 'حفظ التعديلات' : 'إسناد المهمة'}
          </button>
        </div>
      </form>
    </div>
  );
}
