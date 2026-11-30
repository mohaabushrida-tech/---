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
    textClass: 'text-[#0F172A]',
    softBgClass: 'bg-[#F1F5F9]',
    borderClass: 'border-[#CBD5E1]',
    dotClass: 'bg-[#0F172A]',
    iconKey: 'shield',
    shortCode: 'EXEC',
  },
  technical: {
    key: 'technical',
    accentHex: '#0284C7',
    textClass: 'text-[#0369A1]',
    softBgClass: 'bg-[#F0F9FF]',
    borderClass: 'border-[#BAE6FD]',
    dotClass: 'bg-[#0284C7]',
    iconKey: 'code',
    shortCode: 'TECH',
  },
  media: {
    key: 'media',
    accentHex: '#7C3AED',
    textClass: 'text-[#6D28D9]',
    softBgClass: 'bg-[#F5F3FF]',
    borderClass: 'border-[#DDD6FE]',
    dotClass: 'bg-[#7C3AED]',
    iconKey: 'camera',
    shortCode: 'MEDIA',
  },
  academic: {
    key: 'academic',
    accentHex: '#047857',
    textClass: 'text-[#047857]',
    softBgClass: 'bg-[#ECFDF5]',
    borderClass: 'border-[#A7F3D0]',
    dotClass: 'bg-[#047857]',
    iconKey: 'book',
    shortCode: 'ACAD',
  },
  activities: {
    key: 'activities',
    accentHex: '#B45309',
    textClass: 'text-[#B45309]',
    softBgClass: 'bg-[#FFFBEB]',
    borderClass: 'border-[#FDE68A]',
    dotClass: 'bg-[#D97706]',
    iconKey: 'calendar',
    shortCode: 'ACT',
  },
  pr: {
    key: 'pr',
    accentHex: '#0F766E',
    textClass: 'text-[#0F766E]',
    softBgClass: 'bg-[#F0FDFA]',
    borderClass: 'border-[#99F6E4]',
    dotClass: 'bg-[#0D9488]',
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
