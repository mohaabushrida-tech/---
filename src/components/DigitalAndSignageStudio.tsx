import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  Mail,
  MonitorPlay,
  Palette,
  Printer,
  Signpost,
  Stamp,
} from 'lucide-react';
import { useId, useRef, useState } from 'react';
import {
  downloadSvgElementAsPng,
  downloadSvgElementAsSvg,
  triggerIsolatedPrint,
  wrapSvgTextLines,
} from '../utils/printSystem';
import { useConfirm } from './ConfirmDialog';
import {
  ItsuLogo,
  ItsuMark,
  type ItsuMarkAppearance,
  ItsuOfficialSeal,
  QrCodeSvg,
} from './ItsuBrand';

interface DigitalAndSignageStudioProps {
  presidentName?: string;
  onFeedback?: (msg: string) => void;
}

type StudioSubView = 'brand_ref' | 'cards_envelope' | 'social_slides' | 'signage' | 'email_sig';
type SignageFilter = 'all' | 'stage_hall' | 'stands_wayfinding';
type ArrowDirection = 'right' | 'left' | 'up';

function EmbeddedLogoMarkSvg({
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

function SvgQrBadge({ x, y, size = 54 }: { x: number; y: number; size?: number }) {
  const s = size / 21;
  const cells = [
    [0, 0, 7, 7],
    [14, 0, 7, 7],
    [0, 14, 7, 7],
    [9, 2, 3, 3],
    [8, 7, 4, 4],
    [13, 9, 3, 3],
    [9, 13, 5, 5],
    [16, 15, 4, 4],
  ];
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x={-4} y={-4} width={size + 8} height={size + 8} rx="5" fill="#FFFFFF" />
      <rect x={0} y={0} width={size} height={size} fill="#FFFFFF" />
      {cells.map(([cx, cy, cw, ch], idx) => (
        <rect
          key={idx}
          x={cx * s}
          y={cy * s}
          width={cw * s}
          height={ch * s}
          fill={idx === 4 ? '#0284C7' : idx === 6 ? '#047857' : '#0F172A'}
        />
      ))}
      <rect x={1.4 * s} y={1.4 * s} width={4.2 * s} height={4.2 * s} fill="#FFFFFF" />
      <rect x={2.4 * s} y={2.4 * s} width={2.2 * s} height={2.2 * s} fill="#0F172A" />
      <rect x={15.4 * s} y={1.4 * s} width={4.2 * s} height={4.2 * s} fill="#FFFFFF" />
      <rect x={16.4 * s} y={2.4 * s} width={2.2 * s} height={2.2 * s} fill="#0F172A" />
      <rect x={1.4 * s} y={15.4 * s} width={4.2 * s} height={4.2 * s} fill="#FFFFFF" />
      <rect x={2.4 * s} y={16.4 * s} width={2.2 * s} height={2.2 * s} fill="#0F172A" />
    </g>
  );
}

export function DigitalAndSignageStudio({
  presidentName = 'محمد أبوشريدة',
  onFeedback,
}: DigitalAndSignageStudioProps) {
  const uid = useId().replace(/:/g, '');
  const confirm = useConfirm();
  const [subView, setSubView] = useState<StudioSubView>('brand_ref');

  // Brand Reference Print Refs
  const brandGuideSheetRef = useRef<HTMLDivElement>(null);
  const sealProofSheetRef = useRef<HTMLDivElement>(null);
  const logoHorizProofRef = useRef<HTMLDivElement>(null);
  const logoVertProofRef = useRef<HTMLDivElement>(null);
  const logoIconProofRef = useRef<HTMLDivElement>(null);
  const logoMonoDarkProofRef = useRef<HTMLDivElement>(null);
  const logoMonoLightProofRef = useRef<HTMLDivElement>(null);

  // ID Card (8.5x5.5) & DL Envelope State
  const [idBadgeCode, setIdBadgeCode] = useState('ID-018');
  const [idHolderName, setIdHolderName] = useState('طارق الغرياني');
  const [idHolderRole, setIdHolderRole] = useState('رئيس اللجنة التقنية والتطوير الرقمي');
  const [idYear, setIdYear] = useState('2026 / 2027');
  const [envRecipient, setEnvRecipient] = useState('السيد / عميد كلية تقنية المعلومات — جامعة سبها');
  const [envDeptLabel, setEnvDeptLabel] = useState('كلية تقنية المعلومات · جامعة سبها');

  const idCardRef = useRef<HTMLDivElement>(null);
  const dlEnvelopeRef = useRef<HTMLDivElement>(null);

  // Social Post (1080x1350) + Story (1080x1920) + Slide (1920x1080)
  const [postBadgeDate, setPostBadgeDate] = useState('24 نوفمبر 2026');
  const [postTitle, setPostTitle] = useState('إعلان رسمي لطلبة كلية تقنية المعلومات');
  const [postDesc, setPostDesc] = useState(
    'انطلاق ورش التحول الرقمي والأمن السيبراني بالتعاون مع اللجان المختصة بجامعة سبها.'
  );
  const [storyTitle, setStoryTitle] = useState('ورشة أمن الشبكات');
  const [storyMeta, setStoryMeta] = useState('اليوم · 11:00 ص · معمل 3');
  const [slideTitle, setSlideTitle] = useState('عنوان الورشة التدريبية');
  const [slideCommittee, setSlideCommittee] = useState('تقديم اللجنة العلمية والتقنية');

  const postSvgRef = useRef<SVGSVGElement>(null);
  const storySvgRef = useRef<SVGSVGElement>(null);
  const slideSvgRef = useRef<SVGSVGElement>(null);
  const postPrintRef = useRef<HTMLDivElement>(null);
  const storyPrintRef = useRef<HTMLDivElement>(null);
  const slidePrintRef = useRef<HTMLDivElement>(null);

  // Signage & Banners (3 upgraded + 4 new = 7 templates)
  const [signageFilter, setSignageFilter] = useState<SignageFilter>('all');
  const [rollupTag, setRollupTag] = useState('فعاليات الموسم 2026');
  const [rollupTitle, setRollupTitle] = useState('ملتقى الابتكار والتحول الرقمي');
  const [rollupSub, setRollupSub] = useState('ورش عمل تخصصية · مسابقات برمجية · مشاريع تخرج طلابية');

  const [backdropTitle, setBackdropTitle] = useState('المؤتمر الطلابي السنوي لتقنية المعلومات');
  const [backdropSub, setBackdropSub] = useState('نحو منظومة رقمية متكاملة · كلية تقنية المعلومات — جامعة سبها');

  const [doorRoom, setDoorRoom] = useState('مقر اتحاد الطلبة');
  const [doorSub, setDoorSub] = useState('مكتب الرئيس واللجان التنفيذية · الدور الأول');

  const [entranceTitle, setEntranceTitle] = useState('أهلاً بكم في أسبوع الابتكار التقني 2026');
  const [entranceVenue, setEntranceVenue] = useState('المدرج الرئيسي · مبنى تقنية المعلومات · جامعة سبها');

  const [podiumTitle, setPodiumTitle] = useState('منصة المتحدثين واللجنة العلمية');
  const [podiumMeta, setPodiumMeta] = useState('اتحاد الطلبة — كلية تقنية المعلومات');

  const [wayTitle, setWayTitle] = useState('قاعة المناقشات والورش الرئيسية (A1)');
  const [wayDetail, setWayDetail] = useState('الدور الثاني · الجناح الشرقي لعلوم الحاسوب');
  const [wayDir, setWayDir] = useState<ArrowDirection>('left');

  const [deskTitle, setDeskTitle] = useState('مكتب استقبال وتسجيل المشاركين');
  const [deskHint, setDeskHint] = useState('امسح رمز QR لتأكيد الحضور الإلكتروني واستلام البطاقة');

  const backdropSvgRef = useRef<SVGSVGElement>(null);
  const backdropPrintRef = useRef<HTMLDivElement>(null);
  const doorSvgRef = useRef<SVGSVGElement>(null);
  const doorPrintRef = useRef<HTMLDivElement>(null);
  const rollupSvgRef = useRef<SVGSVGElement>(null);
  const rollupPrintRef = useRef<HTMLDivElement>(null);
  const entranceSvgRef = useRef<SVGSVGElement>(null);
  const entrancePrintRef = useRef<HTMLDivElement>(null);
  const podiumSvgRef = useRef<SVGSVGElement>(null);
  const podiumPrintRef = useRef<HTMLDivElement>(null);
  const waySvgRef = useRef<SVGSVGElement>(null);
  const wayPrintRef = useRef<HTMLDivElement>(null);
  const deskSvgRef = useRef<SVGSVGElement>(null);
  const deskPrintRef = useRef<HTMLDivElement>(null);

  // Email Signature State
  const [sigName, setSigName] = useState(presidentName);
  const [sigRole, setSigRole] = useState('رئيس اتحاد الطلبة · كلية تقنية المعلومات');
  const [sigEmail, setSigEmail] = useState('itsu@it.edu.ly');
  const [sigDomain, setSigDomain] = useState('itsu.it.edu.ly');
  const [sigLocation, setSigLocation] = useState('مبنى الأنشطة الطلابية · جامعة سبها');
  const [copiedSig, setCopiedSig] = useState<'html' | 'plain' | null>(null);

  const notify = (msg: string) => {
    if (onFeedback) onFeedback(msg);
  };

  const handlePrintIdCard = async (mode: 'cr80-card' | 'cr80-sheet') => {
    const confirmed = await confirm({
      title: mode === 'cr80-card' ? 'طباعة بطاقة التعريف (CR80)' : 'طباعة / حفظ PDF على ورقة A4',
      message:
        mode === 'cr80-card'
          ? 'سيتم إعداد الصفحة بمقاس البطاقة البلاستيكية الفعلي (85.6 × 54 مم) بدون هوامش أو قص.'
          : 'سيتم طباعة البطاقة أو حفظها كـ PDF بأبعادها الحقيقية (85.6 × 54 مم) على ورقة A4 مع حدود قص دقيقة.',
      confirmLabel: 'متابعة للطباعة / PDF',
    });
    if (!confirmed) return;
    triggerIsolatedPrint(idCardRef.current, mode);
  };

  const handlePrintEnvelope = async (mode: 'dl-envelope' | 'a4-landscape') => {
    const confirmed = await confirm({
      title: mode === 'dl-envelope' ? 'طباعة الظرف الرسمي (DL)' : 'معاينة وحفظ PDF للظرف على A4',
      message:
        mode === 'dl-envelope'
          ? 'سيتم ضبط الطابعة على مقاس الظرف الرسمي DL (220 × 110 مم) دون أي تداخل مع الصفحة.'
          : 'سيتم عرض الظرف كاملاً داخل ورقة A4 أفقية للحفظ كملف PDF أو الاعتماد.',
      confirmLabel: 'متابعة للطباعة / PDF',
    });
    if (!confirmed) return;
    triggerIsolatedPrint(dlEnvelopeRef.current, mode);
  };

  const handlePrintElement = async (
    el: HTMLElement | null,
    format: 'a4-portrait' | 'a4-landscape',
    title: string,
    message: string
  ) => {
    const confirmed = await confirm({
      title,
      message,
      confirmLabel: 'فتح نافذة الطباعة / PDF',
    });
    if (!confirmed) return;
    triggerIsolatedPrint(el, format);
  };

  const handleDownloadBrandSvg = (id: string, filename: string) => {
    const el = document.getElementById(id) as SVGSVGElement | null;
    if (downloadSvgElementAsSvg(el, filename)) {
      notify(`تم تنزيل ملف (${filename}.svg) جاهزاً للطباعة والتطريز.`);
    }
  };

  const handleDownloadBrandPng = async (id: string, filename: string, size = 1024) => {
    const el = document.getElementById(id) as SVGSVGElement | null;
    if (await downloadSvgElementAsPng(el, filename, size, size)) {
      notify(`تم تصدير (${filename}.png) بدقة عالية.`);
    }
  };

  const buildEmailSignatureHtml = () => {
    return `<table cellpadding="0" cellspacing="0" border="0" dir="rtl" style="font-family: 'IBM Plex Sans Arabic', Cairo, Arial, sans-serif; border-collapse: collapse; background: #ffffff; border: 1px solid #E2E8F0; border-radius: 10px;">
  <tr>
    <td style="padding: 16px 20px; border-left: 3px solid #0284C7; text-align: center; vertical-align: middle;">
      <div style="font-weight: 800; font-size: 16px; color: #0F172A;">اتحاد الطلبة</div>
      <div style="font-size: 11px; color: #475569; margin-top: 2px;">كلية تقنية المعلومات</div>
      <div style="font-family: monospace; font-size: 11px; font-weight: 700; color: #0284C7; letter-spacing: 2px; margin-top: 4px;">ITSU</div>
    </td>
    <td style="padding: 16px 22px; text-align: right; vertical-align: middle;">
      <div style="font-weight: 800; font-size: 15px; color: #0F172A;">${sigName}</div>
      <div style="font-size: 12px; font-weight: 600; color: #0369A1; margin-top: 2px;">${sigRole}</div>
      <div style="font-family: monospace; font-size: 11px; color: #475569; margin-top: 8px;" dir="ltr">${sigEmail} · ${sigDomain}</div>
      <div style="font-size: 11px; color: #64748B; margin-top: 3px;">${sigLocation}</div>
    </td>
  </tr>
</table>`;
  };

  const buildEmailSignaturePlain = () =>
    `${sigName}\n${sigRole}\n${sigEmail} | ${sigDomain}\n${sigLocation}`;

  const handleCopySignature = async (type: 'html' | 'plain') => {
    const content = type === 'html' ? buildEmailSignatureHtml() : buildEmailSignaturePlain();
    try {
      await navigator.clipboard.writeText(content);
      setCopiedSig(type);
      notify(
        type === 'html'
          ? 'تم نسخ كود التوقيع الموحد (HTML) جاهزاً للصق في إعدادات البريد.'
          : 'تم نسخ التوقيع النصي للبريد الإلكتروني.'
      );
      setTimeout(() => setCopiedSig(null), 2200);
    } catch {
      notify('تعذر النسخ التلقائي؛ يمكنك نسخ الكود من المعاينة.');
    }
  };

  // Pre-wrapped SVG text lines (no <foreignObject>, 100% safe for canvas PNG rasterization)
  const postTitleLines = wrapSvgTextLines(postTitle, 20, 3);
  const postDescLines = wrapSvgTextLines(postDesc, 34, 4);
  const storyTitleLines = wrapSvgTextLines(storyTitle, 14, 3);
  const rollupTitleLines = wrapSvgTextLines(rollupTitle, 17, 3);
  const rollupSubLines = wrapSvgTextLines(rollupSub, 28, 3);
  const backdropTitleLines = wrapSvgTextLines(backdropTitle, 32, 2);
  const entranceTitleLines = wrapSvgTextLines(entranceTitle, 28, 2);
  const wayTitleLines = wrapSvgTextLines(wayTitle, 18, 2);

  const tabs: { id: StudioSubView; label: string; icon: typeof Palette }[] = [
    { id: 'brand_ref', label: 'الشعار المرجعي والختم (PDF/SVG)', icon: Palette },
    { id: 'cards_envelope', label: 'بطاقة التعريف والظرف (CR80 / DL)', icon: Printer },
    { id: 'social_slides', label: 'منشورات التواصل والعروض (PNG/PDF)', icon: MonitorPlay },
    { id: 'signage', label: 'اللافتات الميدانية والبنرات (7 قوالب)', icon: Signpost },
    { id: 'email_sig', label: 'توقيع البريد الموحد', icon: Mail },
  ];

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-[#0369A1]">
            استوديو الهوية والمقاسات المعتمدة · جامعة سبها
          </div>
          <h2 className="font-display text-xl font-extrabold text-[#0F172A]">
            الشعار والختم، البطاقات (CR80)، الأظرف (DL)، المنشورات، واللافتات الميدانية
          </h2>
          <p className="text-xs text-[#475569] max-w-3xl">
            كل قالب يعمل بمقاسه الحقيقي المعزول أو بحفظ PDF/PNG نظيف: الشعارات والختم بثلاثة قياسات معايرة، البطاقات بمقاس 85.6×54 مم بدون قص أو تمدد، واللافتات بتصدير PNG/SVG مباشر خالٍ من أخطاء المتصفح.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0]">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubView(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-[13px] font-semibold transition-colors ${
                  subView === t.id
                    ? 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]'
                    : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. Reference Brand Marks & Official Seal Print/PDF System */}
      {subView === 'brand_ref' && (
        <div className="space-y-6">
          {/* Batch Print / PDF Toolbar for Logos and Seal */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#0369A1]">
                منظومة طباعة وحفظ الشعار والختم الرسمي (A4 / PDF)
              </div>
              <p className="text-xs text-[#475569]">
                تُعالج الصفحات المعزولة الأبعاد والخطوط والانحناءات النصية للختم والشعارات بالكامل دون أي اقتطاع، مع خيار الحفظ بصيغة PDF.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  void handlePrintElement(
                    brandGuideSheetRef.current,
                    'a4-portrait',
                    'طباعة / حفظ PDF ورقة الشعارات الست',
                    'سيتم تجهيز ورقة A4 تحتوي على النسخ الست للشعار والختم ولوحة الألوان بدون أي قص.'
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>طباعة / PDF دليل الشعارات (A4)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void handlePrintElement(
                    sealProofSheetRef.current,
                    'a4-portrait',
                    'طباعة / حفظ PDF ورقة معايرة الختم الرسمي',
                    'تتضمن الورقة الختم الرسمي كاملاً بثلاثة مقاسات مطبعية (38مم، 45مم، 55مم) لتسليمها لصانع الأختام أو حفظها PDF.'
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1]"
              >
                <Stamp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>طباعة / PDF ورقة الختم الرسمي</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Horizontal */}
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-6 flex items-center justify-center min-h-[140px]">
                <ItsuLogo variant="horizontal" appearance="color" svgId={`brand-svg-horiz-${uid}`} />
              </div>
              <div className="space-y-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">الشعار الأفقي</h3>
                  <p className="text-xs text-[#475569]">للترويسات الرسمية والبنرات والعروض التقديمية</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadBrandSvg(`brand-svg-horiz-${uid}`, 'ITSU-Mark-Color')
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                    <span>SVG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handlePrintElement(
                        logoHorizProofRef.current,
                        'a4-portrait',
                        'طباعة / PDF الشعار الأفقي',
                        'فتح لوحة الاعتماد للشعار الأفقي للطباعة أو الحفظ بصيغة PDF بدون اقتصاص.'
                      )
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
                  >
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>طباعة / PDF</span>
                  </button>
                </div>
              </div>
            </article>

            {/* Vertical */}
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-5 flex items-center justify-center min-h-[140px]">
                <ItsuLogo variant="vertical" appearance="color" svgId={`brand-svg-vert-${uid}`} />
              </div>
              <div className="space-y-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">الشعار الرأسي</h3>
                  <p className="text-xs text-[#475569]">للملصقات والشهادات وأغلفة التقارير الدورية</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadBrandSvg(`brand-svg-vert-${uid}`, 'ITSU-Mark-Vertical')
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                    <span>SVG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handlePrintElement(
                        logoVertProofRef.current,
                        'a4-portrait',
                        'طباعة / PDF الشعار الرأسي',
                        'فتح لوحة الاعتماد للشعار الرأسي للطباعة أو الحفظ بصيغة PDF.'
                      )
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
                  >
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>طباعة / PDF</span>
                  </button>
                </div>
              </div>
            </article>

            {/* Standalone Icon */}
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-6 flex items-center justify-center min-h-[140px]">
                <ItsuMark appearance="color" size={76} svgId={`brand-svg-icon-${uid}`} />
              </div>
              <div className="space-y-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">الأيقونة المنفردة</h3>
                  <p className="text-xs text-[#475569]">لصور الحسابات الرقمية والعلامات المائية</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadBrandSvg(`brand-svg-icon-${uid}`, 'ITSU-Icon-Standalone')
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                    <span>SVG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handleDownloadBrandPng(`brand-svg-icon-${uid}`, 'ITSU-Icon-1024', 1024)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                    <span>PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handlePrintElement(
                        logoIconProofRef.current,
                        'a4-portrait',
                        'طباعة / PDF الأيقونة المنفردة',
                        'فتح لوحة الاعتماد للأيقونة السداسية بعدة مقاسات للطباعة أو الحفظ PDF.'
                      )
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
                  >
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>PDF</span>
                  </button>
                </div>
              </div>
            </article>

            {/* Dark Monochrome */}
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-6 flex items-center justify-center min-h-[140px]">
                <ItsuLogo variant="horizontal" appearance="mono-dark" svgId={`brand-svg-mono-dark-${uid}`} />
              </div>
              <div className="space-y-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">نسخة أحادية داكنة</h3>
                  <p className="text-xs text-[#475569]">للأختام الرسمية والمستندات والطباعة بلون واحد</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadBrandSvg(`brand-svg-mono-dark-${uid}`, 'ITSU-Mono-Dark')
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                    <span>SVG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handlePrintElement(
                        logoMonoDarkProofRef.current,
                        'a4-portrait',
                        'طباعة / PDF النسخة الأحادية الداكنة',
                        'فتح النسخة الأحادية الداكنة جاهزة للطباعة أو الحفظ PDF.'
                      )
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
                  >
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>طباعة / PDF</span>
                  </button>
                </div>
              </div>
            </article>

            {/* White Monochrome on Dark Navy */}
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-6 flex items-center justify-center min-h-[140px]">
                <ItsuLogo variant="horizontal" appearance="mono-light" svgId={`brand-svg-mono-light-${uid}`} />
              </div>
              <div className="space-y-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">نسخة أحادية بيضاء</h3>
                  <p className="text-xs text-[#475569]">للخلفيات الداكنة والتطريز على الأزياء</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadBrandSvg(`brand-svg-mono-light-${uid}`, 'ITSU-Mono-White')
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                    <span>SVG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handlePrintElement(
                        logoMonoLightProofRef.current,
                        'a4-portrait',
                        'طباعة / PDF النسخة الأحادية البيضاء',
                        'فتح لوحة النسخة الأحادية البيضاء على الخلفية الكحلية للطباعة أو PDF.'
                      )
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
                  >
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>طباعة / PDF</span>
                  </button>
                </div>
              </div>
            </article>

            {/* Official Seal */}
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 flex items-center justify-center min-h-[140px]">
                <ItsuOfficialSeal size={114} svgId={`brand-svg-seal-${uid}`} />
              </div>
              <div className="space-y-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">الختم الرسمي المعتمد</h3>
                  <p className="text-xs text-[#475569]">لاعتماد الأوراق الرسمية والشهادات</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadBrandSvg(`brand-svg-seal-${uid}`, 'ITSU-Official-Seal')
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                    <span>SVG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handleDownloadBrandPng(`brand-svg-seal-${uid}`, 'ITSU-Official-Seal-1024', 1024)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                    <span>PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handlePrintElement(
                        sealProofSheetRef.current,
                        'a4-portrait',
                        'طباعة / PDF ورقة الختم الرسمي',
                        'سيتم تجهيز ورقة الختم الرسمي بثلاثة مقاسات كاملة (38مم، 45مم، 55مم) بدون أي نقص أو اقتطاع.'
                      )
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
                  >
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>PDF</span>
                  </button>
                </div>
              </div>
            </article>
          </div>

          {/* Color Palette & Quick Guidelines */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              لوحة الألوان المعتمدة (قاعدة التوزيع 60% محايد · 30% أزرق · 10% أخضر)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 text-xs">
              {[
                { hex: '#0F172A', name: 'أزرق داكن عميق', role: 'أساسي (17:1)' },
                { hex: '#0284C7', name: 'أزرق سماوي تقني', role: 'ثانوي عناصر' },
                { hex: '#0369A1', name: 'سماوي نصي', role: 'روابط (5.9:1)' },
                { hex: '#10B981', name: 'أخضر زمردي', role: 'تمييز وشعار' },
                { hex: '#047857', name: 'أخضر غامق', role: 'أزرار (5.5:1)' },
                { hex: '#F8FAFC', name: 'أبيض ثلجي', role: 'خلفية 60%' },
                { hex: '#475569', name: 'رمادي أردوازي', role: 'نصوص فرعية' },
                { hex: '#E2E8F0', name: 'رمادي فاتح', role: 'حدود 1px' },
              ].map((sw) => (
                <div key={sw.hex} className="rounded-lg border border-[#E2E8F0] overflow-hidden bg-white">
                  <div className="h-12 w-full" style={{ backgroundColor: sw.hex }} />
                  <div className="p-2 space-y-0.5">
                    <div className="font-mono-tabular font-bold text-[#0F172A]">{sw.hex}</div>
                    <div className="font-semibold text-[#0F172A] truncate">{sw.name}</div>
                    <div className="text-[11px] text-[#475569]">{sw.role}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* HIDDEN PRINT SHEETS FOR LOGOS & OFFICIAL SEAL (Revealed cleanly inside #itsu-print-host) */}
          <div className="hidden" aria-hidden="true">
            {/* Full 6-Variant A4 Brand Sheet */}
            <div ref={brandGuideSheetRef} dir="rtl" className="bg-white p-6 space-y-5 text-[#0F172A]">
              <div className="flex items-center justify-between border-b-2 border-[#0F172A] pb-4">
                <div>
                  <div className="text-xs font-bold text-[#0369A1]">جامعة سبها · كلية تقنية المعلومات</div>
                  <h2 className="font-display text-xl font-extrabold text-[#0F172A]">
                    ورقة الاعتماد المرجعي للشعار الرسمي والختم (ITSU 2026)
                  </h2>
                </div>
                <ItsuOfficialSeal size={64} />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="border border-[#CBD5E1] rounded-xl p-4 flex flex-col items-center justify-between gap-3">
                  <div className="min-h-[96px] flex items-center justify-center">
                    <ItsuLogo variant="horizontal" appearance="color" />
                  </div>
                  <div className="text-xs font-bold">1. الشعار الأفقي الملون</div>
                </div>
                <div className="border border-[#CBD5E1] rounded-xl p-4 flex flex-col items-center justify-between gap-3">
                  <div className="min-h-[96px] flex items-center justify-center">
                    <ItsuLogo variant="vertical" appearance="color" compact />
                  </div>
                  <div className="text-xs font-bold">2. الشعار الرأسي الملون</div>
                </div>
                <div className="border border-[#CBD5E1] rounded-xl p-4 flex flex-col items-center justify-between gap-3">
                  <div className="min-h-[96px] flex items-center justify-center">
                    <ItsuMark appearance="color" size={68} />
                  </div>
                  <div className="text-xs font-bold">3. الأيقونة المنفردة</div>
                </div>
                <div className="border border-[#CBD5E1] rounded-xl p-4 flex flex-col items-center justify-between gap-3">
                  <div className="min-h-[96px] flex items-center justify-center">
                    <ItsuLogo variant="horizontal" appearance="mono-dark" />
                  </div>
                  <div className="text-xs font-bold">4. النسخة الأحادية الداكنة</div>
                </div>
                <div className="border border-[#0F172A] bg-[#0F172A] rounded-xl p-4 flex flex-col items-center justify-between gap-3 text-white">
                  <div className="min-h-[96px] flex items-center justify-center">
                    <ItsuLogo variant="horizontal" appearance="mono-light" />
                  </div>
                  <div className="text-xs font-bold">5. النسخة الأحادية البيضاء</div>
                </div>
                <div className="border border-[#CBD5E1] rounded-xl p-4 flex flex-col items-center justify-between gap-3">
                  <div className="min-h-[96px] flex items-center justify-center">
                    <ItsuOfficialSeal size={92} />
                  </div>
                  <div className="text-xs font-bold">6. الختم الرسمي المعتمد</div>
                </div>
              </div>

              <div className="border-t border-[#E2E8F0] pt-3 flex items-center justify-between text-[11px] text-[#475569]">
                <span>الألوان: #0F172A · #0284C7 · #10B981 · #F8FAFC</span>
                <span className="font-mono-tabular">ITSU · SEBHA UNIVERSITY · 2026</span>
              </div>
            </div>

            {/* Official Seal 3-Scale Calibration Sheet */}
            <div ref={sealProofSheetRef} dir="rtl" className="bg-white p-6 space-y-6 text-[#0F172A]">
              <div className="flex items-center justify-between border-b-2 border-[#0F172A] pb-4">
                <div>
                  <div className="text-xs font-bold text-[#0369A1]">جامعة سبها · كلية تقنية المعلومات · ITSU</div>
                  <h2 className="font-display text-xl font-extrabold text-[#0F172A]">
                    ورقة معايرة وطباعة الختم الرسمي لاتحاد الطلبة (حجم فعلي)
                  </h2>
                </div>
                <ItsuMark appearance="mono-dark" size={44} />
              </div>

              <div className="grid grid-cols-3 gap-5 items-center text-center pt-4">
                <div className="border border-[#CBD5E1] rounded-xl p-5 flex flex-col items-center gap-4">
                  <div style={{ width: '38mm', height: '38mm' }} className="flex items-center justify-center">
                    <ItsuOfficialSeal size={143} />
                  </div>
                  <div className="space-y-1">
                    <div className="font-display text-sm font-bold">مقاس 38 × 38 مم</div>
                    <div className="text-[11px] text-[#475569]">ختم اللجان والمراسلات اليومية</div>
                  </div>
                </div>
                <div className="border-2 border-[#0284C7] bg-[#F8FAFC] rounded-xl p-5 flex flex-col items-center gap-4">
                  <div style={{ width: '45mm', height: '45mm' }} className="flex items-center justify-center">
                    <ItsuOfficialSeal size={170} />
                  </div>
                  <div className="space-y-1">
                    <div className="font-display text-sm font-bold text-[#0369A1]">مقاس 45 × 45 مم (المعتمد)</div>
                    <div className="text-[11px] text-[#475569]">الختم الرسمي لرئاسة الاتحاد</div>
                  </div>
                </div>
                <div className="border border-[#CBD5E1] rounded-xl p-5 flex flex-col items-center gap-4">
                  <div style={{ width: '55mm', height: '55mm' }} className="flex items-center justify-center">
                    <ItsuOfficialSeal size={208} />
                  </div>
                  <div className="space-y-1">
                    <div className="font-display text-sm font-bold">مقاس 55 × 55 مم</div>
                    <div className="text-[11px] text-[#475569]">ختم الشهادات والاعتماد المكبر</div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs text-[#475569] space-y-1">
                <div className="font-bold text-[#0F172A]">ملاحظة مطبعية وصناعة الأختام:</div>
                <p>
                  يطبع الختم بلون حبر أزرق رسمي أو أسود داكن (#0F172A) بنسبة 100% دون تدرجات ظلية، مع ترك هامش أمان 2 مم حول الحلقة الخارجية للختم.
                </p>
              </div>
            </div>

            {/* Individual A4 Brand Proof Cards */}
            {[
              { ref: logoHorizProofRef, title: 'ورقة اعتماد الشعار الأفقي الرسمي (ITSU)', variant: 'horizontal' as const, appearance: 'color' as const, darkBg: false },
              { ref: logoVertProofRef, title: 'ورقة اعتماد الشعار الرأسي الرسمي (ITSU)', variant: 'vertical' as const, appearance: 'color' as const, darkBg: false },
              { ref: logoIconProofRef, title: 'ورقة اعتماد الأيقونة السداسية المنفردة (ITSU)', variant: 'icon' as const, appearance: 'color' as const, darkBg: false },
              { ref: logoMonoDarkProofRef, title: 'ورقة اعتماد النسخة الأحادية الداكنة (#0F172A)', variant: 'horizontal' as const, appearance: 'mono-dark' as const, darkBg: false },
              { ref: logoMonoLightProofRef, title: 'ورقة اعتماد النسخة الأحادية البيضاء (#FFFFFF)', variant: 'horizontal' as const, appearance: 'mono-light' as const, darkBg: true },
            ].map((item) => (
              <div key={item.title} ref={item.ref} dir="rtl" className="bg-white p-8 space-y-8 text-[#0F172A]">
                <div className="flex items-center justify-between border-b-2 border-[#0F172A] pb-4">
                  <div>
                    <div className="text-xs font-bold text-[#0369A1]">جامعة سبها · كلية تقنية المعلومات</div>
                    <h2 className="font-display text-xl font-extrabold">{item.title}</h2>
                  </div>
                  <div className="font-mono-tabular text-xs font-bold">ITSU 2026</div>
                </div>

                <div
                  className={`rounded-2xl border-2 p-16 flex items-center justify-center ${
                    item.darkBg ? 'bg-[#0F172A] border-[#0F172A]' : 'bg-[#F8FAFC] border-dashed border-[#CBD5E1]'
                  }`}
                >
                  <div className="scale-150">
                    <ItsuLogo variant={item.variant} appearance={item.appearance} />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 text-center">
                  {[false, true, false].map((small, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl border p-6 flex flex-col items-center justify-center gap-3 ${
                        item.darkBg ? 'bg-[#0F172A] border-[#1E293B] text-white' : 'bg-white border-[#E2E8F0]'
                      }`}
                    >
                      <ItsuLogo variant={item.variant} appearance={item.appearance} compact={small || idx === 2} />
                      <span className="text-[11px] opacity-75">
                        {idx === 0 ? 'مقاس العرض القياسي' : idx === 1 ? 'مقاس البطاقات والمراسلات' : 'مقاس التوثيق المدمج'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. ID Card (CR80 85.6x54mm) + DL Envelope (220x110mm) */}
      {subView === 'cards_envelope' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* ID Card Builder */}
          <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  بطاقة التعريف الرسمية للجان (85.6 × 54 مم)
                </h3>
                <p className="text-xs text-[#475569]">
                  محاذاة محكمة بدون أي قص للشعار أو النصوص في الطباعة المباشرة أو PDF.
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-[#0369A1]">CR80</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label htmlFor="id-code" className="block font-semibold text-[#0F172A] mb-1">
                  رقم البطاقة
                </label>
                <input
                  id="id-code"
                  type="text"
                  value={idBadgeCode}
                  onChange={(e) => setIdBadgeCode(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="id-yr" className="block font-semibold text-[#0F172A] mb-1">
                  العام الجامعي
                </label>
                <input
                  id="id-yr"
                  type="text"
                  value={idYear}
                  onChange={(e) => setIdYear(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-mono-tabular"
                />
              </div>
              <div className="col-span-2">
                <label htmlFor="id-name" className="block font-semibold text-[#0F172A] mb-1">
                  الاسم الكامل
                </label>
                <input
                  id="id-name"
                  type="text"
                  value={idHolderName}
                  onChange={(e) => setIdHolderName(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                />
              </div>
              <div className="col-span-2">
                <label htmlFor="id-role" className="block font-semibold text-[#0F172A] mb-1">
                  الصفة واللجنة
                </label>
                <input
                  id="id-role"
                  type="text"
                  value={idHolderRole}
                  onChange={(e) => setIdHolderRole(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                />
              </div>
            </div>

            {/* Live Unclipped CR80 Card Preview */}
            <div className="flex justify-center py-2">
              <div
                ref={idCardRef}
                dir="rtl"
                className="itsu-cr80-card-surface relative overflow-hidden rounded-xl border border-[#CBD5E1] bg-white w-full max-w-[340px] aspect-[85.6/54] flex"
              >
                {/* Compact Dark Navy Spine */}
                <div className="w-6 bg-[#0F172A] text-white flex items-center justify-center shrink-0">
                  <span
                    className="font-mono-tabular text-[9px] font-bold tracking-[0.2em] text-[#10B981] whitespace-nowrap"
                    style={{ writingMode: 'vertical-rl' }}
                  >
                    ITSU 2026
                  </span>
                </div>

                <div className="flex-1 min-w-0 p-3 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <ItsuLogo variant="horizontal" appearance="color" compact />
                    <span className="font-mono-tabular text-[10px] font-bold text-[#0369A1] bg-[#F8FAFC] border border-[#E2E8F0] px-1.5 py-0.5 rounded shrink-0">
                      {idBadgeCode}
                    </span>
                  </div>

                  <div className="flex items-end justify-between gap-2 pt-1.5 border-t border-[#F1F5F9]">
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-display text-[13px] font-extrabold text-[#0F172A] truncate">
                        {idHolderName}
                      </div>
                      <div className="text-[10px] font-semibold text-[#0369A1] truncate">
                        {idHolderRole}
                      </div>
                      <div className="text-[9px] text-[#475569] truncate">
                        جامعة سبها · {idYear}
                      </div>
                    </div>
                    <QrCodeSvg value={`ITSU-STAFF:${idBadgeCode}:${idHolderName}`} size={44} />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => void handlePrintIdCard('cr80-card')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>طباعة بمقاس البطاقة (CR80)</span>
              </button>
              <button
                type="button"
                onClick={() => void handlePrintIdCard('cr80-sheet')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] text-xs font-semibold hover:bg-[#F8FAFC]"
              >
                <FileText className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                <span>حفظ PDF / طباعة A4</span>
              </button>
            </div>
          </section>

          {/* Official DL Envelope Builder */}
          <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  الظرف الرسمي للمراسلات (DL 220 × 110 مم)
                </h3>
                <p className="text-xs text-[#475569]">
                  باسم جامعة سبها، مع خيار الطباعة بمقاس الظرف أو الحفظ بصيغة PDF.
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-[#0369A1]">DL 220×110</span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label htmlFor="env-dept" className="block font-semibold text-[#0F172A] mb-1">
                  الجهة المرسلة (أسفل الظرف)
                </label>
                <input
                  id="env-dept"
                  type="text"
                  value={envDeptLabel}
                  onChange={(e) => setEnvDeptLabel(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                />
              </div>
              <div>
                <label htmlFor="env-rec" className="block font-semibold text-[#0F172A] mb-1">
                  المستلم / الجهة المرسل إليها
                </label>
                <input
                  id="env-rec"
                  type="text"
                  value={envRecipient}
                  onChange={(e) => setEnvRecipient(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                />
              </div>
            </div>

            <div
              ref={dlEnvelopeRef}
              dir="rtl"
              className="relative rounded-xl border border-[#CBD5E1] bg-white p-6 aspect-[220/110] flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-4">
                <ItsuLogo variant="horizontal" appearance="color" compact />
                <div className="w-24 h-11 rounded-md border border-dashed border-[#CBD5E1] bg-[#F8FAFC] flex items-center justify-center text-[10px] text-[#64748B]">
                  الطابع / الختم
                </div>
              </div>

              <div className="py-1 text-center text-xs font-semibold text-[#0F172A]">
                إلى: {envRecipient}
              </div>

              <div className="pt-2.5 border-t-2 border-[#0284C7] flex items-center justify-between text-[11px] text-[#475569]">
                <span>{envDeptLabel}</span>
                <span className="font-mono-tabular text-[#0369A1]" dir="ltr">
                  itsu@it.edu.ly
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => void handlePrintEnvelope('dl-envelope')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>طباعة بمقاس DL (220×110 مم)</span>
              </button>
              <button
                type="button"
                onClick={() => void handlePrintEnvelope('a4-landscape')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] text-xs font-semibold hover:bg-[#F8FAFC]"
              >
                <FileText className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                <span>حفظ PDF / A4</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* 3. Digital Outputs (Social Post, Story, 16:9 Slide — Zero foreignObject, crisp PNG/SVG/PDF) */}
      {subView === 'social_slides' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* 1080x1350 Post */}
          <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                منشور الإعلان الرقمي (4:5)
              </h3>
              <span className="font-mono-tabular text-[11px] text-[#0369A1]">1080 × 1350</span>
            </div>

            <div className="space-y-2 text-xs">
              <input
                type="text"
                value={postBadgeDate}
                aria-label="تاريخ المنشور"
                onChange={(e) => setPostBadgeDate(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5"
              />
              <input
                type="text"
                value={postTitle}
                aria-label="عنوان المنشور"
                onChange={(e) => setPostTitle(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 font-semibold"
              />
              <textarea
                rows={2}
                value={postDesc}
                aria-label="وصف المنشور"
                onChange={(e) => setPostDesc(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5"
              />
            </div>

            <div ref={postPrintRef}>
              <svg
                ref={postSvgRef}
                viewBox="0 0 360 450"
                className="w-full rounded-lg border border-[#E2E8F0] bg-white"
                role="img"
                aria-label="معاينة منشور الإعلان الرقمي"
              >
                <defs>
                  <linearGradient id={`postStripGrad-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#0F172A" />
                    <stop offset="100%" stopColor="#0284C7" />
                  </linearGradient>
                </defs>
                <rect width="360" height="450" fill="#FFFFFF" />
                <rect x="0" y="0" width="28" height="450" fill={`url(#postStripGrad-${uid})`} />
                <EmbeddedLogoMarkSvg x={262} y={36} scale={1.08} />
                <text x="250" y="59" textAnchor="end" fill="#0F172A" fontSize="16" fontWeight="800" fontFamily="Cairo, sans-serif">
                  اتحاد الطلبة
                </text>
                <text x="250" y="76" textAnchor="end" fill="#475569" fontSize="10" fontFamily="Cairo, sans-serif">
                  كلية تقنية المعلومات · جامعة سبها
                </text>
                <text x="250" y="92" textAnchor="end" fill="#0284C7" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  ITSU
                </text>

                <rect x="180" y="138" width="144" height="28" rx="6" fill="#047857" />
                <text x="252" y="156" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="Cairo, sans-serif">
                  {postBadgeDate}
                </text>

                {postTitleLines.map((line, idx) => (
                  <text
                    key={`pt-${idx}`}
                    x="324"
                    y={206 + idx * 28}
                    textAnchor="end"
                    fill="#0F172A"
                    fontSize="20"
                    fontWeight="800"
                    fontFamily="Cairo, sans-serif"
                  >
                    {line}
                  </text>
                ))}

                {postDescLines.map((line, idx) => (
                  <text
                    key={`pd-${idx}`}
                    x="324"
                    y={216 + postTitleLines.length * 28 + idx * 20}
                    textAnchor="end"
                    fill="#475569"
                    fontSize="12"
                    fontFamily="IBM Plex Sans Arabic, Cairo, sans-serif"
                  >
                    {line}
                  </text>
                ))}

                <line x1="48" y1="406" x2="324" y2="406" stroke="#E2E8F0" strokeWidth="1.5" />
                <text x="324" y="427" textAnchor="end" fill="#475569" fontSize="10" fontFamily="JetBrains Mono, monospace">
                  itsu.it.edu.ly · SEBHA UNIV.
                </text>
              </svg>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  void downloadSvgElementAsPng(postSvgRef.current, 'ITSU-Post-1080x1350', 1080, 1350)
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={() => downloadSvgElementAsSvg(postSvgRef.current, 'ITSU-Post-1080x1350')}
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                SVG
              </button>
              <button
                type="button"
                onClick={() =>
                  void handlePrintElement(
                    postPrintRef.current,
                    'a4-portrait',
                    'طباعة / PDF المنشور الرقمي',
                    'طباعة أو حفظ المنشور الإعلاني بصيغة PDF.'
                  )
                }
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1] hover:bg-[#F0F9FF]"
              >
                PDF
              </button>
            </div>
          </article>

          {/* 1080x1920 Story */}
          <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                القصة الرقمية (Story 9:16)
              </h3>
              <span className="font-mono-tabular text-[11px] text-[#0369A1]">1080 × 1920</span>
            </div>

            <div className="space-y-2 text-xs">
              <input
                type="text"
                value={storyTitle}
                aria-label="عنوان القصة"
                onChange={(e) => setStoryTitle(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 font-semibold"
              />
              <input
                type="text"
                value={storyMeta}
                aria-label="تفاصيل الوقت والمكان"
                onChange={(e) => setStoryMeta(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5"
              />
            </div>

            <div ref={storyPrintRef} className="flex justify-center">
              <svg
                ref={storySvgRef}
                viewBox="0 0 270 480"
                className="w-56 rounded-xl border border-[#1E293B]"
                role="img"
                aria-label="معاينة القصة الرقمية"
              >
                <defs>
                  <linearGradient id={`storyGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#0F172A" />
                    <stop offset="100%" stopColor="#0B2239" />
                  </linearGradient>
                </defs>
                <rect width="270" height="480" fill={`url(#storyGrad-${uid})`} />
                <text x="24" y="34" fill="#10B981" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  LIVE · ITSU
                </text>
                <EmbeddedLogoMarkSvg appearance="mono-light" x={200} y={18} scale={0.75} />
                {storyTitleLines.map((line, idx) => (
                  <text
                    key={`st-${idx}`}
                    x="135"
                    y={195 + idx * 28}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="21"
                    fontWeight="800"
                    fontFamily="Cairo, sans-serif"
                  >
                    {line}
                  </text>
                ))}
                <text
                  x="135"
                  y={205 + storyTitleLines.length * 28}
                  textAnchor="middle"
                  fill="#CBD5E1"
                  fontSize="11"
                  fontFamily="Cairo, sans-serif"
                >
                  {storyMeta}
                </text>
                <rect x="65" y="392" width="140" height="36" rx="8" fill="#047857" />
                <text x="135" y="414" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="Cairo, sans-serif">
                  رابط التسجيل المباشر
                </text>
              </svg>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  void downloadSvgElementAsPng(storySvgRef.current, 'ITSU-Story-1080x1920', 1080, 1920)
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={() => downloadSvgElementAsSvg(storySvgRef.current, 'ITSU-Story-1080x1920')}
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                SVG
              </button>
              <button
                type="button"
                onClick={() =>
                  void handlePrintElement(
                    storyPrintRef.current,
                    'a4-portrait',
                    'طباعة / PDF القصة الرقمية',
                    'طباعة أو حفظ القصة الرقمية بصيغة PDF.'
                  )
                }
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1] hover:bg-[#F0F9FF]"
              >
                PDF
              </button>
            </div>
          </article>

          {/* 1920x1080 Presentation Slide */}
          <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                شريحة العرض التقديمي (16:9)
              </h3>
              <span className="font-mono-tabular text-[11px] text-[#0369A1]">1920 × 1080</span>
            </div>

            <div className="space-y-2 text-xs">
              <input
                type="text"
                value={slideTitle}
                aria-label="عنوان العرض التقديمي"
                onChange={(e) => setSlideTitle(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 font-semibold"
              />
              <input
                type="text"
                value={slideCommittee}
                aria-label="اسم اللجنة المقدمة"
                onChange={(e) => setSlideCommittee(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5"
              />
            </div>

            <div ref={slidePrintRef}>
              <svg
                ref={slideSvgRef}
                viewBox="0 0 480 270"
                className="w-full rounded-lg border border-[#E2E8F0]"
                role="img"
                aria-label="معاينة غلاف العرض التقديمي"
              >
                <defs>
                  <linearGradient id={`slideGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#0F172A" />
                    <stop offset="100%" stopColor="#0284C7" />
                  </linearGradient>
                </defs>
                <rect width="480" height="270" fill={`url(#slideGrad-${uid})`} />
                <EmbeddedLogoMarkSvg appearance="mono-light" x={208} y={32} scale={1.0} />
                <text x="240" y="116" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="Cairo, sans-serif">
                  اتحاد الطلبة · كلية تقنية المعلومات (جامعة سبها)
                </text>
                <text x="240" y="164" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="800" fontFamily="Cairo, sans-serif">
                  {slideTitle}
                </text>
                <text x="240" y="196" textAnchor="middle" fill="#10B981" fontSize="13" fontWeight="700" fontFamily="Cairo, sans-serif">
                  {slideCommittee}
                </text>
                <text x="240" y="246" textAnchor="middle" fill="#CBD5E1" fontSize="10" fontFamily="JetBrains Mono, monospace">
                  ITSU · SEBHA UNIVERSITY · 2026 / 2027
                </text>
              </svg>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  void downloadSvgElementAsPng(slideSvgRef.current, 'ITSU-Slide-16x9', 1920, 1080)
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={() => downloadSvgElementAsSvg(slideSvgRef.current, 'ITSU-Slide-16x9')}
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                SVG
              </button>
              <button
                type="button"
                onClick={() =>
                  void handlePrintElement(
                    slidePrintRef.current,
                    'a4-landscape',
                    'طباعة / PDF شريحة العرض',
                    'طباعة أو حفظ غلاف العرض التقديمي بصيغة PDF.'
                  )
                }
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1] hover:bg-[#F0F9FF]"
              >
                PDF
              </button>
            </div>
          </article>
        </div>
      )}

      {/* 4. Expanded Signage & Banners (7 Templates: 3 Upgraded + 4 New) */}
      {subView === 'signage' && (
        <div className="space-y-6">
          {/* Category Filter Header */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-semibold text-[#0F172A]">
              جميع اللوحات والبنرات (7 قوالب قابلة للتخصيص والتصدير PNG / SVG / PDF)
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all' as SignageFilter, label: 'الكل (7)' },
                { id: 'stage_hall' as SignageFilter, label: 'المسرح والقاعات والمداخل (4)' },
                { id: 'stands_wayfinding' as SignageFilter, label: 'الاستاندات والأبواب والتوجيه (3)' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSignageFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                    signageFilter === f.id
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-white text-[#475569] border-[#CBD5E1] hover:text-[#0F172A]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Stage Backdrop, Hall Entrance Banner, Podium Banner, Door Plate */}
            <div className="lg:col-span-7 space-y-6">
              {(signageFilter === 'all' || signageFilter === 'stage_hall') && (
                <>
                  {/* 1. Stage Backdrop 300x220cm (Upgraded) */}
                  <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-bold text-[#0F172A]">
                          خلفية المنصة والمسرح (Stage Backdrop)
                        </h3>
                        <p className="text-xs text-[#475569]">
                          300 × 220 سم · منطقة أمان سفلية 70 سم خلف المتحدثين
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void downloadSvgElementAsPng(
                              backdropSvgRef.current,
                              'ITSU-Backdrop-300x220cm',
                              2400,
                              1760
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                        >
                          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>PNG</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadSvgElementAsSvg(backdropSvgRef.current, 'ITSU-Backdrop-300x220cm')
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                        >
                          <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                          <span>SVG</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handlePrintElement(
                              backdropPrintRef.current,
                              'a4-landscape',
                              'طباعة / PDF خلفية المنصة والمسرح',
                              'طباعة بروفة خلفية المسرح بصيغة PDF للمطبعة.'
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1]"
                        >
                          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <input
                        type="text"
                        value={backdropTitle}
                        aria-label="عنوان خلفية المسرح"
                        onChange={(e) => setBackdropTitle(e.target.value)}
                        className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold"
                      />
                      <input
                        type="text"
                        value={backdropSub}
                        aria-label="السطر الفرعي لخلفية المسرح"
                        onChange={(e) => setBackdropSub(e.target.value)}
                        className="rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                      />
                    </div>

                    <div ref={backdropPrintRef}>
                      <svg
                        ref={backdropSvgRef}
                        viewBox="0 0 600 440"
                        className="w-full rounded-xl border border-[#CBD5E1]"
                        role="img"
                        aria-label="معاينة خلفية المسرح"
                      >
                        <defs>
                          <linearGradient id={`stageGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#0F172A" />
                            <stop offset="100%" stopColor="#0284C7" />
                          </linearGradient>
                        </defs>
                        <rect width="600" height="440" fill={`url(#stageGrad-${uid})`} />
                        <EmbeddedLogoMarkSvg appearance="mono-light" x={510} y={28} scale={0.9} />
                        <text x="498" y="52" textAnchor="end" fill="#FFFFFF" fontSize="16" fontWeight="800" fontFamily="Cairo, sans-serif">
                          اتحاد الطلبة
                        </text>
                        <text x="498" y="70" textAnchor="end" fill="#CBD5E1" fontSize="11" fontFamily="Cairo, sans-serif">
                          كلية تقنية المعلومات · جامعة سبها
                        </text>
                        <text x="36" y="52" fill="#E2E8F0" fontSize="12" fontFamily="JetBrains Mono, monospace">
                          ITSU · 2026 / 2027
                        </text>
                        {backdropTitleLines.map((line, idx) => (
                          <text
                            key={`bd-${idx}`}
                            x="300"
                            y={175 + idx * 32}
                            textAnchor="middle"
                            fill="#FFFFFF"
                            fontSize="23"
                            fontWeight="800"
                            fontFamily="Cairo, sans-serif"
                          >
                            {line}
                          </text>
                        ))}
                        <text x="300" y={185 + backdropTitleLines.length * 32} textAnchor="middle" fill="#10B981" fontSize="13" fontWeight="700" fontFamily="Cairo, sans-serif">
                          {backdropSub}
                        </text>
                        <rect
                          x="24"
                          y="310"
                          width="552"
                          height="104"
                          rx="10"
                          fill="none"
                          stroke="#94A3B8"
                          strokeDasharray="6 4"
                          strokeWidth="1.2"
                        />
                        <text x="300" y="366" textAnchor="middle" fill="#CBD5E1" fontSize="11" fontFamily="Cairo, sans-serif">
                          المنطقة المحجوبة خلف المنصة / المتحدثين (آخر 70 سم خالية من النصوص)
                        </text>
                      </svg>
                    </div>
                  </section>

                  {/* 2. NEW: Hall Entrance Wide Banner (240x90cm) */}
                  <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold text-[#047857]">جديد · لافتة مداخل القاعات</span>
                        <h3 className="font-display text-base font-bold text-[#0F172A]">
                          بانر مدخل القاعة الرئيسي (240 × 90 سم)
                        </h3>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void downloadSvgElementAsPng(
                              entranceSvgRef.current,
                              'ITSU-Entrance-Banner-240x90cm',
                              2400,
                              900
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                        >
                          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>PNG</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadSvgElementAsSvg(entranceSvgRef.current, 'ITSU-Entrance-Banner-240x90cm')
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                        >
                          <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                          <span>SVG</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handlePrintElement(
                              entrancePrintRef.current,
                              'a4-landscape',
                              'طباعة / PDF بانر مدخل القاعة',
                              'طباعة بروفة بانر مدخل القاعة العريض بصيغة PDF.'
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1]"
                        >
                          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <input
                        type="text"
                        value={entranceTitle}
                        aria-label="عنوان بانر المدخل"
                        onChange={(e) => setEntranceTitle(e.target.value)}
                        className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold"
                      />
                      <input
                        type="text"
                        value={entranceVenue}
                        aria-label="مكان وتفاصيل المدخل"
                        onChange={(e) => setEntranceVenue(e.target.value)}
                        className="rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                      />
                    </div>

                    <div ref={entrancePrintRef}>
                      <svg
                        ref={entranceSvgRef}
                        viewBox="0 0 640 240"
                        className="w-full rounded-xl border border-[#CBD5E1]"
                        role="img"
                        aria-label="معاينة بانر مدخل القاعة الرئيسي"
                      >
                        <defs>
                          <linearGradient id={`entGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#0F172A" />
                            <stop offset="72%" stopColor="#0B2239" />
                            <stop offset="100%" stopColor="#0284C7" />
                          </linearGradient>
                        </defs>
                        <rect width="640" height="240" fill={`url(#entGrad-${uid})`} />
                        <rect x="0" y="226" width="640" height="14" fill="#10B981" />
                        <EmbeddedLogoMarkSvg appearance="mono-light" x={542} y={48} scale={1.15} />
                        <text x="524" y="88" textAnchor="end" fill="#10B981" fontSize="13" fontWeight="700" fontFamily="Cairo, sans-serif">
                          اتحاد طلبة كلية تقنية المعلومات · ITSU
                        </text>
                        {entranceTitleLines.map((line, idx) => (
                          <text
                            key={`ent-${idx}`}
                            x="524"
                            y={124 + idx * 30}
                            textAnchor="end"
                            fill="#FFFFFF"
                            fontSize="24"
                            fontWeight="800"
                            fontFamily="Cairo, sans-serif"
                          >
                            {line}
                          </text>
                        ))}
                        <text x="524" y={136 + entranceTitleLines.length * 30} textAnchor="end" fill="#CBD5E1" fontSize="12" fontFamily="Cairo, sans-serif">
                          {entranceVenue}
                        </text>
                        <SvgQrBadge x={34} y={84} size={64} />
                      </svg>
                    </div>
                  </section>

                  {/* 3. NEW: Podium / Table Skirt Banner (180x75cm) */}
                  <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold text-[#047857]">جديد · لافتة طاولات الندوات</span>
                        <h3 className="font-display text-base font-bold text-[#0F172A]">
                          ستارة المنصة وطاولة المتحدثين (180 × 75 سم)
                        </h3>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void downloadSvgElementAsPng(
                              podiumSvgRef.current,
                              'ITSU-Podium-Banner-180x75cm',
                              1800,
                              750
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                        >
                          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>PNG</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadSvgElementAsSvg(podiumSvgRef.current, 'ITSU-Podium-Banner-180x75cm')
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                        >
                          <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                          <span>SVG</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handlePrintElement(
                              podiumPrintRef.current,
                              'a4-landscape',
                              'طباعة / PDF ستارة المنصة',
                              'طباعة بروفة ستارة طاولة المتحدثين بصيغة PDF.'
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1]"
                        >
                          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <input
                        type="text"
                        value={podiumTitle}
                        aria-label="عنوان طاولة المنصة"
                        onChange={(e) => setPodiumTitle(e.target.value)}
                        className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold"
                      />
                      <input
                        type="text"
                        value={podiumMeta}
                        aria-label="تفاصيل طاولة المنصة"
                        onChange={(e) => setPodiumMeta(e.target.value)}
                        className="rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                      />
                    </div>

                    <div ref={podiumPrintRef}>
                      <svg
                        ref={podiumSvgRef}
                        viewBox="0 0 600 250"
                        className="w-full rounded-xl border border-[#CBD5E1]"
                        role="img"
                        aria-label="معاينة ستارة طاولة المتحدثين"
                      >
                        <rect width="600" height="250" fill="#0F172A" />
                        <rect x="0" y="0" width="600" height="10" fill="#0284C7" />
                        <rect x="0" y="240" width="600" height="10" fill="#10B981" />
                        <EmbeddedLogoMarkSvg appearance="mono-light" x={264} y={28} scale={1.12} />
                        <text x="300" y="142" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="800" fontFamily="Cairo, sans-serif">
                          {podiumTitle}
                        </text>
                        <text x="300" y="176" textAnchor="middle" fill="#10B981" fontSize="14" fontWeight="700" fontFamily="Cairo, sans-serif">
                          {podiumMeta}
                        </text>
                        <text x="300" y="210" textAnchor="middle" fill="#94A3B8" fontSize="11" fontFamily="JetBrains Mono, monospace">
                          ITSU · SEBHA UNIVERSITY · FACULTY OF IT
                        </text>
                      </svg>
                    </div>
                  </section>

                  {/* 4. NEW: Registration Desk Sign (80x40cm) */}
                  <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold text-[#047857]">جديد · لافتات مكاتب الاستقبال</span>
                        <h3 className="font-display text-base font-bold text-[#0F172A]">
                          لافتة مكتب الاستقبال والتسجيل (80 × 40 سم)
                        </h3>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void downloadSvgElementAsPng(
                              deskSvgRef.current,
                              'ITSU-Registration-Desk-80x40cm',
                              1600,
                              800
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                        >
                          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>PNG</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadSvgElementAsSvg(deskSvgRef.current, 'ITSU-Registration-Desk-80x40cm')
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                        >
                          <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                          <span>SVG</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handlePrintElement(
                              deskPrintRef.current,
                              'a4-landscape',
                              'طباعة / PDF لافتة مكتب التسجيل',
                              'طباعة بروفة لافتة مكتب الاستقبال بصيغة PDF.'
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1]"
                        >
                          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <input
                        type="text"
                        value={deskTitle}
                        aria-label="عنوان مكتب الاستقبال"
                        onChange={(e) => setDeskTitle(e.target.value)}
                        className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold"
                      />
                      <input
                        type="text"
                        value={deskHint}
                        aria-label="تعليمات التسجيل على اللافتة"
                        onChange={(e) => setDeskHint(e.target.value)}
                        className="rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                      />
                    </div>

                    <div ref={deskPrintRef}>
                      <svg
                        ref={deskSvgRef}
                        viewBox="0 0 600 300"
                        className="w-full rounded-xl border border-[#CBD5E1] bg-white"
                        role="img"
                        aria-label="معاينة لافتة مكتب الاستقبال والتسجيل"
                      >
                        <rect width="600" height="300" fill="#FFFFFF" />
                        <rect x="0" y="0" width="600" height="64" fill="#0F172A" />
                        <EmbeddedLogoMarkSvg appearance="mono-light" x={534} y={10} scale={0.7} />
                        <text x="520" y="38" textAnchor="end" fill="#FFFFFF" fontSize="15" fontWeight="800" fontFamily="Cairo, sans-serif">
                          اتحاد الطلبة · كلية تقنية المعلومات · جامعة سبها
                        </text>
                        <text x="24" y="38" fill="#10B981" fontSize="13" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                          REGISTRATION DESK
                        </text>
                        <text x="560" y="148" textAnchor="end" fill="#0F172A" fontSize="26" fontWeight="800" fontFamily="Cairo, sans-serif">
                          {deskTitle}
                        </text>
                        <text x="560" y="186" textAnchor="end" fill="#475569" fontSize="13" fontFamily="Cairo, sans-serif">
                          {deskHint}
                        </text>
                        <rect x="34" y="102" width="128" height="128" rx="10" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
                        <SvgQrBadge x={53} y={121} size={90} />
                        <rect x="0" y="284" width="600" height="16" fill="#0284C7" />
                      </svg>
                    </div>
                  </section>
                </>
              )}

              {(signageFilter === 'all' || signageFilter === 'stands_wayfinding') && (
                /* 5. Acrylic Door Plate (30x12cm — Exportable Vector SVG + PNG + PDF) */
                <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#0F172A]">
                        اللوحة البابية الأكريليك (30 × 12 سم)
                      </h3>
                      <p className="text-xs text-[#475569]">لوحة أبواب المقرات والقاعات مع مسامير تثبيت معدنية</p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void downloadSvgElementAsPng(doorSvgRef.current, 'ITSU-Door-Plate-30x12cm', 1500, 600)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                      >
                        <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>PNG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadSvgElementAsSvg(doorSvgRef.current, 'ITSU-Door-Plate-30x12cm')
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                      >
                        <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                        <span>SVG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handlePrintElement(
                            doorPrintRef.current,
                            'a4-landscape',
                            'طباعة / PDF اللوحة البابية',
                            'طباعة أو حفظ اللوحة البابية بصيغة PDF بمقياس 30×12 سم.'
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1]"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>PDF</span>
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <input
                      type="text"
                      value={doorRoom}
                      aria-label="اسم المقر أو القاعة"
                      onChange={(e) => setDoorRoom(e.target.value)}
                      className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold"
                    />
                    <input
                      type="text"
                      value={doorSub}
                      aria-label="الوصف الفرعي للوحة الباب"
                      onChange={(e) => setDoorSub(e.target.value)}
                      className="rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                    />
                  </div>
                  <div ref={doorPrintRef}>
                    <svg
                      ref={doorSvgRef}
                      viewBox="0 0 600 240"
                      className="w-full rounded-xl border border-[#1E293B]"
                      role="img"
                      aria-label="معاينة اللوحة البابية الرسمية"
                    >
                      <rect width="600" height="240" rx="16" fill="#0F172A" />
                      <rect x="0" y="0" width="12" height="240" fill="#10B981" />
                      {/* Corner Acrylic Standoff Pins */}
                      <circle cx="28" cy="24" r="5" fill="#94A3B8" stroke="#E2E8F0" strokeWidth="1.5" />
                      <circle cx="572" cy="24" r="5" fill="#94A3B8" stroke="#E2E8F0" strokeWidth="1.5" />
                      <circle cx="28" cy="216" r="5" fill="#94A3B8" stroke="#E2E8F0" strokeWidth="1.5" />
                      <circle cx="572" cy="216" r="5" fill="#94A3B8" stroke="#E2E8F0" strokeWidth="1.5" />
                      <EmbeddedLogoMarkSvg appearance="mono-light" x={476} y={76} scale={1.38} />
                      <text x="454" y="112" textAnchor="end" fill="#FFFFFF" fontSize="28" fontWeight="800" fontFamily="Cairo, sans-serif">
                        {doorRoom}
                      </text>
                      <text x="454" y="146" textAnchor="end" fill="#CBD5E1" fontSize="14" fontFamily="Cairo, sans-serif">
                        {doorSub}
                      </text>
                      <text x="454" y="176" textAnchor="end" fill="#10B981" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                        ITSU · SEBHA UNIVERSITY
                      </text>
                    </svg>
                  </div>
                </section>
              )}
            </div>

            {/* Right Column: Roll-up 85x200cm + Directional Wayfinding Stand 60x90cm */}
            {(signageFilter === 'all' || signageFilter === 'stands_wayfinding') && (
              <div className="lg:col-span-5 space-y-6">
                {/* 6. Roll-up 85x200cm (Pure SVG Text — Crisp PNG + SVG + PDF) */}
                <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#0F172A]">
                        لافتة الوقوف (Roll-up)
                      </h3>
                      <p className="text-xs text-[#475569]">85 × 200 سم · أمان سفلي 15 سم</p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void downloadSvgElementAsPng(
                            rollupSvgRef.current,
                            'ITSU-Rollup-85x200cm',
                            1020,
                            2240
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                      >
                        <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>PNG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadSvgElementAsSvg(rollupSvgRef.current, 'ITSU-Rollup-85x200cm')
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                      >
                        <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                        <span>SVG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handlePrintElement(
                            rollupPrintRef.current,
                            'a4-portrait',
                            'طباعة / PDF لافتة الوقوف (Roll-up)',
                            'طباعة بروفة لافتة Roll-up للمراجعة أو الإرسال للمطبعة بصيغة PDF.'
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1]"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>PDF</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <input
                      type="text"
                      value={rollupTag}
                      aria-label="شارة موسم اللافتة"
                      onChange={(e) => setRollupTag(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                    />
                    <input
                      type="text"
                      value={rollupTitle}
                      aria-label="العنوان الرئيسي للافتة"
                      onChange={(e) => setRollupTitle(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold"
                    />
                    <input
                      type="text"
                      value={rollupSub}
                      aria-label="السطر الفرعي للافتة"
                      onChange={(e) => setRollupSub(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                    />
                  </div>

                  <div ref={rollupPrintRef} className="flex justify-center">
                    <svg
                      ref={rollupSvgRef}
                      viewBox="0 0 255 560"
                      className="w-60 rounded-xl border border-[#CBD5E1]"
                      role="img"
                      aria-label="معاينة لافتة الوقوف Roll-up"
                    >
                      <defs>
                        <linearGradient id={`rollupTop-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#0F172A" />
                          <stop offset="100%" stopColor="#0284C7" />
                        </linearGradient>
                      </defs>
                      <rect width="255" height="560" fill="#FFFFFF" />
                      <rect width="255" height="200" fill={`url(#rollupTop-${uid})`} />
                      <EmbeddedLogoMarkSvg appearance="mono-light" x={96} y={24} scale={1.0} />
                      <text x="127.5" y="114" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="800" fontFamily="Cairo, sans-serif">
                        اتحاد الطلبة
                      </text>
                      <text x="127.5" y="134" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontFamily="Cairo, sans-serif">
                        كلية تقنية المعلومات · جامعة سبها
                      </text>
                      <text x="127.5" y="152" textAnchor="middle" fill="#10B981" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                        ITSU
                      </text>

                      <rect x="54" y="226" width="147" height="24" rx="5" fill="#047857" />
                      <text x="127.5" y="242" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700" fontFamily="Cairo, sans-serif">
                        {rollupTag}
                      </text>

                      {rollupTitleLines.map((line, idx) => (
                        <text
                          key={`rt-${idx}`}
                          x="127.5"
                          y={284 + idx * 25}
                          textAnchor="middle"
                          fill="#0F172A"
                          fontSize="18"
                          fontWeight="800"
                          fontFamily="Cairo, sans-serif"
                        >
                          {line}
                        </text>
                      ))}

                      {rollupSubLines.map((line, idx) => (
                        <text
                          key={`rs-${idx}`}
                          x="127.5"
                          y={294 + rollupTitleLines.length * 25 + idx * 16}
                          textAnchor="middle"
                          fill="#475569"
                          fontSize="10"
                          fontFamily="IBM Plex Sans Arabic, Cairo, sans-serif"
                        >
                          {line}
                        </text>
                      ))}

                      <rect x="0" y="425" width="255" height="92" fill="#0F172A" />
                      <text x="176" y="468" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="Cairo, sans-serif">
                        سجّل حضورك
                      </text>
                      <text x="176" y="485" textAnchor="middle" fill="#38BDF8" fontSize="9" fontFamily="JetBrains Mono, monospace">
                        itsu.it.edu.ly
                      </text>
                      <SvgQrBadge x={24} y={444} size={54} />

                      <rect x="0" y="517" width="255" height="43" fill="#E2E8F0" />
                      <text x="127.5" y="542" textAnchor="middle" fill="#475569" fontSize="9" fontFamily="Cairo, sans-serif">
                        منطقة أمان سفلية 15 سم داخل البكرة
                      </text>
                    </svg>
                  </div>
                </section>

                {/* 7. NEW: Directional Wayfinding Stand (60x90cm) */}
                <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold text-[#047857]">جديد · إرشاد أرضي</span>
                      <h3 className="font-display text-base font-bold text-[#0F172A]">
                        لوحة التوجيه الميداني بالأسهم (60 × 90 سم)
                      </h3>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void downloadSvgElementAsPng(
                            waySvgRef.current,
                            'ITSU-Wayfinding-Stand-60x90cm',
                            1200,
                            1800
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
                      >
                        <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>PNG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadSvgElementAsSvg(waySvgRef.current, 'ITSU-Wayfinding-Stand-60x90cm')
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A]"
                      >
                        <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                        <span>SVG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handlePrintElement(
                            wayPrintRef.current,
                            'a4-portrait',
                            'طباعة / PDF لوحة التوجيه بالأسهم',
                            'طباعة أو حفظ لوحة التوجيه الميداني بصيغة PDF.'
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0369A1]"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>PDF</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <input
                      type="text"
                      value={wayTitle}
                      aria-label="اسم القاعة أو الوجهة"
                      onChange={(e) => setWayTitle(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold"
                    />
                    <input
                      type="text"
                      value={wayDetail}
                      aria-label="تفاصيل الدور والجناح"
                      onChange={(e) => setWayDetail(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5"
                    />
                    <div className="flex items-center gap-2 pt-1">
                      <span className="font-semibold text-[#0F172A]">اتجاه السهم:</span>
                      {[
                        { id: 'left' as ArrowDirection, label: 'يسار', Icon: ArrowLeft },
                        { id: 'up' as ArrowDirection, label: 'أمام', Icon: ArrowUp },
                        { id: 'right' as ArrowDirection, label: 'يمين', Icon: ArrowRight },
                      ].map(({ id, label, Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setWayDir(id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-semibold ${
                            wayDir === id
                              ? 'bg-[#0284C7] text-white border-[#0284C7]'
                              : 'bg-white text-[#475569] border-[#CBD5E1]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div ref={wayPrintRef} className="flex justify-center">
                    <svg
                      ref={waySvgRef}
                      viewBox="0 0 260 390"
                      className="w-60 rounded-xl border border-[#CBD5E1] bg-white"
                      role="img"
                      aria-label="معاينة لوحة التوجيه الميداني بالأسهم"
                    >
                      <rect width="260" height="390" fill="#0F172A" />
                      <EmbeddedLogoMarkSvg appearance="mono-light" x={190} y={20} scale={0.78} />
                      <text x="178" y="42" textAnchor="end" fill="#FFFFFF" fontSize="13" fontWeight="800" fontFamily="Cairo, sans-serif">
                        إرشاد الفعالية
                      </text>
                      <text x="178" y="58" textAnchor="end" fill="#10B981" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                        ITSU WAYFINDING
                      </text>

                      {/* Bold Directional Arrow Disc */}
                      <circle cx="130" cy="146" r="46" fill="#0284C7" />
                      {wayDir === 'left' && (
                        <path
                          d="M150 146 H112 M126 130 L108 146 L126 162"
                          stroke="#FFFFFF"
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          fill="none"
                        />
                      )}
                      {wayDir === 'right' && (
                        <path
                          d="M110 146 H148 M134 130 L152 146 L134 162"
                          stroke="#FFFFFF"
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          fill="none"
                        />
                      )}
                      {wayDir === 'up' && (
                        <path
                          d="M130 166 V126 M114 142 L130 124 L146 142"
                          stroke="#FFFFFF"
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          fill="none"
                        />
                      )}

                      {wayTitleLines.map((line, idx) => (
                        <text
                          key={`wt-${idx}`}
                          x="130"
                          y={236 + idx * 24}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="16"
                          fontWeight="800"
                          fontFamily="Cairo, sans-serif"
                        >
                          {line}
                        </text>
                      ))}
                      <text x="130" y={252 + wayTitleLines.length * 24} textAnchor="middle" fill="#CBD5E1" fontSize="10" fontFamily="Cairo, sans-serif">
                        {wayDetail}
                      </text>
                      <rect x="0" y="368" width="260" height="22" fill="#10B981" />
                      <text x="130" y="383" textAnchor="middle" fill="#0F172A" fontSize="9.5" fontWeight="800" fontFamily="Cairo, sans-serif">
                        جامعة سبها · كلية تقنية المعلومات
                      </text>
                    </svg>
                  </div>
                </section>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Unified Email Signature */}
      {subView === 'email_sig' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3 text-xs">
            <h3 className="font-display text-base font-bold text-[#0F172A] pb-2 border-b border-[#E2E8F0]">
              بيانات التوقيع الموحد للبريد الإلكتروني
            </h3>
            <div>
              <label htmlFor="sig-name" className="block font-semibold text-[#0F172A] mb-1">
                الاسم الكامل
              </label>
              <input
                id="sig-name"
                type="text"
                value={sigName}
                onChange={(e) => setSigName(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5"
              />
            </div>
            <div>
              <label htmlFor="sig-role" className="block font-semibold text-[#0F172A] mb-1">
                الصفة والكلية
              </label>
              <input
                id="sig-role"
                type="text"
                value={sigRole}
                onChange={(e) => setSigRole(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="sig-email" className="block font-semibold text-[#0F172A] mb-1">
                  البريد الإلكتروني
                </label>
                <input
                  id="sig-email"
                  type="text"
                  dir="ltr"
                  value={sigEmail}
                  onChange={(e) => setSigEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="sig-dom" className="block font-semibold text-[#0F172A] mb-1">
                  الموقع
                </label>
                <input
                  id="sig-dom"
                  type="text"
                  dir="ltr"
                  value={sigDomain}
                  onChange={(e) => setSigDomain(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-mono-tabular"
                />
              </div>
            </div>
            <div>
              <label htmlFor="sig-loc" className="block font-semibold text-[#0F172A] mb-1">
                المقر والجامعة
              </label>
              <input
                id="sig-loc"
                type="text"
                value={sigLocation}
                onChange={(e) => setSigLocation(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => void handleCopySignature('html')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
              >
                {copiedSig === 'html' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSig === 'html' ? 'تم النسخ' : 'نسخ كود HTML'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopySignature('plain')}
                className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                {copiedSig === 'plain' ? 'تم النسخ' : 'نسخ نصي'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              معاينة التوقيع الرسمي (HTML / Plain)
            </h3>
            <div className="p-6 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col sm:flex-row items-center gap-6">
                <div className="sm:border-l sm:border-[#0284C7] sm:pl-6 flex flex-col items-center text-center shrink-0">
                  <ItsuLogo variant="vertical" appearance="color" />
                </div>
                <div className="space-y-1 text-center sm:text-right">
                  <div className="font-display text-base font-extrabold text-[#0F172A]">
                    {sigName}
                  </div>
                  <div className="text-xs font-semibold text-[#0369A1]">{sigRole}</div>
                  <div className="font-mono-tabular text-xs text-[#475569] pt-2" dir="ltr">
                    {sigEmail} · {sigDomain}
                  </div>
                  <div className="text-xs text-[#64748B]">{sigLocation}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
