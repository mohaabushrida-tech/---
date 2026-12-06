import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Columns,
  Eye,
  EyeOff,
  ImagePlus,
  LayoutGrid,
  Monitor,
  Paintbrush,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Type,
  Undo2,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import heroCampusImg from '../assets/images/hero_itsu_campus_1795699900789.jpg';
import { SEED_UNION_SETTINGS } from '../data/seedData';
import { updateHomeCustomizationSettings } from '../services/itsuService';
import type {
  BrandIdentityConfig,
  HomeCardRadiusStyle,
  HomeChromeStyle,
  HomeCtaTarget,
  HomeCustomizationConfig,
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
  HOME_CTA_TARGETS,
  HOME_SECTION_META,
  HOME_THEME_PRESETS,
  getContrastRatio,
  moveHomeSectionOrder,
  resolveAccessibleThemeTokens,
  resolveHomeCustomization,
} from '../utils/homeConfig';
import { formatFirestoreUiError } from '../utils/errorMessages';
import { compressImageFileToDataUrl } from '../utils/imageCompression';
import { useConfirm } from './ConfirmDialog';

interface HomeCustomizerPanelProps {
  unionSettings: UnionSettings;
  mediaPhotos?: MediaPhoto[];
  userUid: string | null;
  onFeedback: (msg: string) => void;
}

type CustomizerEditorTab = 'theme' | 'hero' | 'sections' | 'services';

const SAFE_DEFAULT_BRAND: BrandIdentityConfig = SEED_UNION_SETTINGS.brandIdentity ?? {
  unionName: 'اتحاد طلبة كلية تقنية المعلومات',
  unionCode: 'ITSU',
  institutionLabel: 'كلية تقنية المعلومات',
  universityLabel: 'جامعة سبها',
  academicYear: '2026 / 2027',
  officialEmail: 'itsu@it.edu.ly',
  officialDomain: OFFICIAL_PORTAL_DISPLAY,
  neutralColorHex: '#F8FAFC',
  primaryColorHex: '#0F172A',
  secondaryColorHex: '#0284C7',
};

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

  // ITSU 60/30/10 Visual Identity state (brand names/domain stay anchored to ITSU)
  const [themePresetId, setThemePresetId] = useState<HomeThemePresetId>(savedHome.themePresetId);
  const [neutralColorHex, setNeutralColorHex] = useState(savedBrand.neutralColorHex);
  const [primaryColorHex, setPrimaryColorHex] = useState(savedBrand.primaryColorHex);
  const [secondaryColorHex, setSecondaryColorHex] = useState(savedBrand.secondaryColorHex);
  const [chromeStyle, setChromeStyle] = useState<HomeChromeStyle>(savedHome.chromeStyle);
  const [cardRadius, setCardRadius] = useState<HomeCardRadiusStyle>(savedHome.cardRadius);

  // Hero & Spotlight state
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

  // Sections & Display Limits state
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

  // Services Cards & Footer state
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
      resolveAccessibleThemeTokens({
        neutralColorHex,
        primaryColorHex,
        secondaryColorHex,
      }),
    [neutralColorHex, primaryColorHex, secondaryColorHex]
  );

  const contrastRatioPrimaryOnBg = useMemo(
    () => getContrastRatio(previewTokens.primaryHex, previewTokens.surfaceHex),
    [previewTokens.primaryHex, previewTokens.surfaceHex]
  );

  const normalizedSectionHeadingsSignature = (
    headings?: Partial<Record<HomeSectionKey, HomeSectionHeadingOverride>>
  ) =>
    DEFAULT_HOME_SECTION_ORDER.map((k) => ({
      k,
      kicker: headings?.[k]?.kicker?.trim() || '',
      title: headings?.[k]?.title?.trim() || '',
    }));

  const savedSnapshot = useMemo(
    () =>
      JSON.stringify({
        neutralColorHex: savedBrand.neutralColorHex.trim().toUpperCase(),
        primaryColorHex: savedBrand.primaryColorHex.trim().toUpperCase(),
        secondaryColorHex: savedBrand.secondaryColorHex.trim().toUpperCase(),
        themePresetId: savedHome.themePresetId,
        chromeStyle: savedHome.chromeStyle,
        cardRadius: savedHome.cardRadius,
        heroLayout: savedHome.heroLayout,
        heroSurfaceStyle: savedHome.heroSurfaceStyle,
        showHeroStatsBar: savedHome.showHeroStatsBar,
        heroBadge: savedHome.heroBadge.trim(),
        heroTitle: savedHome.heroTitle.trim(),
        heroSubtitle: savedHome.heroSubtitle.trim(),
        heroPrimaryCtaLabel: savedHome.heroPrimaryCtaLabel.trim(),
        heroPrimaryCtaTarget: savedHome.heroPrimaryCtaTarget,
        heroSecondaryCtaLabel: savedHome.heroSecondaryCtaLabel.trim(),
        heroSecondaryCtaTarget: savedHome.heroSecondaryCtaTarget,
        heroImageUrl: savedHome.heroImageUrl.trim(),
        heroImageCaption: savedHome.heroImageCaption.trim(),
        spotlightEnabled: savedHome.spotlightBanner.enabled,
        spotlightText: savedHome.spotlightBanner.text.trim(),
        spotlightLinkLabel: (savedHome.spotlightBanner.linkLabel || 'التفاصيل والتسجيل').trim(),
        spotlightTarget: savedHome.spotlightBanner.target || 'initiatives',
        hideEmptyPublicSections: savedHome.hideEmptyPublicSections,
        visibleSections: savedHome.visibleSections,
        sectionOrder: savedHome.sectionOrder,
        sectionHeadings: normalizedSectionHeadingsSignature(unionSettings.homeConfig?.sectionHeadings),
        mediaLayout: savedHome.mediaLayout,
        newsLimit: savedHome.newsLimit,
        eventsLimit: savedHome.eventsLimit,
        committeesLimit: savedHome.committeesLimit,
        mediaLimit: savedHome.mediaLimit,
        showCommitteeSupervisor: savedHome.showCommitteeSupervisor,
        servicesGridColumns: savedHome.servicesGridColumns,
        serviceCards: savedHome.serviceCards,
        footerSummary: savedHome.footerSummary.trim(),
      }),
    [savedBrand, savedHome, unionSettings.homeConfig?.sectionHeadings]
  );

  const draftSnapshot = useMemo(
    () =>
      JSON.stringify({
        neutralColorHex: neutralColorHex.trim().toUpperCase(),
        primaryColorHex: primaryColorHex.trim().toUpperCase(),
        secondaryColorHex: secondaryColorHex.trim().toUpperCase(),
        themePresetId,
        chromeStyle,
        cardRadius,
        heroLayout,
        heroSurfaceStyle,
        showHeroStatsBar,
        heroBadge: heroBadge.trim(),
        heroTitle: heroTitle.trim(),
        heroSubtitle: heroSubtitle.trim(),
        heroPrimaryCtaLabel: heroPrimaryCtaLabel.trim(),
        heroPrimaryCtaTarget,
        heroSecondaryCtaLabel: heroSecondaryCtaLabel.trim(),
        heroSecondaryCtaTarget,
        heroImageUrl: heroImageUrl.trim(),
        heroImageCaption: heroImageCaption.trim(),
        spotlightEnabled: spotlightEnabled && Boolean(spotlightText.trim()),
        spotlightText: spotlightText.trim(),
        spotlightLinkLabel: (spotlightLinkLabel || 'التفاصيل والتسجيل').trim(),
        spotlightTarget,
        hideEmptyPublicSections,
        visibleSections,
        sectionOrder,
        sectionHeadings: normalizedSectionHeadingsSignature(sectionHeadings),
        mediaLayout,
        newsLimit,
        eventsLimit,
        committeesLimit,
        mediaLimit,
        showCommitteeSupervisor,
        servicesGridColumns,
        serviceCards,
        footerSummary: footerSummary.trim(),
      }),
    [
      neutralColorHex,
      primaryColorHex,
      secondaryColorHex,
      themePresetId,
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
    setThemePresetId(fallbackPreset.id);
    setNeutralColorHex(fallbackPreset.neutralColorHex);
    setPrimaryColorHex(fallbackPreset.primaryColorHex);
    setSecondaryColorHex(fallbackPreset.secondaryColorHex);
    setChromeStyle('primary_footer');
    setCardRadius('balanced');
    setHeroLayout('split');
    setHeroSurfaceStyle('surface');
    setShowHeroStatsBar(true);
    setHeroBadge(
      `${SAFE_DEFAULT_BRAND.institutionLabel} · ${unionSettings.activeTermLabel || '2026 / 2027'}`
    );
    setHeroTitle(SAFE_DEFAULT_BRAND.unionName);
    setHeroSubtitle(DEFAULT_HERO_COPY.subtitle);
    setHeroPrimaryCtaLabel(DEFAULT_HERO_COPY.primaryCtaLabelGuest);
    setHeroPrimaryCtaTarget('membership');
    setHeroSecondaryCtaLabel(DEFAULT_HERO_COPY.secondaryCtaLabelGuest);
    setHeroSecondaryCtaTarget('auth');
    setHeroImageUrl('');
    setHeroImageCaption(DEFAULT_HERO_COPY.heroImageCaption);
    setSpotlightEnabled(false);
    setSpotlightText('');
    setSpotlightLinkLabel('التفاصيل والتسجيل');
    setSpotlightTarget('initiatives');
    setFooterSummary(
      `${SAFE_DEFAULT_BRAND.unionName} — ${SAFE_DEFAULT_BRAND.institutionLabel} (${SAFE_DEFAULT_BRAND.unionCode}) · ${SAFE_DEFAULT_BRAND.universityLabel} · مبنى الأنشطة الطلابية`
    );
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

  const previewRadius =
    cardRadius === 'sharp' ? 'rounded-md' : cardRadius === 'soft' ? 'rounded-2xl' : 'rounded-xl';
  const previewIsPrimaryHeader = chromeStyle === 'dual_primary';
  const previewUsePrimaryFooter = chromeStyle !== 'light_clean';
  const previewIsDarkHero = heroSurfaceStyle === 'primary_band' || heroLayout === 'banner';

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Studio Action Header */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold itsu-accent-text">
            <Paintbrush className="w-4 h-4" aria-hidden="true" />
            <span>استوديو تخطيط وتخصيص الواجهة — هوية اتحاد طلبة تقنية المعلومات (60 / 30 / 10)</span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0F172A]">
            صمّم التعديلات في المسودة أولاً ثم اعتمدها عند الاكتمال
          </h2>
          <p className="text-xs text-[#475569]">
            أي تعديل هنا يبقى داخل المسودة والمعاينة الجانبية فقط ولا يُنفّذ على الموقع للطلبة حتى تضغط «اعتماد التعديلات».
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {hasPendingEdits && (
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#475569] transition-colors"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تراجع عن المسودة</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleResetDefaults()}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#334155] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>استعادة الإعدادات الافتراضية</span>
          </button>
          <button
            type="submit"
            disabled={saving || uploadingImage || (!hasPendingEdits && Boolean(unionSettings.homeConfig))}
            className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-lg itsu-btn-theme text-xs sm:text-sm font-bold transition-colors disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>
              {saving
                ? 'جارٍ اعتماد التعديلات...'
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
            className="px-3 py-1.5 rounded-lg bg-[#0F172A] text-white font-bold hover:bg-[#1E293B] transition-colors disabled:opacity-50"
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

      {/* 4 Focused Studio Tabs */}
      <div
        className="flex flex-wrap items-center gap-2 bg-white border border-[#E2E8F0] rounded-xl p-2"
        role="tablist"
        aria-label="محاور تخصيص الواجهة الرئيسية"
      >
        {(
          [
            { id: 'theme', label: 'الألوان والهوية (60/30/10)', Icon: Sparkles },
            { id: 'hero', label: 'الترحيب والصورة والإعلان', Icon: Type },
            { id: 'sections', label: 'الأقسام والترتيب والكثافة', Icon: SlidersHorizontal },
            { id: 'services', label: 'بطاقات الخدمات والتذييل', Icon: LayoutGrid },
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
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                active
                  ? 'itsu-btn-primary'
                  : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Controls Column (7 cols) */}
        <div className="xl:col-span-7 space-y-5">
          {editorTab === 'theme' && (
            <>
              {/* 60 / 30 / 10 Color Distribution Visualizer */}
              <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                  <div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A]">
                      توزيع ألوان الهوية البصرية (60% محايد · 30% أساسي · 10% فرعي)
                    </h3>
                    <p className="text-xs text-[#475569] mt-0.5">
                      يتماشى الموقع بالكامل مع هذه النسب في الخلفية، الشريط والتذييل والإطارات، والأزرار.
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                      contrastRatioPrimaryOnBg >= 4.5
                        ? 'bg-[#ECFDF5] text-[#047857]'
                        : 'bg-[#FFFBEB] text-[#B45309]'
                    }`}
                  >
                    تباين النصوص: {contrastRatioPrimaryOnBg.toFixed(1)}:1
                  </span>
                </div>

                {/* Live 60/30/10 Ratio Bar */}
                <div className="space-y-2">
                  <div className="h-9 rounded-lg overflow-hidden border border-[#CBD5E1] flex text-[11px] font-bold">
                    <div
                      className="w-[60%] flex items-center justify-center border-l border-[#E2E8F0]"
                      style={{
                        backgroundColor: previewTokens.bgHex,
                        color: previewTokens.primaryHex,
                      }}
                    >
                      60% محايد ({previewTokens.bgHex})
                    </div>
                    <div
                      className="w-[30%] flex items-center justify-center"
                      style={{
                        backgroundColor: previewTokens.primaryHex,
                        color: previewTokens.primaryContrastTextHex,
                      }}
                    >
                      30% أساسي
                    </div>
                    <div
                      className="w-[10%] flex items-center justify-center"
                      style={{
                        backgroundColor: previewTokens.interactiveHex,
                        color: previewTokens.interactiveContrastTextHex,
                      }}
                    >
                      10%
                    </div>
                  </div>
                </div>

                {/* Unified Visual Identity Presets */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {HOME_THEME_PRESETS.map((preset) => {
                    const selected = themePresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleApplyPreset(preset.id)}
                        aria-pressed={selected}
                        className={`text-right rounded-xl border p-3 transition-colors flex items-start justify-between gap-2.5 ${
                          selected
                            ? 'border-[#0284C7] bg-[#F0F9FF] ring-1 ring-[#0284C7]'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white hover:border-[#94A3B8]'
                        }`}
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="font-display text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                            <span>{preset.label}</span>
                            {selected && <Check className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />}
                          </div>
                          <p className="text-[11px] text-[#475569] leading-relaxed">
                            {preset.description}
                          </p>
                        </div>
                        <div className="flex flex-col gap-0.5 shrink-0 pt-0.5" aria-hidden="true">
                          <div className="flex items-center gap-0.5">
                            <span
                              className="w-4 h-4 rounded-sm border border-[#CBD5E1]"
                              style={{ backgroundColor: preset.neutralColorHex }}
                            />
                            <span
                              className="w-4 h-4 rounded-sm border border-[#CBD5E1]"
                              style={{ backgroundColor: preset.primaryColorHex }}
                            />
                            <span
                              className="w-4 h-4 rounded-sm border border-[#CBD5E1]"
                              style={{ backgroundColor: preset.secondaryColorHex }}
                            />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Custom Color Pickers + Hex Values */}
                <div className="pt-2 border-t border-[#F1F5F9] grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A]">
                    <div>
                      <div>60% · الخلفية المحايدة</div>
                      <div className="font-mono-tabular text-[11px] text-[#475569]">{neutralColorHex}</div>
                    </div>
                    <input
                      type="color"
                      value={neutralColorHex}
                      onChange={(e) => {
                        setNeutralColorHex(e.target.value.toUpperCase());
                        setThemePresetId('custom');
                      }}
                      aria-label="الخلفية المحايدة 60%"
                      className="w-8 h-8 rounded border border-[#CBD5E1] cursor-pointer bg-transparent"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A]">
                    <div>
                      <div>30% · اللون الأساسي</div>
                      <div className="font-mono-tabular text-[11px] text-[#475569]">{primaryColorHex}</div>
                    </div>
                    <input
                      type="color"
                      value={primaryColorHex}
                      onChange={(e) => {
                        setPrimaryColorHex(e.target.value.toUpperCase());
                        setThemePresetId('custom');
                      }}
                      aria-label="اللون الأساسي للاتحاد 30%"
                      className="w-8 h-8 rounded border border-[#CBD5E1] cursor-pointer bg-transparent"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A]">
                    <div>
                      <div>10% · التفاعل والأزرار</div>
                      <div className="font-mono-tabular text-[11px] text-[#475569]">{secondaryColorHex}</div>
                    </div>
                    <input
                      type="color"
                      value={secondaryColorHex}
                      onChange={(e) => {
                        setSecondaryColorHex(e.target.value.toUpperCase());
                        setThemePresetId('custom');
                      }}
                      aria-label="اللون الفرعي للأزرار 10%"
                      className="w-8 h-8 rounded border border-[#CBD5E1] cursor-pointer bg-transparent"
                    />
                  </label>
                </div>
              </section>

              {/* Header/Footer Chrome & Surface Radius + Brand Identity Metadata */}
              <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] border-b border-[#E2E8F0] pb-2.5">
                  حضور الهوية في الشريط العلوي والتذييل والزوايا
                </h3>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#334155]">نمط الشريط العلوي والتذييل:</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        {
                          id: 'primary_footer',
                          title: 'ترويسة فاتحة + تذييل أساسي',
                          desc: 'التوزيع المتوازن 60/30/10 الافتراضي',
                        },
                        {
                          id: 'dual_primary',
                          title: 'ترويسة وتذييل باللون الأساسي',
                          desc: 'حضور قوي للهوية في أعلى وأسفل الموقع',
                        },
                        {
                          id: 'light_clean',
                          title: 'فاتح ناعم بالكامل',
                          desc: 'خلفية بيضاء هادئة في الأعلى والأسفل',
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setChromeStyle(opt.id)}
                        className={`p-3 rounded-xl border text-right transition-colors ${
                          chromeStyle === opt.id
                            ? 'border-[#0284C7] bg-[#F0F9FF] ring-1 ring-[#0284C7]'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#0F172A]">{opt.title}</div>
                        <div className="text-[11px] text-[#475569] mt-0.5">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
                  <div className="text-xs font-semibold text-[#334155]">انحناء زوايا البطاقات:</div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'sharp', title: 'هندسي محدد', cls: 'rounded-md' },
                        { id: 'balanced', title: 'متوازن (افتراضي)', cls: 'rounded-xl' },
                        { id: 'soft', title: 'ناعم حديث', cls: 'rounded-2xl' },
                      ] as const
                    ).map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setCardRadius(r.id)}
                        className={`p-2.5 border text-center text-xs font-bold transition-colors ${r.cls} ${
                          cardRadius === r.id
                            ? 'border-[#0284C7] bg-[#F0F9FF] text-[#0369A1]'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                        }`}
                      >
                        {r.title}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#334155]">
                    <ShieldCheck className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
                    <span>
                      الهوية المؤسسية المرتبطة:{' '}
                      <strong className="text-[#0F172A]">
                        {SAFE_DEFAULT_BRAND.unionName} ({SAFE_DEFAULT_BRAND.unionCode})
                      </strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset('academic_sky')}
                    className="px-2.5 py-1 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-white text-[11px] font-semibold text-[#0F172A]"
                  >
                    ضبط ألوان ITSU الرسمية (#F8FAFC / #0F172A / #0284C7)
                  </button>
                </div>
              </section>
            </>
          )}

          {editorTab === 'hero' && (
            <>
              {/* Hero Layout & Surface Controls */}
              <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] border-b border-[#E2E8F0] pb-2.5">
                  تخطيط واجهة الترحيب ونمط الخلفية
                </h3>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#334155]">شكل التخطيط الهندسي:</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'split', title: 'متوازن مع صورة جانبية', desc: 'نصوص يميناً وصورة يساراً' },
                        { id: 'banner', title: 'غلاف بانورامي عريض', desc: 'تغطية شاملة بلون الهوية والصورة' },
                        { id: 'compact', title: 'ترحيب مدمج وسريع', desc: 'بدون صورة لتسريع وصول الخدمات' },
                      ] as const
                    ).map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setHeroLayout(l.id)}
                        className={`p-3 rounded-xl border text-right transition-colors ${
                          heroLayout === l.id
                            ? 'border-[#0284C7] bg-[#F0F9FF] ring-1 ring-[#0284C7]'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#0F172A]">{l.title}</div>
                        <div className="text-[11px] text-[#475569] mt-0.5">{l.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {heroLayout !== 'banner' && (
                  <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
                    <div className="text-xs font-semibold text-[#334155]">خلفية صندوق الترحيب:</div>
                    <div className="grid grid-cols-3 gap-2.5">
                      {(
                        [
                          { id: 'surface', title: 'أبيض نظيف (60%)' },
                          { id: 'primary_band', title: 'بلون الهوية الأساسي (30%)' },
                          { id: 'tinted', title: 'درجة ناعمة من الهوية' },
                        ] as const
                      ).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setHeroSurfaceStyle(s.id)}
                          className={`p-2.5 rounded-xl border text-center text-xs font-bold transition-colors ${
                            heroSurfaceStyle === s.id
                              ? 'border-[#0284C7] bg-[#F0F9FF] text-[#0369A1]'
                              : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                          }`}
                        >
                          {s.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <label className="flex items-center gap-2.5 pt-2 text-xs font-semibold text-[#0F172A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showHeroStatsBar}
                    onChange={(e) => setShowHeroStatsBar(e.target.checked)}
                    className="rounded border-[#94A3B8]"
                  />
                  <span>عرض الشريط السفلي (الهوية المعتمدة · عدد اللجان · رابط الشكاوى السرية)</span>
                </label>
              </section>

              {/* Spotlight Urgent Banner */}
              <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#0F172A]">
                      شريط التنويه / الإعلان المثبت أعلى الصفحة
                    </h3>
                    <p className="text-[11px] text-[#475569]">
                      مثالي لإعلان مواعيد التسجيل، المسابقات، أو التعاميم الهامة.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={spotlightEnabled}
                      onChange={(e) => setSpotlightEnabled(e.target.checked)}
                      className="rounded border-[#94A3B8]"
                    />
                    <span>{spotlightEnabled ? 'مفعّل' : 'مخفي'}</span>
                  </label>
                </div>

                {spotlightEnabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-6">
                      <label htmlFor="hc-spot-text" className="block text-[11px] font-semibold text-[#475569] mb-1">
                        نص الإعلان المختصر
                      </label>
                      <input
                        id="hc-spot-text"
                        type="text"
                        maxLength={180}
                        value={spotlightText}
                        onChange={(e) => setSpotlightText(e.target.value)}
                        placeholder="مثال: فتح باب التسجيل في معسكر الأمن السيبراني حتى الخميس"
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs bg-white"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label htmlFor="hc-spot-btn" className="block text-[11px] font-semibold text-[#475569] mb-1">
                        نص الزر
                      </label>
                      <input
                        id="hc-spot-btn"
                        type="text"
                        maxLength={48}
                        value={spotlightLinkLabel}
                        onChange={(e) => setSpotlightLinkLabel(e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs bg-white"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label htmlFor="hc-spot-target" className="block text-[11px] font-semibold text-[#475569] mb-1">
                        وجهة الانتقال
                      </label>
                      <select
                        id="hc-spot-target"
                        value={spotlightTarget}
                        onChange={(e) => setSpotlightTarget(e.target.value as HomeCtaTarget)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs bg-white"
                      >
                        {HOME_CTA_TARGETS.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </section>

              {/* Hero Copy, Both CTAs & Image Picker */}
              <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] border-b border-[#E2E8F0] pb-2.5">
                  نصوص الترحيب والأزرار والصورة الرئيسية
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="hc-badge" className="block text-xs font-semibold text-[#334155] mb-1">
                      السطر التعريفي أعلى العنوان
                    </label>
                    <input
                      id="hc-badge"
                      type="text"
                      maxLength={100}
                      value={heroBadge}
                      onChange={(e) => setHeroBadge(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="hc-title" className="block text-xs font-semibold text-[#334155] mb-1">
                      العنوان الرئيسي الكبير
                    </label>
                    <input
                      id="hc-title"
                      type="text"
                      maxLength={140}
                      value={heroTitle}
                      onChange={(e) => setHeroTitle(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs font-bold bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="hc-subtitle" className="block text-xs font-semibold text-[#334155] mb-1">
                    النبذة المختصرة تحت العنوان
                  </label>
                  <textarea
                    id="hc-subtitle"
                    rows={2}
                    maxLength={280}
                    value={heroSubtitle}
                    onChange={(e) => setHeroSubtitle(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs bg-white resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-[#F1F5F9]">
                  <div className="space-y-2">
                    <label htmlFor="hc-cta" className="block text-xs font-semibold text-[#334155]">
                      الزر الرئيسي (10% تفاعلي)
                    </label>
                    <input
                      id="hc-cta"
                      type="text"
                      maxLength={48}
                      value={heroPrimaryCtaLabel}
                      onChange={(e) => setHeroPrimaryCtaLabel(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs bg-white"
                    />
                    <select
                      aria-label="وجهة الزر الرئيسي"
                      value={heroPrimaryCtaTarget}
                      onChange={(e) => setHeroPrimaryCtaTarget(e.target.value as HomeCtaTarget)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-xs bg-[#F8FAFC]"
                    >
                      {HOME_CTA_TARGETS.map((t) => (
                        <option key={t.id} value={t.id}>
                          الوجهة: {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="hc-cta-sec" className="block text-xs font-semibold text-[#334155]">
                      الزر الثانوي
                    </label>
                    <input
                      id="hc-cta-sec"
                      type="text"
                      maxLength={48}
                      value={heroSecondaryCtaLabel}
                      onChange={(e) => setHeroSecondaryCtaLabel(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs bg-white"
                    />
                    <select
                      aria-label="وجهة الزر الثانوي"
                      value={heroSecondaryCtaTarget}
                      onChange={(e) =>
                        setHeroSecondaryCtaTarget(e.target.value as HomeCtaTarget | 'auth')
                      }
                      className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-xs bg-[#F8FAFC]"
                    >
                      <option value="auth">الوجهة: نافذة تسجيل الدخول / رقم القيد</option>
                      {HOME_CTA_TARGETS.map((t) => (
                        <option key={t.id} value={t.id}>
                          الوجهة: {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Hero Photo Upload / URL / Pick From Media Gallery */}
                <div className="pt-3 border-t border-[#F1F5F9] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#334155] inline-flex items-center gap-1.5">
                      <ImagePlus className="w-4 h-4 itsu-accent-text" aria-hidden="true" />
                      <span>صورة الواجهة الرئيسية</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => void handleImageUpload(e)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={uploadingImage}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg itsu-accent-soft border text-xs font-semibold disabled:opacity-50"
                      >
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{uploadingImage ? 'جارٍ الضغط...' : 'رفع صورة جديدة'}</span>
                      </button>
                      {heroImageUrl && (
                        <button
                          type="button"
                          onClick={() => setHeroImageUrl('')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#475569] hover:text-[#0F172A]"
                        >
                          صورة الكلية الافتراضية
                        </button>
                      )}
                    </div>
                  </div>

                  {mediaPhotos.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#475569]">
                        أو اختر صورة مباشرة من معرض الإعلام ({mediaPhotos.length}):
                      </div>
                      <div className="flex items-center gap-2 overflow-x-auto pb-1">
                        {mediaPhotos.slice(0, 8).map((photo) => {
                          const isPicked = heroImageUrl === photo.imageDataUrl;
                          return (
                            <button
                              key={photo.id}
                              type="button"
                              onClick={() => {
                                setHeroImageUrl(photo.imageDataUrl);
                                if (photo.title) setHeroImageCaption(photo.title);
                              }}
                              title={photo.title}
                              className={`relative w-16 h-12 rounded-lg overflow-hidden border shrink-0 transition-all ${
                                isPicked
                                  ? 'border-[#0284C7] ring-2 ring-[#0284C7]'
                                  : 'border-[#CBD5E1] opacity-85 hover:opacity-100'
                              }`}
                            >
                              <img
                                src={photo.imageDataUrl}
                                alt={photo.title}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="hc-img-url" className="block text-[11px] font-semibold text-[#475569] mb-1">
                        رابط صورة مباشر (https)
                      </label>
                      <input
                        id="hc-img-url"
                        type="text"
                        dir="ltr"
                        value={
                          heroImageUrl.startsWith('data:image/')
                            ? '[صورة مرفوعة ومضغوطة جاهزة]'
                            : heroImageUrl
                        }
                        readOnly={heroImageUrl.startsWith('data:image/')}
                        onChange={(e) => setHeroImageUrl(e.target.value)}
                        placeholder="اتركه فارغاً للصورة الافتراضية"
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs bg-white font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label htmlFor="hc-img-caption" className="block text-[11px] font-semibold text-[#475569] mb-1">
                        التعليق الظاهر على الصورة
                      </label>
                      <input
                        id="hc-img-caption"
                        type="text"
                        maxLength={120}
                        value={heroImageCaption}
                        onChange={(e) => setHeroImageCaption(e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs bg-white"
                      />
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}

          {editorTab === 'sections' && (
            <>
              <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <div className="border-b border-[#E2E8F0] pb-3">
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A]">
                    ترتيب الأقسام وإخفاؤها وتعديل عناوينها
                  </h3>
                  <p className="text-xs text-[#475569] mt-0.5">
                    رتّب الأقسام أو غيّر عناوينها الرئيسية حسب أولويات الاتحاد.
                  </p>
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hideEmptyPublicSections}
                    onChange={(e) => setHideEmptyPublicSections(e.target.checked)}
                    className="mt-0.5 rounded border-[#10B981]"
                  />
                  <div>
                    <div className="font-bold text-[#065F46]">
                      إخفاء الأقسام الفارغة تلقائياً عن الطلبة والزوار
                    </div>
                    <div className="text-[11px] text-[#047857] mt-0.5">
                      يمنع ظهور مربعات فارغة كبيرة عندما لا يتوفر محتوى منشور بعد.
                    </div>
                  </div>
                </label>

                <div className="space-y-2.5">
                  {sectionOrder.map((key, index) => {
                    const meta = HOME_SECTION_META[key];
                    const visible = visibleSections[key];
                    const customHeading = sectionHeadings[key];
                    const isHeadingOpen = expandedHeadingKey === key;

                    return (
                      <div
                        key={key}
                        className={`rounded-xl border p-3 transition-colors space-y-2.5 ${
                          visible
                            ? 'border-[#E2E8F0] bg-white'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] opacity-75'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0 space-y-0.5 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono-tabular text-[11px] font-bold text-[#64748B]">
                                0{index + 1}
                              </span>
                              <span className="font-display text-xs sm:text-sm font-bold text-[#0F172A]">
                                {customHeading?.title?.trim() || meta.label}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#475569] truncate">{meta.description}</p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedHeadingKey(isHeadingOpen ? null : key)
                              }
                              className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white text-[11px] font-semibold text-[#334155]"
                            >
                              <span>العنوان</span>
                              {isHeadingOpen ? (
                                <ChevronUp className="w-3 h-3" aria-hidden="true" />
                              ) : (
                                <ChevronDown className="w-3 h-3" aria-hidden="true" />
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() =>
                                setSectionOrder((prev) => moveHomeSectionOrder(prev, key, 'up'))
                              }
                              aria-label={`تحريك قسم ${meta.label} للأعلى`}
                              className="w-8 h-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] disabled:opacity-35 flex items-center justify-center text-[#334155]"
                            >
                              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={index === sectionOrder.length - 1}
                              onClick={() =>
                                setSectionOrder((prev) => moveHomeSectionOrder(prev, key, 'down'))
                              }
                              aria-label={`تحريك قسم ${meta.label} للأسفل`}
                              className="w-8 h-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] disabled:opacity-35 flex items-center justify-center text-[#334155]"
                            >
                              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setVisibleSections((prev) => ({
                                  ...prev,
                                  [key]: !prev[key],
                                }))
                              }
                              aria-pressed={visible}
                              className={`min-w-[78px] h-8 inline-flex items-center justify-center gap-1 px-2.5 rounded-lg text-[11px] font-bold border transition-colors ${
                                visible
                                  ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
                                  : 'bg-white border-[#CBD5E1] text-[#64748B]'
                              }`}
                            >
                              {visible ? (
                                <>
                                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>ظاهر</span>
                                </>
                              ) : (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>مخفي</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {isHeadingOpen && (
                          <div className="pt-2 border-t border-[#F1F5F9] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                                السطر التمهيدي فوق العنوان
                              </label>
                              <input
                                type="text"
                                maxLength={80}
                                value={customHeading?.kicker ?? ''}
                                placeholder={meta.defaultKicker}
                                onChange={(e) =>
                                  updateSectionHeading(key, { kicker: e.target.value })
                                }
                                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-xs bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                                عنوان القسم
                              </label>
                              <input
                                type="text"
                                maxLength={120}
                                value={customHeading?.title ?? ''}
                                placeholder={meta.defaultTitle}
                                onChange={(e) =>
                                  updateSectionHeading(key, { title: e.target.value })
                                }
                                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-xs bg-white"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Density Limits & Gallery Style */}
              <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] border-b border-[#E2E8F0] pb-2.5">
                  كثافة العرض وتخطيط معرض الصور واللجان
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <label className="space-y-1 text-xs font-semibold text-[#334155]">
                    <span>عدد الأخبار</span>
                    <select
                      value={newsLimit}
                      onChange={(e) => setNewsLimit(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs bg-white"
                    >
                      {[1, 2, 3, 4, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} أخبار
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 text-xs font-semibold text-[#334155]">
                    <span>عدد الفعاليات</span>
                    <select
                      value={eventsLimit}
                      onChange={(e) => setEventsLimit(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs bg-white"
                    >
                      {[1, 2, 3, 4, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} فعاليات
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 text-xs font-semibold text-[#334155]">
                    <span>عدد اللجان</span>
                    <select
                      value={committeesLimit}
                      onChange={(e) => setCommitteesLimit(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs bg-white"
                    >
                      <option value={3}>3 لجان</option>
                      <option value={6}>6 لجان</option>
                      <option value={12}>جميع اللجان (حتى 12)</option>
                    </select>
                  </label>

                  <label className="space-y-1 text-xs font-semibold text-[#334155]">
                    <span>صور المعرض</span>
                    <select
                      value={mediaLimit}
                      onChange={(e) => setMediaLimit(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs bg-white"
                    >
                      {[3, 5, 6, 9].map((n) => (
                        <option key={n} value={n}>
                          {n} صور
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
                  <div className="text-xs font-semibold text-[#334155]">نمط عرض معرض الصور:</div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'editorial', title: 'صورة غلاف رئيسية + شبكة' },
                        { id: 'grid', title: 'شبكة ثنائية متساوية' },
                        { id: 'compact', title: 'شبكة ثلاثية مدمجة' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMediaLayout(m.id)}
                        className={`p-2.5 rounded-xl border text-center text-xs font-bold transition-colors ${
                          mediaLayout === m.id
                            ? 'border-[#0284C7] bg-[#F0F9FF] text-[#0369A1]'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                        }`}
                      >
                        {m.title}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-2.5 pt-2 text-xs font-semibold text-[#0F172A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showCommitteeSupervisor}
                    onChange={(e) => setShowCommitteeSupervisor(e.target.checked)}
                    className="rounded border-[#94A3B8]"
                  />
                  <span>عرض اسم المشرف / المنسق في بطاقات اللجان (عند إخفائه يعرض الهدف السنوي)</span>
                </label>
              </section>
            </>
          )}

          {editorTab === 'services' && (
            <>
              <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                  <div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A]">
                      تخصيص بطاقات الخدمات السريعة
                    </h3>
                    <p className="text-xs text-[#475569] mt-0.5">
                      عدّل نصوص ووجهة كل بطاقة أو اختر عدد الأعمدة على سطح المكتب.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setServicesGridColumns(4)}
                      className={`px-2.5 py-1 rounded-md font-bold inline-flex items-center gap-1 ${
                        servicesGridColumns === 4 ? 'itsu-btn-primary' : 'text-[#475569]'
                      }`}
                    >
                      <Columns className="w-3 h-3" aria-hidden="true" />
                      <span>4 أعمدة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setServicesGridColumns(2)}
                      className={`px-2.5 py-1 rounded-md font-bold inline-flex items-center gap-1 ${
                        servicesGridColumns === 2 ? 'itsu-btn-primary' : 'text-[#475569]'
                      }`}
                    >
                      <LayoutGrid className="w-3 h-3" aria-hidden="true" />
                      <span>عمودان</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {serviceCards.map((card, i) => (
                    <div
                      key={card.id}
                      className={`rounded-xl border p-3.5 space-y-2.5 ${
                        card.visible ? 'border-[#E2E8F0] bg-white' : 'border-[#E2E8F0] bg-[#F8FAFC] opacity-70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold text-[#0F172A]">
                          البطاقة {i + 1}: {card.title}
                        </span>
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={card.visible}
                            onChange={(e) =>
                              updateServiceCard(card.id, { visible: e.target.checked })
                            }
                            className="rounded border-[#94A3B8]"
                          />
                          <span>{card.visible ? 'ظاهرة' : 'مخفية'}</span>
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          maxLength={60}
                          value={card.title}
                          onChange={(e) => updateServiceCard(card.id, { title: e.target.value })}
                          aria-label={`عنوان البطاقة ${i + 1}`}
                          className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-xs font-semibold bg-white"
                        />
                        <select
                          value={card.target}
                          onChange={(e) =>
                            updateServiceCard(card.id, { target: e.target.value as HomeCtaTarget })
                          }
                          aria-label={`وجهة البطاقة ${i + 1}`}
                          className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-xs bg-[#F8FAFC]"
                        >
                          {HOME_CTA_TARGETS.map((t) => (
                            <option key={t.id} value={t.id}>
                              الوجهة: {t.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="text"
                        maxLength={140}
                        value={card.description}
                        onChange={(e) =>
                          updateServiceCard(card.id, { description: e.target.value })
                        }
                        aria-label={`وصف البطاقة ${i + 1}`}
                        className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-xs bg-white"
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-2.5">
                <label htmlFor="hc-footer" className="block font-display text-sm font-bold text-[#0F172A]">
                  سطر التعريف أسفل الموقع (التذييل)
                </label>
                <input
                  id="hc-footer"
                  type="text"
                  maxLength={220}
                  value={footerSummary}
                  onChange={(e) => setFooterSummary(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs bg-white"
                />
              </section>
            </>
          )}
        </div>

        {/* Sticky Live Interactive Mini-Preview Column (5 cols) */}
        <div className="xl:col-span-5 xl:sticky xl:top-[132px] space-y-3">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-bold text-[#0F172A]">معاينة حية قبل النشر</span>
                <span className="block text-[11px] text-[#475569]">تطابق الهوية 60 / 30 / 10</span>
              </div>
              <div className="inline-flex items-center gap-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  aria-label="معاينة سطح المكتب"
                  className={`px-2 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1 ${
                    previewDevice === 'desktop' ? 'itsu-btn-primary' : 'text-[#475569]'
                  }`}
                >
                  <Monitor className="w-3 h-3" aria-hidden="true" />
                  <span>شاشة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  aria-label="معاينة الهاتف"
                  className={`px-2 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1 ${
                    previewDevice === 'mobile' ? 'itsu-btn-primary' : 'text-[#475569]'
                  }`}
                >
                  <Smartphone className="w-3 h-3" aria-hidden="true" />
                  <span>هاتف</span>
                </button>
              </div>
            </div>

            <div
              className={`mx-auto transition-all duration-200 ${previewRadius} border overflow-hidden ${
                previewDevice === 'mobile' ? 'max-w-[260px]' : 'w-full'
              }`}
              style={{
                backgroundColor: previewTokens.bgHex,
                borderColor: previewTokens.borderHex,
                color: previewTokens.primaryHex,
              }}
            >
              {/* Top 60/30/10 Ribbon + Header */}
              <div
                className="h-[3px] w-full"
                style={{
                  background: `linear-gradient(90deg, ${previewTokens.interactiveHex} 0%, ${previewTokens.interactiveHex} 18%, ${previewTokens.primaryHex} 18%, ${previewTokens.primaryHex} 100%)`,
                }}
              />
              <div
                className="px-3 py-2 flex items-center justify-between text-[11px] border-b"
                style={{
                  backgroundColor: previewIsPrimaryHeader
                    ? previewTokens.primaryHex
                    : previewTokens.surfaceHex,
                  color: previewIsPrimaryHeader
                    ? previewTokens.primaryContrastTextHex
                    : previewTokens.primaryHex,
                  borderColor: previewTokens.borderHex,
                }}
              >
                <span className="font-display font-extrabold truncate">{SAFE_DEFAULT_BRAND.unionName}</span>
                <span
                  className="px-2 py-0.5 rounded font-bold shrink-0 text-[10px]"
                  style={{
                    backgroundColor: previewTokens.interactiveHex,
                    color: previewTokens.interactiveContrastTextHex,
                  }}
                >
                  دخول
                </span>
              </div>

              <div className="p-3 space-y-2.5">
                {/* Preview Spotlight Banner */}
                {spotlightEnabled && spotlightText.trim() && (
                  <div
                    className={`px-2.5 py-1.5 ${previewRadius} flex items-center justify-between gap-2 text-[9px]`}
                    style={{
                      backgroundColor: previewTokens.primaryHex,
                      color: previewTokens.primaryContrastTextHex,
                    }}
                  >
                    <span className="truncate">{spotlightText}</span>
                    <span
                      className="px-1.5 py-0.5 rounded font-bold shrink-0"
                      style={{
                        backgroundColor: previewTokens.interactiveHex,
                        color: previewTokens.interactiveContrastTextHex,
                      }}
                    >
                      {spotlightLinkLabel || 'عرض'}
                    </span>
                  </div>
                )}

                {/* Preview Hero */}
                <div
                  className={`${previewRadius} border overflow-hidden p-3 space-y-2`}
                  style={{
                    backgroundColor: previewIsDarkHero
                      ? previewTokens.primaryHex
                      : heroSurfaceStyle === 'tinted'
                        ? previewTokens.primarySoftHex
                        : previewTokens.surfaceHex,
                    color: previewIsDarkHero
                      ? previewTokens.primaryContrastTextHex
                      : previewTokens.primaryHex,
                    borderColor: previewTokens.borderHex,
                  }}
                >
                  <div
                    className={`grid gap-2.5 items-center ${
                      heroLayout === 'split' && previewDevice === 'desktop'
                        ? 'grid-cols-12'
                        : 'grid-cols-1'
                    }`}
                  >
                    <div
                      className={
                        heroLayout === 'split' && previewDevice === 'desktop'
                          ? 'col-span-7 space-y-1.5'
                          : 'space-y-1.5'
                      }
                    >
                      <div
                        className="text-[9.5px] font-bold truncate"
                        style={{
                          color: previewIsDarkHero
                            ? previewTokens.primaryMutedOnContrastHex
                            : previewTokens.interactiveOnBgTextHex,
                        }}
                      >
                        {heroBadge || savedHome.heroBadge}
                      </div>
                      <div className="font-display text-xs font-extrabold leading-snug line-clamp-2">
                        {heroTitle || savedHome.heroTitle}
                      </div>
                      <p
                        className="text-[9.5px] leading-relaxed line-clamp-2"
                        style={{
                          color: previewIsDarkHero
                            ? previewTokens.primaryMutedOnContrastHex
                            : previewTokens.mutedTextHex,
                        }}
                      >
                        {heroSubtitle || savedHome.heroSubtitle}
                      </p>
                      <div className="pt-1 flex flex-wrap items-center gap-1.5">
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded text-[9.5px] font-bold"
                          style={{
                            backgroundColor: previewTokens.interactiveHex,
                            color: previewTokens.interactiveContrastTextHex,
                          }}
                        >
                          {heroPrimaryCtaLabel || 'طلب عضوية الاتحاد'}
                        </span>
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded text-[9.5px] font-semibold border"
                          style={{
                            borderColor: previewIsDarkHero
                              ? 'rgba(255,255,255,0.35)'
                              : previewTokens.borderHex,
                          }}
                        >
                          {heroSecondaryCtaLabel || 'دخول الأعضاء'}
                        </span>
                      </div>
                    </div>

                    {heroLayout === 'split' && (
                      <div
                        className={
                          previewDevice === 'desktop' ? 'col-span-5' : ''
                        }
                      >
                        <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#0F172A] relative">
                          <img
                            src={heroImageUrl || heroCampusImg}
                            alt="معاينة صورة الواجهة"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 to-transparent text-[8.5px] text-white truncate">
                            {heroImageCaption || savedHome.heroImageCaption}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Preview Active Services Mini-Strip */}
                {visibleSections.services && (
                  <div
                    className={`grid gap-1.5 ${
                      previewDevice === 'mobile'
                        ? 'grid-cols-2'
                        : servicesGridColumns === 2
                          ? 'grid-cols-2'
                          : 'grid-cols-4'
                    }`}
                  >
                    {serviceCards
                      .filter((c) => c.visible)
                      .map((c) => (
                        <div
                          key={c.id}
                          className={`${previewRadius} border p-1.5 text-[8.5px] font-bold truncate`}
                          style={{
                            backgroundColor: previewTokens.surfaceHex,
                            borderColor: previewTokens.borderHex,
                            color: previewTokens.primaryHex,
                          }}
                        >
                          {c.title}
                        </div>
                      ))}
                  </div>
                )}

                {/* Preview Sequence */}
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {sectionOrder
                    .filter((key) => visibleSections[key])
                    .map((key, idx) => (
                      <span
                        key={key}
                        className="px-1.5 py-0.5 rounded border text-[9px] font-semibold"
                        style={{
                          backgroundColor: previewTokens.surfaceHex,
                          borderColor: previewTokens.borderHex,
                          color: previewTokens.primaryHex,
                        }}
                      >
                        {idx + 1}. {sectionHeadings[key]?.title?.trim() || HOME_SECTION_META[key].defaultTitle}
                      </span>
                    ))}
                </div>
              </div>

              {/* Preview Footer matching chromeStyle */}
              <div
                className="px-3 py-2 text-[9px] border-t truncate"
                style={{
                  backgroundColor: previewUsePrimaryFooter
                    ? previewTokens.primaryHex
                    : previewTokens.surfaceHex,
                  color: previewUsePrimaryFooter
                    ? previewTokens.primaryMutedOnContrastHex
                    : previewTokens.mutedTextHex,
                  borderColor: previewTokens.borderHex,
                }}
              >
                {footerSummary || savedHome.footerSummary}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Approval Footer Bar */}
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
