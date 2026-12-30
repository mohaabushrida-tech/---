/**
 * المنطق المساعد · اللجان والمهام واستوديوهات العمل
 * أبرز الصادرات: StudioMeta، STUDIO_REGISTRY، STUDIO_MAP، STUDIO_BY_SECTION، getStudioSection
 */
import type {
  CommitteeRequestPriority,
  CommitteeRequestStatus,
  CommitteeRequestType,
  NavSection,
  PrPartnerPriority,
  PrPartnerSector,
  StudioId,
  StudioRecord,
  UserRole,
} from '../../types/itsu';
import { hasMinRole } from '../rbac/rbacPermissions';

export interface StudioMeta {
  id: StudioId;
  section: NavSection;
  shortLabel: string;
  label: string;
  kicker: string;
  description: string;
  accentHex: string;
  accentDarkHex: string;
  surfaceTintClass: string;
  borderAccentClass: string;
  textAccentClass: string;
  primaryBtnClass: string;
  softBtnClass: string;
}

export const STUDIO_REGISTRY: StudioMeta[] = [
  {
    id: 'technical',
    section: 'studio_tech',
    shortLabel: 'التقني',
    label: 'أدوات اللجنة التقنية',
    kicker: 'المشاريع والدعم التقني',
    description: 'مشاريع الاتحاد، المعامل والأجهزة، مولّد QR، وطلبات الدعم الواردة.',
    accentHex: '#0284C7',
    accentDarkHex: '#38BDF8',
    surfaceTintClass: 'bg-[#F0F9FF] dark:bg-[#0B2238]',
    borderAccentClass: 'border-[#BAE6FD] dark:border-[#1E466C]',
    textAccentClass: 'text-[#0369A1] dark:text-[#38BDF8]',
    primaryBtnClass: 'bg-[#0284C7] hover:bg-[#0369A1] text-white',
    softBtnClass:
      'border border-[#BAE6FD] dark:border-[#1E466C] bg-[#F0F9FF] dark:bg-[#0B2238] text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#E0F2FE] dark:hover:bg-[#133254]',
  },
  {
    id: 'academic',
    section: 'studio_academic',
    shortLabel: 'العلمي',
    label: 'أدوات اللجنة العلمية',
    kicker: 'المقررات والمراجعات',
    description: 'بنك المقررات، الامتحانات السابقة، جلسات المراجعة، واعتماد المحتوى.',
    accentHex: '#047857',
    accentDarkHex: '#34D399',
    surfaceTintClass: 'bg-[#ECFDF5] dark:bg-[#0A2922]',
    borderAccentClass: 'border-[#A7F3D0] dark:border-[#165948]',
    textAccentClass: 'text-[#047857] dark:text-[#34D399]',
    primaryBtnClass: 'bg-[#047857] hover:bg-[#065F46] text-white',
    softBtnClass:
      'border border-[#A7F3D0] dark:border-[#165948] bg-[#ECFDF5] dark:bg-[#0A2922] text-[#047857] dark:text-[#34D399] hover:bg-[#D1FAE5] dark:hover:bg-[#124538]',
  },
  {
    id: 'activities',
    section: 'studio_activities',
    shortLabel: 'الأنشطة',
    label: 'أدوات الأنشطة والفعاليات',
    kicker: 'القاعات والتنظيم الميداني',
    description: 'حجز القاعات، الميزانية، المناوبات، وبطاقات المنظمين.',
    accentHex: '#B45309',
    accentDarkHex: '#FBBF24',
    surfaceTintClass: 'bg-[#FFFBEB] dark:bg-[#2B1F0A]',
    borderAccentClass: 'border-[#FDE68A] dark:border-[#6B4811]',
    textAccentClass: 'text-[#B45309] dark:text-[#FBBF24]',
    primaryBtnClass: 'bg-[#B45309] hover:bg-[#92400E] text-white',
    softBtnClass:
      'border border-[#FDE68A] dark:border-[#6B4811] bg-[#FFFBEB] dark:bg-[#2B1F0A] text-[#B45309] dark:text-[#FBBF24] hover:bg-[#FEF3C7] dark:hover:bg-[#3A290D]',
  },
  {
    id: 'pr',
    section: 'studio_pr',
    shortLabel: 'العلاقات',
    label: 'أدوات العلاقات العامة',
    kicker: 'الشراكات والجهات الخارجية',
    description: 'الشركاء والرعاة، المتحدثون والضيوف، الاتفاقيات، وطلبات اللجان.',
    accentHex: '#0F766E',
    accentDarkHex: '#2DD4BF',
    surfaceTintClass: 'bg-[#F0FDFA] dark:bg-[#082A2A]',
    borderAccentClass: 'border-[#99F6E4] dark:border-[#145552]',
    textAccentClass: 'text-[#0F766E] dark:text-[#2DD4BF]',
    primaryBtnClass: 'bg-[#0F766E] hover:bg-[#115E59] text-white',
    softBtnClass:
      'border border-[#99F6E4] dark:border-[#145552] bg-[#F0FDFA] dark:bg-[#082A2A] text-[#0F766E] dark:text-[#2DD4BF] hover:bg-[#CCFBF1] dark:hover:bg-[#12403E]',
  },
  {
    id: 'media',
    section: 'media_studio',
    shortLabel: 'الإعلام',
    label: 'استوديو الإعلام والهوية',
    kicker: 'الإنتاج البصري وصندوق التصميم',
    description: 'القوالب والشهادات، صندوق طلبات التصميم، أرشيف التغطيات، ودليل الهوية البصرية.',
    accentHex: '#6D28D9',
    accentDarkHex: '#C4B5FD',
    surfaceTintClass: 'bg-[#F5F3FF] dark:bg-[#1E163B]',
    borderAccentClass: 'border-[#DDD6FE] dark:border-[#4C1D95]',
    textAccentClass: 'text-[#6D28D9] dark:text-[#C4B5FD]',
    primaryBtnClass: 'bg-[#6D28D9] hover:bg-[#5B21B6] text-white',
    softBtnClass:
      'border border-[#DDD6FE] dark:border-[#4C1D95] bg-[#F5F3FF] dark:bg-[#1E163B] text-[#6D28D9] dark:text-[#C4B5FD] hover:bg-[#EDE9FE] dark:hover:bg-[#2E1F59]',
  },
  {
    id: 'presidency',
    section: 'studio_presidency',
    shortLabel: 'الرئاسة',
    label: 'المكتب التنفيذي والرئاسة',
    kicker: 'اعتماد الوثائق والمتابعة التنفيذية',
    description: 'تُوجَّه طلبات اعتماد الوثائق والقرارات إلى صندوق المكتب التنفيذي داخل لوحة الإدارة.',
    accentHex: '#0F172A',
    accentDarkHex: '#E2E8F0',
    surfaceTintClass: 'bg-[#F1F5F9] dark:bg-[#101C30]',
    borderAccentClass: 'border-[#CBD5E1] dark:border-[#2B3F5E]',
    textAccentClass: 'text-[#0F172A] dark:text-[#E2E8F0]',
    primaryBtnClass: 'bg-[#0F172A] hover:bg-[#1E293B] dark:bg-[#B45309] dark:hover:bg-[#92400E] text-white',
    softBtnClass:
      'border border-[#CBD5E1] dark:border-[#2B3F5E] bg-[#F8FAFC] dark:bg-[#101C30] text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#E2E8F0]/70 dark:hover:bg-[#1A2D49]',
  },
];

export const STUDIO_MAP: Record<StudioId, StudioMeta> = STUDIO_REGISTRY.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<StudioId, StudioMeta>
);

export const STUDIO_BY_SECTION: Partial<Record<NavSection, StudioMeta>> = STUDIO_REGISTRY.reduce(
  (acc, item) => {
    acc[item.section] = item;
    return acc;
  },
  {} as Partial<Record<NavSection, StudioMeta>>
);

export function getStudioSection(studioId: StudioId): NavSection {
  return STUDIO_MAP[studioId]?.section ?? 'committee_hub';
}

export function canAccessStudio(params: {
  studioId: StudioId;
  role: UserRole;
  userCommitteeId?: string;
  hasMediaPermission?: boolean;
}): boolean {
  const { studioId, role, userCommitteeId, hasMediaPermission } = params;
  if (role === 'super_admin' || hasMinRole(role, 'executive')) {
    return true;
  }
  const normalizedCommittee = (userCommitteeId ?? '').trim().toLowerCase();
  if (studioId === 'presidency') {
    return false;
  }
  if (studioId === 'pr') {
    return hasMinRole(role, 'council_member') && normalizedCommittee === 'pr';
  }
  if (studioId === 'media') {
    return Boolean(hasMediaPermission) || (hasMinRole(role, 'council_member') && normalizedCommittee === 'media');
  }
  // Technical, Academic, Activities: accessible to their committee members/leaders
  return hasMinRole(role, 'council_member') && normalizedCommittee === studioId;
}

export function canUseAdvancedStudioTools(params: {
  studioId: StudioId;
  role: UserRole;
  userCommitteeId?: string;
}): boolean {
  const { studioId, role, userCommitteeId } = params;
  if (role === 'super_admin' || hasMinRole(role, 'executive')) {
    return true;
  }
  if (studioId === 'presidency') {
    return false;
  }
  const normalizedCommittee = (userCommitteeId ?? '').trim().toLowerCase();
  return hasMinRole(role, 'committee_deputy') && normalizedCommittee === studioId;
}

export function getRequestTypeLabel(type: CommitteeRequestType): string {
  switch (type) {
    case 'design_request':
      return 'طلب تصميم وتغطية';
    case 'tech_support':
      return 'دعم تقني أو QR';
    case 'pr_sponsorship':
      return 'رعاية أو دعوة ضيف';
    case 'doc_approval':
      return 'اعتماد وثيقة أو قرار';
    case 'event_report':
      return 'تحويل تقرير إنجاز';
  }
}

export function getRequestStatusLabel(status: CommitteeRequestStatus): string {
  switch (status) {
    case 'new':
      return 'جديد';
    case 'in_progress':
      return 'قيد التنفيذ';
    case 'in_review':
      return 'للمراجعة';
    case 'completed':
      return 'مكتمل';
    case 'rejected':
      return 'معتذر عنه';
  }
}

export function getRequestPriorityLabel(priority: CommitteeRequestPriority): string {
  switch (priority) {
    case 'normal':
      return 'اعتيادي';
    case 'high':
      return 'مهم';
    case 'urgent':
      return 'عاجل';
  }
}

export function getPrSectorLabel(sector?: PrPartnerSector): string {
  switch (sector) {
    case 'tech':
      return 'تقنية وبرمجيات';
    case 'education':
      return 'تعليم وتدريب';
    case 'services':
      return 'خدمات لوجستية';
    case 'funding':
      return 'تمويل ورعاية';
    case 'media':
      return 'إعلام ونشر';
    default:
      return 'قطاع عام';
  }
}

export function getPrPriorityLabel(priority?: PrPartnerPriority): string {
  switch (priority) {
    case 'high':
      return 'أولوية عالية';
    case 'low':
      return 'منخفضة';
    default:
      return 'متوسطة';
  }
}

export function resolveRequestTargetStudio(type: CommitteeRequestType): StudioId {
  switch (type) {
    case 'design_request':
    case 'event_report':
      return 'media';
    case 'tech_support':
      return 'technical';
    case 'pr_sponsorship':
      return 'pr';
    case 'doc_approval':
      return 'presidency';
  }
}

/**
 * Detects time overlap for a hall booking on the same date (ignores cancelled entries).
 */
export function parseTimeToMinutes(raw?: string): number | null {
  if (!raw) return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(raw.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function detectHallConflict(
  candidate: {
    hallName: string;
    eventDate: string;
    startTime: string;
    endTime: string;
    excludeId?: string;
  },
  existingBookings: StudioRecord[]
): StudioRecord | null {
  const normHall = candidate.hallName.trim().toLowerCase();
  const normDate = candidate.eventDate.trim();
  const candStart = parseTimeToMinutes(candidate.startTime);
  const candEnd = parseTimeToMinutes(candidate.endTime);
  if (!normHall || !normDate || candStart === null || candEnd === null || candEnd <= candStart) {
    return null;
  }

  for (const booking of existingBookings) {
    if (booking.recordType !== 'hall_booking') continue;
    if (booking.status === 'cancelled' || booking.status === 'rejected') continue;
    if (candidate.excludeId && booking.id === candidate.excludeId) continue;
    if ((booking.hallName ?? '').trim().toLowerCase() !== normHall) continue;
    if ((booking.eventDate ?? '').trim() !== normDate) continue;

    const bStart = parseTimeToMinutes(booking.startTime);
    const bEnd = parseTimeToMinutes(booking.endTime);
    if (bStart === null || bEnd === null) continue;

    if (candStart < bEnd && bStart < candEnd) {
      return booking;
    }
  }
  return null;
}

/**
 * Computes estimated vs actual budget totals for Activities Studio.
 */
export function calculateBudgetTotals(items: Pick<StudioRecord, 'amount' | 'secondaryAmount'>[]): {
  estimatedTotal: number;
  actualTotal: number;
  variance: number;
} {
  let estimatedTotal = 0;
  let actualTotal = 0;
  for (const item of items) {
    const est = typeof item.amount === 'number' && Number.isFinite(item.amount) ? item.amount : 0;
    const act =
      typeof item.secondaryAmount === 'number' && Number.isFinite(item.secondaryAmount)
        ? item.secondaryAmount
        : 0;
    estimatedTotal += est;
    actualTotal += act;
  }
  return {
    estimatedTotal: Math.round(estimatedTotal * 100) / 100,
    actualTotal: Math.round(actualTotal * 100) / 100,
    variance: Math.round((estimatedTotal - actualTotal) * 100) / 100,
  };
}

/**
 * Evaluates partner follow-up urgency against today's ISO date (YYYY-MM-DD).
 */
export function resolveFollowUpDueStatus(
  nextFollowUpDate?: string,
  todayIso?: string
): 'none' | 'overdue' | 'due_soon' | 'scheduled' {
  if (!nextFollowUpDate || !/^\d{4}-\d{2}-\d{2}$/.test(nextFollowUpDate.trim())) {
    return 'none';
  }
  const today = (todayIso ?? new Date().toISOString().slice(0, 10)).slice(0, 10);
  const diffMs =
    new Date(`${nextFollowUpDate.trim()}T00:00:00Z`).getTime() -
    new Date(`${today}T00:00:00Z`).getTime();
  const diffDays = Math.round(diffMs / 86_400_000);
  if (diffDays < 0) return 'overdue';
  if (diffDays <= 7) return 'due_soon';
  return 'scheduled';
}

/**
 * Neutralizes CSV formula injection and wraps values cleanly with UTF-8 BOM for Arabic Excel support.
 */
function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = formulaSafe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildCsvContent(headers: string[], rows: unknown[][]): string {
  const headerLine = headers.map(sanitizeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(sanitizeCsvCell).join(','));
  return `\uFEFF${[headerLine, ...bodyLines].join('\r\n')}`;
}

export function downloadCsvFile(filename: string, headers: string[], rows: unknown[][]): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const csv = buildCsvContent(headers, rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Safe localStorage draft helpers for offline-first field work (zero unnecessary Firestore writes).
 */
export function saveStudioDraft<T>(draftKey: string, data: T): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(
      `itsu_draft_${draftKey}`,
      JSON.stringify({ savedAt: new Date().toISOString(), data })
    );
    return true;
  } catch {
    return false;
  }
}

export function loadStudioDraft<T>(
  draftKey: string
): { savedAt: string; data: T } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`itsu_draft_${draftKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt?: string; data?: T };
    if (!parsed || typeof parsed !== 'object' || parsed.data === undefined) return null;
    return { savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : '', data: parsed.data };
  } catch {
    return null;
  }
}

export function clearStudioDraft(draftKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`itsu_draft_${draftKey}`);
  } catch {
    // ignore storage errors
  }
}

/**
 * Approved brand palette and social/print dimension reference for Media Studio Identity Guide.
 */
export const ITSU_BRAND_SWATCHES: { name: string; hex: string; usage: string }[] = [
  { name: 'الأزرق الكحلي', hex: '#0F172A', usage: 'العناوين الرسمية، الترويسة، والخلفيات القيادية' },
  { name: 'السماوي التقني', hex: '#0284C7', usage: 'الأزرار الرئيسية، الروابط، واللجنة التقنية' },
  { name: 'الأخضر الزمردي', hex: '#047857', usage: 'الاعتمادات، النمو، واللجنة العلمية والأكاديمية' },
  { name: 'الفيروزي الدبلوماسي', hex: '#0F766E', usage: 'الشراكات، المراسلات، ولجنة العلاقات العامة' },
  { name: 'الكهرماني الميداني', hex: '#B45309', usage: 'الفعاليات، التنبيهات، ولجنة الأنشطة' },
  { name: 'البنفسجي الإبداعي', hex: '#6D28D9', usage: 'استوديو الإعلام والتصاميم البصرية' },
];

export const ITSU_MEDIA_DIMENSIONS: { format: string; size: string; ratio: string; note: string }[] = [
  { format: 'منشور إنستغرام عمودي', size: '1080 × 1350 px', ratio: '4:5', note: 'الأفضل للوصول والإعلانات الرسمية' },
  { format: 'منشور مربع قياسي', size: '1080 × 1080 px', ratio: '1:1', note: 'أخبار سريعة وبطاقات التهنئة' },
  { format: 'قصة / ريلز', size: '1080 × 1920 px', ratio: '9:16', note: 'تغطيات مباشرة وتذكيرات الورش' },
  { format: 'غلاف فعالية / عرض', size: '1920 × 1080 px', ratio: '16:9', note: 'الشاشات والندوات والبث' },
  { format: 'شهادة رسمية A4 أفقي', size: '3508 × 2480 px', ratio: '300 DPI', note: 'جاهز للطباعة عالية الدقة' },
  { format: 'بطاقة عضو / منظم CR80', size: '85.6 × 54 mm', ratio: '300 DPI', note: 'مع هامش قص 2mm ورمز QR' },
];
