/**
 * الأساس المشترك · الهيكل والتنقل العام
 * أبرز الصادرات: TopNavItem، PUBLIC_NAV_ITEMS، APPROVED_MEMBER_TOP_NAV_ITEMS، SECONDARY_PUBLIC_NAV_ITEMS، MOBILE_SECTION_ICONS
 */
import {
  Award,
  BarChart3,
  BellPlus,
  BookMarked,
  BookOpen,
  Building2,
  Calendar,
  CalendarClock,
  Camera,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  Code2,
  Compass,
  Cpu,
  CreditCard,
  Crown,
  FileSignature,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Handshake,
  Home,
  IdCard,
  Inbox,
  LayoutDashboard,
  Library,
  LifeBuoy,
  Mic,
  MonitorPlay,
  Newspaper,
  Paintbrush,
  Palette,
  QrCode,
  Shield,
  ShieldAlert,
  Shirt,
  Signpost,
  Users,
  Wallet,
} from 'lucide-react';
import type { MediaStudioTab, NavSection, StudioId } from '../../types/itsu';
import type { DashboardNavGroupId, DashboardSubTab } from '../../utils/rbac/rbac';

export type SecondaryNavGroupId = 'explore' | 'services';

export const SECONDARY_NAV_GROUPS: { id: SecondaryNavGroupId; label: string }[] = [
  { id: 'explore', label: 'استكشف' },
  { id: 'services', label: 'بوابات وخدمات' },
];

export interface TopNavItem {
  id: NavSection;
  label: string;
  Icon: typeof Home;
  description?: string;
  group?: SecondaryNavGroupId;
  tintClass?: string;
}

export const PUBLIC_NAV_ITEMS: TopNavItem[] = [
  { id: 'overview', label: 'الرئيسية', Icon: Home },
  { id: 'news', label: 'الأخبار', Icon: Newspaper },
  { id: 'events', label: 'الفعاليات', Icon: Calendar },
  { id: 'initiatives', label: 'المبادرات', Icon: BookOpen },
  { id: 'resources', label: 'المصادر', Icon: Library },
  { id: 'membership', label: 'العضوية', Icon: IdCard },
];

export const APPROVED_MEMBER_TOP_NAV_ITEMS: TopNavItem[] = [
  { id: 'overview', label: 'الرئيسية', Icon: Home },
  { id: 'news', label: 'الأخبار', Icon: Newspaper },
  { id: 'events', label: 'الفعاليات', Icon: Calendar },
  { id: 'initiatives', label: 'المبادرات', Icon: BookOpen },
  { id: 'resources', label: 'المصادر', Icon: Library },
  { id: 'membership', label: 'بطاقتي', Icon: IdCard },
];

export const SECONDARY_PUBLIC_NAV_ITEMS: TopNavItem[] = [
  {
    id: 'calendar',
    label: 'التقويم الموحّد',
    description: 'مواعيد الفعاليات والمبادرات والمهام',
    Icon: Calendar,
    group: 'explore',
    tintClass: 'bg-[#E0F2FE] text-[#0284C7] dark:bg-[#0C2B47] dark:text-[#38BDF8]',
  },
  {
    id: 'showcase',
    label: 'حصاد الفصل الدراسي',
    description: 'ملخص الأنشطة والإنجازات الفصلية',
    Icon: Award,
    group: 'explore',
    tintClass: 'bg-[#FEF3C7] text-[#B45309] dark:bg-[#3A280A] dark:text-[#FBBF24]',
  },
  {
    id: 'guide',
    label: 'دليل الاتحاد والتحقق',
    description: 'الهيكل وفحص البطاقات والشهادات',
    Icon: Compass,
    group: 'explore',
    tintClass: 'bg-[#ECFDF5] text-[#047857] dark:bg-[#0A2E25] dark:text-[#34D399]',
  },
  {
    id: 'support',
    label: 'الشكاوى والدعم السري',
    description: 'رسالة سرية أو متابعة برقم الإيصال',
    Icon: ShieldAlert,
    group: 'services',
    tintClass: 'bg-[#FFE4E6] text-[#BE123C] dark:bg-[#3B1220] dark:text-[#FB7185]',
  },
  {
    id: 'faculty',
    label: 'بوابة هيئة التدريس',
    description: 'طلبات الأساتذة والاستفسارات العامة',
    Icon: GraduationCap,
    group: 'services',
    tintClass: 'bg-[#F3E8FF] text-[#7E22CE] dark:bg-[#291544] dark:text-[#C4B5FD]',
  },
];

export const MOBILE_SECTION_ICONS: Record<NavSection, typeof Home> = {
  overview: Home,
  news: Newspaper,
  events: Calendar,
  initiatives: BookOpen,
  resources: Library,
  calendar: Calendar,
  showcase: Award,
  guide: Compass,
  membership: IdCard,
  support: ShieldAlert,
  faculty: GraduationCap,
  tasks: CheckSquare,
  committee_hub: Users,
  committees_admin: Building2,
  media_admin: Camera,
  media_studio: Palette,
  studio_tech: Code2,
  studio_academic: BookMarked,
  studio_activities: CalendarClock,
  studio_pr: Handshake,
  studio_presidency: Crown,
  official_templates: FileText,
  dashboard: LayoutDashboard,
};

export const ADMIN_GROUP_ICONS: Record<DashboardNavGroupId, typeof BarChart3> = {
  reports: BarChart3,
  operations: Users,
  leadership: Shield,
};

export const ADMIN_SUBTAB_ICONS: Record<DashboardSubTab, typeof BarChart3> = {
  inbox: Inbox,
  memberships: CheckCircle2,
  cards_print: CreditCard,
  broadcast: BellPlus,
  analytics: BarChart3,
  budget: Wallet,
  audit: ClipboardList,
  rbac: Shield,
  union_plan: FileSpreadsheet,
};

export const MEDIA_SUBTAB_ICONS: Record<MediaStudioTab, typeof Award> = {
  gallery: Camera,
  appearance: Paintbrush,
  certificates: Award,
  social_slides: MonitorPlay,
  signage: Signpost,
  apparel: Shirt,
  identity_kit: Palette,
};

export const STUDIO_SUBTOOL_ICONS: Record<
  Exclude<StudioId, 'media'>,
  Record<string, typeof Award>
> = {
  technical: {
    projects: Code2,
    labs: Cpu,
    qr_studio: QrCode,
    inbox: LifeBuoy,
  },
  academic: {
    courses: BookOpen,
    past_exams: FileText,
    sessions: GraduationCap,
    review_queue: CheckCircle2,
  },
  activities: {
    halls: Building2,
    budget: Wallet,
    shifts: CalendarClock,
    badges: IdCard,
  },
  pr: {
    partners: Handshake,
    speakers: Mic,
    agreements: FileSignature,
    inbox: Inbox,
  },
  presidency: {},
};

export const SUPPORT_MOBILE_ITEM: { id: NavSection; label: string; Icon: typeof Home } = {
  id: 'support',
  label: 'الشكاوى والدعم',
  Icon: ShieldAlert,
};

export const WORKSPACE_NAV_ITEMS: {
  id: NavSection;
  label: string;
  Icon: typeof CheckSquare;
}[] = [
  { id: 'committee_hub', label: 'فريق لجنتي', Icon: Users },
  { id: 'tasks', label: 'مهام المجلس', Icon: CheckSquare },
  { id: 'committees_admin', label: 'إدارة اللجان', Icon: Building2 },
  { id: 'official_templates', label: 'القوالب الإدارية', Icon: FileText },
];

export const STANDALONE_STUDIO_NAV_ITEMS: {
  id: NavSection;
  studioId: StudioId;
  label: string;
  Icon: typeof Code2;
}[] = [
  { id: 'studio_tech', studioId: 'technical', label: 'أدوات اللجنة التقنية', Icon: Code2 },
  { id: 'studio_academic', studioId: 'academic', label: 'أدوات اللجنة العلمية', Icon: BookMarked },
  { id: 'studio_activities', studioId: 'activities', label: 'أدوات الأنشطة والفعاليات', Icon: CalendarClock },
  { id: 'studio_pr', studioId: 'pr', label: 'أدوات العلاقات العامة', Icon: Handshake },
  { id: 'media_studio', studioId: 'media', label: 'أدوات الإعلام والهوية', Icon: Palette },
];
