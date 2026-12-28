/**
 * المنطق المساعد · الفعاليات والمبادرات والحضور
 * أبرز الصادرات: ActivityPlaybookType، PlaybookOptions، PlaybookTaskDraft، ActivityLifecycleStage، PLAYBOOK_TYPE_OPTIONS
 */
import type { CouncilTask, TaskCapability, TaskPriority } from '../../types/itsu';

export type ActivityPlaybookType = 'training_course' | 'event_competition' | 'campaign';

export interface PlaybookOptions {
  playbookType: ActivityPlaybookType;
  activityType: 'event' | 'initiative';
  activityTitle: string;
  startDateIso?: string;
  hasExternalTrainer: boolean;
  hasSponsors: boolean;
  hasCertificates: boolean;
  needsHallBooking: boolean;
}

export interface PlaybookTaskDraft {
  id: string;
  committeeId: string;
  committeeName: string;
  stageNumber: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  description: string;
  dueDateOffsetDays: number;
  dueDate: string;
  priority: TaskPriority;
  grantedCapability: TaskCapability;
}

export interface ActivityLifecycleStage {
  number: 1 | 2 | 3 | 4 | 5 | 6;
  label: string;
  status: 'completed' | 'active' | 'pending';
  detail: string;
}

export const PLAYBOOK_TYPE_OPTIONS: {
  id: ActivityPlaybookType;
  label: string;
  summary: string;
}[] = [
  {
    id: 'training_course',
    label: 'دورة تدريبية',
    summary: 'خطة من الإعداد والمحتوى حتى التسجيل والحضور وإصدار الشهادات.',
  },
  {
    id: 'event_competition',
    label: 'فعالية أو مسابقة',
    summary: 'تجهيز القاعة، التنظيم الميداني، التسجيل، التغطية، والتقرير الختامي.',
  },
  {
    id: 'campaign',
    label: 'حملة طلابية',
    summary: 'صياغة الرسائل، التصميم والنشر، المتابعة، وجمع النتائج في الأرشيف.',
  },
];

function computeDueDate(baseIso: string | undefined, offsetDays: number): string {
  const now = new Date();
  const parsed = baseIso ? new Date(baseIso) : null;
  const baseMs =
    parsed && !Number.isNaN(parsed.getTime()) ? parsed.getTime() : now.getTime() + 7 * 86400000;
  const targetMs = Math.max(now.getTime() + 86400000, baseMs + offsetDays * 86400000);
  return new Date(targetMs).toISOString().slice(0, 10);
}

/**
 * Generates conditional, committee-routed task drafts from a single initiative/event.
 * Follows the global student-union workflow model (CampusGroups / Rubric style):
 * answer 4 simple yes/no questions and only the needed committees get tasks.
 */
export function buildActivityPlaybookTasks(options: PlaybookOptions): PlaybookTaskDraft[] {
  const title = options.activityTitle.trim() || 'نشاط طلابي';
  const base = options.startDateIso;
  const tasks: PlaybookTaskDraft[] = [];

  if (options.playbookType === 'training_course') {
    tasks.push({
      id: 'academic_plan',
      committeeId: 'academic',
      committeeName: 'اللجنة العلمية والأكاديمية',
      stageNumber: 2,
      title: `إعداد خطة ومحاور دورة: ${title}`,
      description: 'تحديد المحاور الزمنية، المخرجات المطلوبة، والملفات العلمية للطلبة.',
      dueDateOffsetDays: -10,
      dueDate: computeDueDate(base, -10),
      priority: 'high',
      grantedCapability: 'none',
    });

    if (options.hasExternalTrainer) {
      tasks.push({
        id: 'pr_trainer',
        committeeId: 'pr',
        committeeName: 'لجنة العلاقات العامة',
        stageNumber: 2,
        title: `التنسيق مع المدرب وتأكيد الموعد: ${title}`,
        description: 'التواصل مع المدرب، تأكيد جدول الجلسات، وحفظ خطاب الدعوة في الأرشيف الرسمي.',
        dueDateOffsetDays: -8,
        dueDate: computeDueDate(base, -8),
        priority: 'high',
        grantedCapability: 'none',
      });
    }
  }

  if (options.playbookType === 'event_competition') {
    tasks.push({
      id: 'activities_run',
      committeeId: 'activities',
      committeeName: 'لجنة الأنشطة والفعاليات',
      stageNumber: 3,
      title: `خطة التنظيم وتوزيع المنظمين: ${title}`,
      description: 'إعداد جدول اليوم، توزيع المناوبات، ومتابعة الاستعدادات الميدانية.',
      dueDateOffsetDays: -5,
      dueDate: computeDueDate(base, -5),
      priority: 'high',
      grantedCapability: 'none',
    });
  }

  if (options.hasSponsors) {
    tasks.push({
      id: 'pr_sponsors',
      committeeId: 'pr',
      committeeName: 'لجنة العلاقات العامة',
      stageNumber: 3,
      title: `متابعة الرعاة والجهات الداعمة: ${title}`,
      description: 'التواصل مع الجهات الداعمة وتثبيت الالتزامات، ورفع أي خطاب رسمي إلى الأرشيف.',
      dueDateOffsetDays: -7,
      dueDate: computeDueDate(base, -7),
      priority: 'high',
      grantedCapability: 'none',
    });
  }

  if (options.needsHallBooking) {
    tasks.push({
      id: 'activities_hall',
      committeeId: 'activities',
      committeeName: 'لجنة الأنشطة والفعاليات',
      stageNumber: 3,
      title: `حجز القاعة والمعدات: ${title}`,
      description: 'تأكيد توفر القاعة دون تعارض، وتجهيز الصوتيات والعرض والضيافة إن وجدت.',
      dueDateOffsetDays: -6,
      dueDate: computeDueDate(base, -6),
      priority: 'high',
      grantedCapability: 'none',
    });
  }

  tasks.push({
    id: 'tech_registration',
    committeeId: 'technical',
    committeeName: 'اللجنة التقنية',
    stageNumber: 4,
    title: `تجهيز التسجيل ورموز QR: ${title}`,
    description: 'تفعيل رابط التسجيل، إعداد بطاقات الحضور ورموز QR، ودعم الجلسات تقنياً.',
    dueDateOffsetDays: -4,
    dueDate: computeDueDate(base, -4),
    priority: 'medium',
    grantedCapability: 'event_attendance_qr',
  });

  if (options.activityType === 'initiative') {
    tasks.push({
      id: 'initiative_screening',
      committeeId: 'academic',
      committeeName: 'اللجنة العلمية والأكاديمية',
      stageNumber: 4,
      title: `مراجعة طلبات التسجيل: ${title}`,
      description: 'فرز المتقدمين برقم القيد وإصدار بطاقات القبول قبل بدء النشاط.',
      dueDateOffsetDays: -2,
      dueDate: computeDueDate(base, -2),
      priority: 'high',
      grantedCapability: 'initiative_review',
    });
  }

  tasks.push({
    id: 'media_promo',
    committeeId: 'media',
    committeeName: 'لجنة الإعلام والهوية',
    stageNumber: 4,
    title: `التصميم والإعلان والتغطية: ${title}`,
    description: 'إعداد تصميم الإعلان الرسمي، نشره في القنوات المعتمدة، وتوثيق الصور.',
    dueDateOffsetDays: -3,
    dueDate: computeDueDate(base, -3),
    priority: 'medium',
    grantedCapability: 'media_upload',
  });

  if (options.hasCertificates) {
    tasks.push({
      id: 'media_certs',
      committeeId: 'media',
      committeeName: 'لجنة الإعلام والهوية',
      stageNumber: 6,
      title: `إصدار الشهادات وتجهيز التقرير: ${title}`,
      description: 'إصدار شهادات المشاركة للحاضرين وإعداد ملخص ختامي للأرشيف.',
      dueDateOffsetDays: 2,
      dueDate: computeDueDate(base, 2),
      priority: 'medium',
      grantedCapability: 'certificates_issue',
    });
  }

  return tasks;
}

/**
 * Computes the 6-stage lifecycle tracker for an event or initiative
 * using real linked tasks and activity status.
 */
export function computeActivityLifecycleStages(params: {
  linkedTasks: CouncilTask[];
  isPublishedToStudents: boolean;
  isFinished: boolean;
  hasArchiveReport?: boolean;
}): ActivityLifecycleStage[] {
  const activeTasks = params.linkedTasks.filter((t) => t.status !== 'cancelled');
  const completedTasks = activeTasks.filter((t) => t.status === 'completed');
  const totalCount = activeTasks.length;
  const doneCount = completedTasks.length;

  const uniqueCommittees = new Set(activeTasks.map((t) => t.committeeId || t.committeeName));
  const doneCommittees = new Set(
    activeTasks
      .filter((t) => t.status === 'completed')
      .map((t) => t.committeeId || t.committeeName)
  );

  const prepComplete = totalCount > 0 && doneCount === totalCount;
  const stage2Done = totalCount > 0 || params.isPublishedToStudents;
  const stage3Done = prepComplete || params.isFinished;
  const stage4Done = params.isPublishedToStudents || params.isFinished;
  const stage5Done = params.isFinished;
  const stage6Done = Boolean(params.hasArchiveReport);

  return [
    {
      number: 1,
      label: 'الخطة',
      status: 'completed',
      detail: 'تم إنشاء الملف الأساسي',
    },
    {
      number: 2,
      label: 'توزيع المهام',
      status: stage2Done ? 'completed' : 'active',
      detail: totalCount > 0 ? `${totalCount} مهمة موزّعة` : 'جاهز لتوليد خطة العمل',
    },
    {
      number: 3,
      label: 'التجهيز',
      status: stage3Done ? 'completed' : totalCount > 0 ? 'active' : 'pending',
      detail:
        totalCount > 0
          ? `${doneCommittees.size} من ${uniqueCommittees.size} لجان أنجزت`
          : 'بانتظار توزيع المهام',
    },
    {
      number: 4,
      label: 'النشر للطلبة',
      status: stage4Done ? 'completed' : stage3Done ? 'active' : 'pending',
      detail: stage4Done ? 'متاح للتسجيل والاطلاع' : 'قيد الإعداد الداخلي',
    },
    {
      number: 5,
      label: 'التنفيذ',
      status: stage5Done ? 'completed' : stage4Done ? 'active' : 'pending',
      detail: stage5Done ? 'اكتمل التنفيذ' : 'الحضور والمتابعة',
    },
    {
      number: 6,
      label: 'الأرشيف',
      status: stage6Done ? 'completed' : stage5Done ? 'active' : 'pending',
      detail: stage6Done ? 'موثّق في الأرشيف' : 'التقرير والختام',
    },
  ];
}
