import {
  Check,
  FileText,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  MonitorPlay,
  Palette,
  QrCode,
  Sparkles,
  Smartphone,
} from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { OFFICIAL_PORTAL_DISPLAY, OFFICIAL_PORTAL_URL } from '../utils/cardVerification';
import {
  downloadSvgElementAsPng,
  downloadSvgElementAsSvg,
  wrapSvgTextLines,
  type PrintFormatId,
} from '../utils/printSystem';
import {
  BACKDROP_TEXTURES,
  FRAME_VARIANTS,
  SLIDE_LAYOUT_TEMPLATES,
  SOCIAL_CAMPAIGN_PRESETS,
  SOCIAL_POST_LAYOUTS,
  SOCIAL_STORY_LAYOUTS,
  STUDIO_VISUAL_THEMES,
  TYPOGRAPHY_SCALES,
  getStudioThemePalette,
  resolveSocialFeedDimensions,
  type BackdropTextureId,
  type FrameVariantId,
  type SlideLayoutId,
  type SocialFeedRatio,
  type SocialPostLayoutId,
  type SocialStoryLayoutId,
  type StudioThemePalette,
  type StudioVisualThemeId,
  type TypographyScaleId,
} from '../utils/socialSlidesPresets';
import { EmbeddedDynamicQrSlot, type ItsuMarkAppearance } from './ItsuBrand';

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

const rtl = (txt: string) => `\u2067${txt}\u2069`;

function StudioLogoMarkSvg({
  x = 0,
  y = 0,
  scale = 1,
  appearance = 'color',
}: {
  x?: number;
  y?: number;
  scale?: number;
  appearance?: ItsuMarkAppearance;
}) {
  const isMonoLight = appearance === 'mono-light';
  const isMonoDark = appearance === 'mono-dark';

  const hexFill = isMonoLight ? '#0F172A' : '#FFFFFF';
  const hexStroke = isMonoLight ? '#FFFFFF' : '#0F172A';
  const nodeFill = isMonoLight ? '#FFFFFF' : isMonoDark ? '#0F172A' : '#0284C7';
  const circuitColor = isMonoLight ? '#FFFFFF' : '#0F172A';
  const chevronPrimary = isMonoLight ? '#FFFFFF' : isMonoDark ? '#0F172A' : '#10B981';
  const chevronBevel = isMonoLight ? '#E2E8F0' : isMonoDark ? '#0F172A' : '#059669';
  const chevronHalo = isMonoLight ? '#0F172A' : '#FFFFFF';

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <polygon
        points="32,4.5 56,18.2 56,45.8 32,59.5 8,45.8 8,18.2"
        fill={hexFill}
        stroke={hexStroke}
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
      <g
        stroke={circuitColor}
        strokeWidth="1.5"
        strokeDasharray="2.3 2.1"
        strokeLinecap="round"
        strokeOpacity={isMonoLight ? 0.9 : 0.82}
      >
        <line x1="32" y1="15.5" x2="20" y2="24.5" />
        <line x1="32" y1="15.5" x2="44" y2="24.5" />
        <line x1="20" y1="24.5" x2="12.5" y2="41" />
        <line x1="44" y1="24.5" x2="51.5" y2="41" />
        <line x1="20" y1="24.5" x2="32" y2="46.8" />
        <line x1="44" y1="24.5" x2="32" y2="46.8" />
        <line x1="32" y1="46.8" x2="14" y2="43.5" />
        <line x1="32" y1="46.8" x2="50" y2="43.5" />
      </g>
      <circle cx="32" cy="15.5" r="2.75" fill={nodeFill} />
      <circle cx="20" cy="24.5" r="2.75" fill={nodeFill} />
      <circle cx="44" cy="24.5" r="2.75" fill={nodeFill} />
      <circle cx="32" cy="46.8" r="2.75" fill={nodeFill} />
      <path
        d="M11 40.6 L32 22.8 L53 40.6 L53 47.4 L32 30.0 L11 47.4 Z"
        fill={chevronHalo}
        stroke={chevronHalo}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M11 40.6 L32 22.8 L53 40.6 L53 46.6 L32 29.4 L11 46.6 Z"
        fill={chevronPrimary}
        strokeLinejoin="round"
      />
      {!isMonoDark && !isMonoLight && (
        <path
          d="M11 44.3 L32 27.3 L53 44.3 L53 46.8 L32 29.9 L11 46.8 Z"
          fill={chevronBevel}
        />
      )}
    </g>
  );
}

/** Supports 6 distinct geometric architectural textures + subtle spotlight glow */
function EditorialBackdropDefs({
  uid,
  theme,
}: {
  uid: string;
  theme: StudioThemePalette;
}) {
  const strokeOp = theme.isDark ? 0.55 : 0.72;
  return (
    <defs>
      <pattern id={`tex-grid-${uid}`} width="24" height="24" patternUnits="userSpaceOnUse">
        <path
          d="M 24 0 L 0 0 0 24"
          fill="none"
          stroke={theme.gridColor}
          strokeWidth="0.65"
          strokeOpacity={strokeOp}
        />
      </pattern>
      <pattern id={`tex-dots-${uid}`} width="16" height="16" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="1.15" fill={theme.accent} fillOpacity={theme.isDark ? 0.22 : 0.18} />
      </pattern>
      <pattern id={`tex-hex-${uid}`} width="36" height="31.2" patternUnits="userSpaceOnUse">
        <polygon
          points="18,1 34,10 34,21 18,30 2,21 2,10"
          fill="none"
          stroke={theme.gridColor}
          strokeWidth="0.7"
          strokeOpacity={strokeOp}
        />
      </pattern>
      <pattern
        id={`tex-diag-${uid}`}
        width="16"
        height="16"
        patternTransform="rotate(35)"
        patternUnits="userSpaceOnUse"
      >
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="16"
          stroke={theme.gridColor}
          strokeWidth="1.2"
          strokeOpacity={strokeOp}
        />
      </pattern>
      <radialGradient id={`glow-${uid}`} cx="18%" cy="14%" r="72%">
        <stop offset="0%" stopColor={theme.accent} stopOpacity={theme.isDark ? 0.18 : 0.09} />
        <stop offset="65%" stopColor={theme.secondaryAccent} stopOpacity={theme.isDark ? 0.08 : 0.03} />
        <stop offset="100%" stopColor={theme.bg} stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

function StudioBackdropLayer({
  uid,
  width,
  height,
  theme,
  texture,
  frame,
}: {
  uid: string;
  width: number;
  height: number;
  theme: StudioThemePalette;
  texture: BackdropTextureId;
  frame: FrameVariantId;
}) {
  const patternUrl =
    texture === 'grid'
      ? `url(#tex-grid-${uid})`
      : texture === 'dots'
        ? `url(#tex-dots-${uid})`
        : texture === 'hex_mesh'
          ? `url(#tex-hex-${uid})`
          : texture === 'diagonal'
            ? `url(#tex-diag-${uid})`
            : null;

  return (
    <g pointerEvents="none">
      <rect width={width} height={height} fill={theme.bg} />
      {patternUrl && <rect width={width} height={height} fill={patternUrl} />}
      {texture === 'rings' && (
        <g fill="none" stroke={theme.accent} strokeOpacity={theme.isDark ? 0.16 : 0.12}>
          <circle cx={width * 0.16} cy={height * 0.84} r={Math.min(width, height) * 0.24} strokeWidth="1" />
          <circle cx={width * 0.16} cy={height * 0.84} r={Math.min(width, height) * 0.42} strokeWidth="0.9" strokeDasharray="5 4" />
          <circle cx={width * 0.86} cy={height * 0.18} r={Math.min(width, height) * 0.28} strokeWidth="0.9" />
        </g>
      )}
      <rect width={width} height={height} fill={`url(#glow-${uid})`} />

      {/* Decorative institutional hex outline */}
      <g opacity={theme.isDark ? 0.14 : 0.09}>
        <polygon
          points="32,4.5 56,18.2 56,45.8 32,59.5 8,45.8 8,18.2"
          transform={`translate(${width - 115}, ${height - 115}) scale(1.85)`}
          fill="none"
          stroke={theme.accent}
          strokeWidth="1.5"
        />
      </g>

      {/* Selected Frame Chrome */}
      {frame === 'top_bar' && (
        <>
          <rect x="0" y="0" width={width} height="6" fill={theme.accent} />
          <rect x="0" y="0" width={Math.round(width * 0.36)} height="6" fill={theme.secondaryAccent} />
          <rect
            x="10"
            y="10"
            width={width - 20}
            height={height - 20}
            rx="12"
            fill="none"
            stroke={theme.surfaceBorder}
            strokeOpacity="0.65"
            strokeWidth="1"
          />
        </>
      )}
      {frame === 'side_rail' && (
        <>
          <rect x={width - 10} y="0" width="10" height={height} fill={theme.accent} />
          <rect x={width - 10} y={Math.round(height * 0.58)} width="10" height={Math.round(height * 0.42)} fill={theme.secondaryAccent} />
          <rect
            x="12"
            y="12"
            width={width - 30}
            height={height - 24}
            rx="10"
            fill="none"
            stroke={theme.surfaceBorder}
            strokeOpacity="0.65"
            strokeWidth="1"
          />
        </>
      )}
      {frame === 'double_border' && (
        <>
          <rect
            x="10"
            y="10"
            width={width - 20}
            height={height - 20}
            rx="10"
            fill="none"
            stroke={theme.accent}
            strokeWidth="1.5"
          />
          <rect
            x="16"
            y="16"
            width={width - 32}
            height={height - 32}
            rx="7"
            fill="none"
            stroke={theme.secondaryAccent}
            strokeOpacity="0.65"
            strokeWidth="0.9"
          />
        </>
      )}
      {frame === 'minimal' && (
        <line
          x1="24"
          y1={height - 14}
          x2={width - 24}
          y2={height - 14}
          stroke={theme.surfaceBorder}
          strokeWidth="1"
        />
      )}
    </g>
  );
}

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

  // 1. Social Feed Post State (7 layouts × 3 ratios + dynamic QR)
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

  // 2. Story 9:16 State (5 layouts + dynamic QR)
  const [storyLayout, setStoryLayout] = useState<SocialStoryLayoutId>('story_event');
  const [storyTitle, setStoryTitle] = useState(SOCIAL_CAMPAIGN_PRESETS[0].storyTitle);
  const [storyMeta, setStoryMeta] = useState(SOCIAL_CAMPAIGN_PRESETS[0].storyMeta);
  const [storyCta, setStoryCta] = useState(SOCIAL_CAMPAIGN_PRESETS[0].storyCta);
  const [includeStoryQr, setIncludeStoryQr] = useState(true);
  const [storyQrData, setStoryQrData] = useState(
    readOnlyShowcase ? SOCIAL_CAMPAIGN_PRESETS[0].suggestedQrData : ''
  );

  // 3. Cover 3:1 State + dynamic QR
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

  const feedDim = resolveSocialFeedDimensions(feedRatio);
  const isFeedLandscape = feedRatio === '16:9';

  const postTitleLines = wrapSvgTextLines(
    postTitle,
    isFeedLandscape ? 26 : feedRatio === '1:1' ? 24 : 21,
    3
  );
  const postDescLines = wrapSvgTextLines(postDesc, isFeedLandscape ? 42 : 34, 3);
  const storyTitleLines = wrapSvgTextLines(storyTitle, 16, 3);
  const slideTitleLines = wrapSvgTextLines(slideTitle, 30, 2);
  const slideQuoteLines = wrapSvgTextLines(slideQuoteText, 38, 3);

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

  /** Reusable 16:9 Slide renderer across both Interactive Editor and Multi-Slide PDF Deck */
  const renderSlideSvg = (
    slideId: SlideLayoutId,
    slideUid: string,
    refObj?: React.RefObject<SVGSVGElement | null>,
    compactLabel?: string
  ) => {
    const activeMeta =
      SLIDE_LAYOUT_TEMPLATES.find((s) => s.id === slideId) ?? SLIDE_LAYOUT_TEMPLATES[0];
    return (
      <svg
        ref={refObj}
        viewBox="0 0 640 360"
        direction="ltr"
        style={{ direction: 'ltr' }}
        className="w-full"
        role="img"
        aria-label={compactLabel ?? `شريحة ${activeMeta.label}`}
      >
        <EditorialBackdropDefs uid={slideUid} theme={theme} />
        <StudioBackdropLayer
          uid={slideUid}
          width={640}
          height={360}
          theme={theme}
          texture={backdropTex}
          frame={frameVariant}
        />

        {/* Slide Top Running Header */}
        <StudioLogoMarkSvg appearance={theme.logoAppearance} x={568} y={22} scale={0.68} />
        <text
          x="558"
          y="40"
          textAnchor="end"
          fill={theme.ink}
          fontSize="12"
          fontWeight="800"
          fontFamily="Cairo, sans-serif"
        >
          اتحاد طلبة كلية تقنية المعلومات · ITSU
        </text>
        <text
          x="558"
          y="55"
          textAnchor="end"
          fill={theme.muted}
          fontSize="9.5"
          fontFamily="Cairo, sans-serif"
        >
          {slideKicker}
        </text>
        <rect
          x="26"
          y="24"
          width="74"
          height="22"
          rx="5"
          fill={theme.surface}
          stroke={theme.surfaceBorder}
          strokeWidth="1"
        />
        <text
          x="63"
          y="38.5"
          textAnchor="middle"
          fill={theme.accent}
          fontSize="9.5"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
        >
          {activeMeta.indexLabel} / 08
        </text>

        {/* SLIDE 1: Cover */}
        {slideId === 'slide_cover' && (
          <g>
            <rect
              x="26"
              y="88"
              width="588"
              height="208"
              rx="14"
              fill={theme.surface}
              stroke={theme.surfaceBorder}
              strokeWidth="1.2"
            />
            <rect x="602" y="108" width="12" height="168" rx="4" fill={theme.accent} />
            <rect x="462" y="114" width="124" height="22" rx="4" fill={theme.secondaryAccent} />
            <text
              x="524"
              y="128.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="10"
              fontWeight="700"
              fontFamily="Cairo, sans-serif"
            >
              عرض تقديمي معتمد
            </text>
            {slideTitleLines.map((line, i) => (
              <text
                key={`sc-${i}`}
                x="586"
                y={172 + scaleDelta + i * 34}
                textAnchor="end"
                fill={theme.ink}
                fontSize={24 + scaleDelta}
                fontWeight="800"
                fontFamily="Cairo, sans-serif"
              >
                {line}
              </text>
            ))}
            <text
              x="586"
              y={184 + slideTitleLines.length * 34}
              textAnchor="end"
              fill={theme.muted}
              fontSize="13"
              fontFamily="Cairo, sans-serif"
            >
              {slideSub}
            </text>
            <line
              x1="60"
              y1="268"
              x2="586"
              y2="268"
              stroke={theme.surfaceBorder}
              strokeWidth="1"
            />
            <text
              x="60"
              y="285"
              textAnchor="start"
              fill={theme.accent}
              fontSize="10.5"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              FACULTY OF INFORMATION TECHNOLOGY · SEBHA UNIVERSITY
            </text>
          </g>
        )}

        {/* SLIDE 2: Agenda */}
        {slideId === 'slide_agenda' && (
          <g>
            <text
              x="610"
              y="98"
              textAnchor="end"
              fill={theme.ink}
              fontSize={20 + scaleDelta}
              fontWeight="800"
              fontFamily="Cairo, sans-serif"
            >
              محاور وجدول أعمال العرض
            </text>
            {slideBullets.map((item, idx) => {
              const col = idx % 2;
              const row = Math.floor(idx / 2);
              const bx = col === 0 ? 324 : 26;
              const by = 118 + row * 94;
              return (
                <g key={`ag-${idx}`}>
                  <rect
                    x={bx}
                    y={by}
                    width="290"
                    height="80"
                    rx="10"
                    fill={theme.surface}
                    stroke={theme.surfaceBorder}
                    strokeWidth="1.2"
                  />
                  <rect
                    x={bx + 240}
                    y={by + 16}
                    width="34"
                    height="26"
                    rx="6"
                    fill={idx % 2 === 0 ? theme.accent : theme.secondaryAccent}
                  />
                  <text
                    x={bx + 257}
                    y={by + 33}
                    textAnchor="middle"
                    fill={idx % 2 === 0 ? theme.accentInk : '#FFFFFF'}
                    fontSize="12"
                    fontWeight="800"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    0{idx + 1}
                  </text>
                  <text
                    x={bx + 228}
                    y={by + 45}
                    textAnchor="end"
                    fill={theme.ink}
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="Cairo, sans-serif"
                  >
                    {item.slice(0, 34)}
                  </text>
                  <text
                    x={bx + 228}
                    y={by + 64}
                    textAnchor="end"
                    fill={theme.muted}
                    fontSize="10"
                    fontFamily="Cairo, sans-serif"
                  >
                    {item.length > 34 ? item.slice(34, 68) : 'تنفيذ مجدول وفق مؤشرات اللجنة'}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {/* SLIDE 3: Metrics */}
        {slideId === 'slide_metrics' && (
          <g>
            <text
              x="610"
              y="98"
              textAnchor="end"
              fill={theme.ink}
              fontSize={20 + scaleDelta}
              fontWeight="800"
              fontFamily="Cairo, sans-serif"
            >
              مؤشرات الأداء والمنجزات الكمية
            </text>
            {[
              { x: 422, val: slideStat1Val, lbl: slideStat1Lbl, color: theme.accent },
              { x: 224, val: slideStat2Val, lbl: slideStat2Lbl, color: theme.secondaryAccent },
              { x: 26, val: slideStat3Val, lbl: slideStat3Lbl, color: theme.accent },
            ].map((card, i) => (
              <g key={`sm-${i}`}>
                <rect
                  x={card.x}
                  y="120"
                  width="186"
                  height="150"
                  rx="12"
                  fill={theme.surface}
                  stroke={theme.surfaceBorder}
                  strokeWidth="1.2"
                />
                <rect x={card.x} y="120" width="186" height="5" fill={card.color} />
                <text
                  x={card.x + 93}
                  y="194"
                  textAnchor="middle"
                  fill={card.color}
                  fontSize="34"
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {card.val}
                </text>
                <text
                  x={card.x + 93}
                  y="230"
                  textAnchor="middle"
                  fill={theme.ink}
                  fontSize="12"
                  fontWeight="700"
                  fontFamily="Cairo, sans-serif"
                >
                  {card.lbl}
                </text>
                <rect
                  x={card.x + 28}
                  y="246"
                  width="130"
                  height="5"
                  rx="2.5"
                  fill={theme.gridColor}
                />
                <rect
                  x={card.x + 28}
                  y="246"
                  width={95 + i * 12}
                  height="5"
                  rx="2.5"
                  fill={card.color}
                />
              </g>
            ))}
            <rect
              x="26"
              y="286"
              width="582"
              height="34"
              rx="8"
              fill={theme.surface}
              stroke={theme.surfaceBorder}
              strokeWidth="1"
            />
            <text
              x="592"
              y="307"
              textAnchor="end"
              fill={theme.muted}
              fontSize="11"
              fontFamily="Cairo, sans-serif"
            >
              المؤشرات مستخرجة من السجل الموثق للأنشطة واللجان التطوعية بالاتحاد
            </text>
          </g>
        )}

        {/* SLIDE 4: Comparison */}
        {slideId === 'slide_comparison' && (
          <g>
            <text
              x="610"
              y="98"
              textAnchor="end"
              fill={theme.ink}
              fontSize={20 + scaleDelta}
              fontWeight="800"
              fontFamily="Cairo, sans-serif"
            >
              مسارات التنفيذ والمقارنة المنهجية
            </text>
            <rect
              x="326"
              y="120"
              width="284"
              height="194"
              rx="12"
              fill={theme.surface}
              stroke={theme.accent}
              strokeWidth="1.4"
            />
            <rect x="326" y="120" width="284" height="36" fill={theme.accent} />
            <text
              x="592"
              y="142"
              textAnchor="end"
              fill={theme.accentInk}
              fontSize="13.5"
              fontWeight="800"
              fontFamily="Cairo, sans-serif"
            >
              {slideTrackALabel}
            </text>
            {wrapSvgTextLines(slideTrackADesc, 31, 4).map((l, idx) => (
              <text
                key={`ta-${idx}`}
                x="592"
                y={184 + idx * 24}
                textAnchor="end"
                fill={theme.ink}
                fontSize="12.5"
                fontFamily="Cairo, sans-serif"
              >
                {l}
              </text>
            ))}

            <rect
              x="28"
              y="120"
              width="284"
              height="194"
              rx="12"
              fill={theme.surface}
              stroke={theme.secondaryAccent}
              strokeWidth="1.4"
            />
            <rect x="28" y="120" width="284" height="36" fill={theme.secondaryAccent} />
            <text
              x="294"
              y="142"
              textAnchor="end"
              fill="#FFFFFF"
              fontSize="13.5"
              fontWeight="800"
              fontFamily="Cairo, sans-serif"
            >
              {slideTrackBLabel}
            </text>
            {wrapSvgTextLines(slideTrackBDesc, 31, 4).map((l, idx) => (
              <text
                key={`tb-${idx}`}
                x="294"
                y={184 + idx * 24}
                textAnchor="end"
                fill={theme.ink}
                fontSize="12.5"
                fontFamily="Cairo, sans-serif"
              >
                {l}
              </text>
            ))}
          </g>
        )}

        {/* SLIDE 5: Timeline (NEW) */}
        {slideId === 'slide_timeline' && (
          <g>
            <text
              x="610"
              y="98"
              textAnchor="end"
              fill={theme.ink}
              fontSize={20 + scaleDelta}
              fontWeight="800"
              fontFamily="Cairo, sans-serif"
            >
              خارطة الطريق والخط الزمني للتنفيذ
            </text>
            <line
              x1="80"
              y1="146"
              x2="560"
              y2="146"
              stroke={theme.accent}
              strokeWidth="2.5"
              strokeDasharray="4 4"
            />
            {[
              { x: 472, num: '01', phase: 'الأسبوع 1', txt: slideBullets[0] },
              { x: 324, num: '02', phase: 'الأسبوع 2', txt: slideBullets[1] },
              { x: 176, num: '03', phase: 'الأسبوع 3', txt: slideBullets[2] },
              { x: 28, num: '04', phase: 'الختام', txt: slideBullets[3] },
            ].map((step, idx) => (
              <g key={`tl-${idx}`}>
                <circle
                  cx={step.x + 68}
                  cy="146"
                  r="15"
                  fill={idx % 2 === 0 ? theme.accent : theme.secondaryAccent}
                />
                <text
                  x={step.x + 68}
                  y="150.5"
                  textAnchor="middle"
                  fill={idx % 2 === 0 ? theme.accentInk : '#FFFFFF'}
                  fontSize="11"
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {step.num}
                </text>
                <rect
                  x={step.x}
                  y="174"
                  width="136"
                  height="140"
                  rx="10"
                  fill={theme.surface}
                  stroke={theme.surfaceBorder}
                  strokeWidth="1.2"
                />
                <text
                  x={step.x + 68}
                  y="198"
                  textAnchor="middle"
                  fill={theme.accent}
                  fontSize="10.5"
                  fontWeight="800"
                  fontFamily="Cairo, sans-serif"
                >
                  {step.phase}
                </text>
                {wrapSvgTextLines(step.txt, 17, 4).map((line, li) => (
                  <text
                    key={`tll-${li}`}
                    x={step.x + 68}
                    y={224 + li * 19}
                    textAnchor="middle"
                    fill={theme.ink}
                    fontSize="10.5"
                    fontWeight="600"
                    fontFamily="Cairo, sans-serif"
                  >
                    {line}
                  </text>
                ))}
              </g>
            ))}
          </g>
        )}

        {/* SLIDE 6: Team & Committees (NEW) */}
        {slideId === 'slide_team' && (
          <g>
            <text
              x="610"
              y="98"
              textAnchor="end"
              fill={theme.ink}
              fontSize={20 + scaleDelta}
              fontWeight="800"
              fontFamily="Cairo, sans-serif"
            >
              اللجان المشرفة وفريق التنظيم
            </text>
            {[
              { x: 422, title: 'اللجنة التقنية', head: postSpeaker, role: 'التطوير والبنية الرقمية' },
              { x: 224, title: 'لجنة الأنشطة', head: 'أمين النشاط الطلابي', role: 'التنسيق وإدارة الفعاليات' },
              { x: 26, title: 'اللجنة الإعلامية', head: 'فريق التغطية والتوثيق', role: 'النشر والهوية البصرية' },
            ].map((item, idx) => (
              <g key={`tm-${idx}`}>
                <rect
                  x={item.x}
                  y="120"
                  width="186"
                  height="192"
                  rx="12"
                  fill={theme.surface}
                  stroke={theme.surfaceBorder}
                  strokeWidth="1.2"
                />
                <circle
                  cx={item.x + 93}
                  cy="164"
                  r="24"
                  fill={idx === 1 ? theme.secondaryAccent : theme.accent}
                  fillOpacity="0.16"
                  stroke={idx === 1 ? theme.secondaryAccent : theme.accent}
                  strokeWidth="1.5"
                />
                <text
                  x={item.x + 93}
                  y="169"
                  textAnchor="middle"
                  fill={idx === 1 ? theme.secondaryAccent : theme.accent}
                  fontSize="13"
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  C0{idx + 1}
                </text>
                <text
                  x={item.x + 93}
                  y="214"
                  textAnchor="middle"
                  fill={theme.ink}
                  fontSize="15"
                  fontWeight="800"
                  fontFamily="Cairo, sans-serif"
                >
                  {item.title}
                </text>
                <text
                  x={item.x + 93}
                  y="240"
                  textAnchor="middle"
                  fill={theme.accent}
                  fontSize="11.5"
                  fontWeight="700"
                  fontFamily="Cairo, sans-serif"
                >
                  {item.head}
                </text>
                <text
                  x={item.x + 93}
                  y="268"
                  textAnchor="middle"
                  fill={theme.muted}
                  fontSize="10.5"
                  fontFamily="Cairo, sans-serif"
                >
                  {item.role}
                </text>
              </g>
            ))}
          </g>
        )}

        {/* SLIDE 7: Editorial Quote & Vision (NEW) */}
        {slideId === 'slide_quote' && (
          <g>
            <rect
              x="36"
              y="96"
              width="568"
              height="218"
              rx="14"
              fill={theme.surface}
              stroke={theme.surfaceBorder}
              strokeWidth="1.2"
            />
            <rect x="592" y="120" width="12" height="170" rx="4" fill={theme.secondaryAccent} />
            <text
              x="564"
              y="148"
              textAnchor="end"
              fill={theme.accent}
              fontSize="36"
              fontWeight="800"
              fontFamily="Georgia, serif"
            >
              “
            </text>
            {slideQuoteLines.map((line, i) => (
              <text
                key={`sq-${i}`}
                x="320"
                y={184 + i * 32}
                textAnchor="middle"
                fill={theme.ink}
                fontSize={19 + scaleDelta}
                fontWeight="800"
                fontFamily="Cairo, sans-serif"
              >
                {line}
              </text>
            ))}
            <line
              x1="150"
              y1="274"
              x2="490"
              y2="274"
              stroke={theme.surfaceBorder}
              strokeWidth="1"
            />
            <text
              x="320"
              y="296"
              textAnchor="middle"
              fill={theme.muted}
              fontSize="12"
              fontWeight="700"
              fontFamily="Cairo, sans-serif"
            >
              رؤية اتحاد طلبة كلية تقنية المعلومات · جامعة سبها
            </text>
          </g>
        )}

        {/* SLIDE 8: Closing & Dynamic QR */}
        {slideId === 'slide_closing' && (() => {
          const closingHeadingLines = wrapSvgTextLines('شكراً لحسن استماعكم وتفاعلكم', 20, 2);
          const closingSubLines = wrapSvgTextLines(
            'امسح رمز QR للوصول إلى البوابة الرسمية والتحقق من المبادرات',
            34,
            2
          );
          const subStartY = closingHeadingLines.length > 1 ? 202 : 182;
          return (
            <g>
              <rect
                x="36"
                y="96"
                width="568"
                height="216"
                rx="14"
                fill={theme.surface}
                stroke={theme.surfaceBorder}
                strokeWidth="1.2"
              />
              <StudioLogoMarkSvg appearance={theme.logoAppearance} x={526} y={120} scale={1.0} />
              {closingHeadingLines.map((line, i) => (
                <text
                  key={`sch-${i}`}
                  x="512"
                  y={148 + i * 28}
                  textAnchor="end"
                  fill={theme.ink}
                  fontSize={20 + Math.min(1, scaleDelta)}
                  fontWeight="800"
                  fontFamily="Cairo, sans-serif"
                >
                  {rtl(line)}
                </text>
              ))}
              {closingSubLines.map((line, i) => (
                <text
                  key={`scs-${i}`}
                  x="512"
                  y={subStartY + i * 18}
                  textAnchor="end"
                  fill={theme.muted}
                  fontSize="11.5"
                  fontFamily="Cairo, sans-serif"
                >
                  {rtl(line)}
                </text>
              ))}
              <rect
                x="248"
                y="252"
                width="264"
                height="28"
                rx="6"
                fill={theme.bg}
                stroke={theme.surfaceBorder}
                strokeWidth="1"
              />
              <text
                x="380"
                y="270"
                textAnchor="middle"
                fill={theme.accent}
                fontSize="10.5"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                {slideClosingUrl.slice(0, 36)}
              </text>

              <EmbeddedDynamicQrSlot x={58} y={128} size={112} value={slideQrData} />
              <text
                x="114"
                y="266"
                textAnchor="middle"
                fill={theme.muted}
                fontSize="10"
                fontWeight="700"
                fontFamily="Cairo, sans-serif"
              >
                {slideQrData.trim() ? 'امسح للتفاصيل' : 'موضع QR الشريحة'}
              </text>
            </g>
          );
        })()}

        <text
          x="320"
          y="344"
          textAnchor="middle"
          fill={theme.muted}
          fontSize="9"
          fontFamily="JetBrains Mono, monospace"
        >
          ITSU · SEBHA UNIVERSITY · 16:9 SLIDE SYSTEM
        </text>
      </svg>
    );
  };

  return (
    <div className="space-y-6">
      {/* Studio Design Control Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#0369A1]">
              نظام النشر الرقمي والعروض التقديمية (21 قالباً × 8 سمات × 6 خلفيات)
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0F172A]">
              منشورات التواصل الاحترافية، القصص (9:16)، الأغطية، وعرض الـ 8 شرائح (16:9)
            </h2>
            <p className="text-xs text-[#475569]">
              7 تخطيطات للمنشورات بـ 3 مقاسات (4:5 و1:1 و16:9)، و5 تخطيطات للقصص، و8 شرائح عروض متكاملة مع صناعة رمز QR تلقائياً بمجرد إدخال بياناته.
            </p>
          </div>

          <div className="flex flex-wrap sm:inline-flex items-center p-1 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] gap-1 sm:gap-0 shrink-0">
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
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual Themes (8), Textures (6), Frame Variants (4), Type Scales (3), Presets (6) */}
        <div className="pt-4 border-t border-[#E2E8F0] grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Themes Grid */}
          <div className="xl:col-span-6 space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
              <Palette className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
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
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0] hover:border-[#94A3B8]'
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

          {/* Textures, Frames & Typography Scales */}
          <div className="xl:col-span-6 space-y-3">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#0F172A]">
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
                        : 'bg-white text-[#475569] border-[#CBD5E1] hover:text-[#0F172A]'
                    }`}
                  >
                    {tex.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="text-[11px] font-bold text-[#0F172A]">3. إطار التكوين (4 أنماط):</div>
                <div className="flex flex-wrap gap-1">
                  {FRAME_VARIANTS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFrameVariant(f.id)}
                      className={`px-2 py-1 rounded border text-[11px] font-semibold ${
                        frameVariant === f.id
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-[#F8FAFC] text-[#475569] border-[#CBD5E1]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[11px] font-bold text-[#0F172A]">4. سلم الخط (3 مقاسات):</div>
                <div className="flex flex-wrap gap-1">
                  {TYPOGRAPHY_SCALES.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setTypeScale(sc.id)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold ${
                        typeScale === sc.id
                          ? 'bg-[#047857] text-white border-[#047857]'
                          : 'bg-[#F8FAFC] text-[#475569] border-[#CBD5E1]'
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Content Presets */}
          {!readOnlyShowcase && (
            <div className="xl:col-span-12 space-y-2 pt-3 border-t border-[#E2E8F0]">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                <Sparkles className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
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
                          ? 'bg-[#ECFDF5] text-[#047857] border-[#047857]'
                          : 'bg-white text-[#475569] border-[#E2E8F0] hover:border-[#94A3B8]'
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

      {/* SECTION A: Social Media Posts (7 Layouts), Stories (5 Layouts) & Cover */}
      {(studioFilter === 'all' || studioFilter === 'social') && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* 1. Social Feed Post */}
          <section className="xl:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  1. منشورات شبكات التواصل (7 قوالب × 3 مقاسات)
                </h3>
                <p className="text-xs text-[#475569]">
                  تصدير <span className="font-mono-tabular font-semibold">{feedDim.label} px</span> · مع رمز QR تفاعلي داخل الموضع
                </p>
              </div>
              {!readOnlyShowcase && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void handleExportPng(
                        feedSvgRef.current,
                        `ITSU-${postLayout}-${feedRatio.replace(':', 'x')}`,
                        feedDim.exportWidth,
                        feedDim.exportHeight
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                  >
                    <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>PNG ({feedRatio})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadSvgElementAsSvg(feedSvgRef.current, `ITSU-${postLayout}`)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                  >
                    <span>SVG</span>
                  </button>
                  {onPrintElement && (
                    <button
                      type="button"
                      onClick={() =>
                        void handlePrint(
                          feedPrintRef.current,
                          'a4-portrait',
                          'طباعة / PDF بوستر التواصل الاجتماعي',
                          'طباعة وحفظ البوستر الرقمي على صفحة A4 معزولة.'
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1]"
                    >
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>PDF</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 7 Layout Switcher + Ratio Toggle (4:5 | 1:1 | 16:9) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 flex-1">
                {SOCIAL_POST_LAYOUTS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setPostLayout(l.id)}
                    className={`px-2.5 py-1.5 rounded-lg border text-right transition-colors ${
                      postLayout === l.id
                        ? 'bg-[#F0F9FF] border-[#0284C7] text-[#0369A1]'
                        : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    <div className="text-[11px] font-bold">{l.label}</div>
                    <div className="text-[9.5px] opacity-80 truncate">{l.summary}</div>
                  </button>
                ))}
              </div>

              <div className="inline-flex rounded-lg border border-[#CBD5E1] overflow-hidden shrink-0 self-start">
                {(['4:5', '1:1', '16:9'] as SocialFeedRatio[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setFeedRatio(r)}
                    className={`px-2.5 py-1.5 text-[11px] font-mono-tabular font-bold ${
                      feedRatio === r
                        ? 'bg-[#0F172A] text-white'
                        : 'bg-white text-[#475569] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Editor Fields + Dedicated QR Field */}
            {!readOnlyShowcase && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3">
                <input
                  type="text"
                  value={postTag}
                  aria-label="تصنيف المنشور"
                  onChange={(e) => setPostTag(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-semibold"
                />
                <input
                  type="text"
                  value={postDate}
                  aria-label="تاريخ المنشور"
                  onChange={(e) => setPostDate(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                />
                <input
                  type="text"
                  value={postTitle}
                  aria-label="العنوان الرئيسي للمنشور"
                  onChange={(e) => setPostTitle(e.target.value)}
                  className="sm:col-span-2 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-bold"
                />
                <input
                  type="text"
                  value={postDesc}
                  aria-label="الوصف المختصر للمنشور"
                  onChange={(e) => setPostDesc(e.target.value)}
                  className="sm:col-span-2 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                />
                {postLayout === 'speaker_spotlight' && (
                  <>
                    <input
                      type="text"
                      value={postSpeaker}
                      aria-label="اسم المتحدث"
                      onChange={(e) => setPostSpeaker(e.target.value)}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-semibold"
                    />
                    <input
                      type="text"
                      value={postSpeakerRole}
                      aria-label="صفة المتحدث"
                      onChange={(e) => setPostSpeakerRole(e.target.value)}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                    />
                  </>
                )}
                {(postLayout === 'kpi_spotlight' || postLayout === 'certificate_promo') && (
                  <>
                    <input
                      type="text"
                      value={postStatNumber}
                      aria-label="الرقم البارز"
                      onChange={(e) => setPostStatNumber(e.target.value)}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono-tabular font-bold"
                    />
                    <input
                      type="text"
                      value={postStatLabel}
                      aria-label="وصف المؤشر"
                      onChange={(e) => setPostStatLabel(e.target.value)}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                    />
                  </>
                )}
                {postLayout === 'countdown_launch' && (
                  <>
                    <input
                      type="text"
                      value={postCountdownDays}
                      aria-label="الأيام المتبقية"
                      onChange={(e) => setPostCountdownDays(e.target.value)}
                      placeholder="الأيام (مثال: 04)"
                      className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono-tabular font-bold"
                    />
                    <input
                      type="text"
                      value={postCountdownHours}
                      aria-label="الساعات المتبقية"
                      onChange={(e) => setPostCountdownHours(e.target.value)}
                      placeholder="الساعات (مثال: 16)"
                      className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono-tabular font-bold"
                    />
                  </>
                )}
                <input
                  type="text"
                  value={postFooter}
                  aria-label="التوقيت أو المكان"
                  onChange={(e) => setPostFooter(e.target.value)}
                  className="sm:col-span-2 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                />
                {/* Dedicated QR Data Input */}
                <div className="sm:col-span-2 flex flex-wrap items-center gap-2 pt-1 border-t border-[#E2E8F0]">
                  <QrCode className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
                  <input
                    type="text"
                    dir="ltr"
                    value={postQrData}
                    aria-label="بيانات رمز QR للمنشور"
                    onChange={(e) => setPostQrData(e.target.value)}
                    placeholder="أدخل رابط الفعالية أو النص ليُصنع رمز QR داخل القالب"
                    className="flex-1 min-w-[180px] rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono-tabular text-left"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const preset = SOCIAL_CAMPAIGN_PRESETS.find((p) => p.id === activePresetId);
                      setPostQrData(
                        preset?.suggestedQrData ??
                          `${OFFICIAL_PORTAL_URL}?event=${encodeURIComponent(postTitle)}`
                      );
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0284C7] text-white font-semibold whitespace-nowrap"
                  >
                    توليد من الحملة
                  </button>
                  {postQrData && (
                    <button
                      type="button"
                      onClick={() => setPostQrData('')}
                      className="px-2 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-[#475569]"
                    >
                      تفريغ
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Feed SVG Artboard */}
            <div ref={feedPrintRef} className="flex justify-center">
              <div
                className={`w-full rounded-xl overflow-hidden border border-[#CBD5E1] shadow-sm ${
                  isFeedLandscape ? 'max-w-[540px]' : feedRatio === '1:1' ? 'max-w-[410px]' : 'max-w-[390px]'
                }`}
              >
                <svg
                  ref={feedSvgRef}
                  viewBox={`0 0 ${feedDim.viewBoxWidth} ${feedDim.viewBoxHeight}`}
                  direction="ltr"
                  style={{ direction: 'ltr' }}
                  className="w-full block"
                  role="img"
                  aria-label="معاينة منشور التواصل الاجتماعي"
                >
                  <EditorialBackdropDefs uid={`feed-${uid}`} theme={theme} />
                  <StudioBackdropLayer
                    uid={`feed-${uid}`}
                    width={feedDim.viewBoxWidth}
                    height={feedDim.viewBoxHeight}
                    theme={theme}
                    texture={backdropTex}
                    frame={frameVariant}
                  />

                  {/* Brand Header Strip */}
                  <StudioLogoMarkSvg
                    appearance={theme.logoAppearance}
                    x={feedDim.viewBoxWidth - (isFeedLandscape ? 68 : 62)}
                    y={22}
                    scale={isFeedLandscape ? 0.72 : 0.66}
                  />
                  <text
                    x={feedDim.viewBoxWidth - (isFeedLandscape ? 78 : 70)}
                    y="39"
                    textAnchor="end"
                    fill={theme.ink}
                    fontSize={isFeedLandscape ? '12' : '10'}
                    fontWeight="800"
                    fontFamily="Cairo, sans-serif"
                  >
                    اتحاد طلبة تقنية المعلومات
                  </text>
                  <text
                    x={feedDim.viewBoxWidth - (isFeedLandscape ? 78 : 70)}
                    y="54"
                    textAnchor="end"
                    fill={theme.muted}
                    fontSize={isFeedLandscape ? '9' : '8.2'}
                    fontFamily="Cairo, sans-serif"
                  >
                    {rtl(`جامعة سبها · ${postDate}`)}
                  </text>

                  {/* Kicker Badge */}
                  <rect
                    x={22}
                    y="26"
                    width={isFeedLandscape ? 128 : 108}
                    height="21"
                    rx="4"
                    fill={theme.surface}
                    stroke={theme.surfaceBorder}
                    strokeWidth="1"
                  />
                  <text
                    x={isFeedLandscape ? 86 : 76}
                    y="39.5"
                    textAnchor="middle"
                    fill={theme.accent}
                    fontSize={isFeedLandscape ? '9' : '7.8'}
                    fontWeight="700"
                    fontFamily="Cairo, sans-serif"
                  >
                    {postTag.slice(0, isFeedLandscape ? 22 : 17)}
                  </text>

                  {/* Headline Block */}
                  {postTitleLines.map((line, i) => (
                    <text
                      key={`pt-${i}`}
                      x={feedDim.viewBoxWidth - 26}
                      y={(isFeedLandscape ? 98 : 114) + i * (isFeedLandscape ? 25 : 29)}
                      textAnchor="end"
                      fill={theme.ink}
                      fontSize={(isFeedLandscape ? 19 : 21) + scaleDelta}
                      fontWeight="800"
                      fontFamily="Cairo, sans-serif"
                    >
                      {line}
                    </text>
                  ))}

                  {/* Content Panel adapted for 16:9 vs 4:5 & 1:1 */}
                  {postLayout === 'editorial_poster' && (
                    <g>
                      {postDescLines.slice(0, isFeedLandscape ? 2 : 3).map((line, i) => (
                        <text
                          key={`pd-${i}`}
                          x={feedDim.viewBoxWidth - 26}
                          y={
                            (isFeedLandscape ? 108 : 128) +
                            postTitleLines.length * (isFeedLandscape ? 25 : 29) +
                            i * 18
                          }
                          textAnchor="end"
                          fill={theme.muted}
                          fontSize="11.5"
                          fontFamily="Cairo, sans-serif"
                        >
                          {line}
                        </text>
                      ))}
                    </g>
                  )}

                  {postLayout === 'speaker_spotlight' && (
                    <g>
                      <rect
                        x="26"
                        y={isFeedLandscape ? 140 : 210}
                        width={feedDim.viewBoxWidth - 52}
                        height={isFeedLandscape ? 60 : 88}
                        rx="12"
                        fill={theme.surface}
                        stroke={theme.accent}
                        strokeWidth="1.2"
                      />
                      <circle
                        cx={feedDim.viewBoxWidth - 62}
                        cy={isFeedLandscape ? 170 : 254}
                        r={isFeedLandscape ? 18 : 22}
                        fill={theme.accent}
                        fillOpacity="0.16"
                        stroke={theme.accent}
                        strokeWidth="1.4"
                      />
                      <text
                        x={feedDim.viewBoxWidth - 62}
                        y={isFeedLandscape ? 174 : 259}
                        textAnchor="middle"
                        fill={theme.accent}
                        fontSize="11"
                        fontWeight="800"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        ITSU
                      </text>
                      <text
                        x={feedDim.viewBoxWidth - 94}
                        y={isFeedLandscape ? 166 : 246}
                        textAnchor="end"
                        fill={theme.ink}
                        fontSize="14.5"
                        fontWeight="800"
                        fontFamily="Cairo, sans-serif"
                      >
                        {postSpeaker}
                      </text>
                      <text
                        x={feedDim.viewBoxWidth - 94}
                        y={isFeedLandscape ? 185 : 268}
                        textAnchor="end"
                        fill={theme.muted}
                        fontSize="10.5"
                        fontFamily="Cairo, sans-serif"
                      >
                        {postSpeakerRole}
                      </text>
                    </g>
                  )}

                  {postLayout === 'kpi_spotlight' && (
                    <g>
                      <rect
                        x="26"
                        y={isFeedLandscape ? 136 : 198}
                        width={feedDim.viewBoxWidth - 52}
                        height={isFeedLandscape ? 64 : 112}
                        rx="12"
                        fill={theme.surface}
                        stroke={theme.surfaceBorder}
                        strokeWidth="1.2"
                      />
                      <text
                        x={feedDim.viewBoxWidth - 46}
                        y={isFeedLandscape ? 178 : 252}
                        textAnchor="end"
                        fill={theme.accent}
                        fontSize={isFeedLandscape ? 32 : 42}
                        fontWeight="800"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {postStatNumber}
                      </text>
                      <text
                        x={isFeedLandscape ? 270 : feedDim.viewBoxWidth - 46}
                        y={isFeedLandscape ? 172 : 284}
                        textAnchor="end"
                        fill={theme.ink}
                        fontSize="12"
                        fontWeight="700"
                        fontFamily="Cairo, sans-serif"
                      >
                        {postStatLabel}
                      </text>
                    </g>
                  )}

                  {postLayout === 'split_agenda' && (
                    <g>
                      {postAgenda.slice(0, isFeedLandscape ? 2 : 3).map((item, idx) => (
                        <g key={`pa-${idx}`}>
                          <rect
                            x="26"
                            y={(isFeedLandscape ? 136 : 202) + idx * (isFeedLandscape ? 32 : 42)}
                            width={feedDim.viewBoxWidth - 52}
                            height={isFeedLandscape ? 28 : 34}
                            rx="7"
                            fill={theme.surface}
                            stroke={theme.surfaceBorder}
                            strokeWidth="1"
                          />
                          <rect
                            x={feedDim.viewBoxWidth - 36}
                            y={(isFeedLandscape ? 142 : 208) + idx * (isFeedLandscape ? 32 : 42)}
                            width="4"
                            height={isFeedLandscape ? 16 : 22}
                            rx="2"
                            fill={idx === 1 ? theme.secondaryAccent : theme.accent}
                          />
                          <text
                            x={feedDim.viewBoxWidth - 48}
                            y={(isFeedLandscape ? 154 : 229) + idx * (isFeedLandscape ? 32 : 42)}
                            textAnchor="end"
                            fill={theme.ink}
                            fontSize="10.5"
                            fontWeight="700"
                            fontFamily="Cairo, sans-serif"
                          >
                            {rtl(item.slice(0, isFeedLandscape ? 46 : 36))}
                          </text>
                        </g>
                      ))}
                    </g>
                  )}

                  {postLayout === 'certificate_promo' && (
                    <g>
                      <rect
                        x="26"
                        y={isFeedLandscape ? 136 : 202}
                        width={feedDim.viewBoxWidth - 52}
                        height={isFeedLandscape ? 64 : 112}
                        rx="12"
                        fill={theme.surface}
                        stroke={theme.secondaryAccent}
                        strokeWidth="1.3"
                      />
                      <text
                        x={feedDim.viewBoxWidth - 44}
                        y={isFeedLandscape ? 162 : 236}
                        textAnchor="end"
                        fill={theme.secondaryAccent}
                        fontSize="12"
                        fontWeight="800"
                        fontFamily="Cairo, sans-serif"
                      >
                        ✓ شهادة حضور إلكترونية معتمدة (QR)
                      </text>
                      <text
                        x={feedDim.viewBoxWidth - 44}
                        y={isFeedLandscape ? 184 : 264}
                        textAnchor="end"
                        fill={theme.ink}
                        fontSize="12"
                        fontWeight="700"
                        fontFamily="Cairo, sans-serif"
                      >
                        المقاعد المتاحة: {postStatNumber} · {postStatLabel}
                      </text>
                    </g>
                  )}

                  {postLayout === 'urgent_statement' && (
                    <g>
                      <rect
                        x="26"
                        y={isFeedLandscape ? 136 : 202}
                        width={feedDim.viewBoxWidth - 52}
                        height={isFeedLandscape ? 64 : 116}
                        rx="10"
                        fill={theme.surface}
                        stroke={theme.accent}
                        strokeWidth="1.4"
                      />
                      <rect
                        x={feedDim.viewBoxWidth - 40}
                        y={isFeedLandscape ? 148 : 214}
                        width="8"
                        height={isFeedLandscape ? 40 : 92}
                        rx="3"
                        fill={theme.accent}
                      />
                      {postDescLines.slice(0, isFeedLandscape ? 2 : 3).map((line, i) => (
                        <text
                          key={`us-${i}`}
                          x={feedDim.viewBoxWidth - 54}
                          y={(isFeedLandscape ? 164 : 238) + i * 21}
                          textAnchor="end"
                          fill={theme.ink}
                          fontSize="11.5"
                          fontWeight="600"
                          fontFamily="Cairo, sans-serif"
                        >
                          {line}
                        </text>
                      ))}
                    </g>
                  )}

                  {postLayout === 'countdown_launch' && (() => {
                    const boxW = isFeedLandscape ? 120 : feedRatio === '1:1' ? 106 : 94;
                    const gap = isFeedLandscape ? 18 : 13;
                    const rightEdge = feedDim.viewBoxWidth - 26;
                    return (
                      <g>
                        {[
                          { label: 'يوم', val: postCountdownDays, x: rightEdge - boxW },
                          { label: 'ساعة', val: postCountdownHours, x: rightEdge - boxW * 2 - gap },
                          { label: 'مقعد', val: postStatNumber, x: rightEdge - boxW * 3 - gap * 2 },
                        ].map((box, idx) => (
                          <g key={`cd-${idx}`}>
                            <rect
                              x={box.x}
                              y={isFeedLandscape ? 136 : 210}
                              width={boxW}
                              height={isFeedLandscape ? 62 : 84}
                              rx="10"
                              fill={theme.surface}
                              stroke={idx === 0 ? theme.accent : theme.surfaceBorder}
                              strokeWidth="1.2"
                            />
                            <text
                              x={box.x + boxW / 2}
                              y={isFeedLandscape ? 170 : 254}
                              textAnchor="middle"
                              fill={idx === 0 ? theme.accent : theme.secondaryAccent}
                              fontSize={isFeedLandscape ? 24 : 28}
                              fontWeight="800"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {box.val}
                            </text>
                            <text
                              x={box.x + boxW / 2}
                              y={isFeedLandscape ? 189 : 280}
                              textAnchor="middle"
                              fill={theme.muted}
                              fontSize="10.5"
                              fontWeight="700"
                              fontFamily="Cairo, sans-serif"
                            >
                              {box.label}
                            </text>
                          </g>
                        ))}
                      </g>
                    );
                  })()}

                  {/* Footer Venue + Dynamic QR Slot */}
                  <rect
                    x="0"
                    y={feedDim.viewBoxHeight - (isFeedLandscape ? 62 : 76)}
                    width={feedDim.viewBoxWidth}
                    height={isFeedLandscape ? 62 : 76}
                    fill={theme.surface}
                  />
                  <line
                    x1="0"
                    y1={feedDim.viewBoxHeight - (isFeedLandscape ? 62 : 76)}
                    x2={feedDim.viewBoxWidth}
                    y2={feedDim.viewBoxHeight - (isFeedLandscape ? 62 : 76)}
                    stroke={theme.surfaceBorder}
                    strokeWidth="1.2"
                  />
                  <EmbeddedDynamicQrSlot
                    x={28}
                    y={feedDim.viewBoxHeight - (isFeedLandscape ? 54 : 66)}
                    size={isFeedLandscape ? 44 : 50}
                    value={postQrData}
                  />
                  <text
                    x={feedDim.viewBoxWidth - 26}
                    y={feedDim.viewBoxHeight - (isFeedLandscape ? 36 : 44)}
                    textAnchor="end"
                    fill={theme.ink}
                    fontSize="11.5"
                    fontWeight="700"
                    fontFamily="Cairo, sans-serif"
                  >
                    {rtl(postFooter)}
                  </text>
                  <text
                    x={feedDim.viewBoxWidth - 26}
                    y={feedDim.viewBoxHeight - (isFeedLandscape ? 19 : 24)}
                    textAnchor="end"
                    fill={theme.accent}
                    fontSize="8.5"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {postQrData.trim() ? `SCAN QR · ${OFFICIAL_PORTAL_DISPLAY}` : 'موضع رمز QR — أدخل الرابط أو النص'}
                  </text>
                </svg>
              </div>
            </div>
          </section>

          {/* 2. Vertical Story 9:16 (5 Layouts + Dynamic QR) */}
          <section className="xl:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  2. قصة التواصل العمودية (5 قوالب · 9:16)
                </h3>
                <p className="text-xs text-[#475569]">
                  تصدير <span className="font-mono-tabular font-semibold">1080 × 1920</span> لقصص المنصات
                </p>
              </div>
              {!readOnlyShowcase && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void handleExportPng(storySvgRef.current, `ITSU-Story-${storyLayout}`, 1080, 1920)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                  >
                    <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadSvgElementAsSvg(storySvgRef.current, `ITSU-Story-${storyLayout}`)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                  >
                    <span>SVG</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {SOCIAL_STORY_LAYOUTS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStoryLayout(st.id)}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold ${
                    storyLayout === st.id
                      ? 'bg-[#F0F9FF] border-[#0284C7] text-[#0369A1]'
                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {!readOnlyShowcase && (
              <div className="space-y-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3">
                <input
                  type="text"
                  value={storyTitle}
                  aria-label="عنوان القصة"
                  onChange={(e) => setStoryTitle(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-bold"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={storyMeta}
                    aria-label="وقت أو مكان القصة"
                    onChange={(e) => setStoryMeta(e.target.value)}
                    className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                  />
                  <input
                    type="text"
                    value={storyCta}
                    aria-label="دعوة الإجراء في القصة"
                    onChange={(e) => setStoryCta(e.target.value)}
                    className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-semibold"
                  />
                </div>
                <label className="inline-flex items-center gap-2 font-semibold text-[#0F172A] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={includeStoryQr}
                    onChange={(e) => setIncludeStoryQr(e.target.checked)}
                    className="rounded border-[#CBD5E1]"
                  />
                  <span>إدراج موضع رمز QR في أسفل القصة</span>
                </label>
                {includeStoryQr && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      dir="ltr"
                      value={storyQrData}
                      aria-label="بيانات رمز QR للقصة"
                      onChange={(e) => setStoryQrData(e.target.value)}
                      placeholder="أدخل رابط التسجيل لصناعة QR في القصة"
                      className="flex-1 min-w-[140px] rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono-tabular text-left"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setStoryQrData(
                          `${OFFICIAL_PORTAL_URL}?story=${encodeURIComponent(storyTitle)}`
                        )
                      }
                      className="px-2 py-1.5 rounded-lg bg-[#0284C7] text-white font-semibold"
                    >
                      توليد
                    </button>
                  </div>
                )}
              </div>
            )}

            <div ref={storyPrintRef} className="flex justify-center">
              <div className="w-60 sm:w-64 rounded-2xl overflow-hidden border border-[#CBD5E1] shadow-sm">
                <svg
                  ref={storySvgRef}
                  viewBox="0 0 270 480"
                  direction="ltr"
                  style={{ direction: 'ltr' }}
                  className="w-full block"
                  role="img"
                  aria-label="معاينة قصة 9:16"
                >
                  <EditorialBackdropDefs uid={`st-${uid}`} theme={theme} />
                  <StudioBackdropLayer
                    uid={`st-${uid}`}
                    width={270}
                    height={480}
                    theme={theme}
                    texture={backdropTex}
                    frame={frameVariant}
                  />

                  <StudioLogoMarkSvg appearance={theme.logoAppearance} x={105} y={30} scale={0.94} />
                  <text
                    x="135"
                    y="108"
                    textAnchor="middle"
                    fill={theme.muted}
                    fontSize="9.5"
                    fontWeight="700"
                    fontFamily="Cairo, sans-serif"
                  >
                    اتحاد الطلبة · كلية تقنية المعلومات
                  </text>

                  <rect
                    x="22"
                    y="128"
                    width="226"
                    height="208"
                    rx="14"
                    fill={theme.surface}
                    stroke={theme.surfaceBorder}
                    strokeWidth="1.2"
                  />

                  {storyTitleLines.map((line, i) => (
                    <text
                      key={`st-${i}`}
                      x="135"
                      y={166 + i * 25}
                      textAnchor="middle"
                      fill={theme.ink}
                      fontSize={16.5 + scaleDelta}
                      fontWeight="800"
                      fontFamily="Cairo, sans-serif"
                    >
                      {line}
                    </text>
                  ))}

                  {storyLayout === 'story_steps' ? (
                    <g>
                      {postAgenda.map((item, idx) => (
                        <text
                          key={`ss-${idx}`}
                          x="232"
                          y={248 + idx * 24}
                          textAnchor="end"
                          fill={theme.accent}
                          fontSize="9.5"
                          fontWeight="700"
                          fontFamily="Cairo, sans-serif"
                        >
                          {rtl(item.slice(0, 26))}
                        </text>
                      ))}
                    </g>
                  ) : storyLayout === 'story_speaker' ? (
                    <g>
                      <text
                        x="135"
                        y="264"
                        textAnchor="middle"
                        fill={theme.accent}
                        fontSize="13.5"
                        fontWeight="800"
                        fontFamily="Cairo, sans-serif"
                      >
                        {postSpeaker}
                      </text>
                      <text
                        x="135"
                        y="286"
                        textAnchor="middle"
                        fill={theme.muted}
                        fontSize="9.5"
                        fontFamily="Cairo, sans-serif"
                      >
                        {postSpeakerRole}
                      </text>
                    </g>
                  ) : storyLayout === 'story_countdown' ? (
                    <g>
                      <rect x="65" y="246" width="60" height="44" rx="8" fill={theme.bg} stroke={theme.accent} />
                      <text x="95" y="272" textAnchor="middle" fill={theme.accent} fontSize="18" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                        {postCountdownDays}
                      </text>
                      <text x="95" y="284" textAnchor="middle" fill={theme.muted} fontSize="8" fontFamily="Cairo, sans-serif">
                        أيام
                      </text>
                      <rect x="145" y="246" width="60" height="44" rx="8" fill={theme.bg} stroke={theme.secondaryAccent} />
                      <text x="175" y="272" textAnchor="middle" fill={theme.secondaryAccent} fontSize="18" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                        {postCountdownHours}
                      </text>
                      <text x="175" y="284" textAnchor="middle" fill={theme.muted} fontSize="8" fontFamily="Cairo, sans-serif">
                        ساعات
                      </text>
                    </g>
                  ) : (
                    <text
                      x="135"
                      y="264"
                      textAnchor="middle"
                      fill={theme.accent}
                      fontSize="11.5"
                      fontWeight="700"
                      fontFamily="Cairo, sans-serif"
                    >
                      {rtl(storyMeta)}
                    </text>
                  )}

                  <rect x="44" y="298" width="182" height="24" rx="6" fill={theme.accent} />
                  <text
                    x="135"
                    y="313.5"
                    textAnchor="middle"
                    fill={theme.accentInk}
                    fontSize="10.5"
                    fontWeight="800"
                    fontFamily="Cairo, sans-serif"
                  >
                    {storyCta}
                  </text>

                  {includeStoryQr && <EmbeddedDynamicQrSlot x={110} y={356} size={50} value={storyQrData} />}
                  <text
                    x="135"
                    y="456"
                    textAnchor="middle"
                    fill={theme.muted}
                    fontSize="7.8"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {OFFICIAL_PORTAL_DISPLAY}
                  </text>
                </svg>
              </div>
            </div>
          </section>

          {/* 3. Wide Social Cover Banner 3:1 (with Dynamic QR) */}
          <section className="xl:col-span-12 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  3. غلاف الحسابات الرسمية والمنصة (Social Cover 3:1)
                </h3>
                <p className="text-xs text-[#475569]">
                  تصدير <span className="font-mono-tabular font-semibold">1500 × 500 px</span> · مع رمز QR تفاعلي
                </p>
              </div>
              {!readOnlyShowcase && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleExportPng(coverSvgRef.current, 'ITSU-Social-Cover', 1500, 500)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                  >
                    <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>PNG (1500×500)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadSvgElementAsSvg(coverSvgRef.current, 'ITSU-Social-Cover')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                  >
                    <span>SVG</span>
                  </button>
                </div>
              )}
            </div>

            {!readOnlyShowcase && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 text-xs">
                <input
                  type="text"
                  value={coverTitle}
                  aria-label="عنوان الغلاف"
                  onChange={(e) => setCoverTitle(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold"
                />
                <input
                  type="text"
                  value={coverSub}
                  aria-label="وصف الغلاف"
                  onChange={(e) => setCoverSub(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                />
                <input
                  type="text"
                  value={coverBadge}
                  aria-label="شارة الغلاف"
                  onChange={(e) => setCoverBadge(e.target.value)}
                  dir="ltr"
                  className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-mono-tabular"
                />
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    dir="ltr"
                    value={coverQrData}
                    aria-label="بيانات رمز QR للغلاف"
                    onChange={(e) => setCoverQrData(e.target.value)}
                    placeholder="رابط موقع الاتحاد لصناعة QR"
                    className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-mono-tabular text-left"
                  />
                  <button
                    type="button"
                    onClick={() => setCoverQrData(OFFICIAL_PORTAL_URL)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0284C7] text-white font-semibold"
                  >
                    توليد
                  </button>
                </div>
              </div>
            )}

            <div ref={coverPrintRef} className="rounded-xl overflow-hidden border border-[#CBD5E1]">
              <svg
                ref={coverSvgRef}
                viewBox="0 0 660 220"
                direction="ltr"
                style={{ direction: 'ltr' }}
                className="w-full block"
                role="img"
                aria-label="معاينة غلاف الحسابات الرسمية 3:1"
              >
                <EditorialBackdropDefs uid={`cov-${uid}`} theme={theme} />
                <StudioBackdropLayer
                  uid={`cov-${uid}`}
                  width={660}
                  height={220}
                  theme={theme}
                  texture={backdropTex}
                  frame={frameVariant}
                />

                <StudioLogoMarkSvg appearance={theme.logoAppearance} x={556} y={70} scale={1.18} />
                <rect
                  x="266"
                  y="44"
                  width="268"
                  height="22"
                  rx="4"
                  fill={theme.surface}
                  stroke={theme.surfaceBorder}
                  strokeWidth="1"
                />
                <text
                  x="400"
                  y="58.5"
                  textAnchor="middle"
                  fill={theme.accent}
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {coverBadge}
                </text>
                <text
                  x="534"
                  y="108"
                  textAnchor="end"
                  fill={theme.ink}
                  fontSize={24 + scaleDelta}
                  fontWeight="800"
                  fontFamily="Cairo, sans-serif"
                >
                  {coverTitle}
                </text>
                <text
                  x="534"
                  y="140"
                  textAnchor="end"
                  fill={theme.muted}
                  fontSize="12.5"
                  fontFamily="Cairo, sans-serif"
                >
                  {coverSub}
                </text>

                <EmbeddedDynamicQrSlot x={38} y={66} size={68} value={coverQrData} />
                <text
                  x="72"
                  y="156"
                  textAnchor="middle"
                  fill={theme.muted}
                  fontSize="9"
                  fontWeight="700"
                  fontFamily="Cairo, sans-serif"
                >
                  {coverQrData.trim() ? 'البوابة الرسمية' : 'موضع QR'}
                </text>
              </svg>
            </div>
          </section>
        </div>
      )}

      {/* SECTION B: 8-Slide 16:9 Presentation Deck */}
      {(studioFilter === 'all' || studioFilter === 'slides') && (
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857]">
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>العروض التقديمية المعتمدة (16:9 Widescreen · 8 شرائح مترابطة)</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#0F172A]">
                مجموعة شرائح العرض الرسمي — تقارير اللجان والندوات والختام التفاعلي
              </h3>
            </div>

            {!readOnlyShowcase && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void handleExportPng(slideSvgRef.current, `ITSU-${activeSlideId}`, 1920, 1080)
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                >
                  <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تصدير الشريحة (1920×1080)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadSvgElementAsSvg(slideSvgRef.current, `ITSU-${activeSlideId}`)
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                >
                  <span>SVG</span>
                </button>
                {onPrintElement && (
                  <button
                    type="button"
                    onClick={() =>
                      void handlePrint(
                        fullDeckPrintRef.current,
                        'a4-landscape',
                        'تصدير كامل العرض التقديمي (8 شرائح PDF)',
                        'سيتم تجهيز الشرائح الثماني بتنسيق عرضي كامل لحفظها كعرض تقديمي PDF موحد.'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0369A1] text-white text-xs font-semibold"
                  >
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>حفظ العرض الكامل (8 شرائح PDF)</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 8-Slide Navigation Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {SLIDE_LAYOUT_TEMPLATES.map((s) => {
              const active = s.id === activeSlideId;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSlideId(s.id)}
                  className={`p-2.5 rounded-xl border text-right transition-colors ${
                    active
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0] hover:border-[#94A3B8]'
                  }`}
                >
                  <div className={`font-mono-tabular text-[11px] font-bold ${active ? 'text-[#38BDF8]' : 'text-[#0284C7]'}`}>
                    {s.indexLabel}
                  </div>
                  <div className="text-xs font-bold mt-0.5 truncate">{s.label}</div>
                </button>
              );
            })}
          </div>

          {/* Contextual Editor Inputs for Active Slide */}
          {!readOnlyShowcase && (
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <label htmlFor="slide-kicker" className="block font-semibold text-[#0F172A] mb-1">
                  الشريط العلوي للشرائح
                </label>
                <input
                  id="slide-kicker"
                  type="text"
                  value={slideKicker}
                  onChange={(e) => setSlideKicker(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5"
                />
              </div>
              <div>
                <label htmlFor="slide-title" className="block font-semibold text-[#0F172A] mb-1">
                  العنوان الرئيسي للعرض
                </label>
                <input
                  id="slide-title"
                  type="text"
                  value={slideTitle}
                  onChange={(e) => setSlideTitle(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-semibold"
                />
              </div>

              {(activeSlideId === 'slide_cover' || activeSlideId === 'slide_team') && (
                <div className="md:col-span-2">
                  <label htmlFor="slide-sub" className="block font-semibold text-[#0F172A] mb-1">
                    العنوان الفرعي والجهة المنظمة
                  </label>
                  <input
                    id="slide-sub"
                    type="text"
                    value={slideSub}
                    onChange={(e) => setSlideSub(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5"
                  />
                </div>
              )}

              {(activeSlideId === 'slide_agenda' || activeSlideId === 'slide_timeline') &&
                slideBullets.map((b, i) => (
                  <div key={`sb-${i}`}>
                    <label className="block font-semibold text-[#0F172A] mb-1">
                      البند 0{i + 1}
                    </label>
                    <input
                      type="text"
                      value={b}
                      onChange={(e) => {
                        const next: [string, string, string, string] = [...slideBullets];
                        next[i] = e.target.value;
                        setSlideBullets(next);
                      }}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5"
                    />
                  </div>
                ))}

              {activeSlideId === 'slide_metrics' && (
                <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="space-y-1">
                    <input
                      type="text"
                      value={slideStat1Val}
                      aria-label="المؤشر الأول"
                      onChange={(e) => setSlideStat1Val(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-mono-tabular font-bold"
                    />
                    <input
                      type="text"
                      value={slideStat1Lbl}
                      aria-label="تسمية المؤشر الأول"
                      onChange={(e) => setSlideStat1Lbl(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5"
                    />
                  </div>
                  <div className="space-y-1">
                    <input
                      type="text"
                      value={slideStat2Val}
                      aria-label="المؤشر الثاني"
                      onChange={(e) => setSlideStat2Val(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-mono-tabular font-bold"
                    />
                    <input
                      type="text"
                      value={slideStat2Lbl}
                      aria-label="تسمية المؤشر الثاني"
                      onChange={(e) => setSlideStat2Lbl(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5"
                    />
                  </div>
                  <div className="space-y-1">
                    <input
                      type="text"
                      value={slideStat3Val}
                      aria-label="المؤشر الثالث"
                      onChange={(e) => setSlideStat3LblVal(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-mono-tabular font-bold"
                    />
                    <input
                      type="text"
                      value={slideStat3Lbl}
                      aria-label="تسمية المؤشر الثالث"
                      onChange={(e) => setSlideStat3Lbl(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5"
                    />
                  </div>
                </div>
              )}

              {activeSlideId === 'slide_comparison' && (
                <>
                  <div className="space-y-1">
                    <input
                      type="text"
                      value={slideTrackALabel}
                      aria-label="عنوان المسار الأول"
                      onChange={(e) => setSlideTrackALabel(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-bold"
                    />
                    <input
                      type="text"
                      value={slideTrackADesc}
                      aria-label="وصف المسار الأول"
                      onChange={(e) => setSlideTrackADesc(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5"
                    />
                  </div>
                  <div className="space-y-1">
                    <input
                      type="text"
                      value={slideTrackBLabel}
                      aria-label="عنوان المسار الثاني"
                      onChange={(e) => setSlideTrackBLabel(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-bold"
                    />
                    <input
                      type="text"
                      value={slideTrackBDesc}
                      aria-label="وصف المسار الثاني"
                      onChange={(e) => setSlideTrackBDesc(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5"
                    />
                  </div>
                </>
              )}

              {activeSlideId === 'slide_quote' && (
                <div className="md:col-span-2">
                  <label htmlFor="slide-quote" className="block font-semibold text-[#0F172A] mb-1">
                    نص الاقتباس أو الرسالة الرئيسية
                  </label>
                  <input
                    id="slide-quote"
                    type="text"
                    value={slideQuoteText}
                    onChange={(e) => setSlideQuoteText(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-semibold"
                  />
                </div>
              )}

              {activeSlideId === 'slide_closing' && (
                <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="slide-closing-url" className="block font-semibold text-[#0F172A] mb-1">
                      بيانات التواصل الظاهرة بالشريحة
                    </label>
                    <input
                      id="slide-closing-url"
                      type="text"
                      dir="ltr"
                      value={slideClosingUrl}
                      onChange={(e) => setSlideClosingUrl(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-mono-tabular text-left"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="slide-qr-data" className="font-semibold text-[#0F172A]">
                        بيانات رمز QR الخاص بشريحة الختام
                      </label>
                      <button
                        type="button"
                        onClick={() => setSlideQrData(OFFICIAL_PORTAL_URL)}
                        className="text-[11px] font-semibold text-[#0369A1] hover:underline"
                      >
                        توليد رابط البوابة
                      </button>
                    </div>
                    <input
                      id="slide-qr-data"
                      type="text"
                      dir="ltr"
                      value={slideQrData}
                      onChange={(e) => setSlideQrData(e.target.value)}
                      placeholder="أدخل الرابط أو النص ليصنع موضع QR الرمز تلقائياً"
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-mono-tabular text-left"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Active Interactive 16:9 Slide Stage */}
          <div ref={slidePrintRef} className="rounded-xl overflow-hidden border border-[#CBD5E1] shadow-sm">
            {renderSlideSvg(activeSlideId, `slide-active-${uid}`, slideSvgRef)}
          </div>

          {/* Thumbnail Strip for Quick Inspection of All 8 Slides */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {SLIDE_LAYOUT_TEMPLATES.map((meta) => (
              <button
                key={`thumb-${meta.id}`}
                type="button"
                onClick={() => setActiveSlideId(meta.id)}
                className={`group rounded-lg overflow-hidden border text-right transition-all ${
                  activeSlideId === meta.id
                    ? 'border-[#0284C7] ring-2 ring-[#0284C7]/25'
                    : 'border-[#E2E8F0] hover:border-[#94A3B8]'
                }`}
              >
                <div className="pointer-events-none">
                  {renderSlideSvg(meta.id, `thumb-${meta.id}-${uid}`, undefined, meta.label)}
                </div>
                <div className="px-2.5 py-1.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between text-[10.5px]">
                  <span className="font-bold text-[#0F172A] truncate">{meta.label}</span>
                  <span className="font-mono-tabular text-[#0369A1]">{meta.indexLabel}</span>
                </div>
              </button>
            ))}
          </div>

          {/* Hidden Clean 8-Slide Printable PDF Deck */}
          {!readOnlyShowcase && (
            <div className="sr-only" aria-hidden="true">
              <div ref={fullDeckPrintRef} className="space-y-6 bg-white p-4">
                {SLIDE_LAYOUT_TEMPLATES.map((meta) => (
                  <div
                    key={`print-slide-${meta.id}`}
                    className="border border-[#E2E8F0] rounded-lg overflow-hidden break-after-page"
                  >
                    {renderSlideSvg(meta.id, `print-${meta.id}-${uid}`, undefined, meta.label)}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
