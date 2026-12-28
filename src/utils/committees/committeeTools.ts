/**
 * المنطق المساعد · اللجان والمهام واستوديوهات العمل
 * أبرز الصادرات: ACADEMIC_SEMESTERS، ACADEMIC_RESOURCE_TYPES، getSemesterLabel، getAcademicResourceTypeLabel، isValidHttpsUrl
 */
import type {
  AcademicEvent,
  AcademicResourceType,
  Committee,
  CommitteeResourceItem,
  CommitteeResourceKind,
  CommitteeResourceStatus,
  CouncilTask,
  Initiative,
  MemberDirectoryEntry,
  NewsPost,
  PrPartnerRecord,
  PrPartnerStatus,
  UserRole,
} from '../../types/itsu';

export const ACADEMIC_SEMESTERS: { value: string; label: string }[] = [
  { value: '1', label: 'الفصل الأول' },
  { value: '2', label: 'الفصل الثاني' },
  { value: '3', label: 'الفصل الثالث' },
  { value: '4', label: 'الفصل الرابع' },
  { value: '5', label: 'الفصل الخامس' },
  { value: '6', label: 'الفصل السادس' },
  { value: '7', label: 'الفصل السابع' },
  { value: '8', label: 'الفصل الثامن' },
  { value: 'general', label: 'عام / مشترك' },
];

export const ACADEMIC_RESOURCE_TYPES: { value: AcademicResourceType; label: string }[] = [
  { value: 'summary', label: 'ملخص مقرر' },
  { value: 'past_exams', label: 'أسئلة امتحانات سابقة' },
  { value: 'video', label: 'شرح عملي / فيديو' },
  { value: 'project', label: 'مشروع / تطبيق' },
  { value: 'reference', label: 'مرجع / كتاب' },
];

export function getSemesterLabel(semester?: string): string {
  if (!semester) return 'عام / مشترك';
  return ACADEMIC_SEMESTERS.find((s) => s.value === semester)?.label ?? semester;
}

export function getAcademicResourceTypeLabel(type?: AcademicResourceType): string {
  if (!type) return 'مصدر أكاديمي';
  return ACADEMIC_RESOURCE_TYPES.find((t) => t.value === type)?.label ?? 'مصدر أكاديمي';
}

export function isValidHttpsUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.length > 500) return false;
  if (!/^https:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

export function normalizeOptionalHttpsUrl(raw?: string): {
  valid: boolean;
  value?: string;
  error?: string;
} {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return { valid: true, value: undefined };
  if (!isValidHttpsUrl(trimmed)) {
    return {
      valid: false,
      error: 'يجب أن يبدأ الرابط بـ https:// ويكون عنواناً صالحاً.',
    };
  }
  return { valid: true, value: trimmed };
}

export function getResourceKindLabel(kind: CommitteeResourceKind): string {
  switch (kind) {
    case 'tech_project':
      return 'مشروع / مستودع تقني';
    case 'academic_resource':
      return 'مصدر أكاديمي';
    default:
      return 'رابط ومرجع عام';
  }
}

export function getResourceStatusLabel(status: CommitteeResourceStatus): string {
  switch (status) {
    case 'planning':
      return 'قيد المراجعة';
    case 'active':
      return 'نشط';
    case 'published':
      return 'معتمد ومنشور';
    case 'revision':
      return 'يحتاج تعديل';
  }
}

export function getPrPartnerStatusLabel(status: PrPartnerStatus): string {
  switch (status) {
    case 'new':
      return 'جديد';
    case 'in_contact':
      return 'قيد التواصل';
    case 'negotiating':
      return 'مفاوضات';
    case 'confirmed':
      return 'مؤكد';
    case 'paused':
      return 'متوقف مؤقتاً';
  }
}

export function resolveCommitteeToolMode(
  committeeId?: string,
  committeeName?: string
): 'tech' | 'academic' | 'pr' | 'activities' | 'media' | 'presidency' | 'general' {
  const id = (committeeId ?? '').trim().toLowerCase();
  const name = (committeeName ?? '').trim();
  if (id === 'presidency' || name.includes('رئاس') || name.includes('تنفيذ')) {
    return 'presidency';
  }
  if (id === 'technical' || name.includes('تقن') || name.includes('رقم')) {
    return 'tech';
  }
  if (id === 'academic' || name.includes('علم') || name.includes('أكاد')) {
    return 'academic';
  }
  if (id === 'pr' || name.includes('علاق')) {
    return 'pr';
  }
  if (id === 'activities' || name.includes('أنشط') || name.includes('فعال')) {
    return 'activities';
  }
  if (id === 'media' || name.includes('إعلام') || name.includes('هوي')) {
    return 'media';
  }
  return 'general';
}

export function formatFriendlyCompletionSummary(
  completed: number,
  total: number,
  emptyLabel: string
): { headline: string; detail: string; isEmpty: boolean } {
  const safeTotal = Math.max(0, Math.floor(total));
  const safeDone = Math.max(0, Math.min(safeTotal, Math.floor(completed)));
  if (safeTotal === 0) {
    return {
      headline: 'بداية جديدة',
      detail: emptyLabel,
      isEmpty: true,
    };
  }
  const pct = Math.round((safeDone / safeTotal) * 100);
  return {
    headline: `${safeDone} / ${safeTotal}`,
    detail: `نسبة الإنجاز ${pct}%`,
    isEmpty: false,
  };
}

export interface CommitteeHandoverSummary {
  committeeName: string;
  generatedAtLabel: string;
  headName: string;
  deputyName?: string;
  activeMembersCount: number;
  openTasks: CouncilTask[];
  completedTasksCount: number;
  upcomingEvents: AcademicEvent[];
  activeInitiatives: Initiative[];
  resources: CommitteeResourceItem[];
  partners: PrPartnerRecord[];
}

export function buildCommitteeHandoverSummary(params: {
  committee: Committee;
  members: MemberDirectoryEntry[];
  tasks: CouncilTask[];
  events: AcademicEvent[];
  initiatives: Initiative[];
  resources?: CommitteeResourceItem[];
  partners?: PrPartnerRecord[];
  now?: Date;
}): CommitteeHandoverSummary {
  const { committee, members, tasks, events, initiatives, resources = [], partners = [] } = params;
  const now = params.now ?? new Date();
  const cTasks = tasks.filter(
    (t) => t.committeeId === committee.id && t.status !== 'cancelled'
  );
  const openTasks = cTasks.filter((t) => t.status !== 'completed');
  const completedTasksCount = cTasks.filter((t) => t.status === 'completed').length;
  const upcomingEvents = events.filter(
    (e) => e.committeeId === committee.id && e.status !== 'completed'
  );
  const activeInitiatives = initiatives.filter(
    (i) => i.committeeId === committee.id && i.status !== 'ended'
  );
  const committeeMembers = members.filter(
    (m) => m.membershipStatus === 'active' && m.committeeInterest === committee.name
  );

  return {
    committeeName: committee.name,
    generatedAtLabel: now.toLocaleDateString('ar-LY', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    headName: committee.headName,
    deputyName: committee.deputyHeadName,
    activeMembersCount: committeeMembers.length,
    openTasks,
    completedTasksCount,
    upcomingEvents,
    activeInitiatives,
    resources: resources.filter((r) => r.committeeId === committee.id),
    partners: partners.filter((p) => p.committeeId === committee.id),
  };
}

export type QuickStartActionKind =
  | 'tasks'
  | 'tools'
  | 'events'
  | 'resources'
  | 'media_studio'
  | 'handover';

export interface QuickStartStep {
  id: string;
  title: string;
  hint: string;
  actionLabel: string;
  actionKind: QuickStartActionKind;
}

export function getCommitteeQuickStartSteps(
  role: UserRole,
  toolMode: ReturnType<typeof resolveCommitteeToolMode>
): QuickStartStep[] {
  if (role === 'super_admin' || role === 'executive') {
    return [
      {
        id: 'inspect',
        title: 'راجع أداء اللجنة ومهامها',
        hint: 'تأكد من توزيع المهام النشطة ومواعيد التسليم على الأعضاء.',
        actionLabel: 'فتح المهام',
        actionKind: 'tasks',
      },
      {
        id: 'tools',
        title: 'تحقق من أدوات ومصادر اللجنة',
        hint: 'يمكنك إضافة أو تحديث موارد أي لجنة مباشرة بصلاحيات الرئاسة.',
        actionLabel: 'الانتقال للأدوات',
        actionKind: 'tools',
      },
      {
        id: 'handover',
        title: 'اطبع ورقة التسليم عند نهاية الفصل',
        hint: 'تحفظ المهام المفتوحة، الفعاليات، والمصادر للمسؤول القادم.',
        actionLabel: 'معاينة ورقة التسليم',
        actionKind: 'handover',
      },
    ];
  }

  if (toolMode === 'academic') {
    return [
      {
        id: 'add_res',
        title: 'أضف ملخصات أو شروحات المقررات',
        hint: 'أي مصدر منشور يظهر مباشرة للطلبة في بنك المقررات والمصادر.',
        actionLabel: 'فتح بنك المقررات',
        actionKind: 'resources',
      },
      {
        id: 'tag',
        title: 'حدد القسم والفصل الدراسي بوضوح',
        hint: 'ليسهل على الطالب تصفية المقرر الصحيح بسرعة.',
        actionLabel: 'إدارة المصادر',
        actionKind: 'tools',
      },
      {
        id: 'report',
        title: 'وثّق الأنشطة العلمية بتقارير إنجاز',
        hint: 'اربط الورش والندوات بالمهام ثم حوّلها لمسودة خبر رسمي.',
        actionLabel: 'عرض الفعاليات',
        actionKind: 'events',
      },
    ];
  }

  if (toolMode === 'media') {
    return [
      {
        id: 'studio',
        title: 'افتح استوديو الإعلام الموحّد',
        hint: 'المعرض، تخصيص الواجهة، الشرائح، الهوية، والشهادات في قائمة واحدة.',
        actionLabel: 'فتح الاستوديو',
        actionKind: 'media_studio',
      },
      {
        id: 'tasks',
        title: 'تابع طلبات التصميم والمهام',
        hint: 'نفّذ طلبات اللجان الأخرى حسب مواعيد التسليم والأولوية.',
        actionLabel: 'فتح المهام',
        actionKind: 'tasks',
      },
      {
        id: 'handover',
        title: 'جهّز ورقة التسليم الفصلية',
        hint: 'احفظ روابط القوالب والمشاريع للموسم القادم بضغطة واحدة.',
        actionLabel: 'معاينة التسليم',
        actionKind: 'handover',
      },
    ];
  }

  return [
    {
      id: 'tasks',
      title: 'تابع مهامك النشطة أولاً بأول',
      hint: 'حدّث حالة المهمة وارفق رابط المخرج عند الجاهزية للمراجعة.',
      actionLabel: 'عرض المهام',
      actionKind: 'tasks',
    },
    {
      id: 'tools',
      title: 'استخدم أدوات لجنتك المختصة',
      hint: 'روابط آمنة بصيغة HTTPS ومصادر مرتبة للفريق بدون تشتيت.',
      actionLabel: 'فتح الأدوات',
      actionKind: 'tools',
    },
    {
      id: 'connect',
      title: 'اربط الأنشطة بالمهام والتقارير',
      hint: 'من صفحة الفعاليات أو المبادرات يمكنك إنشاء مهمة أو مسودة تقرير مباشرة.',
      actionLabel: 'فتح الفعاليات',
      actionKind: 'events',
    },
  ];
}

export interface VolunteerExperienceSummary {
  memberName: string;
  roleLabel: string;
  committeeName: string;
  termLabel: string;
  generatedAtLabel: string;
  completedTasks: CouncilTask[];
  coordinatedActivities: { id: string; title: string; kind: 'فعالية' | 'مبادرة'; dateLabel: string }[];
  estimatedVolunteerHours: number;
}

export function buildVolunteerExperienceSummary(params: {
  memberUid: string;
  memberName: string;
  roleLabel: string;
  committeeName: string;
  termLabel: string;
  tasks: CouncilTask[];
  events: AcademicEvent[];
  initiatives: Initiative[];
  now?: Date;
}): VolunteerExperienceSummary {
  const { memberUid, memberName, roleLabel, committeeName, termLabel, tasks, events, initiatives } =
    params;
  const now = params.now ?? new Date();
  const completedTasks = tasks.filter(
    (t) =>
      t.status === 'completed' &&
      (t.assigneeUid === memberUid || (Array.isArray(t.coAssigneeUids) && t.coAssigneeUids.includes(memberUid)))
  );
  const coordinatedEvents = events
    .filter(
      (ev) =>
        ev.directorUid === memberUid ||
        (Array.isArray(ev.organizerUids) && ev.organizerUids.includes(memberUid))
    )
    .map((ev) => ({
      id: ev.id,
      title: ev.title,
      kind: 'فعالية' as const,
      dateLabel: ev.dateLabel,
    }));
  const coordinatedInitiatives = initiatives
    .filter(
      (ini) =>
        ini.directorUid === memberUid ||
        (Array.isArray(ini.organizerUids) && ini.organizerUids.includes(memberUid))
    )
    .map((ini) => ({
      id: ini.id,
      title: ini.title,
      kind: 'مبادرة' as const,
      dateLabel: ini.dateLabel,
    }));
  const coordinatedActivities = [...coordinatedEvents, ...coordinatedInitiatives];
  // Conservative documented estimate: 3h per approved task + 6h per coordinated event/initiative
  const estimatedVolunteerHours = completedTasks.length * 3 + coordinatedActivities.length * 6;

  return {
    memberName,
    roleLabel,
    committeeName,
    termLabel,
    generatedAtLabel: now.toLocaleDateString('ar-LY', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    completedTasks,
    coordinatedActivities,
    estimatedVolunteerHours,
  };
}

export interface SemesterShowcaseSummary {
  activeTermLabel: string;
  totalEvents: number;
  completedEvents: number;
  totalInitiatives: number;
  totalReports: number;
  publishedAcademicResources: number;
  activeCommitteesCount: number;
  highlights: {
    events: AcademicEvent[];
    initiatives: Initiative[];
    reports: NewsPost[];
    resources: CommitteeResourceItem[];
  };
}

export function buildSemesterShowcaseSummary(params: {
  activeTermLabel: string;
  events: AcademicEvent[];
  initiatives: Initiative[];
  newsPosts: NewsPost[];
  academicResources: CommitteeResourceItem[];
  committees: Committee[];
}): SemesterShowcaseSummary {
  const publishedResources = params.academicResources.filter(
    (r) => r.kind === 'academic_resource' && r.status === 'published'
  );
  const reportPosts = params.newsPosts.filter((p) => p.category === 'تقرير إنجاز');
  const activeCommittees = params.committees.filter((c) => c.isActive !== false);
  return {
    activeTermLabel: params.activeTermLabel,
    totalEvents: params.events.length,
    completedEvents: params.events.filter((e) => e.status === 'completed').length,
    totalInitiatives: params.initiatives.length,
    totalReports: reportPosts.length,
    publishedAcademicResources: publishedResources.length,
    activeCommitteesCount: activeCommittees.length,
    highlights: {
      events: params.events.slice(0, 6),
      initiatives: params.initiatives.slice(0, 6),
      reports: reportPosts.slice(0, 6),
      resources: publishedResources.slice(0, 6),
    },
  };
}

export function validateCommitteeResourceInput(input: {
  title: string;
  url?: string;
  categoryTag: string;
  courseCode?: string;
  notes?: string;
  requireUrl?: boolean;
}): { valid: boolean; error?: string; cleanUrl?: string } {
  const title = input.title.trim();
  const categoryTag = input.categoryTag.trim();
  const courseCode = (input.courseCode ?? '').trim();
  const notes = (input.notes ?? '').trim();

  if (title.length < 3 || title.length > 140) {
    return { valid: false, error: 'يجب أن يكون العنوان بين 3 و140 حرفاً.' };
  }
  if (categoryTag.length < 2 || categoryTag.length > 60) {
    return { valid: false, error: 'يجب اختيار القسم أو إدخال التصنيف (2–60 حرفاً).' };
  }
  if (courseCode.length > 40) {
    return { valid: false, error: 'يجب ألا يتجاوز رمز المقرر 40 حرفاً.' };
  }
  if (notes.length > 400) {
    return { valid: false, error: 'يجب ألا تتجاوز الملاحظات 400 حرف.' };
  }
  if (input.requireUrl && !(input.url ?? '').trim()) {
    return { valid: false, error: 'يجب إدخال رابط آمن يبدأ بـ https:// للمصدر.' };
  }
  const urlCheck = normalizeOptionalHttpsUrl(input.url);
  if (!urlCheck.valid) {
    return { valid: false, error: urlCheck.error };
  }
  return { valid: true, cleanUrl: urlCheck.value };
}

export function validatePrPartnerInput(input: {
  orgName: string;
  contactName: string;
  contactInfo: string;
  notes?: string;
}): { valid: boolean; error?: string } {
  if (input.orgName.trim().length < 2 || input.orgName.trim().length > 120) {
    return { valid: false, error: 'يجب أن يكون اسم الجهة بين 2 و120 حرفاً.' };
  }
  if (input.contactName.trim().length < 2 || input.contactName.trim().length > 100) {
    return { valid: false, error: 'يجب إدخال اسم مسؤول التواصل (2–100 حرف).' };
  }
  if (input.contactInfo.trim().length < 4 || input.contactInfo.trim().length > 140) {
    return { valid: false, error: 'يجب إدخال وسيلة تواصل واضحة (4–140 حرفاً).' };
  }
  if ((input.notes ?? '').trim().length > 400) {
    return { valid: false, error: 'يجب ألا تتجاوز الملاحظات 400 حرف.' };
  }
  return { valid: true };
}

export function formatResourceDateAr(iso?: string): string {
  if (!iso || typeof iso !== 'string') return '';
  const trimmed = iso.trim();
  if (!trimmed) return '';
  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('ar-LY', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export interface AcademicVerificationMeta {
  isVerified: boolean;
  label: string;
  dateLabel: string;
  reviewerName?: string;
}

export function getAcademicVerificationMeta(
  item: Pick<
    CommitteeResourceItem,
    'academicallyReviewed' | 'reviewedAt' | 'reviewedByName' | 'updatedAt' | 'createdAt'
  >
): AcademicVerificationMeta {
  const isVerified = item.academicallyReviewed === true;
  const dateSource = isVerified
    ? item.reviewedAt || item.updatedAt || item.createdAt
    : item.updatedAt || item.createdAt;
  const dateLabel = formatResourceDateAr(dateSource);
  return {
    isVerified,
    label: isVerified ? 'مراجَع أكاديمياً' : 'بانتظار التوثيق الأكاديمي',
    dateLabel,
    reviewerName: item.reviewedByName?.trim() || undefined,
  };
}

export interface StudentSuggestionStatusMeta {
  label: string;
  tone: 'amber' | 'rose' | 'emerald' | 'slate';
  description: string;
}

export function getStudentSuggestionStatusMeta(
  status: CommitteeResourceStatus
): StudentSuggestionStatusMeta {
  switch (status) {
    case 'planning':
      return {
        label: 'قيد المراجعة',
        tone: 'amber',
        description: 'وصل مقترحك إلى اللجنة العلمية وسيُراجَع قريباً.',
      };
    case 'revision':
      return {
        label: 'يحتاج تعديل',
        tone: 'rose',
        description: 'راجعت اللجنة المقترح وطلبت تعديلاً بسيطاً قبل نشره.',
      };
    case 'published':
      return {
        label: 'تم الاعتماد والنشر',
        tone: 'emerald',
        description: 'أصبح هذا المصدر متاحاً الآن لجميع طلبة الكلية.',
      };
    default:
      return {
        label: 'نشط',
        tone: 'slate',
        description: 'المصدر مسجل لدى اللجنة العلمية.',
      };
  }
}

export function extractUniqueCourses(
  items: Pick<CommitteeResourceItem, 'courseCode'>[]
): string[] {
  const set = new Set<string>();
  for (const item of items) {
    const code = (item.courseCode ?? '').trim().toUpperCase();
    if (code) set.add(code);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'en'));
}

export function extractUniqueInstructors(
  items: Pick<CommitteeResourceItem, 'instructorName'>[]
): string[] {
  const set = new Set<string>();
  for (const item of items) {
    const name = (item.instructorName ?? '').trim();
    if (name) set.add(name);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'ar'));
}

export interface AcademicTriageQueues {
  pendingSuggestions: CommitteeResourceItem[];
  brokenLinks: CommitteeResourceItem[];
}

export function splitAcademicTriageQueues(
  items: CommitteeResourceItem[]
): AcademicTriageQueues {
  const pendingSuggestions = items
    .filter(
      (r) =>
        r.kind === 'academic_resource' &&
        (r.status === 'planning' || r.status === 'revision')
    )
    .sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === 'planning' ? -1 : 1;
      }
      return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
    });

  const brokenLinks = items
    .filter(
      (r) =>
        r.kind === 'academic_resource' &&
        r.status === 'published' &&
        r.brokenLinkFlag === true
    )
    .sort((a, b) =>
      (b.brokenLinkReportedAt ?? b.updatedAt ?? '').localeCompare(
        a.brokenLinkReportedAt ?? a.updatedAt ?? ''
      )
    );

  return { pendingSuggestions, brokenLinks };
}

