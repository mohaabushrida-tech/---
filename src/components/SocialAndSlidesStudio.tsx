import {
  Check,
  LayoutGrid,
  MonitorPlay,
  Palette,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { OFFICIAL_PORTAL_DISPLAY, OFFICIAL_PORTAL_URL } from '../utils/cardVerification';
import { downloadSvgElementAsPng, type PrintFormatId } from '../utils/printSystem';
import {
  BACKDROP_TEXTURES,
  FRAME_VARIANTS,
  SOCIAL_CAMPAIGN_PRESETS,
  STUDIO_VISUAL_THEMES,
  TYPOGRAPHY_SCALES,
  getStudioThemePalette,
  type BackdropTextureId,
  type FrameVariantId,
  type SlideLayoutId,
  type SocialFeedRatio,
  type SocialPostLayoutId,
  type SocialStoryLayoutId,
  type StudioVisualThemeId,
  type TypographyScaleId,
} from '../utils/socialSlidesPresets';
import { PresentationDeckSection } from './studio/PresentationDeckSection';
import { SocialMediaStudioSection } from './studio/SocialMediaStudioSection';

export interface SocialAndSlidesStudioProps {
  onPrintElement?: (
    el: HTMLElement | null,
    format: PrintFormatId,
    title: string,
    message: string
  ) => Promise<void> | void;
  onFeedback?: (msg: string) => void;
  readOnlyShowcase?: boolean;
}

type StudioFilter = 'all' | 'social' | 'slides';

export function SocialAndSlidesStudio({
  onPrintElement,
  onFeedback,
  readOnlyShowcase = false,
}: SocialAndSlidesStudioProps) {
  const uid = useId().replace(/:/g, '');
  const [studioFilter, setStudioFilter] = useState<StudioFilter>('all');

  // Rich Global Visual System Controls
  const [themeId, setThemeId] = useState<StudioVisualThemeId>('midnight_navy');
  const [backdropTex, setBackdropTex] = useState<BackdropTextureId>('grid');
  const [frameVariant, setFrameVariant] = useState<FrameVariantId>('top_bar');
  const [typeScale, setTypeScale] = useState<TypographyScaleId>('standard');
  const [activePresetId, setActivePresetId] = useState<string>('workshop');

  const theme = getStudioThemePalette(themeId);
  const scaleDelta = TYPOGRAPHY_SCALES.find((s) => s.id === typeScale)?.delta ?? 0;

  // 1. Social Feed Post State
  const [postLayout, setPostLayout] = useState<SocialPostLayoutId>('editorial_poster');
  const [feedRatio, setFeedRatio] = useState<SocialFeedRatio>('4:5');
  const [postTag, setPostTag] = useState(SOCIAL_CAMPAIGN_PRESETS[0].kicker);
  const [postDate, setPostDate] = useState(SOCIAL_CAMPAIGN_PRESETS[0].dateLabel);
  const [postTitle, setPostTitle] = useState(SOCIAL_CAMPAIGN_PRESETS[0].title);
  const [postDesc, setPostDesc] = useState(SOCIAL_CAMPAIGN_PRESETS[0].desc);
  const [postFooter, setPostFooter] = useState(SOCIAL_CAMPAIGN_PRESETS[0].locationTime);
  const [postSpeaker, setPostSpeaker] = useState(SOCIAL_CAMPAIGN_PRESETS[0].speakerName);
  const [postSpeakerRole, setPostSpeakerRole] = useState(SOCIAL_CAMPAIGN_PRESETS[0].speakerRole);
  const [postStatNumber, setPostStatNumber] = useState(SOCIAL_CAMPAIGN_PRESETS[0].statNumber);
  const [postStatLabel, setPostStatLabel] = useState(SOCIAL_CAMPAIGN_PRESETS[0].statLabel);
  const [postAgenda, setPostAgenda] = useState<[string, string, string]>(
    SOCIAL_CAMPAIGN_PRESETS[0].agendaItems
  );
  const [postCountdownDays, setPostCountdownDays] = useState('04');
  const [postCountdownHours, setPostCountdownHours] = useState('16');
  const [postQrData, setPostQrData] = useState(
    readOnlyShowcase ? SOCIAL_CAMPAIGN_PRESETS[0].suggestedQrData : ''
  );

  // 2. Story 9:16 State
  const [storyLayout, setStoryLayout] = useState<SocialStoryLayoutId>('story_event');
  const [storyTitle, setStoryTitle] = useState(SOCIAL_CAMPAIGN_PRESETS[0].storyTitle);
  const [storyMeta, setStoryMeta] = useState(SOCIAL_CAMPAIGN_PRESETS[0].storyMeta);
  const [storyCta, setStoryCta] = useState(SOCIAL_CAMPAIGN_PRESETS[0].storyCta);
  const [includeStoryQr, setIncludeStoryQr] = useState(true);
  const [storyQrData, setStoryQrData] = useState(
    readOnlyShowcase ? SOCIAL_CAMPAIGN_PRESETS[0].suggestedQrData : ''
  );

  // 3. Cover 3:1 State
  const [coverTitle, setCoverTitle] = useState('اتحاد طلبة كلية تقنية المعلومات');
  const [coverSub, setCoverSub] = useState('منظومة الابتكار والأنشطة الأكاديمية · جامعة سبها');
  const [coverBadge, setCoverBadge] = useState('ITSU · SEBHA UNIVERSITY · 2026');
  const [coverQrData, setCoverQrData] = useState(
    readOnlyShowcase ? OFFICIAL_PORTAL_URL : ''
  );

  // 4. 8-Slide 16:9 Presentation Deck State
  const [activeSlideId, setActiveSlideId] = useState<SlideLayoutId>('slide_cover');
  const [slideKicker, setSlideKicker] = useState('العرض الرسمي · اتحاد الطلبة 2026');
  const [slideTitle, setSlideTitle] = useState(SOCIAL_CAMPAIGN_PRESETS[0].slideTitle);
  const [slideSub, setSlideSub] = useState(SOCIAL_CAMPAIGN_PRESETS[0].slideSubtitle);
  const [slideBullets, setSlideBullets] = useState<[string, string, string, string]>([
    'تمكين الطلبة من المهارات التقنية والبحثية الحديثة',
    'تحكيم شفاف لخطط المبادرات وإدارة المهام باللجان',
    'أرشفة فورية ومطبوعات معيارية متكاملة للهوية',
    'إصدار بطاقات مشاركة ذكية برمز QR قابل للتحقق',
  ]);
  const [slideStat1Val, setSlideStat1Val] = useState('94%');
  const [slideStat1Lbl, setSlideStat1Lbl] = useState('معدل الرضا الطلابي');
  const [slideStat2Val, setSlideStat2Val] = useState('+420');
  const [slideStat2Lbl, setSlideStat2Lbl] = useState('طالب مشارك ومستفيد');
  const [slideStat3Val, setSlideStat3LblVal] = useState('14');
  const [slideStat3Lbl, setSlideStat3Lbl] = useState('مبادرة وورشة منجزة');
  const [slideTrackALabel, setSlideTrackALabel] = useState('المسار التدريبي والمهني');
  const [slideTrackADesc, setSlideTrackADesc] = useState(
    'ورش عملية مكثفة في الشبكات والبرمجة والذكاء الاصطناعي بشهادات رقمية.'
  );
  const [slideTrackBLabel, setSlideTrackBLabel] = useState('مسار المبادرات والابتكار');
  const [slideTrackBDesc, setSlideTrackBDesc] = useState(
    'دعم مشاريع التخرج والمسابقات التقنية وتمويل الأنشطة الطلابية عبر اللجان.'
  );
  const [slideQuoteText, setSlideQuoteText] = useState(
    'نعمل على بناء بيئة طلابية منتجة تضع التخصص التقني في خدمة الكلية والمجتمع.'
  );
  const [slideClosingUrl, setSlideClosingUrl] = useState(OFFICIAL_PORTAL_DISPLAY);
  const [slideQrData, setSlideQrData] = useState(
    readOnlyShowcase ? OFFICIAL_PORTAL_URL : ''
  );

  // Refs for PNG / SVG / PDF printing
  const feedSvgRef = useRef<SVGSVGElement>(null);
  const feedPrintRef = useRef<HTMLDivElement>(null);
  const storySvgRef = useRef<SVGSVGElement>(null);
  const storyPrintRef = useRef<HTMLDivElement>(null);
  const coverSvgRef = useRef<SVGSVGElement>(null);
  const coverPrintRef = useRef<HTMLDivElement>(null);
  const slideSvgRef = useRef<SVGSVGElement>(null);
  const slidePrintRef = useRef<HTMLDivElement>(null);
  const fullDeckPrintRef = useRef<HTMLDivElement>(null);

  const notify = (msg: string) => {
    if (onFeedback) onFeedback(msg);
  };

  const applyPreset = (presetId: string) => {
    const found = SOCIAL_CAMPAIGN_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePresetId(found.id);
    setPostTag(found.kicker);
    setPostDate(found.dateLabel);
    setPostTitle(found.title);
    setPostDesc(found.desc);
    setPostFooter(found.locationTime);
    setPostSpeaker(found.speakerName);
    setPostSpeakerRole(found.speakerRole);
    setPostStatNumber(found.statNumber);
    setPostStatLabel(found.statLabel);
    setPostAgenda(found.agendaItems);
    setStoryTitle(found.storyTitle);
    setStoryMeta(found.storyMeta);
    setStoryCta(found.storyCta);
    setSlideTitle(found.slideTitle);
    setSlideSub(found.slideSubtitle);
    if (readOnlyShowcase) {
      setPostQrData(found.suggestedQrData);
      setStoryQrData(found.suggestedQrData);
      setSlideQrData(found.suggestedQrData);
    }
    notify(`تم تطبيق قالب «${found.label}» عبر المنشورات والعروض التقديمية.`);
  };

  const handleExportPng = async (
    svgEl: SVGSVGElement | null,
    name: string,
    w: number,
    h: number
  ) => {
    if (await downloadSvgElementAsPng(svgEl, name, w, h)) {
      notify(`تم تصدير (${name}.png) بأبعاد ${w}×${h} بدقة واضحة.`);
    }
  };

  const handlePrint = async (
    el: HTMLElement | null,
    format: PrintFormatId,
    title: string,
    message: string
  ) => {
    if (!onPrintElement) return;
    await onPrintElement(el, format, title, message);
  };

  return (
    <div className="space-y-6">
      {/* Studio Design Control Bar */}
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
              نظام النشر الرقمي والعروض التقديمية (21 قالباً × 8 سمات × 6 خلفيات)
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
              منشورات التواصل الاحترافية، القصص (9:16)، الأغطية، وعرض الـ 8 شرائح (16:9)
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              7 تخطيطات للمنشورات بـ 3 مقاسات (4:5 و1:1 و16:9)، و5 تخطيطات للقصص، و8 شرائح عروض متكاملة مع صناعة رمز QR تلقائياً بمجرد إدخال بياناته.
            </p>
          </div>

          <div className="flex flex-wrap sm:inline-flex items-center p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] gap-1 sm:gap-0 shrink-0">
            {[
              { id: 'all', label: 'الكل (21)', icon: LayoutGrid },
              { id: 'social', label: 'المنشورات والقصص', icon: Smartphone },
              { id: 'slides', label: 'العروض التقديمية (8)', icon: MonitorPlay },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStudioFilter(item.id as StudioFilter)}
                  className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                    studioFilter === item.id
                      ? 'bg-white dark:bg-[#162D4C] text-[#0F172A] dark:text-white shadow-sm'
                      : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual Themes (8), Textures (6), Frame Variants (4), Type Scales (3), Presets (6) */}
        <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#203959] grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-6 space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              <Palette className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
              <span>1. السمة اللونية (8 أنماط):</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {STUDIO_VISUAL_THEMES.map((t) => {
                const active = t.id === themeId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setThemeId(t.id)}
                    className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                        : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#0F172A] dark:text-[#E2E8F0] border-[#E2E8F0] dark:border-[#203959] hover:border-[#94A3B8] dark:hover:border-[#475569]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-white/40 shrink-0"
                      style={{ background: `linear-gradient(135deg, ${t.bg} 50%, ${t.accent} 50%)` }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="xl:col-span-6 space-y-3">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                2. نسيج الخلفية الهندسي (6 خيارات):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {BACKDROP_TEXTURES.map((tex) => (
                  <button
                    key={tex.id}
                    type="button"
                    onClick={() => setBackdropTex(tex.id)}
                    className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors ${
                      backdropTex === tex.id
                        ? 'bg-[#0284C7] text-white border-[#0284C7]'
                        : 'bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155] hover:text-[#0F172A] dark:hover:text-white'
                    }`}
                  >
                    {tex.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="text-[11px] font-bold text-[#0F172A] dark:text-[#E2E8F0]">3. إطار التكوين (4 أنماط):</div>
                <div className="flex flex-wrap gap-1">
                  {FRAME_VARIANTS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFrameVariant(f.id)}
                      className={`px-2 py-1 rounded border text-[11px] font-semibold ${
                        frameVariant === f.id
                          ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                          : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[11px] font-bold text-[#0F172A] dark:text-[#E2E8F0]">4. سلم الخط (3 مقاسات):</div>
                <div className="flex flex-wrap gap-1">
                  {TYPOGRAPHY_SCALES.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setTypeScale(sc.id)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold ${
                        typeScale === sc.id
                          ? 'bg-[#047857] text-white border-[#047857]'
                          : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {!readOnlyShowcase && (
            <div className="xl:col-span-12 space-y-2 pt-3 border-t border-[#E2E8F0] dark:border-[#203959]">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                <Sparkles className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
                <span>تعبئة سريعة لحملات جاهزة (6 قوالب محتوى):</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SOCIAL_CAMPAIGN_PRESETS.map((p) => {
                  const active = p.id === activePresetId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyPreset(p.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#ECFDF5] dark:bg-[#059669]/20 text-[#047857] dark:text-[#34D399] border-[#047857] dark:border-[#34D399]'
                          : 'bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#203959] hover:border-[#94A3B8] dark:hover:border-[#475569]'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" aria-hidden="true" />}
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SECTION A: Social Media Posts, Stories & Cover */}
      {(studioFilter === 'all' || studioFilter === 'social') && (
        <SocialMediaStudioSection
          uid={uid}
          readOnlyShowcase={readOnlyShowcase}
          theme={theme}
          backdropTex={backdropTex}
          frameVariant={frameVariant}
          scaleDelta={scaleDelta}
          activePresetId={activePresetId}
          postLayout={postLayout}
          setPostLayout={setPostLayout}
          feedRatio={feedRatio}
          setFeedRatio={setFeedRatio}
          postTag={postTag}
          setPostTag={setPostTag}
          postDate={postDate}
          setPostDate={setPostDate}
          postTitle={postTitle}
          setPostTitle={setPostTitle}
          postDesc={postDesc}
          setPostDesc={setPostDesc}
          postFooter={postFooter}
          setPostFooter={setPostFooter}
          postSpeaker={postSpeaker}
          setPostSpeaker={setPostSpeaker}
          postSpeakerRole={postSpeakerRole}
          setPostSpeakerRole={setPostSpeakerRole}
          postStatNumber={postStatNumber}
          setPostStatNumber={setPostStatNumber}
          postStatLabel={postStatLabel}
          setPostStatLabel={setPostStatLabel}
          postAgenda={postAgenda}
          postCountdownDays={postCountdownDays}
          setPostCountdownDays={setPostCountdownDays}
          postCountdownHours={postCountdownHours}
          setPostCountdownHours={setPostCountdownHours}
          postQrData={postQrData}
          setPostQrData={setPostQrData}
          storyLayout={storyLayout}
          setStoryLayout={setStoryLayout}
          storyTitle={storyTitle}
          setStoryTitle={setStoryTitle}
          storyMeta={storyMeta}
          setStoryMeta={setStoryMeta}
          storyCta={storyCta}
          setStoryCta={setStoryCta}
          includeStoryQr={includeStoryQr}
          setIncludeStoryQr={setIncludeStoryQr}
          storyQrData={storyQrData}
          setStoryQrData={setStoryQrData}
          coverTitle={coverTitle}
          setCoverTitle={setCoverTitle}
          coverSub={coverSub}
          setCoverSub={setCoverSub}
          coverBadge={coverBadge}
          setCoverBadge={setCoverBadge}
          coverQrData={coverQrData}
          setCoverQrData={setCoverQrData}
          feedSvgRef={feedSvgRef}
          feedPrintRef={feedPrintRef}
          storySvgRef={storySvgRef}
          storyPrintRef={storyPrintRef}
          coverSvgRef={coverSvgRef}
          coverPrintRef={coverPrintRef}
          onExportPng={handleExportPng}
          onPrint={handlePrint}
          hasPrintHandler={Boolean(onPrintElement)}
        />
      )}

      {/* SECTION B: 8-Slide 16:9 Presentation Deck */}
      {(studioFilter === 'all' || studioFilter === 'slides') && (
        <PresentationDeckSection
          uid={uid}
          readOnlyShowcase={readOnlyShowcase}
          theme={theme}
          backdropTex={backdropTex}
          frameVariant={frameVariant}
          scaleDelta={scaleDelta}
          activeSlideId={activeSlideId}
          setActiveSlideId={setActiveSlideId}
          slideKicker={slideKicker}
          setSlideKicker={setSlideKicker}
          slideTitle={slideTitle}
          setSlideTitle={setSlideTitle}
          slideSub={slideSub}
          setSlideSub={setSlideSub}
          slideBullets={slideBullets}
          setSlideBullets={setSlideBullets}
          slideStat1Val={slideStat1Val}
          setSlideStat1Val={setSlideStat1Val}
          slideStat1Lbl={slideStat1Lbl}
          setSlideStat1Lbl={setSlideStat1Lbl}
          slideStat2Val={slideStat2Val}
          setSlideStat2Val={setSlideStat2Val}
          slideStat2Lbl={slideStat2Lbl}
          setSlideStat2Lbl={setSlideStat2Lbl}
          slideStat3Val={slideStat3Val}
          setSlideStat3LblVal={setSlideStat3LblVal}
          slideStat3Lbl={slideStat3Lbl}
          setSlideStat3Lbl={setSlideStat3Lbl}
          slideTrackALabel={slideTrackALabel}
          setSlideTrackALabel={setSlideTrackALabel}
          slideTrackADesc={slideTrackADesc}
          setSlideTrackADesc={setSlideTrackADesc}
          slideTrackBLabel={slideTrackBLabel}
          setSlideTrackBLabel={setSlideTrackBLabel}
          slideTrackBDesc={slideTrackBDesc}
          setSlideTrackBDesc={setSlideTrackBDesc}
          postSpeaker={postSpeaker}
          slideQuoteText={slideQuoteText}
          setSlideQuoteText={setSlideQuoteText}
          slideClosingUrl={slideClosingUrl}
          setSlideClosingUrl={setSlideClosingUrl}
          slideQrData={slideQrData}
          setSlideQrData={setSlideQrData}
          slideSvgRef={slideSvgRef}
          slidePrintRef={slidePrintRef}
          fullDeckPrintRef={fullDeckPrintRef}
          onExportPng={handleExportPng}
          onPrint={handlePrint}
          hasPrintHandler={Boolean(onPrintElement)}
        />
      )}
    </div>
  );
}
