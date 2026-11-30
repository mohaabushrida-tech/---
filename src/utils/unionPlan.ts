import type {
  Committee,
  Initiative,
  RoleAssignment,
  SafetyValveGovernance,
  TaskForce,
  UnionSettings,
  UserProfile,
} from '../types/itsu';
import type { MonthlyPerformanceReport } from './metrics';
import {
  getRoleLabel,
  PERMISSION_DEFINITIONS,
  PRESIDENT_INACTIVITY_THRESHOLD_DAYS,
  resolveDepartments,
  resolveSafetyValveElectors,
  ROLE_PERMISSIONS_MATRIX,
} from './rbac';

export interface UnionPlanDepartmentCount {
  name: string;
  count: number;
}

export interface UnionPlanCommitteeCount {
  name: string;
  count: number;
}

export type UnionBlueprintPresetId =
  | 'live_itsu'
  | 'engineering'
  | 'medicine'
  | 'science'
  | 'economics'
  | 'general_university';

export interface UnionModuleSpec {
  id: string;
  name: string;
  category: 'student_facing' | 'operations' | 'governance';
  enabled: boolean;
  summary: string;
}

export interface UnionRolloutPhase {
  week: string;
  title: string;
  deliverables: string[];
}

export interface UnionBlueprintOverrides {
  presetId?: UnionBlueprintPresetId;
  unionName?: string;
  unionCode?: string;
  facultyName?: string;
  universityName?: string;
  academicYear?: string;
  officialEmail?: string;
  officialDomain?: string;
  presidentName?: string;
  departments?: string[];
  committees?: Committee[];
  safetyValveDays?: number;
  guardiansTargetCount?: number;
  enabledModuleIds?: string[];
  budgetCycleLabel?: string;
  customNotes?: string;
}

export interface UnionBlueprintPreset {
  id: UnionBlueprintPresetId;
  label: string;
  unionName: string;
  unionCode: string;
  facultyName: string;
  universityName: string;
  officialEmail: string;
  officialDomain: string;
  departments: string[];
  committees: Committee[];
  budgetCycleLabel: string;
}

export const DEFAULT_PLATFORM_MODULES: Omit<UnionModuleSpec, 'enabled'>[] = [
  {
    id: 'membership_cards',
    name: 'منظومة العضوية الرقمية والبطاقات (Tier-1 + CR80)',
    category: 'student_facing',
    summary: 'التسجيل المزدوج (البريد أو رقم القيد + كلمة المرور)، مراجعة الطلبات، رفع الصورة 4:5، وطباعة CR80/A4 مع التتبع يداً بيد.',
  },
  {
    id: 'initiatives_engine',
    name: 'محرك المبادرات والدورات باستمارة الرقم الأكاديمي',
    category: 'student_facing',
    summary: 'تسجيل فوري بـ 4 حقول أساسية + حقول ديناميكية مخصصة لكل نشاط دون اشتراط إنشاء حساب مسبق، مع بطاقة مشارك ورمز QR.',
  },
  {
    id: 'public_guide_qr',
    name: 'دليل الاتحاد والتحقق العلني الفوري (QR / الرمز)',
    category: 'student_facing',
    summary: 'دليل أعضاء المجلس وساعاتهم المكتبية، اللائحة التنظيمية، وبوابة التحقق العلني من بطاقات العضوية والمبادرات.',
  },
  {
    id: 'events_rsvp_ratings',
    name: 'بوابة الفعاليات وتوثيق الحضور وتقييم الرضا (1–5)',
    category: 'student_facing',
    summary: 'استعراض الأنشطة، تأكيد الحضور الرقمي، وقياس رضا المشاركين في التقرير الشهري.',
  },
  {
    id: 'confidential_support',
    name: 'صندوق الشكاوى والدعم الطلابي السري',
    category: 'student_facing',
    summary: 'تقديم التظلمات بسرية تامة مع عزل البيانات عن العرض العام وقصر الاطلاع على الرئاسة والمخولين.',
  },
  {
    id: 'templates_print_studio',
    name: 'استوديو القوالب متعددة المقاسات والهوية والأزياء',
    category: 'operations',
    summary: 'الترويسة الرسمية، الشهادات، المحاضر، طلبات الميزانية، الأظرف DL، بطاقات CR80، منشورات التواصل PNG/SVG، ودليل الأزياء.',
  },
  {
    id: 'quick_doc_archive',
    name: 'نموذج التوثيق السريع (قاعدة الـ 3 دقائق) والأرشيف السحابي',
    category: 'operations',
    summary: 'أرشفة كل فعالية خلال 3 دقائق بعد انتهائها مع كشف الحضور والرقم الإشاري في سجل مستدام عبر الإدارات.',
  },
  {
    id: 'smart_dashboard_budget',
    name: 'لوحة القيادة الذكية، الميزانية الشفافة، وتقارير العمادة',
    category: 'governance',
    summary: 'مؤشرات الإنجاز، تحليل اللجان بالرسوم البيانية، سجل المصروفات والمخصصات، وتقرير العمادة القابل للطباعة.',
  },
  {
    id: 'rbac_safety_valve',
    name: 'حوكمة الصلاحيات (RBAC) وصمام الأمان الثلاثي',
    category: 'governance',
    summary: '5 أدوار هرمية و7 أذونات تفويضية مع حماية حساب الرئيس ومفتاح استرداد SHA-256 وتصويت الأمناء الثلاثة.',
  },
];

export const UNION_FACULTY_PRESETS: Record<UnionBlueprintPresetId, UnionBlueprintPreset> = {
  live_itsu: {
    id: 'live_itsu',
    label: 'اتحاد تقنية المعلومات (البيانات الحية الحالية)',
    unionName: 'اتحاد طلبة كلية تقنية المعلومات (ITSU)',
    unionCode: 'ITSU',
    facultyName: 'كلية تقنية المعلومات',
    universityName: 'جامعة سبها',
    officialEmail: 'itsu@it.edu.ly',
    officialDomain: 'itsu.it.edu.ly',
    departments: [],
    committees: [],
    budgetCycleLabel: 'فصلي (خريف / ربيع)',
  },
  engineering: {
    id: 'engineering',
    label: 'نموذج جاهز: اتحاد طلبة كلية الهندسة (ENGU)',
    unionName: 'اتحاد طلبة كلية الهندسة (ENGU)',
    unionCode: 'ENGU',
    facultyName: 'كلية الهندسة',
    universityName: 'جامعة سبها',
    officialEmail: 'engu@eng.sebhau.edu.ly',
    officialDomain: 'engu.sebhau.edu.ly',
    departments: [
      'الهندسة المدنية',
      'الهندسة الكهربائية والإلكترونية',
      'الهندسة الميكانيكية',
      'هندسة النفط والغاز',
      'العمارة والتخطيط العمراني',
    ],
    committees: [
      {
        id: 'presidency',
        name: 'المكتب التنفيذي والرئاسة',
        englishName: 'Executive Office',
        description: 'إدارة الشؤون العامة، التمثيل أمام عمادة كلية الهندسة، واعتماد المراسلات والخطط.',
        headName: 'رئيس الاتحاد',
        plannedGoal: 6,
        order: 1,
        isActive: true,
      },
      {
        id: 'engineering_labs',
        name: 'لجنة المعامل والورش الهندسية',
        englishName: 'Engineering Labs & CAD',
        description: 'تنظيم دورات AutoCAD وSolidWorks وMATLAB وإدارة مشاريع التخرج الهندسية.',
        headName: 'منسق الورش الهندسية',
        plannedGoal: 6,
        order: 2,
        isActive: true,
      },
      {
        id: 'field_training',
        name: 'لجنة التدريب الميداني والزيارات',
        englishName: 'Field Training & Sites',
        description: 'تنسيق الزيارات الميدانية للمشاريع الإنشائية والمحطات والمصانع للطلبة.',
        headName: 'منسق التدريب الميداني',
        plannedGoal: 4,
        order: 3,
        isActive: true,
      },
      {
        id: 'media',
        name: 'لجنة الإعلام والتوثيق',
        englishName: 'Media & Identity',
        description: 'إدارة الهوية البصرية، التغطية الإعلامية للفعاليات، وإصدار التقارير الدورية.',
        headName: 'منسق الإعلام',
        plannedGoal: 5,
        order: 4,
        isActive: true,
      },
      {
        id: 'activities',
        name: 'لجنة الأنشطة والرياضة الطلابية',
        englishName: 'Student Activities',
        description: 'تنظيم المعارض الهندسية، الدوريات الرياضية، وحملات استقبال الطلبة الجدد.',
        headName: 'منسق الأنشطة',
        plannedGoal: 4,
        order: 5,
        isActive: true,
      },
    ],
    budgetCycleLabel: 'فصلي + دعم مشاريع التخرج والمعامل',
  },
  medicine: {
    id: 'medicine',
    label: 'نموذج جاهز: اتحاد طلبة كلية الطب البشري (MEDU)',
    unionName: 'اتحاد طلبة كلية الطب البشري (MEDU)',
    unionCode: 'MEDU',
    facultyName: 'كلية الطب البشري',
    universityName: 'جامعة سبها',
    officialEmail: 'medu@med.sebhau.edu.ly',
    officialDomain: 'medu.sebhau.edu.ly',
    departments: [
      'العلوم الطبية الأساسية',
      'الطب الباطني',
      'الجراحة العامة',
      'طب الأطفال',
      'طب الأسرة والمجتمع',
    ],
    committees: [
      {
        id: 'presidency',
        name: 'المكتب التنفيذي والرئاسة',
        englishName: 'Executive Office',
        description: 'الإشراف التنظيمي، التنسيق مع عمادة الكلية والمستشفيات التعليمية.',
        headName: 'رئيس الاتحاد',
        plannedGoal: 6,
        order: 1,
        isActive: true,
      },
      {
        id: 'scientific_conferences',
        name: 'اللجنة العلمية والمؤتمرات الطبية',
        englishName: 'Medical Research & Events',
        description: 'تنظيم الورش السريرية، جلسات مناقشة الأبحاث الطبية، ومسابقات الحالة السريرية.',
        headName: 'منسق اللجنة العلمية',
        plannedGoal: 6,
        order: 2,
        isActive: true,
      },
      {
        id: 'health_outreach',
        name: 'لجنة القوافل والتوعية الصحية',
        englishName: 'Community Health',
        description: 'تنظيم الحملات التوعوية، التبرع بالدم، وورش الإسعافات الأولية للطلبة والمجتمع.',
        headName: 'منسق التوعية الصحية',
        plannedGoal: 5,
        order: 3,
        isActive: true,
      },
      {
        id: 'clinical_affairs',
        name: 'لجنة شؤون التدريب السريري والامتياز',
        englishName: 'Clinical & Interns',
        description: 'متابعة جداول التدريب السريري، تيسير شؤون أطباء الامتياز، وحل العقبات الأكاديمية.',
        headName: 'منسق التدريب السريري',
        plannedGoal: 4,
        order: 4,
        isActive: true,
      },
      {
        id: 'media',
        name: 'لجنة الإعلام والعلاقات الطبية',
        englishName: 'Media & PR',
        description: 'التوثيق الإعلامي للحملات والندوات وإدارة المنصات الرقمية للاتحاد.',
        headName: 'منسق الإعلام',
        plannedGoal: 4,
        order: 5,
        isActive: true,
      },
    ],
    budgetCycleLabel: 'فصلي + مخصص القوافل والحملات الطبية',
  },
  science: {
    id: 'science',
    label: 'نموذج جاهز: اتحاد طلبة كلية العلوم (SCIU)',
    unionName: 'اتحاد طلبة كلية العلوم (SCIU)',
    unionCode: 'SCIU',
    facultyName: 'كلية العلوم',
    universityName: 'جامعة سبها',
    officialEmail: 'sciu@sci.sebhau.edu.ly',
    officialDomain: 'sciu.sebhau.edu.ly',
    departments: [
      'الرياضيات',
      'الفيزياء',
      'الكيمياء',
      'علم النبات والأحياء الدقيقة',
      'علوم الأرض والبيئة',
    ],
    committees: [
      {
        id: 'presidency',
        name: 'المكتب التنفيذي والرئاسة',
        englishName: 'Executive Office',
        description: 'إدارة شؤون الاتحاد واعتماد المراسلات والتمثيل أمام عمادة كلية العلوم.',
        headName: 'رئيس الاتحاد',
        plannedGoal: 5,
        order: 1,
        isActive: true,
      },
      {
        id: 'science_labs',
        name: 'لجنة المعامل والأبحاث العلمية',
        englishName: 'Research & Labs',
        description: 'دعم المبادرات البحثية، معارض التجارب العلمية، وتنظيم الندوات التخصصية.',
        headName: 'منسق الأبحاث',
        plannedGoal: 6,
        order: 2,
        isActive: true,
      },
      {
        id: 'academic',
        name: 'لجنة الإرشاد الأكاديمي',
        englishName: 'Academic Advising',
        description: 'إرشاد الطلبة الجدد في اختيار التخصصات وتنسيق دورات التقوية والمراجعة.',
        headName: 'منسق الإرشاد',
        plannedGoal: 5,
        order: 3,
        isActive: true,
      },
      {
        id: 'activities',
        name: 'لجنة الرحلات العلمية والأنشطة',
        englishName: 'Field Trips & Activities',
        description: 'تنظيم الرحلات الجيولوجية والبيئية والأنشطة الثقافية والرياضية.',
        headName: 'منسق الأنشطة',
        plannedGoal: 4,
        order: 4,
        isActive: true,
      },
    ],
    budgetCycleLabel: 'فصلي + مخصص الرحلات العلمية والمعامل',
  },
  economics: {
    id: 'economics',
    label: 'نموذج جاهز: اتحاد طلبة كلية الاقتصاد والعلوم السياسية (ECOU)',
    unionName: 'اتحاد طلبة كلية الاقتصاد والعلوم السياسية (ECOU)',
    unionCode: 'ECOU',
    facultyName: 'كلية الاقتصاد والعلوم السياسية',
    universityName: 'جامعة سبها',
    officialEmail: 'ecou@eco.sebhau.edu.ly',
    officialDomain: 'ecou.sebhau.edu.ly',
    departments: [
      'المحاسبة',
      'إدارة الأعمال',
      'الاقتصاد',
      'التمويل والمصارف',
      'العلوم السياسية',
    ],
    committees: [
      {
        id: 'presidency',
        name: 'المكتب التنفيذي والرئاسة',
        englishName: 'Executive Office',
        description: 'القيادة التنظيمية، إدارة الشكاوى، والتمثيل الرسمي أمام إدارة الكلية.',
        headName: 'رئيس الاتحاد',
        plannedGoal: 5,
        order: 1,
        isActive: true,
      },
      {
        id: 'entrepreneurship',
        name: 'لجنة ريادة الأعمال والتمكين الاقتصادي',
        englishName: 'Entrepreneurship & Finance',
        description: 'تنظيم ورش دراسة الجدوى، المحاسبة التطبيقية، ومناظرات الاقتصاد والسياسة.',
        headName: 'منسق ريادة الأعمال',
        plannedGoal: 6,
        order: 2,
        isActive: true,
      },
      {
        id: 'pr',
        name: 'لجنة العلاقات المؤسسية والشراكات',
        englishName: 'Institutional Relations',
        description: 'التواصل مع المصارف والمؤسسات والشركات لتوفير فرص تدريب صيفي للطلبة.',
        headName: 'منسق العلاقات',
        plannedGoal: 4,
        order: 3,
        isActive: true,
      },
      {
        id: 'media',
        name: 'لجنة الإعلام والتوثيق',
        englishName: 'Media & Publishing',
        description: 'نشر التقارير الاقتصادية الطلابية وتغطية الندوات والمحاكاة البرلمانية.',
        headName: 'منسق الإعلام',
        plannedGoal: 4,
        order: 4,
        isActive: true,
      },
    ],
    budgetCycleLabel: 'فصلي + رعاية الندوات وورش الريادة',
  },
  general_university: {
    id: 'general_university',
    label: 'نموذج جاهز: الاتحاد العام لطلبة الجامعة (USU)',
    unionName: 'الاتحاد العام لطلبة الجامعة (USU)',
    unionCode: 'USU',
    facultyName: 'الاتحاد العام المركزي للكليات',
    universityName: 'جامعة سبها',
    officialEmail: 'usu@sebhau.edu.ly',
    officialDomain: 'usu.sebhau.edu.ly',
    departments: [
      'كلية تقنية المعلومات',
      'كلية الهندسة',
      'كلية الطب البشري',
      'كلية العلوم',
      'كلية الاقتصاد والعلوم السياسية',
      'كلية الآداب واللغات',
    ],
    committees: [
      {
        id: 'presidency',
        name: 'المكتب التنفيذي الأعلى والرئاسة',
        englishName: 'Supreme Executive',
        description: 'التنسيق المركزي بين اتحادات الكليات والتمثيل أمام رئاسة الجامعة.',
        headName: 'رئيس الاتحاد العام',
        plannedGoal: 8,
        order: 1,
        isActive: true,
      },
      {
        id: 'student_affairs',
        name: 'لجنة الشؤون الطلابية والحقوقية',
        englishName: 'Student Rights',
        description: 'متابعة قضايا السكن الجامعي، النقل، اللوائح الامتحانية، والمنح.',
        headName: 'منسق الشؤون الطلابية',
        plannedGoal: 6,
        order: 2,
        isActive: true,
      },
      {
        id: 'culture_sports',
        name: 'لجنة الثقافة والرياضة المركزية',
        englishName: 'Culture & Sports',
        description: 'تنظيم المسابقات والبطولات المشتركة بين الكليات على مستوى الجامعة.',
        headName: 'منسق الأنشطة المركزية',
        plannedGoal: 6,
        order: 3,
        isActive: true,
      },
      {
        id: 'digital_gov',
        name: 'لجنة التحول الرقمي والحوكمة',
        englishName: 'Digital Governance',
        description: 'توحيد قواعد العضوية والبطاقات الرقمية وتعميم الأرشيف السحابي على الكليات.',
        headName: 'منسق التحول الرقمي',
        plannedGoal: 5,
        order: 4,
        isActive: true,
      },
    ],
    budgetCycleLabel: 'ميزانية مركزية ربع سنوية عبر الكليات',
  },
};

export interface UnionPlanSummaryData {
  generatedAtIso: string;
  generatedDateLabel: string;
  presetId: UnionBlueprintPresetId;
  isCustomizedBlueprint: boolean;
  unionName: string;
  unionCode: string;
  facultyName: string;
  universityName: string;
  academicYear: string;
  officialEmail: string;
  officialDomain: string;
  presidentName: string;
  budgetCycleLabel: string;
  customNotes: string;
  membershipRegistrationOpen: boolean;
  membershipClosedReason: string;
  departments: string[];
  safetyValve: {
    inactivityDaysThreshold: number;
    guardiansTargetCount: number;
    guardiansCount: number;
    guardianNames: string[];
    isRecoveryConfigured: boolean;
    hasActiveVote: boolean;
  };
  committees: {
    total: number;
    activeCount: number;
    frozenCount: number;
    items: Committee[];
  };
  taskForces: {
    total: number;
    activeCount: number;
    completedCount: number;
    items: TaskForce[];
  };
  initiatives: {
    total: number;
    openCount: number;
    closedCount: number;
    endedCount: number;
    items: Initiative[];
  };
  membershipStats: {
    isDetailedAvailable: boolean;
    totalRecords: number;
    activeCount: number;
    pendingCount: number;
    rejectedCount: number;
    suspendedCount: number;
    byDepartment: UnionPlanDepartmentCount[];
    byCommittee: UnionPlanCommitteeCount[];
  };
  modules: UnionModuleSpec[];
  rolloutPhases: UnionRolloutPhase[];
  technicalRequirements: {
    stack: string[];
    securityRules: string[];
    printingSpecs: string[];
  };
  performance: MonthlyPerformanceReport;
  roleMatrix: typeof ROLE_PERMISSIONS_MATRIX;
  permissionDefinitions: typeof PERMISSION_DEFINITIONS;
}

export interface BuildUnionPlanParams {
  unionSettings: UnionSettings;
  committees: Committee[];
  taskForces: TaskForce[];
  initiatives: Initiative[];
  allUsers: UserProfile[];
  allRoles: RoleAssignment[];
  safetyValveGovernance: SafetyValveGovernance | null;
  report?: MonthlyPerformanceReport | null;
  registeredMembersFallbackCount?: number;
  presidentName?: string | null;
  departmentsOverride?: string[];
  overrides?: UnionBlueprintOverrides;
  nowIso?: string;
}

const EMPTY_PERFORMANCE_REPORT: MonthlyPerformanceReport = {
  activityAndCompletionRate: 0,
  completedTasksCount: 0,
  totalTasksCount: 0,
  executedEventsCount: 0,
  totalBeneficiaries: 0,
  attendanceReachRate: 0,
  averageSatisfactionScore: 0,
  satisfactionPercentage: 0,
  ratingsCount: 0,
  committeeRows: [],
};

export function resolveActivePresidentName(params: {
  allRoles: Pick<RoleAssignment, 'uid' | 'role' | 'displayName'>[];
  allUsers: Pick<UserProfile, 'uid' | 'fullName'>[];
  fallbackName?: string | null;
}): string {
  const presidentRole = params.allRoles.find((r) => r.role === 'super_admin');
  if (presidentRole) {
    const matchedUser = params.allUsers.find((u) => u.uid === presidentRole.uid);
    const resolved = matchedUser?.fullName?.trim() || presidentRole.displayName?.trim();
    if (resolved) return resolved;
  }
  const fallback = params.fallbackName?.trim();
  return fallback && fallback.length > 0 ? fallback : 'رئيس اتحاد الطلبة';
}

export function buildUnionPlanData(params: BuildUnionPlanParams): UnionPlanSummaryData {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const generatedDateLabel = nowIso.slice(0, 10);
  const ov = params.overrides;
  const presetId: UnionBlueprintPresetId = ov?.presetId ?? 'live_itsu';
  const isCustomizedBlueprint = Boolean(ov && presetId !== 'live_itsu') || Boolean(
    ov?.unionName || ov?.facultyName || ov?.universityName || ov?.departments || ov?.committees
  );

  const liveDepartments =
    params.departmentsOverride && params.departmentsOverride.length > 0
      ? params.departmentsOverride
      : resolveDepartments(params.unionSettings);

  const departments =
    ov?.departments && ov.departments.length > 0 ? ov.departments : liveDepartments;

  const baseCommittees =
    ov?.committees && ov.committees.length > 0 ? ov.committees : params.committees;

  const sortedCommittees = baseCommittees.slice().sort((a, b) => a.order - b.order);
  const activeCommitteesCount = sortedCommittees.filter((c) => c.isActive !== false).length;
  const frozenCommitteesCount = sortedCommittees.length - activeCommitteesCount;

  const activeTaskForcesCount = params.taskForces.filter((tf) => tf.status === 'active').length;
  const completedTaskForcesCount = params.taskForces.length - activeTaskForcesCount;

  const openInitiativesCount = params.initiatives.filter((i) => i.status === 'open').length;
  const closedInitiativesCount = params.initiatives.filter(
    (i) => i.status === 'registration_closed'
  ).length;
  const endedInitiativesCount = params.initiatives.filter((i) => i.status === 'ended').length;

  const hasDetailedUsers = params.allUsers.length > 0;
  const activeUsers = params.allUsers.filter((u) => u.membershipStatus === 'active');
  const pendingUsers = params.allUsers.filter((u) => u.membershipStatus === 'pending');
  const rejectedUsers = params.allUsers.filter((u) => u.membershipStatus === 'rejected');
  const suspendedUsers = params.allUsers.filter((u) => u.membershipStatus === 'suspended');

  const deptCountMap = new Map<string, number>();
  for (const dept of departments) {
    deptCountMap.set(dept, 0);
  }
  for (const user of params.allUsers) {
    const dept = user.department?.trim() || 'غير محدد';
    deptCountMap.set(dept, (deptCountMap.get(dept) ?? 0) + 1);
  }
  const byDepartment: UnionPlanDepartmentCount[] = Array.from(deptCountMap.entries()).map(
    ([name, count]) => ({ name, count })
  );

  const commCountMap = new Map<string, number>();
  for (const comm of sortedCommittees) {
    commCountMap.set(comm.name, 0);
  }
  let unassignedActiveCount = 0;
  for (const user of activeUsers) {
    const assigned = user.committeeInterest?.trim();
    if (!assigned) {
      unassignedActiveCount += 1;
    } else {
      commCountMap.set(assigned, (commCountMap.get(assigned) ?? 0) + 1);
    }
  }
  const byCommittee: UnionPlanCommitteeCount[] = Array.from(commCountMap.entries()).map(
    ([name, count]) => ({ name, count })
  );
  if (unassignedActiveCount > 0 || hasDetailedUsers) {
    byCommittee.push({ name: 'غير مكلّف بلجنة بعد', count: unassignedActiveCount });
  }

  const electors = resolveSafetyValveElectors({
    roles: params.allRoles,
    users: params.allUsers,
    selectedGuardianUids: params.safetyValveGovernance?.selectedGuardianUids,
  });

  const livePresidentName = resolveActivePresidentName({
    allRoles: params.allRoles,
    allUsers: params.allUsers,
    fallbackName: params.presidentName,
  });

  const presidentName = ov?.presidentName?.trim() || livePresidentName;

  const fallbackActiveCount = Math.max(
    0,
    params.registeredMembersFallbackCount ?? 0,
    params.allRoles.filter((r) => r.role !== 'student').length
  );

  const presetDefaults = UNION_FACULTY_PRESETS[presetId];
  const unionName = ov?.unionName?.trim() || presetDefaults.unionName;
  const unionCode = (ov?.unionCode?.trim() || presetDefaults.unionCode).toUpperCase();
  const facultyNameCore = ov?.facultyName?.trim() || presetDefaults.facultyName;
  const universityName = ov?.universityName?.trim() || presetDefaults.universityName;
  const facultyName = `${facultyNameCore} — ${universityName}`;
  const academicYear = ov?.academicYear?.trim() || '2026 / 2027';
  const officialEmail = ov?.officialEmail?.trim() || presetDefaults.officialEmail;
  const officialDomain = ov?.officialDomain?.trim() || presetDefaults.officialDomain;
  const budgetCycleLabel = ov?.budgetCycleLabel?.trim() || presetDefaults.budgetCycleLabel;
  const safetyValveDays =
    ov?.safetyValveDays && ov.safetyValveDays >= 3
      ? ov.safetyValveDays
      : PRESIDENT_INACTIVITY_THRESHOLD_DAYS;
  const guardiansTargetCount =
    ov?.guardiansTargetCount && ov.guardiansTargetCount >= 1
      ? ov.guardiansTargetCount
      : 3;

  const enabledSet = ov?.enabledModuleIds ? new Set(ov.enabledModuleIds) : null;
  const modules: UnionModuleSpec[] = DEFAULT_PLATFORM_MODULES.map((m) => ({
    ...m,
    enabled: enabledSet ? enabledSet.has(m.id) : true,
  }));

  const rolloutPhases: UnionRolloutPhase[] = [
    {
      week: 'الأسبوع 1',
      title: 'التهيئة المؤسسية وضبط الهوية والصلاحيات',
      deliverables: [
        `اعتماد البريد الإداري الأول (${officialEmail}) وتفعيل حساب الرئيس (${presidentName}).`,
        `إدخال الأقسام العلمية الـ (${departments.length}) وتحديث شعار ${unionCode} وألوان الهوية (60/30/10).`,
        `تعيين أمناء صمام الأمان (${guardiansTargetCount} أمناء) وتشفير عبارة الاسترداد السرية للرئاسة.`,
      ],
    },
    {
      week: 'الأسبوع 2',
      title: 'هيكلة اللجان وتجهيز القوالب والمراسلات',
      deliverables: [
        `تفعيل اللجان الـ (${activeCommitteesCount}) وتحديد الأهداف الشهرية ومنسق كل لجنة.`,
        `اعتماد الترويسة الرسمية لـ (${facultyNameCore} - ${universityName})، الأظرف DL، وبطاقات التعريف CR80.`,
        'إعداد الأرشيف السحابي الدائم وتوحيد توقيع البريد الإلكتروني ومنشورات الإعلان الرقمية.',
      ],
    },
    {
      week: 'الأسبوع 3',
      title: 'إطلاق بوابة العضوية والمبادرات السريعة',
      deliverables: [
        'فتح باب العضوية المزدوج (البريد أو رقم القيد) واعتماد الدفعة التأسيسية مع الصور 4:5.',
        'إطلاق أول مبادرة أو دورة باستمارة الرقم الأكاديمي المبسطة وتجربة بطاقة المشارك QR.',
        'توزيع الأزياء الميدانية وأشرطة التعليق المرمّزة بالألوان على المنظمين والمتطوعين.',
      ],
    },
    {
      week: 'الأسبوع 4',
      title: 'التدريب التشغيلي وإصدار تقرير العمادة الأول',
      deliverables: [
        'تدريب رؤساء اللجان على توثيق الـ 3 دقائق، محاضر الاجتماعات، وطلبات السلف المالية.',
        'اختبار آلية صندوق الشكاوى السري والتحقق العلني من البطاقات عبر دليل الاتحاد.',
        `استخراج ملخص الأداء التنفيذي والمالي ورفعه لعمادة ${facultyNameCore}.`,
      ],
    },
  ];

  return {
    generatedAtIso: nowIso,
    generatedDateLabel,
    presetId,
    isCustomizedBlueprint,
    unionName,
    unionCode,
    facultyName,
    universityName,
    academicYear,
    officialEmail,
    officialDomain,
    presidentName,
    budgetCycleLabel,
    customNotes: ov?.customNotes?.trim() ?? '',
    membershipRegistrationOpen: params.unionSettings.membershipRegistrationOpen,
    membershipClosedReason: params.unionSettings.membershipClosedReason?.trim() ?? '',
    departments,
    safetyValve: {
      inactivityDaysThreshold: safetyValveDays,
      guardiansTargetCount,
      guardiansCount: electors.length,
      guardianNames: electors.map(
        (e) => `${e.displayName || e.uid} (${getRoleLabel(e.role)})`
      ),
      isRecoveryConfigured: Boolean(params.safetyValveGovernance?.isRecoveryConfigured),
      hasActiveVote: Boolean(params.safetyValveGovernance?.activeVote),
    },
    committees: {
      total: sortedCommittees.length,
      activeCount: activeCommitteesCount,
      frozenCount: frozenCommitteesCount,
      items: sortedCommittees,
    },
    taskForces: {
      total: params.taskForces.length,
      activeCount: activeTaskForcesCount,
      completedCount: completedTaskForcesCount,
      items: params.taskForces,
    },
    initiatives: {
      total: params.initiatives.length,
      openCount: openInitiativesCount,
      closedCount: closedInitiativesCount,
      endedCount: endedInitiativesCount,
      items: params.initiatives,
    },
    membershipStats: {
      isDetailedAvailable: hasDetailedUsers,
      totalRecords: hasDetailedUsers ? params.allUsers.length : fallbackActiveCount,
      activeCount: hasDetailedUsers ? activeUsers.length : fallbackActiveCount,
      pendingCount: pendingUsers.length,
      rejectedCount: rejectedUsers.length,
      suspendedCount: suspendedUsers.length,
      byDepartment,
      byCommittee,
    },
    modules,
    rolloutPhases,
    technicalRequirements: {
      stack: [
        'الواجهة الأمامية: React 19 + TypeScript + Tailwind CSS v4 (RTL عربي أصيل بخطي Cairo و IBM Plex Sans Arabic).',
        'قاعدة البيانات والمصادقة: Firebase Authentication + Cloud Firestore بقواعد أمان صارمة حسب الدور.',
        'محرك الطباعة المعزول: دعم A4 عمودي/أفقي، بطاقات CR80 (85.6×54 مم)، وأظرف DL (220×110 مم) دون تداخل.',
      ],
      securityRules: [
        'عزل تام للسجلات الحساسة (صندوق الشكاوى، بيانات الاعتماد، وسجل التدقيق) عن القراءة العامة.',
        'تشفير عبارة الاسترداد الرئاسية بخوارزمية SHA-256 ومنع تعديل أو حذف الرئيس من أي دور آخر.',
        'فصل بيانات المبادرات برقم القيد عن حسابات العضوية الرسمية لتسهيل مشاركة كافة الطلبة.',
      ],
      printingSpecs: [
        'الورق والمستندات: CMYK 300 DPI (PDF/X-1a)، الترويسة 100غ، الشهادات 300غ كوشيه.',
        'اللافتات الميدانية: Matte Vinyl لمنع انعكاس الفلاش (Roll-up 85×200 سم، Backdrop 300×220 سم).',
        'المقتنيات والأزياء: ملفات SVG Flat بدون ظلال للتطريز، وSublimation لأشرطة التعليق 20 مم.',
      ],
    },
    performance: params.report ?? EMPTY_PERFORMANCE_REPORT,
    roleMatrix: ROLE_PERMISSIONS_MATRIX,
    permissionDefinitions: PERMISSION_DEFINITIONS,
  };
}

export function formatUnionPlanJson(data: UnionPlanSummaryData): string {
  const blueprintConfig = {
    schemaVersion: '2.0',
    exportedAt: data.generatedAtIso,
    identity: {
      unionName: data.unionName,
      unionCode: data.unionCode,
      facultyName: data.facultyName,
      universityName: data.universityName,
      academicYear: data.academicYear,
      officialEmail: data.officialEmail,
      officialDomain: data.officialDomain,
      presidentName: data.presidentName,
      budgetCycleLabel: data.budgetCycleLabel,
    },
    departments: data.departments,
    committees: data.committees.items.map((c) => ({
      id: c.id,
      name: c.name,
      englishName: c.englishName,
      headName: c.headName,
      plannedGoal: c.plannedGoal,
      isActive: c.isActive !== false,
      description: c.description,
    })),
    governance: {
      safetyValveInactivityDays: data.safetyValve.inactivityDaysThreshold,
      guardiansTargetCount: data.safetyValve.guardiansTargetCount,
      roles: data.roleMatrix.map((r) => ({ role: r.role, label: r.label, level: r.level })),
      delegatedPermissions: data.permissionDefinitions.map((p) => p.key),
    },
    enabledModules: data.modules.filter((m) => m.enabled).map((m) => m.id),
    rolloutPhases: data.rolloutPhases,
  };
  return JSON.stringify(blueprintConfig, null, 2);
}

export function formatUnionPlanMarkdown(data: UnionPlanSummaryData): string {
  const lines: string[] = [];

  lines.push(`# خطة البنية التنظيمية والتقنية الشاملة — ${data.unionName}`);
  lines.push('');
  lines.push(`- **الجهة والجامعة:** ${data.facultyName}`);
  lines.push(`- **الرمز المختصر:** ${data.unionCode}`);
  lines.push(`- **العام الجامعي:** ${data.academicYear}`);
  lines.push(`- **البريد والنطاق المعتمدان:** ${data.officialEmail} · ${data.officialDomain}`);
  lines.push(`- **رئيس الاتحاد / المنسق العام:** ${data.presidentName}`);
  lines.push(`- **الدورة المالية المعتمدة:** ${data.budgetCycleLabel}`);
  lines.push(`- **تاريخ استخراج الوثيقة:** ${data.generatedDateLabel}`);
  if (data.customNotes) {
    lines.push(`- **ملاحظات التخصيص:** ${data.customNotes}`);
  }
  lines.push('');
  lines.push('---');
  lines.push('');

  lines.push('## 1. إعدادات البوابة والأقسام العلمية المعتمدة');
  lines.push(
    `- **باب التسجيل في العضوية:** ${
      data.membershipRegistrationOpen
        ? 'مفتوح لتلقي طلبات الانتساب الجديدة'
        : `مغلق مؤقتاً${data.membershipClosedReason ? ` (${data.membershipClosedReason})` : ''}`
    }`
  );
  lines.push(
    `- **التسجيل في المبادرات والدورات:** متاح للطلبة برقم القيد والاسم الرباعي والهاتف (مع بريد اختياري) دون اشتراط إنشاء حساب أو رمز سري.`
  );
  lines.push(`- **الأقسام والتخصصات المعتمدة (${data.departments.length}):**`);
  data.departments.forEach((dept, idx) => {
    lines.push(`  ${idx + 1}. ${dept}`);
  });
  lines.push('');

  lines.push('## 2. الوحدات البرمجية المفعّلة في المنصة');
  data.modules.forEach((m, idx) => {
    lines.push(
      `${idx + 1}. **[${m.enabled ? 'مفعّلة' : 'مؤجلة'}] ${m.name}:** ${m.summary}`
    );
  });
  lines.push('');

  lines.push('## 3. هيكلية اللجان المرنة وفرق المشاريع المؤقتة');
  lines.push(
    `- **إجمالي اللجان:** ${data.committees.total} (مفعّلة: ${data.committees.activeCount} · مجمّدة: ${data.committees.frozenCount})`
  );
  lines.push('');
  if (data.committees.items.length > 0) {
    lines.push('| # | اسم اللجنة | المعرّف الإنجليزي | المنسق / الرئيس | الهدف الشهري | الحالة |');
    lines.push('| --- | --- | --- | --- | --- | --- |');
    data.committees.items.forEach((c, idx) => {
      lines.push(
        `| ${idx + 1} | ${c.name} | ${c.englishName} | ${c.headName} | ${c.plannedGoal} | ${
          c.isActive !== false ? 'مفعّلة' : 'مجمّدة'
        } |`
      );
    });
    lines.push('');
    lines.push('**اختصاصات اللجان:**');
    data.committees.items.forEach((c) => {
      lines.push(`- **${c.name}:** ${c.description}`);
    });
    lines.push('');
  }

  lines.push(
    `- **فرق المشاريع المؤقتة (Task Forces):** ${data.taskForces.total} (نشطة: ${data.taskForces.activeCount} · مكتملة: ${data.taskForces.completedCount})`
  );
  if (data.taskForces.items.length > 0) {
    data.taskForces.items.forEach((tf) => {
      lines.push(
        `  - **${tf.title}** (${tf.committeeName}) — المنسق: ${tf.coordinatorName} — الحالة: ${
          tf.status === 'active' ? 'نشط' : 'مكتمل'
        }`
      );
    });
  }
  lines.push('');

  lines.push('## 4. حوكمة الصلاحيات (RBAC) وصمام الأمان الثلاثي');
  lines.push(
    `- **حماية حساب الرئيس:** لا يمكن تعديل أو حذف حساب رئيس الاتحاد إلا من الرئيس نفسه، مع مفتاح استرداد سري مشفر (${
      data.safetyValve.isRecoveryConfigured ? 'مفعّل' : 'جاهز للتعيين'
    }) وتصويت صمام الأمان (${data.safetyValve.guardiansTargetCount} أمناء) بعد ${data.safetyValve.inactivityDaysThreshold} يوماً من عدم النشاط.`
  );
  lines.push(
    `- **أمناء صمام الأمان المعتمدون (${data.safetyValve.guardiansCount} / ${data.safetyValve.guardiansTargetCount}):** ${
      data.safetyValve.guardianNames.length > 0
        ? data.safetyValve.guardianNames.join(' · ')
        : `يُختار أعلى ${data.safetyValve.guardiansTargetCount} حسابات صلاحيات تلقائياً عند توفرهم`
    }`
  );
  lines.push('');
  lines.push('**الأدوار الإدارية الخمسة:**');
  data.roleMatrix.forEach((r) => {
    lines.push(`- **${r.label}** (المستوى ${r.level})`);
  });
  lines.push('');
  lines.push('**الأذونات التفويضية الخاصة (7 أذونات):**');
  data.permissionDefinitions.forEach((p, idx) => {
    lines.push(`${idx + 1}. **${p.label}:** ${p.description}`);
  });
  lines.push('');

  lines.push('## 5. إحصائيات العضوية والأداء والمبادرات');
  if (data.membershipStats.isDetailedAvailable && !data.isCustomizedBlueprint) {
    lines.push(
      `- **إجمالي السجلات:** ${data.membershipStats.totalRecords} (مقبولون ومفعلون: ${data.membershipStats.activeCount} · قيد المراجعة: ${data.membershipStats.pendingCount} · مرفوضون: ${data.membershipStats.rejectedCount} · موقوفون: ${data.membershipStats.suspendedCount})`
    );
    lines.push('- **التوزيع حسب القسم العلمي:**');
    data.membershipStats.byDepartment.forEach((d) => {
      lines.push(`  - ${d.name}: ${d.count}`);
    });
    lines.push('- **التوزيع حسب اللجنة المكلفة (للأعضاء النشطين):**');
    data.membershipStats.byCommittee.forEach((c) => {
      lines.push(`  - ${c.name}: ${c.count}`);
    });
  } else {
    lines.push(
      `- **الأعضاء المعتمدون المسجلون بالبوابة:** ${data.membershipStats.activeCount} (عرض التفصيل الكامل للطلبات متاح للمخوّلين بإدارة العضويات)`
    );
  }
  lines.push('');
  lines.push('**مؤشرات الأداء الشهري الفعلية:**');
  lines.push(
    `- نسبة النشاط وإنجاز المهام: ${data.performance.activityAndCompletionRate}% (${data.performance.completedTasksCount} مكتملة من أصل ${data.performance.totalTasksCount} مهمة)`
  );
  lines.push(
    `- الفعاليات المنفذة: ${data.performance.executedEventsCount} · إجمالي الحضور والمستفيدين: ${data.performance.totalBeneficiaries} (نسبة الوصول: ${data.performance.attendanceReachRate}%)`
  );
  lines.push(
    `- متوسط رضا المشاركين: ${data.performance.averageSatisfactionScore} / 5 (${data.performance.satisfactionPercentage}%)`
  );
  lines.push(
    `- المبادرات والدورات التدريبية: ${data.initiatives.total} (مفتوحة: ${data.initiatives.openCount} · مغلقة: ${data.initiatives.closedCount} · منتهية: ${data.initiatives.endedCount})`
  );
  lines.push('');

  lines.push('## 6. المواصفات التقنية والأمنية ومقاييس الطباعة');
  lines.push('**البنية البرمجية:**');
  data.technicalRequirements.stack.forEach((item) => lines.push(`- ${item}`));
  lines.push('**الضوابط الأمنية:**');
  data.technicalRequirements.securityRules.forEach((item) => lines.push(`- ${item}`));
  lines.push('**مواصفات الطباعة والإنتاج:**');
  data.technicalRequirements.printingSpecs.forEach((item) => lines.push(`- ${item}`));
  lines.push('');

  lines.push('## 7. خارطة طريق الإطلاق والتشغيل في 4 أسابيع');
  data.rolloutPhases.forEach((phase) => {
    lines.push(`### ${phase.week}: ${phase.title}`);
    phase.deliverables.forEach((del) => lines.push(`- ${del}`));
    lines.push('');
  });

  return lines.join('\n');
}

export function formatUnionPlanPlainText(data: UnionPlanSummaryData): string {
  const lines: string[] = [];
  const sep = '================================================================';
  const subSep = '----------------------------------------------------------------';

  lines.push(sep);
  lines.push(`خطة البنية التنظيمية والتقنية الشاملة — ${data.unionName}`);
  lines.push(sep);
  lines.push(`الجهة والجامعة: ${data.facultyName}`);
  lines.push(`الرمز المختصر: ${data.unionCode}`);
  lines.push(`العام الجامعي: ${data.academicYear}`);
  lines.push(`البريد والنطاق: ${data.officialEmail} | ${data.officialDomain}`);
  lines.push(`رئيس الاتحاد / المنسق: ${data.presidentName}`);
  lines.push(`الدورة المالية: ${data.budgetCycleLabel}`);
  lines.push(`تاريخ التصدير: ${data.generatedDateLabel}`);
  if (data.customNotes) {
    lines.push(`ملاحظات التخصيص: ${data.customNotes}`);
  }
  lines.push('');

  lines.push('1. إعدادات البوابة والأقسام العلمية المعتمدة');
  lines.push(subSep);
  lines.push(
    `حالة التسجيل في العضوية: ${
      data.membershipRegistrationOpen
        ? 'مفتوح لتلقي الطلبات الجديدة'
        : `مغلق مؤقتاً${data.membershipClosedReason ? ` — ${data.membershipClosedReason}` : ''}`
    }`
  );
  lines.push(
    'التسجيل في المبادرات: متاح برقم القيد والاسم الرباعي والهاتف (وبريد اختياري) دون اسم مستخدم أو رمز سري.'
  );
  lines.push(`الأقسام العلمية المعتمدة (${data.departments.length}):`);
  data.departments.forEach((dept, idx) => {
    lines.push(`  ${idx + 1}) ${dept}`);
  });
  lines.push('');

  lines.push('2. الوحدات البرمجية المفعّلة');
  lines.push(subSep);
  data.modules.forEach((m, idx) => {
    lines.push(`  ${idx + 1}) [${m.enabled ? 'مفعّلة' : 'مؤجلة'}] ${m.name}`);
    lines.push(`     ${m.summary}`);
  });
  lines.push('');

  lines.push('3. هيكلية اللجان المرنة وفرق المشاريع المؤقتة');
  lines.push(subSep);
  lines.push(
    `إجمالي اللجان: ${data.committees.total} (مفعّلة: ${data.committees.activeCount} | مجمّدة: ${data.committees.frozenCount})`
  );
  data.committees.items.forEach((c, idx) => {
    lines.push(
      `  ${idx + 1}) ${c.name} [${c.englishName}] — المنسق: ${c.headName} — الهدف الشهري: ${c.plannedGoal} — الحالة: ${
        c.isActive !== false ? 'مفعّلة' : 'مجمّدة'
      }`
    );
    lines.push(`     الاختصاص: ${c.description}`);
  });
  lines.push(
    `فرق المشاريع المؤقتة: ${data.taskForces.total} (نشطة: ${data.taskForces.activeCount} | مكتملة: ${data.taskForces.completedCount})`
  );
  data.taskForces.items.forEach((tf) => {
    lines.push(
      `  - ${tf.title} (${tf.committeeName}) | المنسق: ${tf.coordinatorName} | الحالة: ${
        tf.status === 'active' ? 'نشط' : 'مكتمل'
      }`
    );
  });
  lines.push('');

  lines.push('4. نظام الصلاحيات وصمام الأمان الثلاثي');
  lines.push(subSep);
  lines.push(
    `حماية الرئاسة: التعديل أو الحذف مقصور على الرئيس فقط، مع رمز استرداد سري (${
      data.safetyValve.isRecoveryConfigured ? 'مفعّل' : 'جاهز للتعيين'
    }) وتصويت صمام الأمان (${data.safetyValve.guardiansTargetCount} أمناء) بعد ${data.safetyValve.inactivityDaysThreshold} يوماً من عدم النشاط.`
  );
  lines.push(
    `أمناء صمام الأمان (${data.safetyValve.guardiansCount} / ${data.safetyValve.guardiansTargetCount}): ${
      data.safetyValve.guardianNames.length > 0
        ? data.safetyValve.guardianNames.join(' | ')
        : `يتم اختيار أعلى ${data.safetyValve.guardiansTargetCount} حسابات صلاحيات تلقائياً`
    }`
  );
  lines.push('الأدوار المعتمدة:');
  data.roleMatrix.forEach((r) => {
    lines.push(`  - ${r.label} (مستوى ${r.level})`);
  });
  lines.push('الأذونات التفويضية (7 أذونات):');
  data.permissionDefinitions.forEach((p, idx) => {
    lines.push(`  ${idx + 1}) ${p.label}: ${p.description}`);
  });
  lines.push('');

  lines.push('5. إحصائيات العضوية والأداء الشهري والمبادرات');
  lines.push(subSep);
  if (data.membershipStats.isDetailedAvailable && !data.isCustomizedBlueprint) {
    lines.push(
      `السجلات الكلية: ${data.membershipStats.totalRecords} | مقبولون: ${data.membershipStats.activeCount} | قيد المراجعة: ${data.membershipStats.pendingCount} | مرفوضون: ${data.membershipStats.rejectedCount} | موقوفون: ${data.membershipStats.suspendedCount}`
    );
    lines.push('توزيع الأعضاء حسب القسم:');
    data.membershipStats.byDepartment.forEach((d) => {
      lines.push(`  - ${d.name}: ${d.count}`);
    });
    lines.push('توزيع الأعضاء النشطين حسب اللجنة:');
    data.membershipStats.byCommittee.forEach((c) => {
      lines.push(`  - ${c.name}: ${c.count}`);
    });
  } else {
    lines.push(
      `الأعضاء المعتمدون المسجلون: ${data.membershipStats.activeCount} (التفصيل الكامل متاح للمخوّلين بإدارة العضويات)`
    );
  }
  lines.push(
    `نسبة الإنجاز الشهري: ${data.performance.activityAndCompletionRate}% (${data.performance.completedTasksCount}/${data.performance.totalTasksCount} مهمة)`
  );
  lines.push(
    `الفعاليات المنفذة: ${data.performance.executedEventsCount} | الحضور والمستفيدون: ${data.performance.totalBeneficiaries} (نسبة الوصول ${data.performance.attendanceReachRate}%)`
  );
  lines.push(
    `متوسط رضا المشاركين: ${data.performance.averageSatisfactionScore} / 5 (${data.performance.satisfactionPercentage}%)`
  );
  lines.push(
    `المبادرات والدورات: ${data.initiatives.total} (مفتوحة: ${data.initiatives.openCount} | مغلقة: ${data.initiatives.closedCount} | منتهية: ${data.initiatives.endedCount})`
  );
  lines.push('');

  lines.push('6. المواصفات التقنية والأمنية ومقاييس الطباعة');
  lines.push(subSep);
  data.technicalRequirements.stack.forEach((s) => lines.push(`  - ${s}`));
  data.technicalRequirements.securityRules.forEach((s) => lines.push(`  - ${s}`));
  data.technicalRequirements.printingSpecs.forEach((s) => lines.push(`  - ${s}`));
  lines.push('');

  lines.push('7. خارطة طريق الإطلاق والتشغيل (4 أسابيع)');
  lines.push(subSep);
  data.rolloutPhases.forEach((phase) => {
    lines.push(`* ${phase.week}: ${phase.title}`);
    phase.deliverables.forEach((del) => lines.push(`  - ${del}`));
  });
  lines.push(sep);

  return lines.join('\n');
}
