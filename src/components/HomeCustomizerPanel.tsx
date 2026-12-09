import {
  CheckCircle2,
  LayoutGrid,
  Paintbrush,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Type,
  Undo2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { updateHomeCustomizationSettings } from '../services/itsuService';
import type {
  BrandIdentityConfig,
  HomeCardRadiusStyle,
  HomeChromeStyle,
  HomeCtaTarget,
  HomeCustomizationConfig,
  HomeDisplaySystem,
  HomeGradientBlendMode,
  HomeHeroLayout,
  HomeHeroSurfaceStyle,
  HomeMediaLayout,
  HomeSectionHeadingOverride,
  HomeSectionKey,
  HomeServiceCardConfig,
  HomeThemePresetId,
  MediaPhoto,
  UnionSettings,
} from '../types/itsu';
import { OFFICIAL_PORTAL_DISPLAY } from '../utils/cardVerification';
import {
  DEFAULT_HERO_COPY,
  DEFAULT_HOME_SECTION_ORDER,
  HOME_THEME_PRESETS,
  getContrastRatio,
  moveHomeSectionOrder,
  resolveAccessibleThemeTokens,
  resolveHomeCustomization,
} from '../utils/homeConfig';
import { formatFirestoreUiError } from '../utils/errorMessages';
import { compressImageFileToDataUrl } from '../utils/imageCompression';
import { useConfirm } from './ConfirmDialog';
import {
  SAFE_DEFAULT_BRAND,
  buildHomeCustomizerSnapshot,
  getDefaultCustomizerHeroCopy,
  type CustomizerEditorTab,
} from './customizer/customizerTypes';
import { ThemeGradientTab } from './customizer/ThemeGradientTab';
import { HeroBannerTab } from './customizer/HeroBannerTab';
import { SectionsDensityTab } from './customizer/SectionsDensityTab';
import { ServicesFooterTab } from './customizer/ServicesFooterTab';
import { HomeLivePreview } from './customizer/HomeLivePreview';

interface HomeCustomizerPanelProps {
  unionSettings: UnionSettings;
  mediaPhotos?: MediaPhoto[];
  userUid: string | null;
  onFeedback: (msg: string) => void;
}

export function HomeCustomizerPanel({
  unionSettings,
  mediaPhotos = [],
  userUid,
  onFeedback,
}: HomeCustomizerPanelProps) {
  const confirm = useConfirm();

  const savedHome = useMemo(
    () =>
      resolveHomeCustomization(unionSettings, {
        isApprovedMember: false,
        isSignedIn: false,
      }),
    [unionSettings]
  );

  const savedBrand: BrandIdentityConfig = useMemo(
    () => ({
      ...SAFE_DEFAULT_BRAND,
      ...(unionSettings.brandIdentity ?? {}),
      officialDomain: unionSettings.brandIdentity?.officialDomain?.trim() || OFFICIAL_PORTAL_DISPLAY,
    }),
    [unionSettings.brandIdentity]
  );

  const [editorTab, setEditorTab] = useState<CustomizerEditorTab>('theme');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [expandedHeadingKey, setExpandedHeadingKey] = useState<HomeSectionKey | null>(null);

  const [themePresetId, setThemePresetId] = useState<HomeThemePresetId>(savedHome.themePresetId);
  const [gradientBlendMode, setGradientBlendMode] = useState<HomeGradientBlendMode>(
    savedHome.gradientBlendMode
  );
  const [displaySystem, setDisplaySystem] = useState<HomeDisplaySystem>(
    savedHome.displaySystem
  );
  const [neutralColorHex, setNeutralColorHex] = useState(savedBrand.neutralColorHex);
  const [primaryColorHex, setPrimaryColorHex] = useState(savedBrand.primaryColorHex);
  const [secondaryColorHex, setSecondaryColorHex] = useState(savedBrand.secondaryColorHex);
  const [chromeStyle, setChromeStyle] = useState<HomeChromeStyle>(savedHome.chromeStyle);
  const [cardRadius, setCardRadius] = useState<HomeCardRadiusStyle>(savedHome.cardRadius);

  const [heroLayout, setHeroLayout] = useState<HomeHeroLayout>(savedHome.heroLayout);
  const [heroSurfaceStyle, setHeroSurfaceStyle] = useState<HomeHeroSurfaceStyle>(
    savedHome.heroSurfaceStyle
  );
  const [showHeroStatsBar, setShowHeroStatsBar] = useState(savedHome.showHeroStatsBar);
  const [heroBadge, setHeroBadge] = useState(savedHome.heroBadge);
  const [heroTitle, setHeroTitle] = useState(savedHome.heroTitle);
  const [heroSubtitle, setHeroSubtitle] = useState(savedHome.heroSubtitle);
  const [heroPrimaryCtaLabel, setHeroPrimaryCtaLabel] = useState(savedHome.heroPrimaryCtaLabel);
  const [heroPrimaryCtaTarget, setHeroPrimaryCtaTarget] = useState<HomeCtaTarget>(
    savedHome.heroPrimaryCtaTarget
  );
  const [heroSecondaryCtaLabel, setHeroSecondaryCtaLabel] = useState(
    savedHome.heroSecondaryCtaLabel
  );
  const [heroSecondaryCtaTarget, setHeroSecondaryCtaTarget] = useState<HomeCtaTarget | 'auth'>(
    savedHome.heroSecondaryCtaTarget
  );
  const [heroImageUrl, setHeroImageUrl] = useState(savedHome.heroImageUrl);
  const [heroImageCaption, setHeroImageCaption] = useState(savedHome.heroImageCaption);

  const [spotlightEnabled, setSpotlightEnabled] = useState(savedHome.spotlightBanner.enabled);
  const [spotlightText, setSpotlightText] = useState(savedHome.spotlightBanner.text);
  const [spotlightLinkLabel, setSpotlightLinkLabel] = useState(
    savedHome.spotlightBanner.linkLabel || 'التفاصيل والتسجيل'
  );
  const [spotlightTarget, setSpotlightTarget] = useState<HomeCtaTarget>(
    savedHome.spotlightBanner.target || 'initiatives'
  );

  const [hideEmptyPublicSections, setHideEmptyPublicSections] = useState(
    savedHome.hideEmptyPublicSections
  );
  const [visibleSections, setVisibleSections] = useState<Record<HomeSectionKey, boolean>>(
    savedHome.visibleSections
  );
  const [sectionOrder, setSectionOrder] = useState<HomeSectionKey[]>(savedHome.sectionOrder);
  const [sectionHeadings, setSectionHeadings] = useState<
    Partial<Record<HomeSectionKey, HomeSectionHeadingOverride>>
  >(unionSettings.homeConfig?.sectionHeadings ?? {});
  const [mediaLayout, setMediaLayout] = useState<HomeMediaLayout>(savedHome.mediaLayout);
  const [newsLimit, setNewsLimit] = useState(savedHome.newsLimit);
  const [eventsLimit, setEventsLimit] = useState(savedHome.eventsLimit);
  const [committeesLimit, setCommitteesLimit] = useState(savedHome.committeesLimit);
  const [mediaLimit, setMediaLimit] = useState(savedHome.mediaLimit);
  const [showCommitteeSupervisor, setShowCommitteeSupervisor] = useState(
    savedHome.showCommitteeSupervisor
  );

  const [servicesGridColumns, setServicesGridColumns] = useState<2 | 4>(
    savedHome.servicesGridColumns
  );
  const [serviceCards, setServiceCards] = useState<HomeServiceCardConfig[]>(savedHome.serviceCards);
  const [footerSummary, setFooterSummary] = useState(savedHome.footerSummary);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const applySavedToDraft = () => {
    setNeutralColorHex(savedBrand.neutralColorHex);
    setPrimaryColorHex(savedBrand.primaryColorHex);
    setSecondaryColorHex(savedBrand.secondaryColorHex);
    setThemePresetId(savedHome.themePresetId);
    setGradientBlendMode(savedHome.gradientBlendMode);
    setDisplaySystem(savedHome.displaySystem);
    setChromeStyle(savedHome.chromeStyle);
    setCardRadius(savedHome.cardRadius);
    setHeroLayout(savedHome.heroLayout);
    setHeroSurfaceStyle(savedHome.heroSurfaceStyle);
    setShowHeroStatsBar(savedHome.showHeroStatsBar);
    setHeroBadge(savedHome.heroBadge);
    setHeroTitle(savedHome.heroTitle);
    setHeroSubtitle(savedHome.heroSubtitle);
    setHeroPrimaryCtaLabel(savedHome.heroPrimaryCtaLabel);
    setHeroPrimaryCtaTarget(savedHome.heroPrimaryCtaTarget);
    setHeroSecondaryCtaLabel(savedHome.heroSecondaryCtaLabel);
    setHeroSecondaryCtaTarget(savedHome.heroSecondaryCtaTarget);
    setHeroImageUrl(savedHome.heroImageUrl);
    setHeroImageCaption(savedHome.heroImageCaption);
    setSpotlightEnabled(savedHome.spotlightBanner.enabled);
    setSpotlightText(savedHome.spotlightBanner.text);
    setSpotlightLinkLabel(savedHome.spotlightBanner.linkLabel || 'التفاصيل والتسجيل');
    setSpotlightTarget(savedHome.spotlightBanner.target || 'initiatives');
    setHideEmptyPublicSections(savedHome.hideEmptyPublicSections);
    setVisibleSections(savedHome.visibleSections);
    setSectionOrder(savedHome.sectionOrder);
    setSectionHeadings(unionSettings.homeConfig?.sectionHeadings ?? {});
    setMediaLayout(savedHome.mediaLayout);
    setNewsLimit(savedHome.newsLimit);
    setEventsLimit(savedHome.eventsLimit);
    setCommitteesLimit(savedHome.committeesLimit);
    setMediaLimit(savedHome.mediaLimit);
    setShowCommitteeSupervisor(savedHome.showCommitteeSupervisor);
    setServicesGridColumns(savedHome.servicesGridColumns);
    setServiceCards(savedHome.serviceCards);
    setFooterSummary(savedHome.footerSummary);
  };

  useEffect(() => {
    applySavedToDraft();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedHome, savedBrand, unionSettings.homeConfig?.sectionHeadings]);

  const previewTokens = useMemo(
    () =>
      resolveAccessibleThemeTokens(
        {
          neutralColorHex,
          primaryColorHex,
          secondaryColorHex,
        },
        gradientBlendMode
      ),
    [neutralColorHex, primaryColorHex, secondaryColorHex, gradientBlendMode]
  );

  const contrastRatioPrimaryOnBg = useMemo(
    () => getContrastRatio(previewTokens.primaryHex, previewTokens.surfaceHex),
    [previewTokens.primaryHex, previewTokens.surfaceHex]
  );

  const savedSnapshot = useMemo(
    () =>
      buildHomeCustomizerSnapshot({
        neutralColorHex: savedBrand.neutralColorHex,
        primaryColorHex: savedBrand.primaryColorHex,
        secondaryColorHex: savedBrand.secondaryColorHex,
        themePresetId: savedHome.themePresetId,
        gradientBlendMode: savedHome.gradientBlendMode,
        displaySystem: savedHome.displaySystem,
        chromeStyle: savedHome.chromeStyle,
        cardRadius: savedHome.cardRadius,
        heroLayout: savedHome.heroLayout,
        heroSurfaceStyle: savedHome.heroSurfaceStyle,
        showHeroStatsBar: savedHome.showHeroStatsBar,
        heroBadge: savedHome.heroBadge,
        heroTitle: savedHome.heroTitle,
        heroSubtitle: savedHome.heroSubtitle,
        heroPrimaryCtaLabel: savedHome.heroPrimaryCtaLabel,
        heroPrimaryCtaTarget: savedHome.heroPrimaryCtaTarget,
        heroSecondaryCtaLabel: savedHome.heroSecondaryCtaLabel,
        heroSecondaryCtaTarget: savedHome.heroSecondaryCtaTarget,
        heroImageUrl: savedHome.heroImageUrl,
        heroImageCaption: savedHome.heroImageCaption,
        spotlightEnabled: savedHome.spotlightBanner.enabled,
        spotlightText: savedHome.spotlightBanner.text,
        spotlightLinkLabel: savedHome.spotlightBanner.linkLabel || 'التفاصيل والتسجيل',
        spotlightTarget: savedHome.spotlightBanner.target || 'initiatives',
        hideEmptyPublicSections: savedHome.hideEmptyPublicSections,
        visibleSections: savedHome.visibleSections,
        sectionOrder: savedHome.sectionOrder,
        sectionHeadings: unionSettings.homeConfig?.sectionHeadings ?? {},
        mediaLayout: savedHome.mediaLayout,
        newsLimit: savedHome.newsLimit,
        eventsLimit: savedHome.eventsLimit,
        committeesLimit: savedHome.committeesLimit,
        mediaLimit: savedHome.mediaLimit,
        showCommitteeSupervisor: savedHome.showCommitteeSupervisor,
        servicesGridColumns: savedHome.servicesGridColumns,
        serviceCards: savedHome.serviceCards,
        footerSummary: savedHome.footerSummary,
      }),
    [savedBrand, savedHome, unionSettings.homeConfig?.sectionHeadings]
  );

  const draftSnapshot = useMemo(
    () =>
      buildHomeCustomizerSnapshot({
        neutralColorHex,
        primaryColorHex,
        secondaryColorHex,
        themePresetId,
        gradientBlendMode,
        displaySystem,
        chromeStyle,
        cardRadius,
        heroLayout,
        heroSurfaceStyle,
        showHeroStatsBar,
        heroBadge,
        heroTitle,
        heroSubtitle,
        heroPrimaryCtaLabel,
        heroPrimaryCtaTarget,
        heroSecondaryCtaLabel,
        heroSecondaryCtaTarget,
        heroImageUrl,
        heroImageCaption,
        spotlightEnabled: spotlightEnabled && Boolean(spotlightText.trim()),
        spotlightText,
        spotlightLinkLabel,
        spotlightTarget,
        hideEmptyPublicSections,
        visibleSections,
        sectionOrder,
        sectionHeadings,
        mediaLayout,
        newsLimit,
        eventsLimit,
        committeesLimit,
        mediaLimit,
        showCommitteeSupervisor,
        servicesGridColumns,
        serviceCards,
        footerSummary,
      }),
    [
      neutralColorHex,
      primaryColorHex,
      secondaryColorHex,
      themePresetId,
      gradientBlendMode,
      displaySystem,
      chromeStyle,
      cardRadius,
      heroLayout,
      heroSurfaceStyle,
      showHeroStatsBar,
      heroBadge,
      heroTitle,
      heroSubtitle,
      heroPrimaryCtaLabel,
      heroPrimaryCtaTarget,
      heroSecondaryCtaLabel,
      heroSecondaryCtaTarget,
      heroImageUrl,
      heroImageCaption,
      spotlightEnabled,
      spotlightText,
      spotlightLinkLabel,
      spotlightTarget,
      hideEmptyPublicSections,
      visibleSections,
      sectionOrder,
      sectionHeadings,
      mediaLayout,
      newsLimit,
      eventsLimit,
      committeesLimit,
      mediaLimit,
      showCommitteeSupervisor,
      servicesGridColumns,
      serviceCards,
      footerSummary,
    ]
  );

  const hasPendingEdits = draftSnapshot !== savedSnapshot;

  const handleApplyPreset = (presetId: Exclude<HomeThemePresetId, 'custom'>) => {
    const preset = HOME_THEME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setThemePresetId(preset.id);
    setNeutralColorHex(preset.neutralColorHex);
    setPrimaryColorHex(preset.primaryColorHex);
    setSecondaryColorHex(preset.secondaryColorHex);
    setSavedMsg(null);
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setErrorMsg(null);
    setSavedMsg(null);
    try {
      const compressed = await compressImageFileToDataUrl(file, {
        maxWidth: 860,
        maxLength: 240000,
        initialQuality: 0.82,
      });
      setHeroImageUrl(compressed);
    } catch (err) {
      setErrorMsg(formatFirestoreUiError(err, 'تعذر رفع الصورة؛ يرجى المحاولة بصورة أصغر.'));
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleResetDefaults = async () => {
    const confirmed = await confirm({
      title: 'استعادة الإعدادات الافتراضية للواجهة',
      message:
        'سيتم ضبط مسودة التخطيط والألوان (60% / 30% / 10%) على الإعدادات الافتراضية الرسمية لاتحاد طلبة كلية تقنية المعلومات للمعاينة، ولن تُطبّق فعلياً على الموقع حتى تضغط على زر «اعتماد التعديلات».',
      confirmLabel: 'تعبئة الإعدادات الافتراضية',
    });
    if (!confirmed) return;

    const fallbackPreset = HOME_THEME_PRESETS[0];
    const defaults = getDefaultCustomizerHeroCopy(unionSettings);
    setThemePresetId(fallbackPreset.id);
    setGradientBlendMode('tri_brand');
    setDisplaySystem('sovereign_hex');
    setNeutralColorHex(fallbackPreset.neutralColorHex);
    setPrimaryColorHex(fallbackPreset.primaryColorHex);
    setSecondaryColorHex(fallbackPreset.secondaryColorHex);
    setChromeStyle('primary_footer');
    setCardRadius('balanced');
    setHeroLayout('split');
    setHeroSurfaceStyle('primary_band');
    setShowHeroStatsBar(true);
    setHeroBadge(defaults.badge);
    setHeroTitle(defaults.title);
    setHeroSubtitle(defaults.subtitle);
    setHeroPrimaryCtaLabel(defaults.primaryCtaLabel);
    setHeroPrimaryCtaTarget('membership');
    setHeroSecondaryCtaLabel(defaults.secondaryCtaLabel);
    setHeroSecondaryCtaTarget('auth');
    setHeroImageUrl('');
    setHeroImageCaption(defaults.heroImageCaption);
    setSpotlightEnabled(false);
    setSpotlightText('');
    setSpotlightLinkLabel('التفاصيل والتسجيل');
    setSpotlightTarget('initiatives');
    setFooterSummary(defaults.footerSummary);
    setHideEmptyPublicSections(true);
    setVisibleSections({
      services: true,
      news_events: true,
      committees: true,
      metrics: true,
      media: true,
    });
    setSectionOrder([...DEFAULT_HOME_SECTION_ORDER]);
    setSectionHeadings({});
    setMediaLayout('editorial');
    setNewsLimit(2);
    setEventsLimit(3);
    setCommitteesLimit(12);
    setMediaLimit(5);
    setShowCommitteeSupervisor(true);
    setServicesGridColumns(4);
    setServiceCards(resolveHomeCustomization(null).serviceCards);
    setErrorMsg(null);
    setSavedMsg(
      'تمت تعبئة الإعدادات الافتراضية الرسمية في المسودة والمعاينة. اضغط «اعتماد التعديلات» عند الرغبة في تنفيذها على الموقع.'
    );
  };

  const handleDiscardDraft = () => {
    applySavedToDraft();
    setErrorMsg(null);
    setSavedMsg('تم التراجع عن التعديلات غير المعتمدة والعودة للنسخة المنشورة حالياً.');
  };

  const updateServiceCard = (
    id: HomeServiceCardConfig['id'],
    patch: Partial<HomeServiceCardConfig>
  ) => {
    setServiceCards((prev) =>
      prev.map((card) => (card.id === id ? { ...card, ...patch } : card))
    );
  };

  const updateSectionHeading = (
    key: HomeSectionKey,
    patch: Partial<HomeSectionHeadingOverride>
  ) => {
    setSectionHeadings((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] ?? {}),
        ...patch,
      },
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid) return;
    setSaving(true);
    setErrorMsg(null);
    setSavedMsg(null);
    try {
      const homeConfig: HomeCustomizationConfig = {
        heroBadge: heroBadge.trim(),
        heroTitle: heroTitle.trim(),
        heroSubtitle: heroSubtitle.trim(),
        heroPrimaryCtaLabel: heroPrimaryCtaLabel.trim(),
        heroPrimaryCtaTarget,
        heroSecondaryCtaLabel: heroSecondaryCtaLabel.trim(),
        heroSecondaryCtaTarget,
        heroImageUrl: heroImageUrl.trim(),
        heroImageCaption: heroImageCaption.trim(),
        heroLayout,
        heroSurfaceStyle,
        showHeroStatsBar,
        spotlightBanner: {
          enabled: spotlightEnabled && Boolean(spotlightText.trim()),
          text: spotlightText.trim(),
          linkLabel: spotlightLinkLabel.trim(),
          target: spotlightTarget,
        },
        footerSummary: footerSummary.trim(),
        themePresetId,
        gradientBlendMode,
        displaySystem,
        chromeStyle,
        cardRadius,
        mediaLayout,
        newsLimit,
        eventsLimit,
        committeesLimit,
        mediaLimit,
        showCommitteeSupervisor,
        servicesGridColumns,
        serviceCards,
        sectionHeadings,
        hideEmptyPublicSections,
        visibleSections,
        sectionOrder,
      };
      const updatedBrand: BrandIdentityConfig = {
        ...savedBrand,
        unionName: SAFE_DEFAULT_BRAND.unionName,
        unionCode: SAFE_DEFAULT_BRAND.unionCode,
        institutionLabel: SAFE_DEFAULT_BRAND.institutionLabel,
        universityLabel: SAFE_DEFAULT_BRAND.universityLabel,
        officialEmail: savedBrand.officialEmail || SAFE_DEFAULT_BRAND.officialEmail,
        officialDomain: savedBrand.officialDomain || OFFICIAL_PORTAL_DISPLAY,
        neutralColorHex: neutralColorHex.trim().toUpperCase(),
        primaryColorHex: primaryColorHex.trim().toUpperCase(),
        secondaryColorHex: secondaryColorHex.trim().toUpperCase(),
      };
      await updateHomeCustomizationSettings({
        homeConfig,
        brandIdentity: updatedBrand,
        updatedByUid: userUid,
      });
      const successText = 'تم اعتماد ونشر تعديلات الواجهة الرئيسية والهوية البصرية بنجاح.';
      setSavedMsg(successText);
      onFeedback(successText);
    } catch (err) {
      setErrorMsg(formatFirestoreUiError(err, 'تعذر اعتماد تعديلات الواجهة الرئيسية.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold itsu-accent-text">
            <Paintbrush className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>استوديو تخصيص الواجهة · الهوية المعتمدة (60 / 30 / 10) والتدرج المتعدد</span>
          </div>
          <h2 className="font-display text-base sm:text-xl font-extrabold text-[#0F172A] leading-snug">
            تخصيص الواجهة الرئيسية في المسودة قبل الاعتماد
          </h2>
          <p className="text-[11px] sm:text-xs text-[#475569] leading-relaxed">
            التعديلات تبقى في المعاينة الجانبية فقط ولا تُنشر للطلبة حتى تضغط «اعتماد التعديلات ونشرها».
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hasPendingEdits && (
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#475569] transition-colors whitespace-nowrap"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تراجع</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleResetDefaults()}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#334155] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>الافتراضي</span>
          </button>
          <button
            type="submit"
            disabled={saving || uploadingImage || (!hasPendingEdits && Boolean(unionSettings.homeConfig))}
            className="flex-1 sm:flex-initial min-h-[40px] inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2 rounded-lg itsu-btn-theme text-xs sm:text-sm font-bold transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {saving
                ? 'جارٍ الاعتماد...'
                : hasPendingEdits || !unionSettings.homeConfig
                  ? 'اعتماد التعديلات ونشرها'
                  : 'الواجهة معتمدة'}
            </span>
          </button>
        </div>
      </div>

      {hasPendingEdits && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs font-semibold text-[#92400E] flex flex-wrap items-center justify-between gap-2"
        >
          <span>
            لديك مسودة تعديلات غير معتمدة — التغييرات تظهر في المعاينة فقط ولم تُنفّذ على الموقع المباشر بعد.
          </span>
          <button
            type="submit"
            disabled={saving || uploadingImage}
            className="px-3 py-1.5 rounded-lg bg-[#0F172A] text-white font-bold hover:bg-[#1E293B] transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            اعتماد التعديلات الآن
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#B91C1C] break-words overflow-hidden"
        >
          {errorMsg}
        </div>
      )}

      {savedMsg && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#047857]"
        >
          {savedMsg}
        </div>
      )}

      <div
        className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 sm:gap-2 overflow-x-auto itsu-hide-scrollbar bg-white border border-[#E2E8F0] rounded-xl p-1.5 sm:p-2"
        role="tablist"
        aria-label="محاور تخصيص الواجهة الرئيسية"
      >
        {(
          [
            { id: 'theme', label: 'الألوان والتدرج', Icon: Sparkles },
            { id: 'hero', label: 'الترحيب والإعلان', Icon: Type },
            { id: 'sections', label: 'الأقسام والكثافة', Icon: SlidersHorizontal },
            { id: 'services', label: 'الخدمات والتذييل', Icon: LayoutGrid },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = editorTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setEditorTab(id)}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'itsu-btn-primary'
                  : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 space-y-5">
          {editorTab === 'theme' && (
            <ThemeGradientTab
              themePresetId={themePresetId}
              gradientBlendMode={gradientBlendMode}
              displaySystem={displaySystem}
              chromeStyle={chromeStyle}
              cardRadius={cardRadius}
              previewTokens={previewTokens}
              contrastRatioPrimaryOnBg={contrastRatioPrimaryOnBg}
              onApplyPreset={handleApplyPreset}
              onSelectGradientBlend={(mode) => {
                setGradientBlendMode(mode);
                setSavedMsg(null);
              }}
              onSelectDisplaySystem={(system) => {
                setDisplaySystem(system);
                setSavedMsg(null);
              }}
              onSelectChromeStyle={setChromeStyle}
              onSelectCardRadius={setCardRadius}
            />
          )}

          {editorTab === 'hero' && (
            <HeroBannerTab
              heroLayout={heroLayout}
              heroSurfaceStyle={heroSurfaceStyle}
              showHeroStatsBar={showHeroStatsBar}
              heroBadge={heroBadge}
              heroTitle={heroTitle}
              heroSubtitle={heroSubtitle}
              heroPrimaryCtaLabel={heroPrimaryCtaLabel}
              heroPrimaryCtaTarget={heroPrimaryCtaTarget}
              heroSecondaryCtaLabel={heroSecondaryCtaLabel}
              heroSecondaryCtaTarget={heroSecondaryCtaTarget}
              heroImageUrl={heroImageUrl}
              heroImageCaption={heroImageCaption}
              spotlightEnabled={spotlightEnabled}
              spotlightText={spotlightText}
              spotlightLinkLabel={spotlightLinkLabel}
              spotlightTarget={spotlightTarget}
              mediaPhotos={mediaPhotos}
              uploadingImage={uploadingImage}
              fileInputRef={fileInputRef}
              onChangeHeroLayout={setHeroLayout}
              onChangeHeroSurfaceStyle={setHeroSurfaceStyle}
              onChangeShowHeroStatsBar={setShowHeroStatsBar}
              onChangeHeroBadge={setHeroBadge}
              onChangeHeroTitle={setHeroTitle}
              onChangeHeroSubtitle={setHeroSubtitle}
              onChangePrimaryCtaLabel={setHeroPrimaryCtaLabel}
              onChangePrimaryCtaTarget={setHeroPrimaryCtaTarget}
              onChangeSecondaryCtaLabel={setHeroSecondaryCtaLabel}
              onChangeSecondaryCtaTarget={setHeroSecondaryCtaTarget}
              onChangeHeroImageUrl={setHeroImageUrl}
              onChangeHeroImageCaption={setHeroImageCaption}
              onImageUpload={handleImageUpload}
              onChangeSpotlightEnabled={setSpotlightEnabled}
              onChangeSpotlightText={setSpotlightText}
              onChangeSpotlightLinkLabel={setSpotlightLinkLabel}
              onChangeSpotlightTarget={setSpotlightTarget}
            />
          )}

          {editorTab === 'sections' && (
            <SectionsDensityTab
              hideEmptyPublicSections={hideEmptyPublicSections}
              visibleSections={visibleSections}
              sectionOrder={sectionOrder}
              sectionHeadings={sectionHeadings}
              expandedHeadingKey={expandedHeadingKey}
              mediaLayout={mediaLayout}
              newsLimit={newsLimit}
              eventsLimit={eventsLimit}
              committeesLimit={committeesLimit}
              mediaLimit={mediaLimit}
              showCommitteeSupervisor={showCommitteeSupervisor}
              onChangeHideEmpty={setHideEmptyPublicSections}
              onToggleHeadingKey={(key) =>
                setExpandedHeadingKey((prev) => (prev === key ? null : key))
              }
              onMoveSection={(key, dir) =>
                setSectionOrder((prev) => moveHomeSectionOrder(prev, key, dir))
              }
              onToggleSectionVisibility={(key) =>
                setVisibleSections((prev) => ({ ...prev, [key]: !prev[key] }))
              }
              onUpdateSectionHeading={updateSectionHeading}
              onChangeMediaLayout={setMediaLayout}
              onChangeNewsLimit={setNewsLimit}
              onChangeEventsLimit={setEventsLimit}
              onChangeCommitteesLimit={setCommitteesLimit}
              onChangeMediaLimit={setMediaLimit}
              onChangeShowCommitteeSupervisor={setShowCommitteeSupervisor}
            />
          )}

          {editorTab === 'services' && (
            <ServicesFooterTab
              servicesGridColumns={servicesGridColumns}
              serviceCards={serviceCards}
              footerSummary={footerSummary}
              onChangeColumns={setServicesGridColumns}
              onUpdateServiceCard={updateServiceCard}
              onChangeFooterSummary={setFooterSummary}
            />
          )}
        </div>

        <HomeLivePreview
          previewDevice={previewDevice}
          onChangeDevice={setPreviewDevice}
          previewTokens={previewTokens}
          displaySystem={displaySystem}
          chromeStyle={chromeStyle}
          cardRadius={cardRadius}
          heroLayout={heroLayout}
          heroSurfaceStyle={heroSurfaceStyle}
          spotlightEnabled={spotlightEnabled}
          spotlightText={spotlightText}
          spotlightLinkLabel={spotlightLinkLabel}
          heroBadge={heroBadge}
          heroTitle={heroTitle}
          heroSubtitle={heroSubtitle}
          heroPrimaryCtaLabel={heroPrimaryCtaLabel}
          heroSecondaryCtaLabel={heroSecondaryCtaLabel}
          heroImageUrl={heroImageUrl}
          heroImageCaption={heroImageCaption}
          defaultHeroBadge={savedHome.heroBadge}
          defaultHeroTitle={savedHome.heroTitle}
          defaultHeroSubtitle={savedHome.heroSubtitle}
          defaultHeroImageCaption={DEFAULT_HERO_COPY.heroImageCaption}
          defaultFooterSummary={savedHome.footerSummary}
          footerSummary={footerSummary}
          servicesGridColumns={servicesGridColumns}
          serviceCards={serviceCards}
          visibleSections={visibleSections}
          sectionOrder={sectionOrder}
          sectionHeadings={sectionHeadings}
        />
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[#475569]">
          {hasPendingEdits
            ? 'عند الانتهاء من مراجعة المعاينة الجانبية، اضغط «اعتماد التعديلات ونشرها» لتطبيقها على الموقع.'
            : 'النسخة المنشورة حالياً متطابقة مع إعدادات الواجهة المعتمدة.'}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleResetDefaults()}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#334155]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>استعادة الافتراضي</span>
          </button>
          <button
            type="submit"
            disabled={saving || uploadingImage || (!hasPendingEdits && Boolean(unionSettings.homeConfig))}
            className="min-h-[40px] inline-flex items-center gap-2 px-5 py-1.5 rounded-lg itsu-btn-theme text-xs font-bold disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'جارٍ الاعتماد...' : 'اعتماد التعديلات ونشرها'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
