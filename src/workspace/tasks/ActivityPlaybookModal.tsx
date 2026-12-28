/**
 * مساحة فريق الاتحاد · المهام والأنشطة المرتبطة
 * أبرز الصادرات: ActivityPlaybookModal
 */
import { CheckSquare, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useAccessibleDialog } from '../../hooks/useAccessibleDialog';
import { createCouncilTask } from '../../core/services/domain/tasksService';
import type { Committee } from '../../types/itsu';
import {
  buildActivityPlaybookTasks,
  PLAYBOOK_TYPE_OPTIONS,
  type ActivityPlaybookType,
} from '../../utils/activities/activityPlaybook';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import { useToast } from '../../core/ui/ToastProvider';

interface ActivityPlaybookModalProps {
  open: boolean;
  activityType: 'event' | 'initiative';
  activityId: string;
  activityTitle: string;
  startDateIso?: string;
  committees: Committee[];
  creatorUid: string;
  creatorName: string;
  onClose: () => void;
  onCreated?: (count: number) => void;
}

export function ActivityPlaybookModal({
  open,
  activityType,
  activityId,
  activityTitle,
  startDateIso,
  committees,
  creatorUid,
  creatorName,
  onClose,
  onCreated,
}: ActivityPlaybookModalProps) {
  const toast = useToast();
  const dialogRef = useRef<HTMLDivElement>(null);
  useAccessibleDialog(open, dialogRef, onClose);

  const [playbookType, setPlaybookType] = useState<ActivityPlaybookType>(
    activityType === 'initiative' ? 'training_course' : 'event_competition'
  );
  const [hasExternalTrainer, setHasExternalTrainer] = useState(activityType === 'initiative');
  const [hasSponsors, setHasSponsors] = useState(false);
  const [hasCertificates, setHasCertificates] = useState(true);
  const [needsHallBooking, setNeedsHallBooking] = useState(true);
  const [disabledIds, setDisabledIds] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPlaybookType(activityType === 'initiative' ? 'training_course' : 'event_competition');
    setHasExternalTrainer(activityType === 'initiative');
    setHasSponsors(false);
    setHasCertificates(true);
    setNeedsHallBooking(true);
    setDisabledIds({});
  }, [open, activityType, activityId]);

  const draftTasks = useMemo(
    () =>
      buildActivityPlaybookTasks({
        playbookType,
        activityType,
        activityTitle,
        startDateIso,
        hasExternalTrainer,
        hasSponsors,
        hasCertificates,
        needsHallBooking,
      }),
    [
      playbookType,
      activityType,
      activityTitle,
      startDateIso,
      hasExternalTrainer,
      hasSponsors,
      hasCertificates,
      needsHallBooking,
    ]
  );

  const selectedTasks = draftTasks.filter((t) => !disabledIds[t.id]);

  if (!open) return null;

  const toggleDraft = (id: string) => {
    setDisabledIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resolveCommitteeMeta = (committeeId: string, fallbackName: string) => {
    const found = committees.find((c) => c.id === committeeId);
    return {
      committeeId: found?.id ?? committeeId,
      committeeName: found?.name ?? fallbackName,
      assigneeUid: found?.headUid?.trim() || creatorUid,
      assigneeName: found?.headName?.trim() || creatorName,
    };
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (selectedTasks.length === 0) {
      toast.error('اختر مهمة واحدة على الأقل');
      return;
    }

    setSubmitting(true);
    try {
      let createdCount = 0;
      for (const task of selectedTasks) {
        const target = resolveCommitteeMeta(task.committeeId, task.committeeName);
        await createCouncilTask({
          title: task.title,
          description: task.description,
          committeeId: target.committeeId,
          committeeName: target.committeeName,
          assigneeUid: target.assigneeUid,
          assigneeName: target.assigneeName,
          grantedCapability: task.grantedCapability,
          dueDate: task.dueDate,
          priority: task.priority,
          linkedEventId: activityType === 'event' ? activityId : undefined,
          linkedEventTitle: activityType === 'event' ? activityTitle : undefined,
          linkedInitiativeId: activityType === 'initiative' ? activityId : undefined,
          linkedInitiativeTitle: activityType === 'initiative' ? activityTitle : undefined,
          createdByUid: creatorUid,
        });
        createdCount += 1;
      }
      toast.success('تم إنشاء خطة العمل', `تم توزيع ${createdCount} مهمة على اللجان تلقائياً.`);
      onCreated?.(createdCount);
      onClose();
    } catch (err) {
      toast.error('تعذر إنشاء المهام', formatFirestoreUiError(err, 'تحقق من صلاحياتك ثم حاول مجدداً.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-playbook-title"
    >
      <div
        ref={dialogRef}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#CBD5E1] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E2E8F0] dark:border-[#203959] bg-white/95 dark:bg-[#0E1C2F]/95">
          <div className="min-w-0">
            <h2
              id="activity-playbook-title"
              className="font-display text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
              <span className="truncate">توليد خطة عمل تلقائية</span>
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate mt-0.5">
              {activityTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#13263E]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-5 text-xs">
          {/* Step 1: Playbook Type */}
          <div className="space-y-2">
            <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">1. نوع النشاط</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {PLAYBOOK_TYPE_OPTIONS.map((opt) => {
                const active = playbookType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPlaybookType(opt.id)}
                    className={`rounded-xl border p-3 text-right transition-colors ${
                      active
                        ? 'border-[#0284C7] bg-[#F0F9FF] dark:bg-[#0B2238] text-[#0F172A] dark:text-white'
                        : 'border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B1726] text-[#475569] dark:text-[#CBD5E1] hover:border-[#94A3B8]'
                    }`}
                  >
                    <div className="font-bold text-xs">{opt.label}</div>
                    <p className="mt-1 text-[11px] leading-relaxed opacity-85">{opt.summary}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: 4 Simple Conditional Questions */}
          <div className="space-y-2">
            <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              2. احتياجات النشاط (تُنشئ المهام المطلوبة فقط)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="flex items-center gap-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] px-3 py-2.5 cursor-pointer hover:bg-[#F8FAFC] dark:hover:bg-[#13263E]">
                <input
                  type="checkbox"
                  checked={hasExternalTrainer}
                  onChange={(e) => setHasExternalTrainer(e.target.checked)}
                  className="accent-[#0284C7] w-4 h-4"
                />
                <span className="font-semibold text-[#0F172A] dark:text-[#E2E8F0]">مدرب أو ضيف خارجي</span>
              </label>
              <label className="flex items-center gap-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] px-3 py-2.5 cursor-pointer hover:bg-[#F8FAFC] dark:hover:bg-[#13263E]">
                <input
                  type="checkbox"
                  checked={hasSponsors}
                  onChange={(e) => setHasSponsors(e.target.checked)}
                  className="accent-[#0284C7] w-4 h-4"
                />
                <span className="font-semibold text-[#0F172A] dark:text-[#E2E8F0]">رعاة أو جهات داعمة</span>
              </label>
              <label className="flex items-center gap-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] px-3 py-2.5 cursor-pointer hover:bg-[#F8FAFC] dark:hover:bg-[#13263E]">
                <input
                  type="checkbox"
                  checked={needsHallBooking}
                  onChange={(e) => setNeedsHallBooking(e.target.checked)}
                  className="accent-[#0284C7] w-4 h-4"
                />
                <span className="font-semibold text-[#0F172A] dark:text-[#E2E8F0]">حجز قاعة ومعدات</span>
              </label>
              <label className="flex items-center gap-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] px-3 py-2.5 cursor-pointer hover:bg-[#F8FAFC] dark:hover:bg-[#13263E]">
                <input
                  type="checkbox"
                  checked={hasCertificates}
                  onChange={(e) => setHasCertificates(e.target.checked)}
                  className="accent-[#0284C7] w-4 h-4"
                />
                <span className="font-semibold text-[#0F172A] dark:text-[#E2E8F0]">إصدار شهادات مشاركة</span>
              </label>
            </div>
          </div>

          {/* Step 3: Generated Tasks Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                3. المهام التي ستُوزَّع على اللجان ({selectedTasks.length})
              </div>
              <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                تُسند تلقائياً لرئيس كل لجنة (أو لك إن لم يُعيَّن)
              </span>
            </div>
            <ul className="divide-y divide-[#E2E8F0] dark:divide-[#203959] rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B1726]">
              {draftTasks.map((draft) => {
                const enabled = !disabledIds[draft.id];
                const meta = resolveCommitteeMeta(draft.committeeId, draft.committeeName);
                return (
                  <li key={draft.id} className="p-3 flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={() => toggleDraft(draft.id)}
                      className="mt-0.5 accent-[#0284C7] w-4 h-4 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`font-bold ${
                            enabled
                              ? 'text-[#0F172A] dark:text-[#F8FAFC]'
                              : 'line-through text-[#94A3B8]'
                          }`}
                        >
                          {draft.title}
                        </span>
                        <span className="font-mono-tabular text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {draft.dueDate}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        {meta.committeeName} · {meta.assigneeName}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-[#203959]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[#334155] dark:text-[#CBD5E1] font-semibold hover:bg-[#F8FAFC] dark:hover:bg-[#13263E]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting || selectedTasks.length === 0}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold disabled:opacity-50"
            >
              <CheckSquare className="w-4 h-4" aria-hidden="true" />
              <span>
                {submitting
                  ? 'جارٍ التوزيع...'
                  : `إنشاء وتوزيع ${selectedTasks.length} مهمة`}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
