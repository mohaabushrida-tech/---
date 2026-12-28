/**
 * مساحة فريق الاتحاد · المهام والأنشطة المرتبطة
 * أبرز الصادرات: LinkedActivityTasksPanel
 */
import {
  Award,
  Camera,
  CheckCircle2,
  CheckSquare,
  FilePlus2,
  ListTodo,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { usePortalContext } from '../../context/PortalContext';
import type {
  CouncilTask,
  MediaStudioPrefill,
  MediaStudioTab,
  NewsDraftPrefill,
  TaskPrefill,
} from '../../types/itsu';
import { computeActivityLifecycleStages } from '../../utils/activities/activityPlaybook';
import { ActivityLifecycleStrip } from './ActivityLifecycleStrip';
import { ActivityPlaybookModal } from './ActivityPlaybookModal';

interface LinkedActivityTasksPanelProps {
  kind: 'event' | 'initiative';
  activityId: string;
  activityTitle: string;
  activitySummary?: string;
  activityDateLabel?: string;
  committeeId?: string;
  committeeName?: string;
  participantLines?: string[];
  tasks: CouncilTask[];
  canManage: boolean;
  onOpenTask?: (taskId: string) => void;
  onOpenActivityTask?: (prefill: TaskPrefill) => void;
  onOpenNewsDraft?: (prefill: NewsDraftPrefill) => void;
  onSelectMediaStudioTab?: (tab: MediaStudioTab, prefill?: MediaStudioPrefill) => void;
}

const TASK_STATUS_LABEL: Record<CouncilTask['status'], string> = {
  pending: 'قيد الإعداد',
  in_progress: 'قيد التنفيذ',
  submitted_review: 'بانتظار الاعتماد',
  completed: 'مكتملة ومعتمدة',
  cancelled: 'ملغاة',
};

export function LinkedActivityTasksPanel({
  kind,
  activityId,
  activityTitle,
  activitySummary,
  activityDateLabel,
  committeeId,
  committeeName,
  participantLines = [],
  tasks,
  canManage,
  onOpenTask,
  onOpenActivityTask,
  onOpenNewsDraft,
  onSelectMediaStudioTab,
}: LinkedActivityTasksPanelProps) {
  const { committees, authUser, userProfile, archiveDocs } = usePortalContext();
  const [playbookOpen, setPlaybookOpen] = useState(false);

  const linkedTasks = tasks.filter((task) =>
    kind === 'event'
      ? task.linkedEventId === activityId
      : task.linkedInitiativeId === activityId
  );

  const activeTasks = linkedTasks.filter((t) => t.status !== 'cancelled');
  const completedCount = activeTasks.filter((t) => t.status === 'completed').length;
  const hasArchiveReport = archiveDocs.some(
    (doc) => doc.title.includes(activityTitle) || doc.summary.includes(activityTitle)
  );
  const stages = computeActivityLifecycleStages({
    linkedTasks,
    isPublishedToStudents: true,
    isFinished: activeTasks.length > 0 && completedCount === activeTasks.length,
    hasArchiveReport,
  });

  if (!canManage && activeTasks.length === 0) {
    return null;
  }

  const handleAddTask = () => {
    if (!onOpenActivityTask) return;
    onOpenActivityTask(
      kind === 'event'
        ? {
            linkedEventId: activityId,
            committeeId,
            title: `متابعة وتنظيم: ${activityTitle}`,
          }
        : {
            linkedInitiativeId: activityId,
            committeeId,
            title: `تنفيذ ومتابعة مبادرة: ${activityTitle}`,
          }
    );
  };

  const handleDraftReport = () => {
    if (!onOpenNewsDraft) return;
    const kindLabel = kind === 'event' ? 'الفعالية' : 'المبادرة';
    const dateLine = activityDateLabel ? `\nتاريخ التنفيذ: ${activityDateLabel}` : '';
    const committeeLine = committeeName ? `\nالجهة المنظمة: ${committeeName}` : '';
    const tasksLine =
      activeTasks.length > 0
        ? `\nإنجاز المهام التنفيذية المرتبطة: تم إنجاز ${completedCount} من أصل ${activeTasks.length} مهام.`
        : '';
    const summaryText = activitySummary?.trim()
      ? `${activitySummary.trim().slice(0, 180)}`
      : `تقرير إنجاز حول ${kindLabel}: ${activityTitle}`;

    onOpenNewsDraft({
      title: `تقرير إنجاز: ${activityTitle}`,
      summary: summaryText,
      body: `نُفِّذت ${kindLabel} «${activityTitle}» ضمن أنشطة اتحاد طلبة كلية تقنية المعلومات.${dateLine}${committeeLine}${tasksLine}\n\nأبرز المخرجات والنتائج:\n- `,
      category: 'تقرير إنجاز',
      committeeId,
    });
  };

  const handleIssueCertificates = () => {
    if (!onSelectMediaStudioTab) return;
    onSelectMediaStudioTab('certificates', {
      eventTitle: activityTitle,
      committeeName,
      dateLabel: activityDateLabel,
      batchRecipientsText: participantLines.join('\n'),
      mode: participantLines.length > 1 ? 'batch' : 'single',
    });
  };

  return (
    <div className="mt-3 rounded-xl border border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#0D1E35] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#E2E8F0]">
          <ListTodo className="w-4 h-4 text-[#0369A1] dark:text-[#38BDF8]" />
          <span>سير التنفيذ والمهام المرتبطة</span>
          {activeTasks.length > 0 && (
            <span className="font-mono-tabular text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
              · منجز {completedCount} من {activeTasks.length}
            </span>
          )}
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-1.5">
            {authUser?.uid && (
              <button
                type="button"
                onClick={() => setPlaybookOpen(true)}
                className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-[11px] font-bold transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>خطة عمل تلقائية</span>
              </button>
            )}
            {onOpenActivityTask && (
              <button
                type="button"
                onClick={handleAddTask}
                className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 rounded-lg border border-[#0369A1]/30 bg-white dark:bg-[#0F2540] text-[#0369A1] dark:text-[#38BDF8] text-[11px] font-bold hover:bg-[#F0F9FF] dark:hover:bg-[#133254] transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>مهمة لهذا النشاط</span>
              </button>
            )}
            {onSelectMediaStudioTab && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    onSelectMediaStudioTab('gallery', {
                      projectTag: committeeName || activityTitle,
                      photoTitle: `تغطية: ${activityTitle}`,
                      eventTitle: activityTitle,
                    })
                  }
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#0F2540] text-[#334155] dark:text-[#CBD5E1] text-[11px] font-semibold hover:bg-[#F1F5F9] dark:hover:bg-[#173052] transition-colors"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>توثيق صور</span>
                </button>
                <button
                  type="button"
                  onClick={handleIssueCertificates}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#0F2540] text-[#334155] dark:text-[#CBD5E1] text-[11px] font-semibold hover:bg-[#F1F5F9] dark:hover:bg-[#173052] transition-colors"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>إصدار الشهادات</span>
                </button>
              </>
            )}
            {onOpenNewsDraft && (
              <button
                type="button"
                onClick={handleDraftReport}
                className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 rounded-lg border border-[#059669]/35 bg-[#ECFDF5] dark:bg-[#064E3B]/30 text-[#047857] dark:text-[#34D399] text-[11px] font-bold hover:bg-[#D1FAE5] dark:hover:bg-[#065F46]/40 transition-colors"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>مسودة تقرير إنجاز</span>
              </button>
            )}
          </div>
        )}
      </div>

      <ActivityLifecycleStrip stages={stages} />

      {activeTasks.length === 0 ? (
        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
          لا توجد مهام مرتبطة بهذا النشاط بعد. استخدم «خطة عمل تلقائية» لتوزيع المهام على اللجان المطلوبة دفعة واحدة.
        </p>
      ) : (
        <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F] rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-white dark:bg-[#0B192C]">
          {activeTasks.slice(0, 5).map((task) => {
            const isDone = task.status === 'completed';
            return (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => onOpenTask?.(task.id)}
                  className="w-full px-3 py-2 flex items-center justify-between gap-2 text-right hover:bg-[#F8FAFC] dark:hover:bg-[#10243E] transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399] shrink-0" />
                    ) : (
                      <CheckSquare className="w-3.5 h-3.5 text-[#0369A1] dark:text-[#38BDF8] shrink-0" />
                    )}
                    <span
                      className={`text-xs truncate ${
                        isDone
                          ? 'line-through text-[#64748B] dark:text-[#94A3B8]'
                          : 'font-semibold text-[#0F172A] dark:text-[#E2E8F0]'
                      }`}
                    >
                      {task.title}
                    </span>
                  </span>
                  <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] shrink-0">
                    {TASK_STATUS_LABEL[task.status]}
                  </span>
                </button>
              </li>
            );
          })}
          {activeTasks.length > 5 && (
            <li className="px-3 py-1.5 text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono-tabular">
              و {activeTasks.length - 5} مهام أخرى مرتبطة...
            </li>
          )}
        </ul>
      )}

      {authUser?.uid && (
        <ActivityPlaybookModal
          open={playbookOpen}
          activityType={kind}
          activityId={activityId}
          activityTitle={activityTitle}
          committees={committees}
          creatorUid={authUser.uid}
          creatorName={userProfile?.fullName ?? authUser.displayName ?? 'منسّق النشاط'}
          onClose={() => setPlaybookOpen(false)}
        />
      )}
    </div>
  );
}
