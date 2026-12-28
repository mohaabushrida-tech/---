/**
 * مساحة فريق الاتحاد · المهام والأنشطة المرتبطة
 * أبرز الصادرات: TeamTaskDistributionModal
 */
import { CheckSquare, Users, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useAccessibleDialog } from '../../hooks/useAccessibleDialog';
import {
  createActivityTeamTasks,
  type TeamTaskDistributionItemInput,
} from '../../core/services/operationsService';
import type { TaskCapability, TaskPriority } from '../../types/itsu';
import { validateTaskInput } from '../../utils/rbac/rbac';
import { getTaskCapabilityMeta } from '../../utils/committees/taskWorkflow';
import type { AssignableTaskMember } from './TaskEditorModal';
import { useToast } from '../../core/ui/ToastProvider';

interface RoleTemplateDefinition {
  id: string;
  roleTitle: string;
  grantedCapability: TaskCapability;
  defaultPriority: TaskPriority;
  defaultDescription: string;
}

const BASE_ROLE_TEMPLATES: RoleTemplateDefinition[] = [
  {
    id: 'qr',
    roleTitle: 'تحضير المشاركين بماسح QR',
    grantedCapability: 'event_attendance_qr',
    defaultPriority: 'high',
    defaultDescription: 'استقبال الحضور ومسح بطاقات المشاركين إلكترونياً عبر ماسح QR.',
  },
  {
    id: 'media',
    roleTitle: 'التغطية الإعلامية والتصوير',
    grantedCapability: 'media_upload',
    defaultPriority: 'medium',
    defaultDescription: 'توثيق النشاط بالصور ورفع التغطية المعتمدة إلى المعرض الإعلامي.',
  },
  {
    id: 'certs',
    roleTitle: 'تصميم وإصدار الشهادات',
    grantedCapability: 'certificates_issue',
    defaultPriority: 'medium',
    defaultDescription: 'إعداد وتجهيز شهادات الشكر والمشاركة عبر استوديو الإعلام.',
  },
  {
    id: 'review',
    roleTitle: 'إدارة ومراجعة متقدمي المبادرة',
    grantedCapability: 'initiative_review',
    defaultPriority: 'high',
    defaultDescription: 'مراجعة طلبات الانضمام وتحديث حالة القبول والجلسات الميدانية.',
  },
  {
    id: 'logistics',
    roleTitle: 'تنسيق ولوجستيات ميدانية',
    grantedCapability: 'none',
    defaultPriority: 'medium',
    defaultDescription: 'تجهيز القاعة والاستقبال والمستلزمات اللوجستية قبل وأثناء التنفيذ.',
  },
];

interface DraftTeamTaskRow {
  id: string;
  roleTitle: string;
  enabled: boolean;
  title: string;
  assigneeUid: string;
  coAssigneeUids: string[];
  grantedCapability: TaskCapability;
  dueDate: string;
  priority: TaskPriority;
  description: string;
}

interface TeamTaskDistributionModalProps {
  open: boolean;
  activityType: 'event' | 'initiative';
  activityId: string;
  activityTitle: string;
  committeeId: string;
  committeeName: string;
  termLabel?: string;
  creatorUid: string;
  creatorName: string;
  assignableMembers: AssignableTaskMember[];
  onClose: () => void;
  onSuccess?: (createdCount: number) => void;
}

function getDefaultDueDate(): string {
  return new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
}

export function TeamTaskDistributionModal({
  open,
  activityType,
  activityId,
  activityTitle,
  committeeId,
  committeeName,
  termLabel,
  creatorUid,
  creatorName,
  assignableMembers,
  onClose,
  onSuccess,
}: TeamTaskDistributionModalProps) {
  const toast = useToast();
  const dialogRef = useRef<HTMLDivElement>(null);
  useAccessibleDialog(open, dialogRef, onClose);

  const templates = useMemo(
    () =>
      BASE_ROLE_TEMPLATES.filter((tpl) =>
        activityType === 'initiative' ? true : tpl.id !== 'review'
      ),
    [activityType]
  );

  const [rows, setRows] = useState<DraftTeamTaskRow[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const defaultMemberUid = assignableMembers[0]?.uid ?? '';
    const defaultDue = getDefaultDueDate();
    setFormError(null);
    setRows(
      templates.map((tpl, index) => ({
        id: tpl.id,
        roleTitle: tpl.roleTitle,
        enabled: index === 0,
        title: `${tpl.roleTitle} — ${activityTitle}`.trim(),
        assigneeUid: defaultMemberUid,
        coAssigneeUids: [],
        grantedCapability: tpl.grantedCapability,
        dueDate: defaultDue,
        priority: tpl.defaultPriority,
        description: tpl.defaultDescription,
      }))
    );
  }, [open, activityId, activityTitle, assignableMembers, templates]);

  if (!open) return null;

  const memberNameByUid = new Map(assignableMembers.map((m) => [m.uid, m.name]));

  const updateRow = (rowId: string, patch: Partial<DraftTeamTaskRow>) => {
    setRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, ...patch } : r))
    );
  };

  const toggleCoAssignee = (rowId: string, uid: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        const exists = r.coAssigneeUids.includes(uid);
        return {
          ...r,
          coAssigneeUids: exists
            ? r.coAssigneeUids.filter((id) => id !== uid)
            : [...r.coAssigneeUids, uid],
        };
      })
    );
  };

  const enabledRows = rows.filter((r) => r.enabled);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (enabledRows.length === 0) {
      setFormError('يرجى تفعيل دور واحد على الأقل لتوزيع المهام.');
      return;
    }

    const items: TeamTaskDistributionItemInput[] = [];
    for (const row of enabledRows) {
      const assigneeName = memberNameByUid.get(row.assigneeUid) ?? '';
      const err = validateTaskInput({
        title: row.title,
        committeeId,
        assigneeName,
        dueDate: row.dueDate,
      });
      if (err) {
        setFormError(`${row.roleTitle}: ${err}`);
        return;
      }
      const cleanCoUids = row.coAssigneeUids.filter((id) => id !== row.assigneeUid);
      items.push({
        title: row.title.trim(),
        description: row.description.trim(),
        assigneeUid: row.assigneeUid,
        assigneeName,
        coAssigneeUids: cleanCoUids,
        coAssigneeNames: cleanCoUids.map((id) => memberNameByUid.get(id) ?? 'عضو مساند'),
        grantedCapability: row.grantedCapability,
        dueDate: row.dueDate.trim(),
        priority: row.priority,
      });
    }

    setSubmitting(true);
    try {
      const createdIds = await createActivityTeamTasks({
        activityType,
        activityId,
        activityTitle,
        committeeId,
        committeeName,
        termLabel,
        creatorUid,
        creatorName,
        items,
      });
      toast.success(
        'تم توزيع مهام الفريق بنجاح',
        `أُسندت ${createdIds.length} مهام مع تفعيل الصلاحيات المؤقتة وإرسال الإشعارات الفورية.`
      );
      onSuccess?.(createdIds.length);
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'تعذر توزيع مهام الفريق حالياً.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="team-dist-modal-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="itsu-sheet-enter bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-t-2xl sm:rounded-xl sm:max-w-3xl w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-5 shadow-xl focus:outline-none"
      >
        <div
          className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#334155] mx-auto -mt-1.5 sm:hidden"
          aria-hidden="true"
        />
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#203959] pb-3.5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[#047857] dark:text-[#34D399]">
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>توزيع فريق التنفيذ بنقرتين · {committeeName}</span>
            </div>
            <h2
              id="team-dist-modal-title"
              className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              {activityType === 'event' ? 'فريق عمل الفعالية:' : 'فريق عمل المبادرة:'} {activityTitle}
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              اختر الأدوار المطلوبة وسيُفتح لكل عضو التخويل التشغيلي المناسب مؤقتاً حتى اعتماد مهمته.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
            aria-label="إغلاق نافذة توزيع الفريق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {formError && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5]"
          >
            {formError}
          </div>
        )}

        {assignableMembers.length === 0 ? (
          <div className="p-6 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] text-center text-xs text-[#475569] dark:text-[#94A3B8]">
            لا يوجد أعضاء معتمدون متاحون حالياً للتكليف في القائمة.
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959] border border-[#E2E8F0] dark:border-[#203959] rounded-xl overflow-hidden">
              {rows.map((row) => {
                const capMeta = getTaskCapabilityMeta(row.grantedCapability);
                const coCandidates = assignableMembers.filter((m) => m.uid !== row.assigneeUid);

                return (
                  <div
                    key={row.id}
                    className={`p-4 space-y-3 transition-colors ${
                      row.enabled
                        ? 'bg-white dark:bg-[#0E1C2F]'
                        : 'bg-[#F8FAFC]/70 dark:bg-[#0B1525] opacity-80'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={row.enabled}
                          onChange={(e) => updateRow(row.id, { enabled: e.target.checked })}
                          className="w-4 h-4 rounded border-[#CBD5E1]"
                        />
                        <span className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {row.roleTitle}
                        </span>
                      </label>
                      <span className="text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                        {capMeta.shortLabel}
                      </span>
                    </div>

                    {row.enabled && (
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
                        <div className="sm:col-span-6">
                          <label
                            htmlFor={`dist-title-${row.id}`}
                            className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1"
                          >
                            عنوان المهمة
                          </label>
                          <input
                            id={`dist-title-${row.id}`}
                            type="text"
                            value={row.title}
                            onChange={(e) => updateRow(row.id, { title: e.target.value })}
                            className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 text-xs"
                          />
                        </div>

                        <div className="sm:col-span-6">
                          <label
                            htmlFor={`dist-assignee-${row.id}`}
                            className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1"
                          >
                            المسؤول الرئيسي
                          </label>
                          <select
                            id={`dist-assignee-${row.id}`}
                            value={row.assigneeUid}
                            onChange={(e) => {
                              const nextUid = e.target.value;
                              updateRow(row.id, {
                                assigneeUid: nextUid,
                                coAssigneeUids: row.coAssigneeUids.filter((id) => id !== nextUid),
                              });
                            }}
                            className="w-full rounded-lg border border-[#0284C7]/50 dark:border-[#38BDF8]/40 bg-[#F0F9FF]/50 dark:bg-[#0C263B] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 text-xs font-medium"
                          >
                            {assignableMembers.map((m) => (
                              <option key={m.uid} value={m.uid}>
                                {m.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-4">
                          <label
                            htmlFor={`dist-due-${row.id}`}
                            className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1"
                          >
                            الموعد النهائي
                          </label>
                          <input
                            id={`dist-due-${row.id}`}
                            type="date"
                            dir="ltr"
                            value={row.dueDate}
                            onChange={(e) => updateRow(row.id, { dueDate: e.target.value })}
                            className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 text-xs font-mono-tabular"
                          />
                        </div>

                        <div className="sm:col-span-4">
                          <label
                            htmlFor={`dist-prio-${row.id}`}
                            className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1"
                          >
                            الأولوية
                          </label>
                          <select
                            id={`dist-prio-${row.id}`}
                            value={row.priority}
                            onChange={(e) =>
                              updateRow(row.id, { priority: e.target.value as TaskPriority })
                            }
                            className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 text-xs"
                          >
                            <option value="high">عالية</option>
                            <option value="medium">متوسطة</option>
                            <option value="low">اعتيادية</option>
                          </select>
                        </div>

                        <div className="sm:col-span-4 flex items-end">
                          <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-snug">
                            {capMeta.description}
                          </p>
                        </div>

                        {coCandidates.length > 0 && (
                          <div className="sm:col-span-12 space-y-1">
                            <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                              مساندون إضافيون (اختياري · {row.coAssigneeUids.length})
                            </div>
                            <div className="max-h-24 overflow-y-auto rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B1120] p-2 flex flex-wrap gap-2">
                              {coCandidates.map((cand) => {
                                const checked = row.coAssigneeUids.includes(cand.uid);
                                return (
                                  <label
                                    key={cand.uid}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] cursor-pointer border transition-colors ${
                                      checked
                                        ? 'border-[#0284C7] bg-[#F0F9FF] dark:bg-[#0C263B] text-[#0369A1] dark:text-[#38BDF8] font-semibold'
                                        : 'border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] text-[#334155] dark:text-[#CBD5E1]'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => toggleCoAssignee(row.id, cand.uid)}
                                      className="rounded border-[#CBD5E1]"
                                    />
                                    <span>{cand.name}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-xs text-[#475569] dark:text-[#94A3B8] font-mono-tabular">
                الأدوار المفعّلة للإسناد: {enabledRows.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] whitespace-nowrap"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting || enabledRows.length === 0}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                >
                  <CheckSquare className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {submitting
                      ? 'جارٍ توزيع المهام...'
                      : `اعتماد وإسناد (${enabledRows.length}) مهام`}
                  </span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
