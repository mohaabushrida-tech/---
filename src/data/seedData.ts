/**
 * البيانات الثابتة المرجعية
 * أبرز الصادرات: SEED_COMMITTEES، SEED_UNION_SETTINGS، LEGACY_DEMO_SEED_IDS
 */
import type { Committee, UnionSettings } from '../types/itsu';
import { OFFICIAL_PORTAL_DISPLAY } from '../utils/media/cardVerification';
import { DEFAULT_DEPARTMENTS } from '../utils/rbac/rbac';

export const SEED_COMMITTEES: Committee[] = [
  {
    id: 'presidency',
    name: 'المكتب التنفيذي والرئاسة',
    englishName: 'Executive Office',
    description:
      'الإشراف العام على سياسات الاتحاد، التمثيل الرسمي أمام عمادة الكلية، واعتماد الخطط والتقارير الشهرية.',
    headName: 'رئيس الاتحاد',
    plannedGoal: 6,
    order: 1,
    isActive: true,
  },
  {
    id: 'technical',
    name: 'اللجنة التقنية والتطوير الرقمي',
    englishName: 'Technical & Digital Dev',
    description:
      'بناء وصيانة المنصة والاستمارة الإلكترونية ولوحة المهام وتنظيم المسابقات البرمجية (Hackathons).',
    headName: 'يُكلّف من رئيس الاتحاد',
    plannedGoal: 8,
    order: 2,
    isActive: true,
  },
  {
    id: 'media',
    name: 'لجنة الإعلام والهوية البصرية',
    englishName: 'Media & Visual Identity',
    description:
      'تطبيق الهوية البصرية وإدارة الشعارات وإنتاج قوالب الشهادات والتصاميم وتوثيق الفعاليات بالصور.',
    headName: 'يُكلّف من رئيس الاتحاد',
    plannedGoal: 7,
    order: 3,
    isActive: true,
  },
  {
    id: 'academic',
    name: 'اللجنة العلمية والأكاديمية',
    englishName: 'Academic & Scientific',
    description:
      'متابعة الشؤون الدراسية والجداول والامتحانات مع الأقسام العلمية وتنظيم دورات التقوية ومشاريع التخرج.',
    headName: 'يُكلّف من رئيس الاتحاد',
    plannedGoal: 6,
    order: 4,
    isActive: true,
  },
  {
    id: 'activities',
    name: 'لجنة الأنشطة والفعاليات الطلابية',
    englishName: 'Student Activities',
    description:
      'التخطيط والتنظيم الميداني للندوات والمعارض التقنية والأنشطة الثقافية مع تعبئة نموذج التوثيق السريع.',
    headName: 'يُكلّف من رئيس الاتحاد',
    plannedGoal: 5,
    order: 5,
    isActive: true,
  },
  {
    id: 'pr',
    name: 'لجنة العلاقات العامة',
    englishName: 'Public Relations',
    description:
      'بناء جسور التواصل مع عمادة الكلية وأعضاء هيئة التدريس والاتحادات الطلابية وتعزيز الوصول للطلبة.',
    headName: 'يُكلّف من رئيس الاتحاد',
    plannedGoal: 4,
    order: 6,
    isActive: true,
  },
];

export const SEED_UNION_SETTINGS: UnionSettings = {
  id: 'general',
  membershipRegistrationOpen: true,
  membershipClosedReason: '',
  departments: DEFAULT_DEPARTMENTS,
  demoDataPurged: false,
  brandIdentity: {
    unionName: 'اتحاد طلبة كلية تقنية المعلومات',
    unionCode: 'ITSU',
    institutionLabel: 'كلية تقنية المعلومات',
    universityLabel: 'جامعة سبها',
    academicYear: '2026 / 2027',
    officialEmail: 'itsu@fit.sebhau.edu.ly',
    officialDomain: OFFICIAL_PORTAL_DISPLAY,
    neutralColorHex: '#F8FAFC',
    primaryColorHex: '#0F172A',
    secondaryColorHex: '#0284C7',
  },
  updatedByUid: 'seed_admin',
  updatedAt: '2026-11-26T00:00:00Z',
};

/**
 * Exact IDs of legacy demo/sample records that may have been auto-seeded
 * in earlier development builds. Used strictly for one-time cleanup so real
 * student-union records are never touched.
 */
export const LEGACY_DEMO_SEED_IDS = {
  events: ['evt_digital_launch', 'evt_cyber_ctf', 'evt_grad_projects', 'evt_hackathon'],
  tasks: ['task_01', 'task_02', 'task_03', 'task_04', 'task_05', 'task_06'],
  media_gallery: ['med_01', 'med_02', 'med_03'],
  archive_docs: ['arch_01', 'arch_02', 'arch_03'],
  notifications: ['notif_01', 'notif_02', 'notif_03', 'notif_ini_01', 'notif_ini_02'],
  task_forces: ['tf_hackathon_2026', 'tf_digital_launch'],
  council_profiles: [
    'cp_president',
    'cp_tech',
    'cp_media',
    'cp_academic',
    'cp_activities',
    'cp_pr',
  ],
  initiatives: ['ini_web_dev_2026', 'ini_cyber_lab_2026', 'ini_python_bootcamp_2026'],
  card_verifications: ['ITSU-2026-001', 'ITSU-2026-002', 'ITSU-2026-003'],
};
