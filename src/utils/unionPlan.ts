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

export type UnionBlueprintMode = 'foundational' | 'custom';

export interface UnionModuleSpec {
  id: string;
  name: string;
  category: 'student_facing' | 'operations' | 'governance';
  enabled: boolean;
  summary: string;
}

export interface UnionStructureTier {
  id: string;
  order: number;
  title: string;
  englishLabel: string;
  roleSummary: string;
  responsibilities: string[];
}

export interface WebsiteArchitectureLayer {
  id: string;
  order: number;
  title: string;
  audience: string;
  summary: string;
  pages: string[];
}

export interface VisualIdentityColorSlot {
  role: 'neutral' | 'primary' | 'secondary';
  ratio: 60 | 30 | 10;
  label: string;
  hex: string;
  usageGuidance: string;
}

export interface VisualIdentityBlueprint {
  mixingRuleLabel: string;
  slots: VisualIdentityColorSlot[];
  logoVariants: {
    title: string;
    usage: string;
  }[];
  typographySystem: {
    role: string;
    spec: string;
  }[];
  printAndOutputStandards: string[];
}

export interface UnionRolloutPhase {
  week: string;
  title: string;
  deliverables: string[];
}

export interface UnionBlueprintOverrides {
  mode?: UnionBlueprintMode;
  unionName?: string;
  unionCode?: string;
  institutionLabel?: string;
  universityLabel?: string;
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
  neutralColorHex?: string;
  primaryColorHex?: string;
  secondaryColorHex?: string;
  neutralRatio?: number;
  primaryRatio?: number;
  secondaryRatio?: number;
  customNotes?: string;
}

export const FOUNDATIONAL_STANDARD_COMMITTEES: Committee[] = [
  {
    id: 'presidency',
    name: 'المكتب التنفيذي والرئاسة',
    englishName: 'Executive Office',
    description: 'القيادة التنظيمية العليا، التمثيل الرسمي للاتحاد، واعتماد الخطط والقرارات والمراسلات.',
    headName: 'رئيس الاتحاد (يُحدد عند التأسيس)',
    plannedGoal: 6,
    order: 1,
    isActive: true,
  },
  {
    id: 'admin_gov',
    name: 'اللجنة الإدارية والتنظيمية',
    englishName: 'Administration & Coordination',
    description: 'ضبط العضويات، توثيق الاجتماعات، متابعة جداول اللجان، والأرشفة التنظيمية.',
    headName: 'منسق الشؤون الإدارية',
    plannedGoal: 5,
    order: 2,
    isActive: true,
  },
  {
    id: 'academic',
    name: 'اللجنة العلمية والأكاديمية',
    englishName: 'Academic & Training',
    description: 'تنظيم الورش التخصصية، الدورات التدريبية، والمسابقات العلمية والأنشطة الأكاديمية.',
    headName: 'منسق اللجنة العلمية',
    plannedGoal: 6,
    order: 3,
    isActive: true,
  },
  {
    id: 'media',
    name: 'لجنة الإعلام والهوية البصرية',
    englishName: 'Media & Visual Identity',
    description: 'تطبيق الهوية البصرية، إدارة النشر والتوثيق الإعلامي، وإعداد التقارير الدورية.',
    headName: 'منسق الإعلام والهوية',
    plannedGoal: 5,
    order: 4,
    isActive: true,
  },
  {
    id: 'activities',
    name: 'لجنة الأنشطة والفعاليات الطلابية',
    englishName: 'Student Activities',
    description: 'تنفيذ البرامج الثقافية والاجتماعية والرياضية وتنظيم المبادرات الطلابية.',
    headName: 'منسق الأنشطة',
    plannedGoal: 5,
    order: 5,
    isActive: true,
  },
  {
    id: 'relations',
    name: 'لجنة العلاقات والتواصل والشراكات',
    englishName: 'Public Relations & Partnerships',
    description: 'إدارة التواصل المؤسسي مع الجهات الداعمة وتنسيق الرعايات والشراكات الطلابية.',
    headName: 'منسق العلاقات',
    plannedGoal: 4,
    order: 6,
    isActive: true,
  },
];

export const FOUNDATIONAL_STANDARD_DEPARTMENTS: string[] = [
  'القسم / التخصص الأول (يُدرج حسب هيكلة الجهة)',
  'القسم / التخصص الثاني (يُدرج حسب هيكلة الجهة)',
  'القسم / التخصص الثالث (يُدرج حسب هيكلة الجهة)',
  'القسم / التخصص الرابع (اختياري — قابل للزيادة أو التعديل)',
];

export const UNION_STRUCTURE_TIERS: UnionStructureTier[] = [
  {
    id: 'tier_executive',
    order: 1,
    title: 'المستوى الأول: القيادة التنفيذية والرئاسة',
    englishLabel: 'Executive & Presidency Tier',
    roleSummary: 'المرجعية الإدارية والقانونية العليا المسؤولة عن التمثيل المؤسسي واعتماد السياسات والخطط.',
    responsibilities: [
      'التمثيل الرسمي للاتحاد أمام الإدارة العليا والجهات الأكاديمية والشركاء.',
      'اعتماد الترويسات، المحاضر، الخطط الفصلية، والتقارير الختامية والمالية.',
      'الإشراف العام على تكامل اللجان وتفعيل أو تجميد أي لجنة حسب الحاجة التشغيلية.',
    ],
  },
  {
    id: 'tier_governance',
    order: 2,
    title: 'المستوى الثاني: منظومة الحوكمة وصمام الأمان',
    englishLabel: 'Governance, RBAC & Safety Valve',
    roleSummary: 'هيكل رقابي وإداري يوزع الصلاحيات ويحفظ استمرارية العمل عند تغيّر الإدارات أو غياب القيادة.',
    responsibilities: [
      'فصل الصلاحيات إلى 5 مستويات إدارية متدرجة مع 7 أذونات تفويضية مستقلة.',
      'حماية الحساب الرئاسي ومفتاح الاسترداد المشفر (SHA-256) دون تدخل يدوي خارجي.',
      'آلية صمام الأمان الثلاثي لتفويض الأمناء المنتخبين في حالات الغياب الطويل.',
    ],
  },
  {
    id: 'tier_committees',
    order: 3,
    title: 'المستوى الثالث: اللجان التنفيذية المرنة',
    englishLabel: 'Flexible Operational Committees',
    roleSummary: 'وحدات تنفيذية نمطية تُسمى وتُفعّل وتُجمّد بحرية تامة دون ارتباط بتخصص كلية بعينها.',
    responsibilities: [
      'لكل لجنة اسم عربي ومعرّف إنجليزي ومنسق مسؤول وهدف شهري قابل للقياس.',
      'ربط مهام اللجان وفعالياتها بمؤشر الإنجاز الشهري ونسبة رضا المشاركين تلقائياً.',
      'إمكانية إضافة لجان جديدة أو دمجها أو تجميدها في أي وقت دون تعديل برمجي.',
    ],
  },
  {
    id: 'tier_divisions_taskforces',
    order: 4,
    title: 'المستوى الرابع: التقسيمات الأكاديمية وفرق العمل المؤقتة',
    englishLabel: 'Academic Divisions & Task Forces',
    roleSummary: 'قاعدة التمثيل الطلابي حسب الأقسام، مع فرق عمل مرحلية تُغلق فور إنجاز مهمتها.',
    responsibilities: [
      'قائمة أقسام ديناميكية يُعرّفها كل اتحاد بنفسه لربط عضوية الطلبة وتقارير التوزيع.',
      'إنشاء فرق عمل مؤقتة (Task Forces) للمؤتمرات أو الحملات الموسمية دون تضخيم الهيكل الدائم.',
      'استقلالية تامة لكل قسم ولجنة في التحليل الإحصائي وتصدير تقارير الأداء.',
    ],
  },
];

export const WEBSITE_ARCHITECTURE_LAYERS: WebsiteArchitectureLayer[] = [
  {
    id: 'layer_public',
    order: 1,
    title: 'الطبقة الأولى: الواجهة العامة وبوابة الخدمات المفتوحة',
    audience: 'جميع الطلبة والزوار والمجتمع الأكاديمي',
    summary: 'بوابة تفاعلية مفتوحة تبرز نشاط الاتحاد وتوفر خدمات التسجيل والتحقق والدعم دون اشتراط عضوية مسبقة.',
    pages: [
      'الصفحة الرئيسية (Overview): بطاقة التعريف بالاتحاد، مؤشرات الأداء الفورية، جدول إنجاز اللجان، ومعرض التوثيق الإعلامي.',
      'بوابة الفعاليات (Events): استعراض الأنشطة المجدولة، تأكيد الحضور الرقمي، ونظام التقييم بالنجوم (1–5).',
      'محرك المبادرات والدورات (Initiatives): التسجيل السريع بالرقم الأكاديمي والاسم والهاتف مع حقول ديناميكية وبطاقة مشارك QR.',
      'دليل الاتحاد والتحقق العلني (Guide & Verify): عرض هيكل اللجان واللوائح، وبوابة التحقق الفوري من صحة البطاقات والرموز.',
      'صندوق الشكاوى والدعم السري (Confidential Support): قناة مشفرة لتقديم المقترحات والتظلمات مع عزل تام عن العرض العام.',
    ],
  },
  {
    id: 'layer_member',
    order: 2,
    title: 'الطبقة الثانية: بوابة العضوية الرقمية والمجتمع الداخلي',
    audience: 'الطلبة المنتسبون وأعضاء اللجان المعتمدون',
    summary: 'مساحة مخصصة للأعضاء المسجلين بعد التحقق من بياناتهم واعتماد عضويتهم.',
    pages: [
      'التسجيل المزدوج والعضوية (Membership): تقديم الطلب بالبريد أو الرقم الأكاديمي، رفع الصورة 4:5، وإصدار البطاقة الرقمية.',
      'بطاقة التعريف والملف الشخصي (Digital ID Card): عرض بيانات العضو، اللجنة المكلفة، رمز التحقق، وطلب بدل فاقد.',
      'المنتدى التفاعلي (Internal Forum): مساحة نقاش منضبطة لطرح المبادرات وتصويت الأعضاء على المقترحات.',
      'مركز التنبيهات والإشعارات (Notifications): إشعارات موجّهة حسب الدور الإداري أو المبادرة المسجّل فيها.',
    ],
  },
  {
    id: 'layer_admin',
    order: 3,
    title: 'الطبقة الثالثة: لوحة الإدارة واستوديو الإنتاج والهوية',
    audience: 'رئاسة الاتحاد، المكتب التنفيذي، ومنسقو اللجان المخوّلون',
    summary: 'منظومة تشغيلية موحدة لإدارة المهام والميزانية والطباعة متعددة المقاسات والأرشفة السحابية.',
    pages: [
      'لوحة الإدارة الذكية (Smart Dashboard): اعتماد العضويات، تفويض الأدوار، إدارة اللجان والأقسام الديناميكية، وسجل الميزانية وتقرير الإدارة.',
      'مهام المجلس وفرق العمل (Tasks & Task Forces): تكليف المهام، تتبع حالات التنفيذ، وإدارة الفرق المؤقتة.',
      'معرض الإعلام والتوثيق (Media Admin): رفع الصور المضغوطة وتوثيق التغطيات الإعلامية للمشاريع.',
      'استوديو الأوراق والقوالب والطباعة (Templates & Identity Studio): الترويسة A4، الشهادات، المحاضر، الأظرف DL، بطاقات CR80، منشورات التواصل PNG/SVG، اللافتات، الأزياء، وخطة البنية الشاملة.',
      'التوثيق السريع والأرشيف السحابي (3-Min Doc & Archive): حفظ تلقائي لكل فعالية ووثيقة برقم إشاري دائم عبر الإدارات المتعاقبة.',
    ],
  },
];

export const DEFAULT_PLATFORM_MODULES: Omit<UnionModuleSpec, 'enabled'>[] = [
  {
    id: 'membership_cards',
    name: 'منظومة العضوية الرقمية والبطاقات (CR80 / A4)',
    category: 'student_facing',
    summary: 'التسجيل المزدوج، مراجعة الطلبات، رفع الصورة بنسبة 4:5، وطباعة بطاقة التعريف بمقاس CR80 أو شيت A4.',
  },
  {
    id: 'initiatives_engine',
    name: 'محرك المبادرات والدورات باستمارة الرقم الأكاديمي',
    category: 'student_facing',
    summary: 'استمارة تسجيل مبسطة بالرقم الأكاديمي وحقول ديناميكية مرنة لكل نشاط مع إصدار بطاقة مشارك ورمز QR.',
  },
  {
    id: 'public_guide_qr',
    name: 'الدليل العام للاتحاد والتحقق الفوري (QR / الرمز)',
    category: 'student_facing',
    summary: 'صفحة تعريفية باللجان واللوائح التنظيمية مع أداة التحقق الفوري من صلاحية بطاقات الأعضاء والمشاركين.',
  },
  {
    id: 'events_rsvp_ratings',
    name: 'بوابة الفعاليات وتوثيق الحضور وتقييم الرضا (1–5)',
    category: 'student_facing',
    summary: 'جدولة الأنشطة، تسجيل الحضور الإلكتروني، وحساب مؤشر رضا المستفيدين آلياً في التقرير الشهري.',
  },
  {
    id: 'confidential_support',
    name: 'صندوق الشكاوى والدعم الطلابي السري',
    category: 'student_facing',
    summary: 'قناة مراسلة معزولة أمنياً عن العرض العام لحماية خصوصية الطالب وحصر المتابعة في المخوّلين.',
  },
  {
    id: 'templates_print_studio',
    name: 'استوديو الهوية البصرية والقوالب متعددة المقاسات',
    category: 'operations',
    summary: 'ترويسات A4، شهادات أفقية، محاضر اجتماعات، طلبات ميزانية، أظرف DL، منشورات PNG/SVG، لافتات، ودليل أزياء.',
  },
  {
    id: 'quick_doc_archive',
    name: 'نموذج التوثيق السريع (قاعدة 3 دقائق) والأرشيف السحابي',
    category: 'operations',
    summary: 'توثيق وأرشفة كل نشاط بالرقم الإشاري وكشف الحضور خلال دقائق لضمان استدامة السجلات عبر الإدارات.',
  },
  {
    id: 'smart_dashboard_budget',
    name: 'لوحة القيادة الذكية، الميزانية الشفافة، وتقارير الإدارة',
    category: 'governance',
    summary: 'مؤشرات الأداء، تحليل اللجان بيانياً، سجل المخصصات والمصروفات، وتقرير تنفيذي جاهز للطباعة.',
  },
  {
    id: 'rbac_safety_valve',
    name: 'حوكمة الصلاحيات (RBAC) وصمام الأمان الثلاثي',
    category: 'governance',
    summary: '5 أدوار متدرجة و7 أذونات تفويضية مستقلة مع حماية القيادة العليا وآلية الاسترداد السري المشفر.',
  },
];

export const VISUAL_IDENTITY_COLOR_PRESETS: {
  id: string;
  label: string;
  neutralHex: string;
  primaryHex: string;
  secondaryHex: string;
}[] = [
  {
    id: 'institutional_slate',
    label: 'النسق المؤسسي الرصين (أزرق داكن + سماوي)',
    neutralHex: '#F8FAFC',
    primaryHex: '#0F172A',
    secondaryHex: '#0284C7',
  },
  {
    id: 'emerald_academic',
    label: 'النسق الأكاديمي الحيوي (أخضر زمردي داكن + تركواز)',
    neutralHex: '#F8FAFC',
    primaryHex: '#064E3B',
    secondaryHex: '#10B981',
  },
  {
    id: 'royal_burgundy',
    label: 'النسق الكلاسيكي الجامعي (عنابي داكن + ذهبي دافئ)',
    neutralHex: '#FAF9F6',
    primaryHex: '#581C2E',
    secondaryHex: '#D97706',
  },
  {
    id: 'indigo_modern',
    label: 'النسق الحديث المتوازن (نيلي عميق + أزرق سماوي)',
    neutralHex: '#F8FAFC',
    primaryHex: '#1E1B4B',
    secondaryHex: '#0EA5E9',
  },
];

export interface UnionPlanSummaryData {
  generatedAtIso: string;
  generatedDateLabel: string;
  mode: UnionBlueprintMode;
  isCustomizedBlueprint: boolean;
  unionName: string;
  unionCode: string;
  institutionLabel: string;
  universityLabel: string;
  academicYear: string;
  officialEmail: string;
  officialDomain: string;
  presidentName: string;
  budgetCycleLabel: string;
  customNotes: string;
  membershipRegistrationOpen: boolean;
  membershipClosedReason: string;
  departments: string[];
  unionStructureTiers: UnionStructureTier[];
  websiteArchitectureLayers: WebsiteArchitectureLayer[];
  visualIdentity: VisualIdentityBlueprint;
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
  overdueTasksCount: 0,
  totalTasksCount: 0,
  executedEventsCount: 0,
  ongoingEventsCount: 0,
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
  return fallback && fallback.length > 0 ? fallback : 'رئيس الاتحاد';
}

function sanitizeColorRatioSet(neutral?: number, primary?: number, secondary?: number): [number, number, number] {
  const n = typeof neutral === 'number' && neutral > 0 ? Math.round(neutral) : 60;
  const p = typeof primary === 'number' && primary > 0 ? Math.round(primary) : 30;
  const s = typeof secondary === 'number' && secondary > 0 ? Math.round(secondary) : 10;
  const sum = n + p + s;
  if (sum === 100) return [n, p, s];
  return [60, 30, 10];
}

export function buildVisualIdentityBlueprint(params?: {
  neutralColorHex?: string;
  primaryColorHex?: string;
  secondaryColorHex?: string;
  neutralRatio?: number;
  primaryRatio?: number;
  secondaryRatio?: number;
}): VisualIdentityBlueprint {
  const [nRatio, pRatio, sRatio] = sanitizeColorRatioSet(
    params?.neutralRatio,
    params?.primaryRatio,
    params?.secondaryRatio
  );
  const neutralHex = (params?.neutralColorHex?.trim() || '#F8FAFC').toUpperCase();
  const primaryHex = (params?.primaryColorHex?.trim() || '#0F172A').toUpperCase();
  const secondaryHex = (params?.secondaryColorHex?.trim() || '#0284C7').toUpperCase();

  return {
    mixingRuleLabel: `قاعدة دمج وتوزيع الألوان القياسية: ${nRatio}% لون محايد + ${pRatio}% لون أساسي + ${sRatio}% لون فرعي`,
    slots: [
      {
        role: 'neutral',
        ratio: nRatio as 60 | 30 | 10,
        label: 'اللون المحايد (القاعدة البصرية ومساحات القراءة)',
        hex: neutralHex,
        usageGuidance:
          'يُخصص لخلفيات الصفحات والورق الرسمي والبطاقات ومساحات القراءة لتوفير وضوح وتباين مريح للعين.',
      },
      {
        role: 'primary',
        ratio: pRatio as 60 | 30 | 10,
        label: 'اللون الأساسي (الهوية المؤسسية للاتحاد)',
        hex: primaryHex,
        usageGuidance:
          'يُختار ليعبّر عن شخصية الاتحاد ويُطبق في الترويسات، الإطارات الرئيسية، الشعار، الزي الرسمي، واللافتات.',
      },
      {
        role: 'secondary',
        ratio: sRatio as 60 | 30 | 10,
        label: 'اللون الفرعي (التفاعل والتمييز البصري)',
        hex: secondaryHex,
        usageGuidance:
          'يُدمج بنسبة مركزة في الأزرار الرئيسية، الشارات، خطوط الفصل، روابط التحقق، ومؤشرات الإنجاز.',
      },
    ],
    logoVariants: [
      {
        title: '1. الشعار الأفقي الكامل (Horizontal Lockup)',
        usage: 'للترويسات الرسمية (A4)، الظروف، البنرات العريضة، وشريط الموقع العلوي.',
      },
      {
        title: '2. الشعار الرأسي المتمركز (Vertical Lockup)',
        usage: 'لأغلفة التقارير، الشهادات، وبطاقات التهنئة والمطبوعات العمودية.',
      },
      {
        title: '3. الأيقونة المنفردة (Standalone Icon / App Emblem)',
        usage: 'لأيقونة المتصفح واختصارات الهواتف (PWA) وصور الحسابات الرقمية.',
      },
      {
        title: '4. النسخة الأحادية الداكنة (Monochrome Dark)',
        usage: 'للطباعة الرسمية باللون الواحد والأوراق المحايدة والوثائق القانونية.',
      },
      {
        title: '5. النسخة الأحادية الفاتحة (Monochrome White)',
        usage: 'للخلفيات الداكنة، اللافتات الميدانية، والتطريز على الأزياء الرسمية.',
      },
      {
        title: '6. الختم الرسمي الدائري (Official Circular Seal)',
        usage: 'لاعتماد المحاضر والشهادات والمراسلات بثلاثة مقاسات معيارية (38مم، 45مم، 55مم).',
      },
    ],
    typographySystem: [
      {
        role: 'خط العناوين والشعار (Display Font)',
        spec: 'خط هندسي واضح وحديث (مثل Cairo) للعناوين الرئيسية واللافتات وأغلفة التقارير.',
      },
      {
        role: 'خط النصوص والوثائق (Body Font)',
        spec: 'خط قراءة مريح ومنضبط (مثل IBM Plex Sans Arabic) للفقرات، المحاضر، والجداول.',
      },
      {
        role: 'الخط الرقمي والأكواد (Monospace Tabular)',
        spec: 'خط رقمي متساوي العرض (مثل JetBrains Mono) لأرقام البطاقات، الإحصائيات، والرموز المرجعية.',
      },
    ],
    printAndOutputStandards: [
      'المستندات الرسمية (A4 عمودي / أفقي): ترويسة موحدة، شهادات 300غ كوشيه، محاضر اجتماعات، وطلبات ميزانية.',
      'بطاقات التعريف والأظرف: مقاس البطاقة القياسي CR80 (85.6 × 54 مم) والظرف الرسمي DL (220 × 110 مم) بدون قص.',
      'المخرجات الرقمية والميدانية: حزم سوشيال ميديا PNG/SVG، لافتات Roll-up (85×200 سم)، وخلفية مسرح (300×220 سم) مع دليل الأزياء.',
    ],
  };
}

export function buildUnionPlanData(params: BuildUnionPlanParams): UnionPlanSummaryData {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const generatedDateLabel = nowIso.slice(0, 10);
  const ov = params.overrides;
  const savedBrand = params.unionSettings.brandIdentity;
  const mode: UnionBlueprintMode = ov?.mode ?? (savedBrand ? 'custom' : 'foundational');

  const isCustomizedBlueprint = Boolean(
    savedBrand ||
      (ov &&
        (mode === 'custom' ||
          ov.unionName ||
          ov.unionCode ||
          ov.institutionLabel ||
          ov.universityLabel ||
          ov.departments ||
          ov.committees ||
          ov.primaryColorHex ||
          ov.secondaryColorHex ||
          ov.neutralColorHex))
  );

  // Foundational structural defaults: completely college-agnostic and free of IT-specific or department-specific references.
  const departments =
    ov?.departments && ov.departments.length > 0
      ? ov.departments
      : mode === 'custom' && params.unionSettings.departments && params.unionSettings.departments.length > 0
        ? params.unionSettings.departments
        : FOUNDATIONAL_STANDARD_DEPARTMENTS;

  const baseCommittees =
    ov?.committees && ov.committees.length > 0
      ? ov.committees
      : mode === 'custom' && params.committees.length > 0
        ? params.committees
        : FOUNDATIONAL_STANDARD_COMMITTEES;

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

  const hasDetailedUsers = params.allUsers.length > 0 && mode === 'custom';
  const activeUsers = params.allUsers.filter((u) => u.membershipStatus === 'active');
  const pendingUsers = params.allUsers.filter((u) => u.membershipStatus === 'pending');
  const rejectedUsers = params.allUsers.filter((u) => u.membershipStatus === 'rejected');
  const suspendedUsers = params.allUsers.filter((u) => u.membershipStatus === 'suspended');

  const deptCountMap = new Map<string, number>();
  for (const dept of departments) {
    deptCountMap.set(dept, 0);
  }
  const byDepartment: UnionPlanDepartmentCount[] = Array.from(deptCountMap.entries()).map(
    ([name, count]) => ({ name, count })
  );

  const commCountMap = new Map<string, number>();
  for (const comm of sortedCommittees) {
    commCountMap.set(comm.name, 0);
  }
  const byCommittee: UnionPlanCommitteeCount[] = Array.from(commCountMap.entries()).map(
    ([name, count]) => ({ name, count })
  );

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

  const unionName =
    ov?.unionName?.trim() ||
    (mode === 'custom' ? savedBrand?.unionName?.trim() : '') ||
    'نموذج الهيكلة الأساسية الشاملة لاتحاد الطلبة';
  const unionCode = (
    ov?.unionCode?.trim() ||
    (mode === 'custom' ? savedBrand?.unionCode?.trim() : '') ||
    'UNION-STD'
  ).toUpperCase();
  const institutionLabel =
    ov?.institutionLabel?.trim() ||
    (mode === 'custom' ? savedBrand?.institutionLabel?.trim() : '') ||
    'الكلية / المؤسسة التعليمية (يُحددها الاتحاد المستفيد)';
  const universityLabel =
    ov?.universityLabel?.trim() ||
    (mode === 'custom' ? savedBrand?.universityLabel?.trim() : '') ||
    'الجامعة / الهيئة الأم (يُحددها الاتحاد المستفيد)';
  const academicYear =
    ov?.academicYear?.trim() ||
    (mode === 'custom' ? savedBrand?.academicYear?.trim() : '') ||
    'العام الجامعي القياسي (2026 / 2027)';
  const officialEmail =
    ov?.officialEmail?.trim() ||
    (mode === 'custom' ? savedBrand?.officialEmail?.trim() : '') ||
    'union@institution.edu';
  const officialDomain =
    ov?.officialDomain?.trim() ||
    (mode === 'custom' ? savedBrand?.officialDomain?.trim() : '') ||
    'union.institution.edu';
  const presidentName =
    ov?.presidentName?.trim() || (mode === 'custom' ? livePresidentName : 'رئيس الاتحاد (يُحدد عند التأسيس)');
  const budgetCycleLabel = ov?.budgetCycleLabel?.trim() || 'دورة مالية فصلية / سنوية موثقة';
  const safetyValveDays =
    ov?.safetyValveDays && ov.safetyValveDays >= 3
      ? ov.safetyValveDays
      : PRESIDENT_INACTIVITY_THRESHOLD_DAYS;
  const guardiansTargetCount =
    ov?.guardiansTargetCount && ov.guardiansTargetCount >= 1
      ? ov.guardiansTargetCount
      : 3;

  const visualIdentity = buildVisualIdentityBlueprint({
    neutralColorHex: ov?.neutralColorHex || (mode === 'custom' ? savedBrand?.neutralColorHex : undefined),
    primaryColorHex: ov?.primaryColorHex || (mode === 'custom' ? savedBrand?.primaryColorHex : undefined),
    secondaryColorHex: ov?.secondaryColorHex || (mode === 'custom' ? savedBrand?.secondaryColorHex : undefined),
    neutralRatio: ov?.neutralRatio,
    primaryRatio: ov?.primaryRatio,
    secondaryRatio: ov?.secondaryRatio,
  });

  const enabledSet = ov?.enabledModuleIds ? new Set(ov.enabledModuleIds) : null;
  const modules: UnionModuleSpec[] = DEFAULT_PLATFORM_MODULES.map((m) => ({
    ...m,
    enabled: enabledSet ? enabledSet.has(m.id) : true,
  }));

  const rolloutPhases: UnionRolloutPhase[] = [
    {
      week: 'المرحلة 1 (الأسبوع الأول)',
      title: 'ضبط الهيكلة الأساسية، الهوية البصرية، وحساب القيادة',
      deliverables: [
        `اعتماد المسمى الرسمي (${unionName}) والرمز (${unionCode}) والبريد المؤسسي (${officialEmail}).`,
        `اختيار ألوان الهوية ودمجها وفق قاعدة (60% محايد ${visualIdentity.slots[0].hex} · 30% أساسي ${visualIdentity.slots[1].hex} · 10% فرعي ${visualIdentity.slots[2].hex}) وتوليد نسخ الشعار الست.`,
        `إدخال التقسيمات والأقسام (${departments.length} مسميات) وتعيين أمناء صمام الأمان (${guardiansTargetCount} أمناء) ومفتاح الاسترداد.`,
      ],
    },
    {
      week: 'المرحلة 2 (الأسبوع الثاني)',
      title: 'تشكيل اللجان الميدانية وبناء قوالب المراسلات والطباعة',
      deliverables: [
        `تفعيل اللجان القياسية أو المخصصة (${activeCommitteesCount} لجنة) وتحديد منسق وهدف شهري لكل لجنة.`,
        'اعتماد قوالب الطباعة المستقلة: الترويسة A4، الشهادات الأفقية، الأظرف DL (220×110 مم)، وبطاقات CR80 (85.6×54 مم).',
        'توحيد توقيع البريد الإلكتروني واللافتات الميدانية وقوالب النشر الرقمي وتجهيز الأرشيف السحابي.',
      ],
    },
    {
      week: 'المرحلة 3 (الأسبوع الثالث)',
      title: 'تشغيل بوابة العضوية ومحرك المبادرات السريع',
      deliverables: [
        'تفعيل بوابة الانتساب والبطاقة الرقمية، وربط رمز التحقق العلني QR بقاعدة البيانات.',
        'إطلاق أولى المبادرات والفعاليات باستخدام الاستمارة المبسطة بالرقم الأكاديمي وتقييم الرضا.',
        'تفعيل صندوق الشكاوى السري المعزول وتعميم دليل الاتحاد الميداني.',
      ],
    },
    {
      week: 'المرحلة 4 (الأسبوع الرابع)',
      title: 'التدريب على التوثيق وإصدار أول تقرير قيادي ومالي',
      deliverables: [
        'تدريب منسقي اللجان على قاعدة التوثيق السريع (3 دقائق)، جدول المهام، وسجل الميزانية الشفافة.',
        'مراجعة مؤشرات الأداء الشهرية (نسبة الإنجاز، عدد المستفيدين، متوسط الرضا) عبر لوحة القيادة.',
        'اعتماد التقرير التنفيذي والمالي الدوري وتقديمه للإدارة العليا للجهة.',
      ],
    },
  ];

  const fallbackActiveCount = Math.max(0, params.registeredMembersFallbackCount ?? 0);

  return {
    generatedAtIso: nowIso,
    generatedDateLabel,
    mode,
    isCustomizedBlueprint,
    unionName,
    unionCode,
    institutionLabel,
    universityLabel,
    academicYear,
    officialEmail,
    officialDomain,
    presidentName,
    budgetCycleLabel,
    customNotes: ov?.customNotes?.trim() ?? '',
    membershipRegistrationOpen: params.unionSettings.membershipRegistrationOpen,
    membershipClosedReason: params.unionSettings.membershipClosedReason?.trim() ?? '',
    departments,
    unionStructureTiers: UNION_STRUCTURE_TIERS,
    websiteArchitectureLayers: WEBSITE_ARCHITECTURE_LAYERS,
    visualIdentity,
    safetyValve: {
      inactivityDaysThreshold: safetyValveDays,
      guardiansTargetCount,
      guardiansCount: mode === 'custom' ? electors.length : guardiansTargetCount,
      guardianNames:
        mode === 'custom'
          ? electors.map((e) => `${e.displayName || e.uid} (${getRoleLabel(e.role)})`)
          : [],
      isRecoveryConfigured: mode === 'custom' ? Boolean(params.safetyValveGovernance?.isRecoveryConfigured) : false,
      hasActiveVote: Boolean(params.safetyValveGovernance?.activeVote),
    },
    committees: {
      total: sortedCommittees.length,
      activeCount: activeCommitteesCount,
      frozenCount: frozenCommitteesCount,
      items: sortedCommittees,
    },
    taskForces: {
      total: mode === 'custom' ? params.taskForces.length : 0,
      activeCount: mode === 'custom' ? activeTaskForcesCount : 0,
      completedCount: mode === 'custom' ? completedTaskForcesCount : 0,
      items: mode === 'custom' ? params.taskForces : [],
    },
    initiatives: {
      total: mode === 'custom' ? params.initiatives.length : 0,
      openCount: mode === 'custom' ? openInitiativesCount : 0,
      closedCount: mode === 'custom' ? closedInitiativesCount : 0,
      endedCount: mode === 'custom' ? endedInitiativesCount : 0,
      items: mode === 'custom' ? params.initiatives : [],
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
        'هيكلة الواجهة الأمامية: تطبيق صفحة واحدة (SPA) سريع الاستجابة بدعم أصيل للغة العربية (RTL) وتوافق الجوال.',
        'البيانات والمصادقة: قاعدة بيانات سحابية لحظية مع قواعد تحقق أمنية تفصل بين القراءة العامة والعمليات الإدارية.',
        'تعدد المقاسات والطباعة: عزل كل قالب بمقاسه الحقيقي (A4 عمودي/أفقي، بطاقة CR80 85.6×54مم، ظرف DL 220×110مم).',
      ],
      securityRules: [
        'عزل السجلات الحساسة (صندوق الشكاوى، بيانات الحسابات، وسجل التدقيق) عن العرض العام.',
        'حماية القيادة العليا برمز استرداد مشفر (SHA-256) ومنع أي دور أدنى من تعديل أو حذف الحساب القيادي.',
        'فصل بيانات المشاركة في الفعاليات والمبادرات بالرقم الأكاديمي عن حسابات العضوية الرسمية.',
      ],
      printingSpecs: [
        'الوثائق المطبوعة: تباين عالٍ على خلفية محايدة، ورق ترويسة 100غ، وشهادات 300غ.',
        'اللافتات الميدانية: خامة غير عاكسة للفلاش بمقاسات قياسية (Roll-up 85×200 سم، خلفية مسرح 300×220 سم).',
        'الشعار والختم والأزياء: ملفات متجهة (SVG) مسطحة للتطريز والطباعة، وختم دائري بثلاثة أقطار (38 / 45 / 55 مم).',
      ],
    },
    performance: mode === 'custom' ? params.report ?? EMPTY_PERFORMANCE_REPORT : EMPTY_PERFORMANCE_REPORT,
    roleMatrix: ROLE_PERMISSIONS_MATRIX,
    permissionDefinitions: PERMISSION_DEFINITIONS,
  };
}

export function formatUnionPlanJson(data: UnionPlanSummaryData): string {
  const blueprintConfig = {
    schemaVersion: '3.0-foundational',
    exportedAt: data.generatedAtIso,
    mode: data.mode,
    identity: {
      unionName: data.unionName,
      unionCode: data.unionCode,
      institutionLabel: data.institutionLabel,
      universityLabel: data.universityLabel,
      academicYear: data.academicYear,
      officialEmail: data.officialEmail,
      officialDomain: data.officialDomain,
      presidentName: data.presidentName,
      budgetCycleLabel: data.budgetCycleLabel,
    },
    visualIdentityArchitecture: {
      mixingRule: data.visualIdentity.mixingRuleLabel,
      colors: data.visualIdentity.slots.map((s) => ({
        role: s.role,
        ratioPercent: s.ratio,
        hex: s.hex,
        guidance: s.usageGuidance,
      })),
      logoVariants: data.visualIdentity.logoVariants,
      typographySystem: data.visualIdentity.typographySystem,
    },
    unionStructureTiers: data.unionStructureTiers,
    websiteArchitectureLayers: data.websiteArchitectureLayers,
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

  lines.push(`# وثيقة الهيكلة الأساسية الشاملة للاتحاد والموقع والهوية البصرية — ${data.unionName}`);
  lines.push('');
  lines.push(`- **الجهة المستفيدة:** ${data.institutionLabel} — ${data.universityLabel}`);
  lines.push(`- **الرمز المختصر:** ${data.unionCode}`);
  lines.push(`- **الفترة القياسية:** ${data.academicYear}`);
  lines.push(`- **البريد والنطاق:** ${data.officialEmail} · ${data.officialDomain}`);
  lines.push(`- **المسؤول الأول:** ${data.presidentName}`);
  lines.push(`- **الدورة المالية:** ${data.budgetCycleLabel}`);
  lines.push(`- **تاريخ استخراج الوثيقة:** ${data.generatedDateLabel}`);
  if (data.customNotes) {
    lines.push(`- **ملاحظات التخصيص:** ${data.customNotes}`);
  }
  lines.push('');
  lines.push('---');
  lines.push('');

  lines.push('## 1. الوصف الشامل لهيكل الاتحاد الأساسي (4 مستويات تنظيمية)');
  data.unionStructureTiers.forEach((tier) => {
    lines.push(`### ${tier.title} (${tier.englishLabel})`);
    lines.push(`${tier.roleSummary}`);
    tier.responsibilities.forEach((r) => lines.push(`- ${r}`));
    lines.push('');
  });

  lines.push('### اللجان التشغيلية القياسية (قابلة للتعديل والتسمية حسب كل اتحاد)');
  lines.push('| # | اسم اللجنة | المعرّف الإنجليزي | الدور القيادي | الهدف الشهري | الحالة |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  data.committees.items.forEach((c, idx) => {
    lines.push(
      `| ${idx + 1} | ${c.name} | ${c.englishName} | ${c.headName} | ${c.plannedGoal} | ${
        c.isActive !== false ? 'مفعّلة' : 'مجمّدة'
      } |`
    );
  });
  lines.push('');
  lines.push(`### التقسيمات الأكاديمية / التخصصات (${data.departments.length})`);
  data.departments.forEach((dept, idx) => {
    lines.push(`${idx + 1}. ${dept}`);
  });
  lines.push('');

  lines.push('## 2. الوصف الشامل لهيكلة الموقع والمنصة الرقمية');
  data.websiteArchitectureLayers.forEach((layer) => {
    lines.push(`### ${layer.title}`);
    lines.push(`- **الفئة المستهدفة:** ${layer.audience}`);
    lines.push(`- **الوظيفة المعمارية:** ${layer.summary}`);
    layer.pages.forEach((p) => lines.push(`  - ${p}`));
    lines.push('');
  });

  lines.push('### الوحدات البرمجية الأساسية للمنصة');
  data.modules.forEach((m, idx) => {
    lines.push(`${idx + 1}. **[${m.enabled ? 'مفعّلة' : 'اختيارية'}] ${m.name}:** ${m.summary}`);
  });
  lines.push('');

  lines.push('## 3. هيكلة الهوية البصرية ونظام اختيار ودمج الألوان');
  lines.push(`**${data.visualIdentity.mixingRuleLabel}**`);
  lines.push('');
  data.visualIdentity.slots.forEach((slot) => {
    lines.push(`- **${slot.ratio}% — ${slot.label} (${slot.hex}):** ${slot.usageGuidance}`);
  });
  lines.push('');
  lines.push('**النسخ الست المعيارية للشعار والختم:**');
  data.visualIdentity.logoVariants.forEach((lv) => {
    lines.push(`- **${lv.title}:** ${lv.usage}`);
  });
  lines.push('');
  lines.push('**هيكلة الخطوط القياسية:**');
  data.visualIdentity.typographySystem.forEach((tp) => {
    lines.push(`- **${tp.role}:** ${tp.spec}`);
  });
  lines.push('');
  lines.push('**معايير التطبيق والطباعة المادية:**');
  data.visualIdentity.printAndOutputStandards.forEach((st) => lines.push(`- ${st}`));
  lines.push('');

  lines.push('## 4. حوكمة الصلاحيات (RBAC) وصمام الأمان والأمن التقني');
  lines.push(
    `- **حوكمة القيادة وصمام الأمان:** ${data.safetyValve.guardiansTargetCount} أمناء صلاحيات + مهلة عدم نشاط ${data.safetyValve.inactivityDaysThreshold} يوماً + مفتاح استرداد SHA-256.`
  );
  lines.push('**الأدوار الإدارية الخمسة:**');
  data.roleMatrix.forEach((r) => {
    lines.push(`- **${r.label}** (المستوى ${r.level})`);
  });
  lines.push('');
  lines.push('**الأذونات التفويضية المستقلة (7 أذونات):**');
  data.permissionDefinitions.forEach((p, idx) => {
    lines.push(`${idx + 1}. **${p.label}:** ${p.description}`);
  });
  lines.push('');

  lines.push('## 5. خارطة التأسيس والتشغيل القياسية (4 مراحل)');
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
  lines.push(`وثيقة الهيكلة الأساسية الشاملة للاتحاد والموقع والهوية البصرية`);
  lines.push(`${data.unionName} (${data.unionCode})`);
  lines.push(sep);
  lines.push(`الجهة المستفيدة: ${data.institutionLabel} — ${data.universityLabel}`);
  lines.push(`الفترة القياسية: ${data.academicYear}`);
  lines.push(`البريد والنطاق: ${data.officialEmail} | ${data.officialDomain}`);
  lines.push(`المسؤول الأول: ${data.presidentName}`);
  lines.push(`الدورة المالية: ${data.budgetCycleLabel}`);
  lines.push(`تاريخ التصدير: ${data.generatedDateLabel}`);
  if (data.customNotes) {
    lines.push(`ملاحظات التخصيص: ${data.customNotes}`);
  }
  lines.push('');

  lines.push('1. الوصف الشامل لهيكل الاتحاد الأساسي');
  lines.push(subSep);
  data.unionStructureTiers.forEach((tier) => {
    lines.push(`* ${tier.title} (${tier.englishLabel})`);
    lines.push(`  ${tier.roleSummary}`);
    tier.responsibilities.forEach((r) => lines.push(`  - ${r}`));
  });
  lines.push('');
  lines.push(`اللجان القياسية المرنة (${data.committees.items.length}):`);
  data.committees.items.forEach((c, idx) => {
    lines.push(
      `  ${idx + 1}) ${c.name} [${c.englishName}] — ${c.headName} — الهدف: ${c.plannedGoal}`
    );
    lines.push(`     ${c.description}`);
  });
  lines.push(`التقسيمات / الأقسام (${data.departments.length}):`);
  data.departments.forEach((d, idx) => lines.push(`  ${idx + 1}) ${d}`));
  lines.push('');

  lines.push('2. الوصف الشامل لهيكلة الموقع والمنصة الرقمية');
  lines.push(subSep);
  data.websiteArchitectureLayers.forEach((layer) => {
    lines.push(`* ${layer.title} [الفئة: ${layer.audience}]`);
    lines.push(`  ${layer.summary}`);
    layer.pages.forEach((p) => lines.push(`  - ${p}`));
  });
  lines.push('الوحدات البرمجية الأساسية:');
  data.modules.forEach((m, idx) => {
    lines.push(`  ${idx + 1}) [${m.enabled ? 'مفعّلة' : 'اختيارية'}] ${m.name}: ${m.summary}`);
  });
  lines.push('');

  lines.push('3. هيكلة الهوية البصرية ونظام دمج الألوان (60% / 30% / 10%)');
  lines.push(subSep);
  lines.push(data.visualIdentity.mixingRuleLabel);
  data.visualIdentity.slots.forEach((slot) => {
    lines.push(`  - ${slot.ratio}% | ${slot.label} [${slot.hex}]: ${slot.usageGuidance}`);
  });
  lines.push('نسخ الشعار والختم الست:');
  data.visualIdentity.logoVariants.forEach((lv) => {
    lines.push(`  - ${lv.title}: ${lv.usage}`);
  });
  lines.push('نظام الخطوط ومعايير الطباعة:');
  data.visualIdentity.typographySystem.forEach((t) => lines.push(`  - ${t.role}: ${t.spec}`));
  data.visualIdentity.printAndOutputStandards.forEach((s) => lines.push(`  - ${s}`));
  lines.push('');

  lines.push('4. حوكمة الصلاحيات وصمام الأمان والمواصفات التقنية');
  lines.push(subSep);
  lines.push(
    `صمام الأمان: ${data.safetyValve.guardiansTargetCount} أمناء | مهلة ${data.safetyValve.inactivityDaysThreshold} يوماً | مفتاح SHA-256`
  );
  data.roleMatrix.forEach((r) => lines.push(`  - ${r.label} (مستوى ${r.level})`));
  data.permissionDefinitions.forEach((p, idx) =>
    lines.push(`  ${idx + 1}) ${p.label}: ${p.description}`)
  );
  data.technicalRequirements.stack.forEach((s) => lines.push(`  - ${s}`));
  data.technicalRequirements.securityRules.forEach((s) => lines.push(`  - ${s}`));
  lines.push('');

  lines.push('5. خارطة التأسيس والتشغيل القياسية (4 مراحل)');
  lines.push(subSep);
  data.rolloutPhases.forEach((phase) => {
    lines.push(`* ${phase.week}: ${phase.title}`);
    phase.deliverables.forEach((del) => lines.push(`  - ${del}`));
  });
  lines.push(sep);

  return lines.join('\n');
}
