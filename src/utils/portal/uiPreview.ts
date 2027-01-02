/**
 * البوابة العامة · مختبر معاينة أنماط العرض المحلية المؤقتة
 * ملاحظة: يعمل محلياً فقط داخل متصفح المستخدم ولا يعدّل إعدادات الموقع المحفوظة.
 * أبرز الصادرات: UiPreviewStyle، UI_PREVIEW_OPTIONS، normalizeUiPreviewStyle، applyUiPreviewHomeOverride
 */
import type { ResolvedHomeCustomization } from './homeConfig';

export type UiPreviewStyle = 'current' | 'refined' | 'editorial' | 'bento';

export const UI_PREVIEW_STORAGE_KEY = 'itsu_ui_preview_style';

export interface UiPreviewOption {
  id: UiPreviewStyle;
  label: string;
  hint: string;
}

export const UI_PREVIEW_OPTIONS: UiPreviewOption[] = [
  {
    id: 'current',
    label: 'الحالي',
    hint: 'تصميم الموقع الأصلي بدون أي تعديل',
  },
  {
    id: 'refined',
    label: 'المحسّن',
    hint: 'نفس الهوية المدمجة مع مساحات أنظف وتخفيف الزحمة',
  },
  {
    id: 'editorial',
    label: 'تحريري رسمي',
    hint: 'طابع جامعي هادئ ببطاقات مسطحة وصورة منفصلة عن النص',
  },
  {
    id: 'bento',
    label: 'شبكي عصري',
    hint: 'بطاقات بحواف ناعمة وتنظيم شبكي أقرب لتطبيقات الموبايل',
  },
];

export function normalizeUiPreviewStyle(value: unknown): UiPreviewStyle {
  if (
    value === 'current' ||
    value === 'refined' ||
    value === 'editorial' ||
    value === 'bento'
  ) {
    return value;
  }
  return 'current';
}

export function resolveInitialUiPreviewStyle(
  search?: string,
  stored?: string | null
): UiPreviewStyle {
  if (search) {
    try {
      const param = new URLSearchParams(search).get('ui_preview');
      if (param) {
        return normalizeUiPreviewStyle(param);
      }
    } catch {
      // ignore malformed query string
    }
  }
  return normalizeUiPreviewStyle(stored);
}

/**
 * Pure in-memory override applied only when previewing an alternate display style.
 * Never mutates persisted union settings or Firestore documents.
 */
export function applyUiPreviewHomeOverride(
  resolvedHome: ResolvedHomeCustomization,
  style: UiPreviewStyle
): ResolvedHomeCustomization {
  if (style === 'current') {
    return resolvedHome;
  }

  if (style === 'refined') {
    return {
      ...resolvedHome,
      heroLayout: 'banner_backdrop',
      heroSurfaceStyle: 'primary_band',
      cardRadius: 'balanced',
      displaySystem: 'sovereign_hex',
    };
  }

  if (style === 'editorial') {
    return {
      ...resolvedHome,
      heroLayout: 'split',
      heroSurfaceStyle: 'surface',
      cardRadius: 'sharp',
      displaySystem: 'clean_editorial',
      servicesGridColumns: 4,
      mediaLayout: 'editorial',
    };
  }

  // 'bento'
  return {
    ...resolvedHome,
    heroLayout: 'banner',
    heroSurfaceStyle: 'tinted',
    cardRadius: 'soft',
    displaySystem: 'impact_showcase',
    servicesGridColumns: 2,
    mediaLayout: 'grid',
  };
}
