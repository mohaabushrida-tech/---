/**
 * المنطق المساعد · البوابة العامة والسمة والبحث
 * أبرز الصادرات: SectionButtonMood، SectionHeaderVariant، SectionVisualProfile، resolveSectionVisualProfile، getAllSectionVisualProfiles
 */
import type { HomeGradientBlendMode, NavSection } from '../../types/itsu';

export type SectionButtonMood = 'theme' | 'growth' | 'sovereign' | 'amber' | 'soft';

export type SectionHeaderVariant =
  | 'editorial_tint'
  | 'showcase_gradient'
  | 'calm_trust'
  | 'compact_workspace';

export interface SectionVisualProfile {
  section: NavSection;
  headerVariant: SectionHeaderVariant;
  kicker: string;
  title: string;
  subtitle: string;
  moodLabel: string;
  gradientCss: string;
  editorialGradientCss: string;
  darkEditorialGradientCss: string;
  badgeGradientCss: string;
  accentBarGradientCss: string;
  softSurfaceBg: string;
  softBorderColor: string;
  darkSoftBorderColor: string;
  surfaceCardClass: string;
  buttonMood: SectionButtonMood;
  buttonGradientClass: string;
  kickerTextClass: string;
}

const DEFAULT_BLEND_MODE: HomeGradientBlendMode = 'tri_brand';

function buildSectionGradient(
  section: NavSection,
  blendMode: HomeGradientBlendMode = DEFAULT_BLEND_MODE
): {
  headerVariant: SectionHeaderVariant;
  bannerGradient: string;
  editorialGradient: string;
  darkEditorialGradient: string;
  badgeGradient: string;
  accentBar: string;
  softSurface: string;
  softBorder: string;
  darkSoftBorder: string;
  surfaceCardClass: string;
} {
  const modeAngle =
    blendMode === 'horizon_mesh' ? '125deg' : blendMode === 'navy_sky' ? '140deg' : '132deg';

  switch (section) {
    case 'news':
      return {
        headerVariant: 'editorial_tint',
        bannerGradient: `linear-gradient(${modeAngle}, #0F172A 0%, #0C4A6E 50%, #0E7490 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #DCEFFD 0%, #F1F8FF 52%, #E1FAEF 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0B223C 0%, #0F1E34 52%, #0A2A2D 100%)`,
        badgeGradient: 'linear-gradient(135deg, #0369A1 0%, #0D9488 100%)',
        accentBar: 'linear-gradient(90deg, #0369A1 0%, #0E7490 52%, #059669 100%)',
        softSurface: '#EDF6FF',
        softBorder: '#B8DDF8',
        darkSoftBorder: '#1E466C',
        surfaceCardClass: 'itsu-card-news',
      };
    case 'events':
      return {
        headerVariant: 'showcase_gradient',
        bannerGradient: `linear-gradient(${modeAngle}, #064E3B 0%, #0E7490 48%, #0369A1 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #DFFAEA 0%, #EEFCF7 52%, #E2F2FE 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0A2E25 0%, #0C2538 52%, #0D2640 100%)`,
        badgeGradient: 'linear-gradient(135deg, rgba(16,185,129,0.34) 0%, rgba(14,165,233,0.36) 100%)',
        accentBar: 'linear-gradient(90deg, #10B981 0%, #0E7490 52%, #0284C7 100%)',
        softSurface: '#ECFDF5',
        softBorder: '#A7F3D0',
        darkSoftBorder: '#1B5B4A',
        surfaceCardClass: 'itsu-card-growth',
      };
    case 'initiatives':
      return {
        headerVariant: 'showcase_gradient',
        bannerGradient: `linear-gradient(${modeAngle}, #065F46 0%, #0F766E 46%, #0369A1 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #DCFCE7 0%, #ECFDF5 50%, #E0F2FE 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0A2F26 0%, #0C2B33 50%, #0D2540 100%)`,
        badgeGradient: 'linear-gradient(135deg, rgba(16,185,129,0.36) 0%, rgba(2,132,199,0.36) 100%)',
        accentBar: 'linear-gradient(90deg, #10B981 0%, #0D9488 50%, #0284C7 100%)',
        softSurface: '#ECFDF5',
        softBorder: '#A7F3D0',
        darkSoftBorder: '#1B5B4A',
        surfaceCardClass: 'itsu-card-growth',
      };
    case 'membership':
      return {
        headerVariant: 'showcase_gradient',
        bannerGradient: `linear-gradient(${modeAngle}, #0F172A 0%, #1E3A8A 44%, #0369A1 78%, #047857 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #E6EFFA 0%, #F0F7FF 52%, #E4FAEF 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0F2038 0%, #102542 52%, #0B2A2B 100%)`,
        badgeGradient: 'linear-gradient(135deg, rgba(56,189,248,0.28) 0%, rgba(16,185,129,0.3) 100%)',
        accentBar: 'linear-gradient(90deg, #0F172A 0%, #0284C7 52%, #10B981 100%)',
        softSurface: '#EEF5FC',
        softBorder: '#C7D7E8',
        darkSoftBorder: '#244166',
        surfaceCardClass: 'itsu-card-sovereign',
      };
    case 'support':
      return {
        headerVariant: 'calm_trust',
        bannerGradient: `linear-gradient(${modeAngle}, #1E1B4B 0%, #0F172A 46%, #0E7490 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #EAEBFD 0%, #F3F6FD 52%, #E4F8F6 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #161B3B 0%, #0E1C2F 52%, #0B2933 100%)`,
        badgeGradient: 'linear-gradient(135deg, rgba(125,211,252,0.28) 0%, rgba(45,212,191,0.28) 100%)',
        accentBar: 'linear-gradient(90deg, #4338CA 0%, #0369A1 56%, #059669 100%)',
        softSurface: '#F1F5FB',
        softBorder: '#CBD5E1',
        darkSoftBorder: '#263E63',
        surfaceCardClass: 'itsu-card-sovereign',
      };
    case 'guide':
      return {
        headerVariant: 'editorial_tint',
        bannerGradient: `linear-gradient(${modeAngle}, #0F172A 0%, #0369A1 54%, #059669 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #DDF2FC 0%, #EFF9FF 50%, #DCFCE7 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0C233C 0%, #0E1E34 50%, #0B2B26 100%)`,
        badgeGradient: 'linear-gradient(135deg, #0284C7 0%, #047857 100%)',
        accentBar: 'linear-gradient(90deg, #0284C7 0%, #0D9488 52%, #059669 100%)',
        softSurface: '#EBF7FF',
        softBorder: '#B9E1FB',
        darkSoftBorder: '#1E466C',
        surfaceCardClass: 'itsu-card-news',
      };
    case 'resources':
      return {
        headerVariant: 'editorial_tint',
        bannerGradient: `linear-gradient(${modeAngle}, #0F172A 0%, #0E7490 48%, #047857 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #E0F2FE 0%, #F0F9FF 50%, #ECFDF5 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0B253A 0%, #0E1F34 50%, #092B24 100%)`,
        badgeGradient: 'linear-gradient(135deg, #0369A1 0%, #059669 100%)',
        accentBar: 'linear-gradient(90deg, #0369A1 0%, #0D9488 52%, #059669 100%)',
        softSurface: '#EDF7FE',
        softBorder: '#BAE6FD',
        darkSoftBorder: '#1E466C',
        surfaceCardClass: 'itsu-card-news',
      };
    case 'calendar':
      return {
        headerVariant: 'editorial_tint',
        bannerGradient: `linear-gradient(${modeAngle}, #0F172A 0%, #0284C7 52%, #0F766E 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #E0F2FE 0%, #F0F9FF 50%, #F0FDFA 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0B253A 0%, #0E1F34 50%, #0A2B2A 100%)`,
        badgeGradient: 'linear-gradient(135deg, #0284C7 0%, #0F766E 100%)',
        accentBar: 'linear-gradient(90deg, #0284C7 0%, #0D9488 55%, #059669 100%)',
        softSurface: '#EDF7FE',
        softBorder: '#BAE6FD',
        darkSoftBorder: '#1E466C',
        surfaceCardClass: 'itsu-card-news',
      };
    case 'showcase':
      return {
        headerVariant: 'showcase_gradient',
        bannerGradient: `linear-gradient(${modeAngle}, #0F172A 0%, #0C4A6E 48%, #047857 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #E6EFFA 0%, #F0F9FF 50%, #ECFDF5 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0F2038 0%, #0E1F34 50%, #092B24 100%)`,
        badgeGradient: 'linear-gradient(135deg, #0F172A 0%, #047857 100%)',
        accentBar: 'linear-gradient(90deg, #0F172A 0%, #0284C7 52%, #059669 100%)',
        softSurface: '#EEF5FC',
        softBorder: '#C7D7E8',
        darkSoftBorder: '#244166',
        surfaceCardClass: 'itsu-card-sovereign',
      };
    case 'faculty':
      return {
        headerVariant: 'editorial_tint',
        bannerGradient: `linear-gradient(${modeAngle}, #0F172A 0%, #0369A1 50%, #047857 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #E0F2FE 0%, #F0F9FF 52%, #ECFDF5 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0C233C 0%, #0E1F34 52%, #092B24 100%)`,
        badgeGradient: 'linear-gradient(135deg, #0F172A 0%, #0369A1 58%, #047857 100%)',
        accentBar: 'linear-gradient(90deg, #0F172A 0%, #0284C7 52%, #059669 100%)',
        softSurface: '#EEF6FC',
        softBorder: '#BAE6FD',
        darkSoftBorder: '#1E466C',
        surfaceCardClass: 'itsu-card-sovereign',
      };
    case 'tasks':
      return {
        headerVariant: 'compact_workspace',
        bannerGradient: `linear-gradient(${modeAngle}, #0F172A 0%, #1E293B 55%, #047857 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #E6F6F0 0%, #F4F9FD 55%, #E7F2FD 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0B2B25 0%, #0E1F34 55%, #0C243D 100%)`,
        badgeGradient: 'linear-gradient(135deg, #047857 0%, #0369A1 100%)',
        accentBar: 'linear-gradient(90deg, #047857 0%, #0E7490 54%, #0369A1 100%)',
        softSurface: '#F0F9F6',
        softBorder: '#BCEBD9',
        darkSoftBorder: '#1B5B4A',
        surfaceCardClass: 'itsu-card-growth',
      };
    case 'media_admin':
      return {
        headerVariant: 'compact_workspace',
        bannerGradient: `linear-gradient(${modeAngle}, #0C4A6E 0%, #0369A1 50%, #047857 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #E1F1FE 0%, #F4FAFF 54%, #E3F9F1 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0B233C 0%, #0E1E34 54%, #0A2B29 100%)`,
        badgeGradient: 'linear-gradient(135deg, #0284C7 0%, #059669 100%)',
        accentBar: 'linear-gradient(90deg, #0284C7 0%, #0EA5E9 50%, #10B981 100%)',
        softSurface: '#EDF7FF',
        softBorder: '#BAE6FD',
        darkSoftBorder: '#1E466C',
        surfaceCardClass: 'itsu-card-news',
      };
    case 'media_studio':
      return {
        headerVariant: 'compact_workspace',
        bannerGradient: `linear-gradient(${modeAngle}, #0F172A 0%, #0369A1 46%, #0D9488 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #DFF7F4 0%, #F1FBFA 50%, #E1F2FE 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0A2B2B 0%, #0E1F33 50%, #0C253E 100%)`,
        badgeGradient: 'linear-gradient(135deg, #0D9488 0%, #0369A1 100%)',
        accentBar: 'linear-gradient(90deg, #0F172A 0%, #0284C7 48%, #0D9488 100%)',
        softSurface: '#ECFCFA',
        softBorder: '#99F6E4',
        darkSoftBorder: '#1A595A',
        surfaceCardClass: 'itsu-card-news',
      };
    case 'official_templates':
      return {
        headerVariant: 'compact_workspace',
        bannerGradient: `linear-gradient(${modeAngle}, #090D16 0%, #0F172A 58%, #0369A1 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #E7EEF8 0%, #F5F8FC 54%, #E3F2FD 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0E1C32 0%, #102038 54%, #0C2440 100%)`,
        badgeGradient: 'linear-gradient(135deg, #0F172A 0%, #0369A1 100%)',
        accentBar: 'linear-gradient(90deg, #0F172A 0%, #1E3A8A 54%, #0284C7 100%)',
        softSurface: '#EEF4FA',
        softBorder: '#C7D7E8',
        darkSoftBorder: '#244166',
        surfaceCardClass: 'itsu-card-sovereign',
      };
    case 'committee_hub':
      return {
        headerVariant: 'compact_workspace',
        bannerGradient: `linear-gradient(${modeAngle}, #064E3B 0%, #0369A1 54%, #0F172A 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #DCFCE7 0%, #F0F9FF 54%, #E6F4FE 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #092B24 0%, #0D2036 54%, #0C1E33 100%)`,
        badgeGradient: 'linear-gradient(135deg, #059669 0%, #0284C7 100%)',
        accentBar: 'linear-gradient(90deg, #059669 0%, #0284C7 55%, #0F172A 100%)',
        softSurface: '#ECFDF5',
        softBorder: '#A7F3D0',
        darkSoftBorder: '#1B5B4A',
        surfaceCardClass: 'itsu-card-growth',
      };
    case 'studio_tech':
      return {
        headerVariant: 'compact_workspace',
        bannerGradient: `linear-gradient(${modeAngle}, #0F172A 0%, #0C4A6E 55%, #0284C7 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #E0F2FE 0%, #F1F5F9 55%, #DBEAFE 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0B2036 0%, #0F172A 55%, #0A2742 100%)`,
        badgeGradient: 'linear-gradient(135deg, #0284C7 0%, #0F172A 100%)',
        accentBar: 'linear-gradient(90deg, #0F172A 0%, #0284C7 58%, #38BDF8 100%)',
        softSurface: '#F0F9FF',
        softBorder: '#BAE6FD',
        darkSoftBorder: '#1E466C',
        surfaceCardClass: 'itsu-card-news',
      };
    case 'studio_academic':
      return {
        headerVariant: 'compact_workspace',
        bannerGradient: `linear-gradient(${modeAngle}, #064E3B 0%, #047857 52%, #0F766E 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #ECFDF5 0%, #F0FDF4 52%, #E6F7F2 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #082921 0%, #0B2E26 52%, #0A2A2D 100%)`,
        badgeGradient: 'linear-gradient(135deg, #047857 0%, #0F766E 100%)',
        accentBar: 'linear-gradient(90deg, #064E3B 0%, #047857 55%, #10B981 100%)',
        softSurface: '#ECFDF5',
        softBorder: '#A7F3D0',
        darkSoftBorder: '#165948',
        surfaceCardClass: 'itsu-card-growth',
      };
    case 'studio_activities':
      return {
        headerVariant: 'compact_workspace',
        bannerGradient: `linear-gradient(${modeAngle}, #1E293B 0%, #92400E 55%, #B45309 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #FFFBEB 0%, #FEF3C7 52%, #F8FAFC 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #1E1B16 0%, #2C200B 52%, #111E33 100%)`,
        badgeGradient: 'linear-gradient(135deg, #B45309 0%, #D97706 100%)',
        accentBar: 'linear-gradient(90deg, #1E293B 0%, #B45309 55%, #F59E0B 100%)',
        softSurface: '#FFFBEB',
        softBorder: '#FDE68A',
        darkSoftBorder: '#6B4811',
        surfaceCardClass: 'itsu-surface-card',
      };
    case 'studio_pr':
      return {
        headerVariant: 'compact_workspace',
        bannerGradient: `linear-gradient(${modeAngle}, #0F172A 0%, #115E59 52%, #0F766E 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #F0FDFA 0%, #E6FFFA 52%, #F1F5F9 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #082A2A 0%, #0C2533 52%, #0E1C2F 100%)`,
        badgeGradient: 'linear-gradient(135deg, #0F766E 0%, #0E7490 100%)',
        accentBar: 'linear-gradient(90deg, #0F172A 0%, #0F766E 55%, #14B8A6 100%)',
        softSurface: '#F0FDFA',
        softBorder: '#99F6E4',
        darkSoftBorder: '#145552',
        surfaceCardClass: 'itsu-card-sovereign',
      };
    case 'studio_presidency':
      return {
        headerVariant: 'compact_workspace',
        bannerGradient: `linear-gradient(${modeAngle}, #090D16 0%, #0F172A 58%, #78350F 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #F1F5F9 0%, #FEF9EE 55%, #E2E8F0 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0E1A2E 0%, #1E1C16 55%, #0F172A 100%)`,
        badgeGradient: 'linear-gradient(135deg, #0F172A 0%, #92400E 100%)',
        accentBar: 'linear-gradient(90deg, #090D16 0%, #0F172A 55%, #B45309 100%)',
        softSurface: '#F1F5F9',
        softBorder: '#CBD5E1',
        darkSoftBorder: '#2B3F5E',
        surfaceCardClass: 'itsu-card-sovereign',
      };
    case 'committees_admin':
      return {
        headerVariant: 'compact_workspace',
        bannerGradient: `linear-gradient(${modeAngle}, #0F172A 0%, #0369A1 54%, #047857 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #E3F2FD 0%, #F4F9FE 52%, #E2FAEE 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0C2138 0%, #0E1E34 52%, #0A2B26 100%)`,
        badgeGradient: 'linear-gradient(135deg, #0369A1 0%, #047857 100%)',
        accentBar: 'linear-gradient(90deg, #0F172A 0%, #0284C7 52%, #059669 100%)',
        softSurface: '#EDF6FE',
        softBorder: '#BAE6FD',
        darkSoftBorder: '#1E466C',
        surfaceCardClass: 'itsu-card-sovereign',
      };
    case 'dashboard':
      return {
        headerVariant: 'compact_workspace',
        bannerGradient: `linear-gradient(${modeAngle}, #0F172A 0%, #0369A1 54%, #059669 100%)`,
        editorialGradient: `linear-gradient(${modeAngle}, #E5EFFB 0%, #F4F8FD 52%, #E3FAEE 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0E1F38 0%, #0E1D31 52%, #0B2C28 100%)`,
        badgeGradient: 'linear-gradient(135deg, #0F172A 0%, #0369A1 55%, #047857 100%)',
        accentBar: 'linear-gradient(90deg, #0F172A 0%, #0284C7 55%, #059669 100%)',
        softSurface: '#EEF5FC',
        softBorder: '#C7D7E8',
        darkSoftBorder: '#244166',
        surfaceCardClass: 'itsu-card-sovereign',
      };
    case 'overview':
    default:
      return {
        headerVariant: 'showcase_gradient',
        bannerGradient: `var(--itsu-hero-gradient, linear-gradient(${modeAngle}, #0F172A 0%, #0369A1 54%, #059669 100%))`,
        editorialGradient: `linear-gradient(${modeAngle}, #E2F1FD 0%, #F2F9FF 50%, #E2FAEF 100%)`,
        darkEditorialGradient: `linear-gradient(${modeAngle}, #0B233C 0%, #0E1D31 50%, #0A2B28 100%)`,
        badgeGradient: 'linear-gradient(135deg, rgba(2,132,199,0.3) 0%, rgba(5,150,105,0.28) 100%)',
        accentBar: 'var(--itsu-bar-gradient, linear-gradient(90deg, #0F172A 0%, #0284C7 55%, #059669 100%))',
        softSurface: '#EFF7FD',
        softBorder: '#BAE6FD',
        darkSoftBorder: '#1E466C',
        surfaceCardClass: 'itsu-surface-card',
      };
  }
}

const SECTION_COPY: Record<
  NavSection,
  {
    kicker: string;
    title: string;
    subtitle: string;
    moodLabel: string;
    buttonMood: SectionButtonMood;
    buttonGradientClass: string;
    kickerTextClass: string;
  }
> = {
  overview: {
    kicker: 'البوابة الرئيسية · ITSU',
    title: 'اتحاد طلبة كلية تقنية المعلومات',
    subtitle: 'نقطة الوصول المركزية للخدمات والأنشطة الطلابية والأخبار الرسمية.',
    moodLabel: 'الهوية الكاملة للاتحاد',
    buttonMood: 'theme',
    buttonGradientClass: 'itsu-btn-theme-gradient',
    kickerTextClass: 'text-[#7DD3FC]',
  },
  news: {
    kicker: 'المركز الإعلامي والتوثيق · ITSU',
    title: 'أخبار الكلية والبيانات الرسمية',
    subtitle: 'تغطية فورية لبيانات رئاسة الاتحاد، القرارات الطلابية، وتقارير الإنجاز الموثقة.',
    moodLabel: 'طابع النشرة السماوية',
    buttonMood: 'theme',
    buttonGradientClass: 'itsu-btn-theme-gradient',
    kickerTextClass: 'text-[#0369A1] dark:text-[#38BDF8]',
  },
  events: {
    kicker: 'الحراك الطلابي والتدريب · ITSU',
    title: 'جدول الورش والفعاليات والمحافل',
    subtitle: 'استعرض الورش التقنية والمسابقات، واحجز مقعدك أو وثّق حضورك الرسمي.',
    moodLabel: 'طابع النمو والحراك',
    buttonMood: 'growth',
    buttonGradientClass: 'itsu-btn-growth-gradient',
    kickerTextClass: 'text-[#6EE7B7]',
  },
  initiatives: {
    kicker: 'المبادرات والتمكين العملي · ITSU',
    title: 'المبادرات والدورات التخصصية',
    subtitle: 'شارك في الدورات العملية والمبادرات التطوعية مباشرة برقم قيدك الجامعي.',
    moodLabel: 'طابع المبادرة والإنجاز',
    buttonMood: 'growth',
    buttonGradientClass: 'itsu-btn-growth-gradient',
    kickerTextClass: 'text-[#6EE7B7]',
  },
  membership: {
    kicker: 'الانتساب والهوية الرقمية · ITSU',
    title: 'بوابة العضوية والبطاقة الرسمية',
    subtitle: 'استخرج بطاقتك الرقمية المعتمدة برمز QR، أو تابع حالة انتسابك وتكليفك باللجان.',
    moodLabel: 'طابع الاعتماد الرسمي',
    buttonMood: 'sovereign',
    buttonGradientClass: 'itsu-btn-sovereign-gradient',
    kickerTextClass: 'text-[#7DD3FC]',
  },
  support: {
    kicker: 'الخصوصية وصوت الطالب · ITSU',
    title: 'بوابة الشكاوى والدعم السرية',
    subtitle: 'قنوات مستقلة ومعزولة لشؤون الطلاب والطالبات برقم متابعة ورمز تحقق سري.',
    moodLabel: 'طابع الثقة والسرية',
    buttonMood: 'sovereign',
    buttonGradientClass: 'itsu-btn-sovereign-gradient',
    kickerTextClass: 'text-[#7DD3FC]',
  },
  guide: {
    kicker: 'مرجع الطالب التقني · ITSU',
    title: 'دليل طالب تقنية المعلومات والاتحاد',
    subtitle: 'خدمات الاتحاد، دليل الأقسام الأربعة بالكلية، مسار التطوع، والتحقق السريع من البطاقة.',
    moodLabel: 'طابع الدليل المعرفي',
    buttonMood: 'theme',
    buttonGradientClass: 'itsu-btn-theme-gradient',
    kickerTextClass: 'text-[#0369A1] dark:text-[#38BDF8]',
  },
  resources: {
    kicker: 'المكتبة الأكاديمية المفتوحة · ITSU',
    title: 'مكتبة المصادر والمقررات',
    subtitle: 'ملخصات، شروحات، ومراجع دراسية منتقاة من اللجنة الأكاديمية لجميع طلبة الكلية.',
    moodLabel: 'طابع المكتبة المعرفية',
    buttonMood: 'growth',
    buttonGradientClass: 'itsu-btn-growth-gradient',
    kickerTextClass: 'text-[#0369A1] dark:text-[#38BDF8]',
  },
  calendar: {
    kicker: 'الجدول الموحّد للاتحاد · ITSU',
    title: 'التقويم الموحّد للفصل الدراسي',
    subtitle: 'استعرض مواعيد الفعاليات والدورات والمبادرات ومواعيد تسليم المهام في شاشة واحدة لتفادي التعارض.',
    moodLabel: 'طابع التنظيم الزمني',
    buttonMood: 'theme',
    buttonGradientClass: 'itsu-btn-theme-gradient',
    kickerTextClass: 'text-[#0369A1] dark:text-[#38BDF8]',
  },
  showcase: {
    kicker: 'الشفافية والتوثيق الفصلي · ITSU',
    title: 'حصاد الفصل الدراسي وإنجازات الاتحاد',
    subtitle: 'ملخص رسمي موثّق للفعاليات، المبادرات، المشاريع التقنية، والمصادر العلمية المنشورة لطلبة الكلية.',
    moodLabel: 'طابع التقرير الرسمي',
    buttonMood: 'sovereign',
    buttonGradientClass: 'itsu-btn-sovereign-gradient',
    kickerTextClass: 'text-[#BAE6FD]',
  },
  faculty: {
    kicker: 'التنسيق الأكاديمي والتواصل الرسمي · ITSU',
    title: 'بوابة هيئة التدريس والاستفسارات العامة',
    subtitle: 'مدخل رسمي مستقل لأساتذة الكلية لطلب الإعلانات الأكاديمية وتنسيق القاعات ومراجعة المصادر، بالإضافة إلى الاستفسارات العامة برقم مرجعي.',
    moodLabel: 'طابع التنسيق الأكاديمي',
    buttonMood: 'theme',
    buttonGradientClass: 'itsu-btn-theme-gradient',
    kickerTextClass: 'text-[#0369A1] dark:text-[#38BDF8]',
  },
  tasks: {
    kicker: 'التنسيق والمتابعة التنفيذية · ITSU',
    title: 'مهام المجلس والتكليفات اليومية',
    subtitle: 'تنظيم خطط اللجان وتكليفات الأعضاء وربط التنفيذ بمؤشرات الإنجاز الفعلية.',
    moodLabel: 'طابع القيادة والتنفيذ',
    buttonMood: 'growth',
    buttonGradientClass: 'itsu-btn-growth-gradient',
    kickerTextClass: 'text-[#047857] dark:text-[#34D399]',
  },
  media_admin: {
    kicker: 'إدارة التغطيات البصرية · ITSU',
    title: 'معرض صور وتوثيق فريق الإعلام',
    subtitle: 'نشر صور الفعاليات والأنشطة واعتماد التغطيات المميزة للظهور في الواجهة الرئيسية.',
    moodLabel: 'طابع التغطية البصرية',
    buttonMood: 'theme',
    buttonGradientClass: 'itsu-btn-theme-gradient',
    kickerTextClass: 'text-[#0369A1] dark:text-[#38BDF8]',
  },
  media_studio: {
    kicker: 'الهوية البصرية والشهادات · ITSU',
    title: 'استوديو العلامات والشهادات واللافتات',
    subtitle: 'إصدار شهادات الشكر، اللافتات المطبوعة، منشورات المنصات، والملابس الموحدة للاتحاد.',
    moodLabel: 'طابع التصميم والاستوديو',
    buttonMood: 'theme',
    buttonGradientClass: 'itsu-btn-theme-gradient',
    kickerTextClass: 'text-[#0F766E] dark:text-[#2DD4BF]',
  },
  official_templates: {
    kicker: 'المراسلات والقرارات المعتمدة · ITSU',
    title: 'القوالب الإدارية والأرشيف الرسمي',
    subtitle: 'إصدار المراسلات بالترويسة الرسمية، القرارات، المحاضر، ونماذج اللجان المعتمدة.',
    moodLabel: 'طابع البروتوكول المؤسسي',
    buttonMood: 'sovereign',
    buttonGradientClass: 'itsu-btn-sovereign-gradient',
    kickerTextClass: 'text-[#0369A1] dark:text-[#38BDF8]',
  },
  committee_hub: {
    kicker: 'مساحة العمل الجماعي · ITSU',
    title: 'فريق لجنتي والتنسيق الداخلي',
    subtitle: 'توجيهات اللجنة، المهام النشطة، الأنشطة القادمة، وترتيب مساهمات أعضاء لجنتك في مكان واحد.',
    moodLabel: 'طابع التعاون والانتماء',
    buttonMood: 'growth',
    buttonGradientClass: 'itsu-btn-growth-gradient',
    kickerTextClass: 'text-[#047857] dark:text-[#34D399]',
  },
  studio_tech: {
    kicker: 'الهندسة والتطوير والابتكار · ITSU',
    title: 'الاستوديو التقني',
    subtitle: 'حاضنة المشاريع، الإصدارات، المعامل، حلول الأتمتة، الهاكاثونات، ومولّد QR المخصّص.',
    moodLabel: 'طابع هندسي تقني',
    buttonMood: 'theme',
    buttonGradientClass: 'itsu-btn-theme-gradient',
    kickerTextClass: 'text-[#BAE6FD]',
  },
  studio_academic: {
    kicker: 'المعرفة والإرشاد الدراسي · ITSU',
    title: 'الاستوديو العلمي والأكاديمي',
    subtitle: 'بنك المقررات، اعتماد الملخصات، الامتحانات السابقة، المسارات الدراسية، وجلسات المراجعة.',
    moodLabel: 'طابع المكتبة الهادئة',
    buttonMood: 'growth',
    buttonGradientClass: 'itsu-btn-growth-gradient',
    kickerTextClass: 'text-[#A7F3D0]',
  },
  studio_activities: {
    kicker: 'العمليات الميدانية والتنظيم · ITSU',
    title: 'استوديو الأنشطة والفعاليات',
    subtitle: 'التجهيز المشترك، الميزانية، حجز القاعات، الجداول الزمنية، بطاقات المنظمين، وتقارير الإنجاز.',
    moodLabel: 'طابع العمليات الميدانية',
    buttonMood: 'amber',
    buttonGradientClass: 'itsu-btn-sovereign-gradient',
    kickerTextClass: 'text-[#FDE68A]',
  },
  studio_pr: {
    kicker: 'الشراكات والمراسلات المعزولة · ITSU',
    title: 'استوديو العلاقات العامة',
    subtitle: 'إدارة الشركاء والرعاة، الالتزامات، خطابات الدعوة، المتحدثين، والاتفاقيات الرسمية السرية.',
    moodLabel: 'طابع العلاقات المؤسسية',
    buttonMood: 'sovereign',
    buttonGradientClass: 'itsu-btn-sovereign-gradient',
    kickerTextClass: 'text-[#99F6E4]',
  },
  studio_presidency: {
    kicker: 'الحوكمة والقرارات القيادية · ITSU',
    title: 'استوديو الرئاسة والمجلس التنفيذي',
    subtitle: 'محاضر الاجتماعات والقرارات، مقارنة أداء اللجان، الأهداف الفصلية، والتسليم والاستلام.',
    moodLabel: 'طابع القيادة والحوكمة',
    buttonMood: 'sovereign',
    buttonGradientClass: 'itsu-btn-sovereign-gradient',
    kickerTextClass: 'text-[#FDE68A]',
  },
  committees_admin: {
    kicker: 'الهيكلة وفرق العمل · ITSU',
    title: 'إدارة اللجان والتشكيلات',
    subtitle: 'تشكيل اللجان الدائمة والمؤقتة، تعيين الرؤساء والنواب، ومتابعة أعضاء ومهام كل لجنة.',
    moodLabel: 'طابع التنظيم الإداري',
    buttonMood: 'sovereign',
    buttonGradientClass: 'itsu-btn-sovereign-gradient',
    kickerTextClass: 'text-[#0369A1] dark:text-[#38BDF8]',
  },
  dashboard: {
    kicker: 'أدوات الإدارة المباشرة · ITSU',
    title: 'أدوات المتابعة والإدارة',
    subtitle: 'التقارير، العضويات، البث، الطباعة، تخصيص الواجهة، والصلاحيات والأمان.',
    moodLabel: 'طابع القيادة الشاملة',
    buttonMood: 'sovereign',
    buttonGradientClass: 'itsu-btn-sovereign-gradient',
    kickerTextClass: 'text-[#0369A1] dark:text-[#38BDF8]',
  },
};

export function resolveSectionVisualProfile(
  section: NavSection,
  blendMode: HomeGradientBlendMode = DEFAULT_BLEND_MODE
): SectionVisualProfile {
  const copy = SECTION_COPY[section] ?? SECTION_COPY.overview;
  const grad = buildSectionGradient(section, blendMode);
  return {
    section,
    headerVariant: grad.headerVariant,
    kicker: copy.kicker,
    title: copy.title,
    subtitle: copy.subtitle,
    moodLabel: copy.moodLabel,
    gradientCss: grad.bannerGradient,
    editorialGradientCss: grad.editorialGradient,
    darkEditorialGradientCss: grad.darkEditorialGradient,
    badgeGradientCss: grad.badgeGradient,
    accentBarGradientCss: grad.accentBar,
    softSurfaceBg: grad.softSurface,
    softBorderColor: grad.softBorder,
    darkSoftBorderColor: grad.darkSoftBorder,
    surfaceCardClass: grad.surfaceCardClass,
    buttonMood: copy.buttonMood,
    buttonGradientClass: copy.buttonGradientClass,
    kickerTextClass: copy.kickerTextClass,
  };
}

export function getAllSectionVisualProfiles(
  blendMode: HomeGradientBlendMode = DEFAULT_BLEND_MODE
): SectionVisualProfile[] {
  return (Object.keys(SECTION_COPY) as NavSection[]).map((sec) =>
    resolveSectionVisualProfile(sec, blendMode)
  );
}
