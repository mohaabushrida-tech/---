/**
 * الأساس المشترك · خدمات المجالات التخصصية
 * أبرز الصادرات: EvaluationSeedResult، EvaluationCleanupResult، EvaluationDatasetIds، EVALUATION_DATASET_IDS، seedEvaluationDatabaseRecords
 */
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { recordAuditLog } from '../serviceHelpers';
import type {
  AcademicEvent,
  ArchiveDocument,
  BudgetEntry,
  Committee,
  CouncilProfile,
  CouncilTask,
  Initiative,
  NewsPost,
  TaskForce,
} from '../../../types/itsu';
import type { CommitteeResourceItem } from '../../../types/committeesTypes';

export interface EvaluationSeedResult {
  created: number;
  skipped: number;
  failed: { collection: string; id: string; message: string }[];
  countsByCollection: Record<string, number>;
}

export interface EvaluationCleanupResult {
  deleted: number;
  skipped: number;
  failed: { collection: string; id: string; message: string }[];
}

export interface EvaluationDatasetIds {
  news_posts: string[];
  events: string[];
  initiatives: string[];
  committee_resources: string[];
  tasks: string[];
  task_forces: string[];
  council_profiles: string[];
  budget_entries: string[];
  archive_docs: string[];
}

export const EVALUATION_DATASET_IDS: EvaluationDatasetIds = {
  news_posts: [
    'eval_demo_news_pub',
    'eval_demo_news_draft',
    'eval_demo_news_sched',
    'eval_demo_news_arch',
  ],
  events: [
    'eval_demo_evt_hackathon',
    'eval_demo_evt_ai_sem',
    'eval_demo_evt_git_ws',
  ],
  initiatives: [
    'eval_demo_ini_python',
    'eval_demo_ini_grad_mentor',
    'eval_demo_ini_uiux',
  ],
  committee_resources: [
    'eval_demo_res_ds',
    'eval_demo_res_net_exams',
    'eval_demo_res_db_ref',
    'eval_demo_res_se_video',
    'eval_demo_res_tech_portal',
    'eval_demo_res_pr_guide',
  ],
  tasks: [
    'eval_demo_task_01',
    'eval_demo_task_02',
    'eval_demo_task_03',
    'eval_demo_task_04',
    'eval_demo_task_05',
  ],
  task_forces: ['eval_demo_tf_hackathon', 'eval_demo_tf_orientation'],
  council_profiles: [
    'eval_demo_cp_tech',
    'eval_demo_cp_academic',
    'eval_demo_cp_media',
    'eval_demo_cp_activities',
  ],
  budget_entries: [
    'eval_demo_bud_alloc_tech',
    'eval_demo_bud_alloc_act',
    'eval_demo_bud_exp_hack',
    'eval_demo_bud_exp_print',
  ],
  archive_docs: [
    'eval_demo_arch_01',
    'eval_demo_arch_02',
    'eval_demo_arch_03',
  ],
};

function committeeNameOf(committees: Committee[], id: string, fallback: string): string {
  return committees.find((c) => c.id === id)?.name || fallback;
}

function isoDateOffsetDays(base: Date, offsetDays: number): string {
  const d = new Date(base.getTime());
  d.setDate(d.getDate() + offsetDays);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export async function seedEvaluationDatabaseRecords(params: {
  actorUid: string;
  actorName: string;
  committees: Committee[];
}): Promise<EvaluationSeedResult> {
  const { actorUid, committees } = params;
  const actorName = params.actorName.trim() || 'رئيس الاتحاد';
  const now = new Date();
  const futureScheduleMs = now.getTime() + 4 * 24 * 60 * 60 * 1000;
  const futureScheduleIso = new Date(futureScheduleMs).toISOString();

  const cTech = committeeNameOf(committees, 'technical', 'اللجنة التقنية والتطوير الرقمي');
  const cAcad = committeeNameOf(committees, 'academic', 'اللجنة العلمية والأكاديمية');
  const cMedia = committeeNameOf(committees, 'media', 'لجنة الإعلام والهوية البصرية');
  const cAct = committeeNameOf(committees, 'activities', 'لجنة الأنشطة والفعاليات الطلابية');
  const cPr = committeeNameOf(committees, 'pr', 'لجنة العلاقات العامة');
  const cPres = committeeNameOf(committees, 'presidency', 'المكتب التنفيذي والرئاسة');

  const dueSoon = isoDateOffsetDays(now, 1);
  const dueWeek = isoDateOffsetDays(now, 5);
  const dueTwoWeeks = isoDateOffsetDays(now, 14);
  const todayStr = isoDateOffsetDays(now, 0);

  const newsDocs: Array<{ id: string; data: Record<string, unknown> }> = [
    {
      id: 'eval_demo_news_pub',
      data: {
        id: 'eval_demo_news_pub',
        title: 'بيان انطلاق الفصل الدراسي وتدشين الخدمات الرقمية للطلبة',
        summary:
          'يعلن اتحاد طلبة كلية تقنية المعلومات عن جاهزية البوابة الرقمية والخدمات الطلابية للفصل الحالي وفتح باب التسجيل في المبادرات التدريبية.',
        body: 'في إطار حرص اتحاد طلبة كلية تقنية المعلومات على الارتقاء بجودة العمل الطلابي وتسهيل الوصول إلى المعلومات الأكاديمية، نعلن اليوم عن انطلاق خطة الأنشطة والمبادرات للفصل الدراسي الحالي.\n\nوتشمل الخطة إطلاق معسكرات برمجية تطبيقية، وتحديث بنك المقررات والملخصات الدراسية، وتفعيل نظام الحجز الرقمي لحضور الورش والندوات العلمية مع توثيق الحضور والشهادات المعتمدة.\n\nندعو جميع الطلبة إلى متابعة مركز الأخبار والتقويم الموحّد أولاً بأول للاستفادة من جميع الفرص المتاحة والمشاركة الفاعلة في لجان الاتحاد.',
        category: 'بيان رسمي' satisfies NewsPost['category'],
        publicationStatus: 'published',
        committeeId: 'presidency',
        committeeName: cPres,
        isPinned: true,
        authorUid: actorUid,
        authorName: actorName,
        authorRoleLabel: 'رئيس الاتحاد',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_news_draft',
      data: {
        id: 'eval_demo_news_draft',
        title: 'مسودة داخلية: تقرير متابعة مختبرات الكلية للربع الأول',
        summary:
          'مسودة غير منشورة قيد المراجعة التحريرية من المكتب التنفيذي قبل اعتمادها رسمياً وإتاحتها للطلبة.',
        body: 'هذه المسودة مخصصة لتجربة حالات التحرير في مركز الأخبار؛ يجب ألا تظهر للزوار أو في الصفحة الرئيسية وتظل مرئية فقط لفريق التحرير والإدارة.',
        category: 'تقرير إنجاز' satisfies NewsPost['category'],
        publicationStatus: 'draft',
        committeeId: 'academic',
        committeeName: cAcad,
        isPinned: false,
        authorUid: actorUid,
        authorName: actorName,
        authorRoleLabel: 'رئيس الاتحاد',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_news_sched',
      data: {
        id: 'eval_demo_news_sched',
        title: 'إعلان مجدول: موعد فتح باب الترشح لمسابقة الابتكار البرمجي',
        summary:
          'خبر مجدول للنشر التلقائي بعد أربعة أيام؛ مخفي عن الزوار حالياً ويظهر للمحررين ضمن تبويب المجدول.',
        body: 'يتضمن هذا الإعلان المجدول تفاصيل معايير التقييم، حجم الفرق المشاركة، ومواعيد التحكيم النهائي لمسابقة الابتكار البرمجي السنوية في كلية تقنية المعلومات.',
        category: 'إعلان أكاديمي' satisfies NewsPost['category'],
        publicationStatus: 'scheduled',
        publishAt: futureScheduleIso,
        publishAtTs: Timestamp.fromMillis(futureScheduleMs),
        committeeId: 'technical',
        committeeName: cTech,
        isPinned: false,
        authorUid: actorUid,
        authorName: actorName,
        authorRoleLabel: 'رئيس الاتحاد',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_news_arch',
      data: {
        id: 'eval_demo_news_arch',
        title: 'خبر مؤرشف: اختتام اللقاء التعريفي للطلبة الجدد',
        summary:
          'نموذج لخبر سابق تم نقله إلى الأرشيف التحريري لإخفائه من الواجهة العامة مع الاحتفاظ به للسجلات.',
        body: 'اختُتم اللقاء التعريفي للطلبة الجدد بحضور أعضاء هيئة التدريس ومنسقي اللجان الطلابية، وتم خلاله استعراض اللوائح الدراسية والمسارات التقنية المتاحة بالكلية.',
        category: 'خبر طلابي' satisfies NewsPost['category'],
        publicationStatus: 'archived',
        committeeId: 'media',
        committeeName: cMedia,
        isPinned: false,
        authorUid: actorUid,
        authorName: actorName,
        authorRoleLabel: 'رئيس الاتحاد',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
  ];

  const eventDocs: Array<{ id: string; data: Record<string, unknown> }> = [
    {
      id: 'eval_demo_evt_hackathon',
      data: {
        id: 'eval_demo_evt_hackathon',
        title: 'مسابقة الابتكار البرمجي السنوية (ITSU Hackathon)',
        description:
          'مسابقة برمجية تنافسية لطلبة كلية تقنية المعلومات لتطوير حلول رقمية تخدم المرافق الجامعية والعمل الطلابي خلال 24 ساعة عمل جماعي.',
        committeeId: 'technical',
        committeeName: cTech,
        category: 'مسابقة برمجية' satisfies AcademicEvent['category'],
        dateLabel: isoDateOffsetDays(now, 8),
        location: 'قاعة المؤتمرات الكبرى · مبنى الكلية',
        capacity: 120,
        attendeesCount: 0,
        ratingSum: 0,
        ratingCount: 0,
        termLabel: '2026 / 2027',
        status: 'upcoming',
        authorUid: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_evt_ai_sem',
      data: {
        id: 'eval_demo_evt_ai_sem',
        title: 'ندوة أكاديمية: تطبيقات الذكاء الاصطناعي في مشاريع التخرج',
        description:
          'جلسة حوارية عملية يقدمها أساتذة الكلية حول منهجيات توظيف نماذج الذكاء الاصطناعي في مشاريع التخرج وتقييم جودة البيانات.',
        committeeId: 'academic',
        committeeName: cAcad,
        category: 'ندوة أكاديمية' satisfies AcademicEvent['category'],
        dateLabel: isoDateOffsetDays(now, 3),
        location: 'المدرج الرئيسي · الطابق الأرضي',
        capacity: 80,
        attendeesCount: 0,
        ratingSum: 0,
        ratingCount: 0,
        termLabel: '2026 / 2027',
        status: 'upcoming',
        authorUid: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_evt_git_ws',
      data: {
        id: 'eval_demo_evt_git_ws',
        title: 'ورشة عمل: إدارة المشاريع البرمجية باستخدام Git و GitHub',
        description:
          'تدريب عملي للطلبة على العمل الجماعي عبر الفروع، مراجعة الأكواد، وحل تعارضات الدمج في مشاريع التخرج والمقررات.',
        committeeId: 'activities',
        committeeName: cAct,
        category: 'ورشة تقنية' satisfies AcademicEvent['category'],
        dateLabel: isoDateOffsetDays(now, 12),
        location: 'مختبر الحاسوب (2) · الطابق الثاني',
        capacity: 50,
        attendeesCount: 0,
        ratingSum: 0,
        ratingCount: 0,
        termLabel: '2026 / 2027',
        status: 'upcoming',
        authorUid: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
  ];

  const initiativeDocs: Array<{ id: string; data: Record<string, unknown> }> = [
    {
      id: 'eval_demo_ini_python',
      data: {
        id: 'eval_demo_ini_python',
        title: 'معسكر بايثون وتطوير واجهات البرمجة',
        category: 'معسكر تقني' satisfies Initiative['category'],
        description:
          'معسكر تطبيقي لمدة أربعة أسابيع يؤهل الطلبة لبناء خدمات ويب كاملة بلغة بايثون وقواعد البيانات العلائقية.',
        committeeId: 'technical',
        committeeName: cTech,
        dateLabel: isoDateOffsetDays(now, 10),
        location: 'مختبر الحاسوب (1)',
        capacity: 45,
        acceptedCount: 0,
        termLabel: '2026 / 2027',
        status: 'open',
        formFields: [
          { id: 'f_level', label: 'المستوى البرمجي الحالي', type: 'select', required: true, options: ['مبتدئ', 'متوسط', 'متقدم'] },
          { id: 'f_goal', label: 'ما هدفك من المشاركة؟', type: 'textarea', required: true, placeholder: 'اكتب نبذة مختصرة' },
        ],
        authorUid: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_ini_grad_mentor',
      data: {
        id: 'eval_demo_ini_grad_mentor',
        title: 'مبادرة الإرشاد الأكاديمي لمشاريع التخرج',
        category: 'مبادرة طلابية' satisfies Initiative['category'],
        description:
          'ربط فرق مشاريع التخرج بخريجي الكلية وأعضاء هيئة التدريس لمراجعة الأفكار وخطط التنفيذ التقنية.',
        committeeId: 'academic',
        committeeName: cAcad,
        dateLabel: isoDateOffsetDays(now, 6),
        location: 'مكتب اللجنة العلمية',
        capacity: 60,
        acceptedCount: 0,
        termLabel: '2026 / 2027',
        status: 'open',
        formFields: [
          { id: 'f_idea', label: 'عنوان أو فكرة المشروع المقترح', type: 'text', required: true },
          { id: 'f_team', label: 'عدد أعضاء الفريق', type: 'number', required: true },
        ],
        authorUid: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_ini_uiux',
      data: {
        id: 'eval_demo_ini_uiux',
        title: 'دورة أساسيات تصميم تجربة المستخدم (UI/UX)',
        category: 'دورة تدريبية' satisfies Initiative['category'],
        description:
          'دورة عملية من خمس جلسات في تصميم الواجهات، بناء النماذج التفاعلية، واختبار سهولة الاستخدام.',
        committeeId: 'media',
        committeeName: cMedia,
        dateLabel: isoDateOffsetDays(now, 15),
        location: 'قاعة الندوات الإعلامية',
        capacity: 35,
        acceptedCount: 0,
        termLabel: '2026 / 2027',
        status: 'open',
        formFields: [
          { id: 'f_tool', label: 'هل لديك خبرة سابقة في Figma؟', type: 'select', required: true, options: ['لا توجد', 'مبتدئ', 'جيد'] },
        ],
        authorUid: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
  ];

  const resourceDocs: Array<{ id: string; data: Record<string, unknown> }> = [
    {
      id: 'eval_demo_res_ds',
      data: {
        committeeId: 'academic',
        committeeName: cAcad,
        kind: 'academic_resource' satisfies CommitteeResourceItem['kind'],
        title: 'ملخص شامل لمقرر هياكل البيانات والخوارزميات (CS201)',
        url: 'https://developer.mozilla.org/en-US/docs/Glossary/Data_structure',
        categoryTag: 'علوم الحاسوب',
        semester: '3',
        courseCode: 'CS201',
        resourceType: 'summary' satisfies CommitteeResourceItem['resourceType'],
        status: 'published',
        notes: 'يشمل شرح القوائم المرتبطة، الأشجار الثنائية، وتعقيد الخوارزميات.',
        authorUid: actorUid,
        authorName: actorName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_res_net_exams',
      data: {
        committeeId: 'academic',
        committeeName: cAcad,
        kind: 'academic_resource' satisfies CommitteeResourceItem['kind'],
        title: 'نماذج امتحانات سابقة لمقرر شبكات الحاسوب 1 (NET301)',
        url: 'https://www.rfc-editor.org/rfc-index.html',
        categoryTag: 'شبكات الحاسوب',
        semester: '5',
        courseCode: 'NET301',
        resourceType: 'past_exams' satisfies CommitteeResourceItem['resourceType'],
        status: 'published',
        notes: 'تجميعة أسئلة الفصلين السابقين مع توزيع الدرجات وإرشادات الحل.',
        authorUid: actorUid,
        authorName: actorName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_res_db_ref',
      data: {
        committeeId: 'academic',
        committeeName: cAcad,
        kind: 'academic_resource' satisfies CommitteeResourceItem['kind'],
        title: 'المرجع العملي لقواعد البيانات ولغة SQL (DB202)',
        url: 'https://www.postgresql.org/docs/current/tutorial.html',
        categoryTag: 'نظم المعلومات',
        semester: '4',
        courseCode: 'DB202',
        resourceType: 'reference' satisfies CommitteeResourceItem['resourceType'],
        status: 'published',
        notes: 'مرجع منظم لتصميم المخططات العلائقية وكتابة الاستعلامات المتقدمة.',
        authorUid: actorUid,
        authorName: actorName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_res_se_video',
      data: {
        committeeId: 'academic',
        committeeName: cAcad,
        kind: 'academic_resource' satisfies CommitteeResourceItem['kind'],
        title: 'سلسلة مرئية مبسطة في هندسة البرمجيات (SE302)',
        url: 'https://roadmap.sh/software-architect',
        categoryTag: 'هندسة البرمجيات',
        semester: '6',
        courseCode: 'SE302',
        resourceType: 'video' satisfies CommitteeResourceItem['resourceType'],
        status: 'published',
        notes: 'خارطة تعلم ومفاهيم أساسية في دورة حياة البرمجيات واختبار الجودة.',
        authorUid: actorUid,
        authorName: actorName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_res_tech_portal',
      data: {
        committeeId: 'technical',
        committeeName: cTech,
        kind: 'tech_project' satisfies CommitteeResourceItem['kind'],
        title: 'مستودع التوثيق التقني لمنصة اتحاد الطلبة',
        url: 'https://vitejs.dev/guide/',
        categoryTag: 'تطوير الويب',
        status: 'active',
        notes: 'مرجع داخلي لفريق التطوير حول هيكلة المشروع ومعايير الجودة.',
        authorUid: actorUid,
        authorName: actorName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_res_pr_guide',
      data: {
        committeeId: 'pr',
        committeeName: cPr,
        kind: 'general_link' satisfies CommitteeResourceItem['kind'],
        title: 'دليل المراسلات الرسمية والتنسيق مع الجهات الخارجية',
        url: 'https://itsu.fit.sebhau.edu.ly',
        categoryTag: 'العلاقات العامة',
        status: 'published',
        notes: 'مرجع تنسيقي مشترك لفريق العلاقات العامة ومكتب الرئاسة.',
        authorUid: actorUid,
        authorName: actorName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
  ];

  const taskForceDocs: Array<{ id: string; data: Record<string, unknown> }> = [
    {
      id: 'eval_demo_tf_hackathon',
      data: {
        id: 'eval_demo_tf_hackathon',
        title: 'فريق التنظيم المشترك لمسابقة الابتكار البرمجي',
        coordinatorUid: actorUid,
        coordinatorName: actorName,
        committeeId: 'technical',
        committeeName: cTech,
        memberUids: [actorUid],
        memberNames: [actorName],
        membersSummary: 'تعاون مشترك بين اللجنة التقنية والإعلامية ولجنة الأنشطة لتنظيم الهاكاثون.',
        linkedEventId: 'eval_demo_evt_hackathon',
        linkedEventTitle: 'مسابقة الابتكار البرمجي السنوية (ITSU Hackathon)',
        status: 'active' satisfies TaskForce['status'],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_tf_orientation',
      data: {
        id: 'eval_demo_tf_orientation',
        title: 'فريق الإعداد لبرامج الإرشاد والورش الفصلية',
        coordinatorUid: actorUid,
        coordinatorName: actorName,
        committeeId: 'academic',
        committeeName: cAcad,
        memberUids: [actorUid],
        memberNames: [actorName],
        membersSummary: 'تنسيق مواعيد المحاضرين وحجوزات القاعات وتجهيز المواد التدريبية.',
        linkedInitiativeId: 'eval_demo_ini_grad_mentor',
        linkedInitiativeTitle: 'مبادرة الإرشاد الأكاديمي لمشاريع التخرج',
        status: 'active' satisfies TaskForce['status'],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
  ];

  const councilProfileDocs: Array<{ id: string; data: Record<string, unknown> }> = [
    {
      id: 'eval_demo_cp_tech',
      data: {
        id: 'eval_demo_cp_tech',
        name: 'م. طارق المبروك',
        roleTitle: 'منسق اللجنة التقنية (نموذج تجريبي)',
        committeeId: 'technical',
        committeeName: cTech,
        specialization: 'هندسة البرمجيات وتطوير الويب',
        bio: 'يشرف على تطوير الأدوات الرقمية للاتحاد وتنظيم المسابقات البرمجية وورش العمل التطبيقية.',
        officeHours: 'الأحد والثلاثاء · 10:00 ص – 12:00 م',
        tasksCompleted: 14,
      } satisfies CouncilProfile,
    },
    {
      id: 'eval_demo_cp_academic',
      data: {
        id: 'eval_demo_cp_academic',
        name: 'سارة الفيتوري',
        roleTitle: 'منسقة اللجنة العلمية (نموذج تجريبي)',
        committeeId: 'academic',
        committeeName: cAcad,
        specialization: 'علوم الحاسوب وتحليل البيانات',
        bio: 'تتابع تحديث بنك المقررات وتنسيق جلسات التقوية والإرشاد الأكاديمي لمشاريع التخرج.',
        officeHours: 'الإثنين والأربعاء · 11:00 ص – 01:00 م',
        tasksCompleted: 18,
      } satisfies CouncilProfile,
    },
    {
      id: 'eval_demo_cp_media',
      data: {
        id: 'eval_demo_cp_media',
        name: 'أنس السنوسي',
        roleTitle: 'منسق لجنة الإعلام (نموذج تجريبي)',
        committeeId: 'media',
        committeeName: cMedia,
        specialization: 'تصميم الواجهات والهوية البصرية',
        bio: 'مسؤول عن التغطية الإعلامية للفعاليات وإنتاج المواد البصرية وفق الهوية المعتمدة.',
        officeHours: 'الثلاثاء والخميس · 12:00 م – 02:00 م',
        tasksCompleted: 11,
      } satisfies CouncilProfile,
    },
    {
      id: 'eval_demo_cp_activities',
      data: {
        id: 'eval_demo_cp_activities',
        name: 'مريم عبد السلام',
        roleTitle: 'منسقة لجنة الأنشطة (نموذج تجريبي)',
        committeeId: 'activities',
        committeeName: cAct,
        specialization: 'نظم المعلومات وإدارة الفعاليات',
        bio: 'تقود التخطيط اللوجستي والميداني للندوات والمسابقات الطلابية بالكلية.',
        officeHours: 'الأربعاء · 09:30 ص – 12:30 م',
        tasksCompleted: 16,
      } satisfies CouncilProfile,
    },
  ];

  const taskDocs: Array<{ id: string; data: Record<string, unknown> }> = [
    {
      id: 'eval_demo_task_01',
      data: {
        id: 'eval_demo_task_01',
        title: 'تجهيز معايير التحكيم واستمارة الفرق لمسابقة الهاكاثون',
        description: 'إعداد نموذج تقييم المشاريع ومشاركته مع لجنة التحكيم قبل انطلاق المسابقة.',
        committeeId: 'technical',
        committeeName: cTech,
        assigneeUid: actorUid,
        assigneeName: actorName,
        dueDate: dueSoon,
        status: 'in_progress' satisfies CouncilTask['status'],
        priority: 'high' satisfies CouncilTask['priority'],
        milestones: [
          { id: 'ms_1', title: 'صياغة محاور التقييم', completed: true },
          { id: 'ms_2', title: 'اعتماد الدرجات من الرئاسة', completed: false },
        ],
        linkedEventId: 'eval_demo_evt_hackathon',
        linkedEventTitle: 'مسابقة الابتكار البرمجي السنوية (ITSU Hackathon)',
        termLabel: '2026 / 2027',
        createdByUid: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_task_02',
      data: {
        id: 'eval_demo_task_02',
        title: 'حجز المدرج الرئيسي وتأكيد جدول ندوة الذكاء الاصطناعي',
        description: 'التنسيق مع إدارة المباني والتأكد من جاهزية الصوتيات والعرض.',
        committeeId: 'academic',
        committeeName: cAcad,
        assigneeUid: actorUid,
        assigneeName: actorName,
        dueDate: dueSoon,
        status: 'pending' satisfies CouncilTask['status'],
        priority: 'high' satisfies CouncilTask['priority'],
        linkedEventId: 'eval_demo_evt_ai_sem',
        linkedEventTitle: 'ندوة أكاديمية: تطبيقات الذكاء الاصطناعي في مشاريع التخرج',
        termLabel: '2026 / 2027',
        createdByUid: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_task_03',
      data: {
        id: 'eval_demo_task_03',
        title: 'مراجعة واعتماد التصميم النهائي لملصقات معسكر بايثون',
        description: 'التدقيق اللغوي وتوافق الألوان والشعار قبل النشر في المنصات الرسمية.',
        committeeId: 'media',
        committeeName: cMedia,
        assigneeUid: actorUid,
        assigneeName: actorName,
        dueDate: dueWeek,
        status: 'submitted_review' satisfies CouncilTask['status'],
        priority: 'medium' satisfies CouncilTask['priority'],
        deliverableNote: 'تم رفع النسخة الأولية للمراجعة قبل الاعتماد النهائي.',
        linkedInitiativeId: 'eval_demo_ini_python',
        linkedInitiativeTitle: 'معسكر بايثون وتطوير واجهات البرمجة',
        termLabel: '2026 / 2027',
        createdByUid: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_task_04',
      data: {
        id: 'eval_demo_task_04',
        title: 'تحديث قائمة القنوات الرسمية ودليل التواصل بالكلية',
        description: 'التحقق من البريد الرسمي والروابط الإرشادية المعروضة للطلبة الجدد.',
        committeeId: 'pr',
        committeeName: cPr,
        assigneeUid: actorUid,
        assigneeName: actorName,
        dueDate: dueTwoWeeks,
        status: 'pending' satisfies CouncilTask['status'],
        priority: 'low' satisfies CouncilTask['priority'],
        termLabel: '2026 / 2027',
        createdByUid: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_task_05',
      data: {
        id: 'eval_demo_task_05',
        title: 'إغلاق تقرير تجهيز مختبر الأنشطة الطلابية',
        description: 'تسليم كشف العهدة والاحتياجات الفنية بعد مراجعة المكتب التنفيذي.',
        committeeId: 'activities',
        committeeName: cAct,
        assigneeUid: actorUid,
        assigneeName: actorName,
        dueDate: todayStr,
        status: 'completed' satisfies CouncilTask['status'],
        priority: 'medium' satisfies CouncilTask['priority'],
        completedAt: now.toISOString(),
        termLabel: '2026 / 2027',
        createdByUid: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    },
  ];

  const budgetDocs: Array<{ id: string; data: Record<string, unknown> }> = [
    {
      id: 'eval_demo_bud_alloc_tech',
      data: {
        id: 'eval_demo_bud_alloc_tech',
        type: 'allocation' satisfies BudgetEntry['type'],
        committeeId: 'technical',
        committeeName: cTech,
        title: 'مخصص تشغيلي للمسابقة البرمجية والمعسكرات التقنية',
        amount: 2500,
        dateLabel: todayStr,
        refNumber: 'ITSU-BDG-E01',
        approvedByName: actorName,
        authorUid: actorUid,
        createdAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_bud_alloc_act',
      data: {
        id: 'eval_demo_bud_alloc_act',
        type: 'allocation' satisfies BudgetEntry['type'],
        committeeId: 'activities',
        committeeName: cAct,
        title: 'مخصص الأنشطة الطلابية والندوات الفصلية',
        amount: 1200,
        dateLabel: todayStr,
        refNumber: 'ITSU-BDG-E02',
        approvedByName: actorName,
        authorUid: actorUid,
        createdAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_bud_exp_hack',
      data: {
        id: 'eval_demo_bud_exp_hack',
        type: 'expense' satisfies BudgetEntry['type'],
        committeeId: 'technical',
        committeeName: cTech,
        title: 'تجهيزات وضيافة يوم التحكيم النهائي للهاكاثون',
        amount: 640,
        dateLabel: todayStr,
        refNumber: 'ITSU-EXP-E01',
        linkedEventId: 'eval_demo_evt_hackathon',
        linkedEventTitle: 'مسابقة الابتكار البرمجي السنوية (ITSU Hackathon)',
        approvedByName: actorName,
        authorUid: actorUid,
        createdAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_bud_exp_print',
      data: {
        id: 'eval_demo_bud_exp_print',
        type: 'expense' satisfies BudgetEntry['type'],
        committeeId: 'media',
        committeeName: cMedia,
        title: 'طباعة ملصقات إرشادية وشهادات تقدير تجريبية',
        amount: 280,
        dateLabel: todayStr,
        refNumber: 'ITSU-EXP-E02',
        approvedByName: actorName,
        authorUid: actorUid,
        createdAt: serverTimestamp(),
      },
    },
  ];

  const archiveDocs: Array<{ id: string; data: Record<string, unknown> }> = [
    {
      id: 'eval_demo_arch_01',
      data: {
        id: 'eval_demo_arch_01',
        refNumber: 'ITSU-2026-E01',
        title: 'قرار إداري باعتماد خطة الأنشطة والمبادرات الفصلية',
        docType: 'قرار إداري' satisfies ArchiveDocument['docType'],
        dateLabel: todayStr,
        summary: 'اعتماد جدول الفعاليات والمعسكرات التقنية للجان الستة خلال الفصل الحالي.',
        committeeName: cPres,
        authorUid: actorUid,
        createdAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_arch_02',
      data: {
        id: 'eval_demo_arch_02',
        refNumber: 'ITSU-2026-E02',
        title: 'محضر الاجتماع التنسيقي لمراجعة بنك المقررات الدراسية',
        docType: 'محضر اجتماع' satisfies ArchiveDocument['docType'],
        dateLabel: todayStr,
        summary: 'مراجعة أولويات رفع الملخصات وأسئلة الامتحانات السابقة بالتنسيق مع الأقسام العلمية.',
        committeeName: cAcad,
        authorUid: actorUid,
        createdAt: serverTimestamp(),
      },
    },
    {
      id: 'eval_demo_arch_03',
      data: {
        id: 'eval_demo_arch_03',
        refNumber: 'ITSU-2026-E03',
        title: 'تقرير تقييم جاهزية مختبرات الأنشطة والورش العملية',
        docType: 'تقرير فعالية' satisfies ArchiveDocument['docType'],
        dateLabel: todayStr,
        summary: 'تقرير ميداني يوضح جاهزية القاعات والتجهيزات السمعية والبصرية للفعاليات القادمة.',
        committeeName: cAct,
        authorUid: actorUid,
        createdAt: serverTimestamp(),
      },
    },
  ];

  const batches: Array<{ collection: string; docs: Array<{ id: string; data: Record<string, unknown> }> }> = [
    { collection: 'news_posts', docs: newsDocs },
    { collection: 'events', docs: eventDocs },
    { collection: 'initiatives', docs: initiativeDocs },
    { collection: 'committee_resources', docs: resourceDocs },
    { collection: 'task_forces', docs: taskForceDocs },
    { collection: 'council_profiles', docs: councilProfileDocs },
    { collection: 'tasks', docs: taskDocs },
    { collection: 'budget_entries', docs: budgetDocs },
    { collection: 'archive_docs', docs: archiveDocs },
  ];

  const result: EvaluationSeedResult = {
    created: 0,
    skipped: 0,
    failed: [],
    countsByCollection: {},
  };

  for (const batch of batches) {
    let createdInCol = 0;
    for (const entry of batch.docs) {
      const ref = doc(db, batch.collection, entry.id);
      try {
        const existing = await getDoc(ref);
        if (existing.exists()) {
          result.skipped += 1;
          continue;
        }
        await setDoc(ref, entry.data);
        result.created += 1;
        createdInCol += 1;
      } catch (err) {
        result.failed.push({
          collection: batch.collection,
          id: entry.id,
          message: err instanceof Error ? err.message : String(err),
        });
      }
    }
    result.countsByCollection[batch.collection] = createdInCol;
  }

  return result;
}

export async function purgeEvaluationDatabaseRecords(): Promise<EvaluationCleanupResult> {
  const result: EvaluationCleanupResult = {
    deleted: 0,
    skipped: 0,
    failed: [],
  };

  const entries = Object.entries(EVALUATION_DATASET_IDS) as Array<
    [keyof EvaluationDatasetIds, string[]]
  >;

  for (const [colName, ids] of entries) {
    for (const id of ids) {
      const ref = doc(db, colName, id);
      try {
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          result.skipped += 1;
          continue;
        }
        await deleteDoc(ref);
        result.deleted += 1;
      } catch (err) {
        result.failed.push({
          collection: colName,
          id,
          message: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }

  return result;
}

export interface SiteResetOptions {
  actorUid: string;
  includeNonAdminAccounts?: boolean;
  onProgress?: (label: string) => void;
}

export interface SiteResetResult {
  deleted: number;
  preserved: number;
  collectionsCleared: number;
  failed: { collection: string; id: string; message: string }[];
}

const TRIAL_RESET_CONTENT_COLLECTIONS: ReadonlyArray<{
  name: string;
  label: string;
  subcollection?: string;
}> = [
  { name: 'tasks', label: 'المهام والتعليقات', subcollection: 'comments' },
  { name: 'task_forces', label: 'فرق العمل' },
  { name: 'events', label: 'الفعاليات والحجوزات', subcollection: 'rsvps' },
  { name: 'event_passes', label: 'تصاريح الفعاليات' },
  { name: 'initiatives', label: 'المبادرات' },
  { name: 'initiative_applications', label: 'طلبات المبادرات' },
  { name: 'initiative_passes', label: 'بطاقات المبادرات' },
  { name: 'news_posts', label: 'الأخبار والبيانات' },
  { name: 'media_gallery', label: 'المعرض الإعلامي' },
  { name: 'committee_resources', label: 'مصادر اللجان' },
  { name: 'committee_requests', label: 'طلبات اللجان' },
  { name: 'studio_records', label: 'سجلات الاستوديوهات' },
  { name: 'pr_partners', label: 'الشركاء والرعاة' },
  { name: 'pr_records', label: 'سجلات العلاقات العامة' },
  { name: 'council_profiles', label: 'ملفات أعضاء المجلس' },
  { name: 'budget_entries', label: 'سجلات الميزانية' },
  { name: 'archive_docs', label: 'الأرشيف الرسمي' },
  { name: 'notifications', label: 'الإشعارات' },
  { name: 'email_notifications', label: 'سجل البريد' },
  { name: 'support_tickets', label: 'بلاغات الدعم والرسائل', subcollection: 'messages' },
  { name: 'support_trackers', label: 'متتبعو الدعم' },
  { name: 'faculty_inquiries', label: 'استفسارات أعضاء هيئة التدريس' },
  { name: 'faculty_inquiry_trackers', label: 'متتبعو الاستفسارات' },
  { name: 'profile_change_requests', label: 'طلبات تعديل البيانات' },
  { name: 'lost_card_requests', label: 'بلاغات فقدان البطاقة' },
  { name: 'card_verifications', label: 'تحقق البطاقات' },
  { name: 'certificate_verifications', label: 'تحقق الشهادات' },
];

async function deleteCollectionWithGuard(params: {
  collectionName: string;
  subcollection?: string;
  shouldPreserve?: (docId: string, data: Record<string, unknown>) => boolean;
  result: SiteResetResult;
}): Promise<number> {
  const { collectionName, subcollection, shouldPreserve, result } = params;
  let deletedHere = 0;
  const maxPasses = 12;

  for (let pass = 0; pass < maxPasses; pass++) {
    let snap;
    try {
      snap = await getDocs(query(collection(db, collectionName), limit(150)));
    } catch (err) {
      result.failed.push({
        collection: collectionName,
        id: '*',
        message: err instanceof Error ? err.message : String(err),
      });
      break;
    }

    if (snap.empty) break;

    const deletableRefs: ReturnType<typeof doc>[] = [];
    for (const d of snap.docs) {
      const data = (d.data() ?? {}) as Record<string, unknown>;
      if (shouldPreserve?.(d.id, data)) {
        result.preserved += 1;
        continue;
      }

      if (subcollection) {
        try {
          const subSnap = await getDocs(
            query(collection(db, collectionName, d.id, subcollection), limit(200))
          );
          if (!subSnap.empty) {
            const subBatch = writeBatch(db);
            subSnap.docs.forEach((sd) => subBatch.delete(sd.ref));
            await subBatch.commit();
            deletedHere += subSnap.size;
            result.deleted += subSnap.size;
          }
        } catch (subErr) {
          result.failed.push({
            collection: `${collectionName}/${d.id}/${subcollection}`,
            id: '*',
            message: subErr instanceof Error ? subErr.message : String(subErr),
          });
        }
      }

      deletableRefs.push(d.ref);
    }

    if (deletableRefs.length === 0) break;

    try {
      const batch = writeBatch(db);
      deletableRefs.forEach((ref) => batch.delete(ref));
      await batch.commit();
      deletedHere += deletableRefs.length;
      result.deleted += deletableRefs.length;
    } catch {
      // Fall back to individual deletes so one protected/problematic doc does not block the rest.
      for (const ref of deletableRefs) {
        try {
          await deleteDoc(ref);
          deletedHere += 1;
          result.deleted += 1;
        } catch (itemErr) {
          result.failed.push({
            collection: collectionName,
            id: ref.id,
            message: itemErr instanceof Error ? itemErr.message : String(itemErr),
          });
        }
      }
    }

    // If all docs in this batch were preserved or smaller than page size, stop looping.
    if (snap.size < 150) break;
  }

  return deletedHere;
}

export async function purgeAllSiteDataForTrial(
  options: SiteResetOptions
): Promise<SiteResetResult> {
  const { actorUid, includeNonAdminAccounts = false, onProgress } = options;
  const result: SiteResetResult = {
    deleted: 0,
    preserved: 0,
    collectionsCleared: 0,
    failed: [],
  };

  for (const col of TRIAL_RESET_CONTENT_COLLECTIONS) {
    onProgress?.(col.label);
    const count = await deleteCollectionWithGuard({
      collectionName: col.name,
      subcollection: col.subcollection,
      result,
    });
    if (count > 0) {
      result.collectionsCleared += 1;
    }
  }

  if (includeNonAdminAccounts) {
    onProgress?.('حسابات الأعضاء التجريبيين');
    const protectedUids = new Set<string>([actorUid]);
    try {
      const rolesSnap = await getDocs(query(collection(db, 'roles'), limit(300)));
      rolesSnap.docs.forEach((d) => {
        const data = d.data() as { role?: string };
        if (data.role === 'super_admin') {
          protectedUids.add(d.id);
        }
      });
    } catch {
      // Always keep actorUid protected even if reading roles fails.
    }

    const accountCollections: ReadonlyArray<{
      name: string;
      preserve: (docId: string, data: Record<string, unknown>) => boolean;
    }> = [
      { name: 'member_directory', preserve: (id) => protectedUids.has(id) },
      { name: 'revoked_accounts', preserve: (id) => protectedUids.has(id) },
      {
        name: 'student_id_lookup',
        preserve: (_id, data) => typeof data.uid === 'string' && protectedUids.has(data.uid),
      },
      {
        name: 'username_lookup',
        preserve: (_id, data) => typeof data.uid === 'string' && protectedUids.has(data.uid),
      },
      {
        name: 'roles',
        preserve: (id, data) => protectedUids.has(id) || data.role === 'super_admin',
      },
      { name: 'users', preserve: (id) => protectedUids.has(id) },
    ];

    for (const acc of accountCollections) {
      const count = await deleteCollectionWithGuard({
        collectionName: acc.name,
        shouldPreserve: acc.preserve,
        result,
      });
      if (count > 0) {
        result.collectionsCleared += 1;
      }
    }
  }

  try {
    await recordAuditLog({
      action: includeNonAdminAccounts
        ? 'مسح شامل لبيانات الفترة التجريبية (مع الحسابات غير الإدارية)'
        : 'مسح شامل لمحتوى الفترة التجريبية',
      actorUid,
      targetLabel: 'قاعدة البيانات',
      details: `deleted=${result.deleted}, collections=${result.collectionsCleared}, preserved=${result.preserved}`,
    });
  } catch {
    // Non-blocking audit record.
  }

  return result;
}

