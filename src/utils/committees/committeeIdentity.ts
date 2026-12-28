/**
 * المنطق المساعد · اللجان والمهام واستوديوهات العمل
 * أبرز الصادرات: CommitteeIconKey، CommitteeVisualTheme، resolveCommitteeVisualTheme، BudgetTemplateItem، calculateBudgetRequestTotal
 */
export type CommitteeIconKey =
  | 'shield'
  | 'code'
  | 'camera'
  | 'book'
  | 'calendar'
  | 'globe';

export interface CommitteeVisualTheme {
  key: string;
  accentHex: string;
  textClass: string;
  softBgClass: string;
  borderClass: string;
  dotClass: string;
  iconKey: CommitteeIconKey;
  shortCode: string;
}

const COMMITTEE_THEMES: Record<string, CommitteeVisualTheme> = {
  presidency: {
    key: 'presidency',
    accentHex: '#0F172A',
    textClass: 'text-[#0F172A] dark:text-[#F1F5F9]',
    softBgClass: 'bg-[#F1F5F9] dark:bg-[#1E293B]',
    borderClass: 'border-[#CBD5E1] dark:border-[#334155]',
    dotClass: 'bg-[#0F172A] dark:bg-[#94A3B8]',
    iconKey: 'shield',
    shortCode: 'EXEC',
  },
  technical: {
    key: 'technical',
    accentHex: '#0284C7',
    textClass: 'text-[#0369A1] dark:text-[#38BDF8]',
    softBgClass: 'bg-[#F0F9FF] dark:bg-[#0C263B]',
    borderClass: 'border-[#BAE6FD] dark:border-[#1E496D]',
    dotClass: 'bg-[#0284C7] dark:bg-[#38BDF8]',
    iconKey: 'code',
    shortCode: 'TECH',
  },
  media: {
    key: 'media',
    accentHex: '#7C3AED',
    textClass: 'text-[#6D28D9] dark:text-[#C4B5FD]',
    softBgClass: 'bg-[#F5F3FF] dark:bg-[#231942]',
    borderClass: 'border-[#DDD6FE] dark:border-[#4C3575]',
    dotClass: 'bg-[#7C3AED] dark:bg-[#A78BFA]',
    iconKey: 'camera',
    shortCode: 'MEDIA',
  },
  academic: {
    key: 'academic',
    accentHex: '#047857',
    textClass: 'text-[#047857] dark:text-[#34D399]',
    softBgClass: 'bg-[#ECFDF5] dark:bg-[#0B2922]',
    borderClass: 'border-[#A7F3D0] dark:border-[#155E4B]',
    dotClass: 'bg-[#047857] dark:bg-[#34D399]',
    iconKey: 'book',
    shortCode: 'ACAD',
  },
  activities: {
    key: 'activities',
    accentHex: '#B45309',
    textClass: 'text-[#B45309] dark:text-[#FBBF24]',
    softBgClass: 'bg-[#FFFBEB] dark:bg-[#2E210A]',
    borderClass: 'border-[#FDE68A] dark:border-[#6B4811]',
    dotClass: 'bg-[#D97706] dark:bg-[#FBBF24]',
    iconKey: 'calendar',
    shortCode: 'ACT',
  },
  pr: {
    key: 'pr',
    accentHex: '#0F766E',
    textClass: 'text-[#0F766E] dark:text-[#2DD4BF]',
    softBgClass: 'bg-[#F0FDFA] dark:bg-[#0A2B2A]',
    borderClass: 'border-[#99F6E4] dark:border-[#165753]',
    dotClass: 'bg-[#0D9488] dark:bg-[#2DD4BF]',
    iconKey: 'globe',
    shortCode: 'PR',
  },
};

const FALLBACK_POOL: CommitteeVisualTheme[] = [
  COMMITTEE_THEMES.technical,
  COMMITTEE_THEMES.academic,
  COMMITTEE_THEMES.media,
  COMMITTEE_THEMES.activities,
  COMMITTEE_THEMES.pr,
];

export function resolveCommitteeVisualTheme(
  committeeId?: string,
  committeeName?: string
): CommitteeVisualTheme {
  const normalizedId = (committeeId || '').trim().toLowerCase();
  if (normalizedId && COMMITTEE_THEMES[normalizedId]) {
    return COMMITTEE_THEMES[normalizedId];
  }

  const name = (committeeName || '').trim();
  if (name.includes('رئاس') || name.includes('تنفيذ')) return COMMITTEE_THEMES.presidency;
  if (name.includes('تقن') || name.includes('رقم')) return COMMITTEE_THEMES.technical;
  if (name.includes('إعلام') || name.includes('هوي')) return COMMITTEE_THEMES.media;
  if (name.includes('علم') || name.includes('أكاد')) return COMMITTEE_THEMES.academic;
  if (name.includes('أنشط') || name.includes('فعال')) return COMMITTEE_THEMES.activities;
  if (name.includes('علاق')) return COMMITTEE_THEMES.pr;

  const seed = `${normalizedId}:${name}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_POOL[hash % FALLBACK_POOL.length];
}

export interface BudgetTemplateItem {
  id: string;
  label: string;
  quantity: number;
  unitPrice: number;
}

export function calculateBudgetRequestTotal(items: BudgetTemplateItem[]): number {
  return items.reduce((sum, item) => {
    const qty = Number.isFinite(item.quantity) && item.quantity > 0 ? item.quantity : 0;
    const price = Number.isFinite(item.unitPrice) && item.unitPrice >= 0 ? item.unitPrice : 0;
    return sum + qty * price;
  }, 0);
}

export interface PhotoAspectAssessment {
  ratio: number;
  isRecommendedPortrait: boolean;
  label: string;
}

export function assessPortraitAspect(width: number, height: number): PhotoAspectAssessment {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return {
      ratio: 0,
      isRecommendedPortrait: false,
      label: 'أبعاد غير معروفة',
    };
  }
  const ratio = Number((width / height).toFixed(2));
  const isRecommendedPortrait = ratio >= 0.65 && ratio <= 0.92;
  return {
    ratio,
    isRecommendedPortrait,
    label: isRecommendedPortrait
      ? 'نسبة طولية مثالية للبطاقة الرسمية (4:5)'
      : 'يفضّل صورة طولية أقرب لنسبة 4:5 (مثلاً 400×500) حتى لا يُقتطع الوجه عند الطباعة',
  };
}
