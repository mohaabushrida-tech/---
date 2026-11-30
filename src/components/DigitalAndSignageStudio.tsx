import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Mail,
  MonitorPlay,
  Palette,
  Printer,
  Signpost,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  downloadSvgElementAsPng,
  downloadSvgElementAsSvg,
  triggerIsolatedPrint,
} from '../utils/printSystem';
import { useConfirm } from './ConfirmDialog';
import { ItsuLogo, ItsuMark, ItsuOfficialSeal, QrCodeSvg } from './ItsuBrand';

interface DigitalAndSignageStudioProps {
  presidentName?: string;
  onFeedback?: (msg: string) => void;
}

type StudioSubView = 'brand_ref' | 'cards_envelope' | 'social_slides' | 'signage' | 'email_sig';

function EmbeddedLogoMarkSvg({
  x = 0,
  y = 0,
  scale = 1,
  monoLight = false,
}: {
  x?: number;
  y?: number;
  scale?: number;
  monoLight?: boolean;
}) {
  const hexFill = monoLight ? '#0F172A' : '#FFFFFF';
  const hexStroke = monoLight ? '#FFFFFF' : '#0F172A';
  const nodeFill = monoLight ? '#FFFFFF' : '#0284C7';
  const chevronFill = monoLight ? '#FFFFFF' : '#10B981';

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
        stroke={monoLight ? '#FFFFFF' : '#0F172A'}
        strokeWidth="1.5"
        strokeDasharray="2.4 2.1"
        strokeLinecap="round"
        strokeOpacity="0.8"
      >
        <line x1="32" y1="15.5" x2="19.5" y2="24.5" />
        <line x1="32" y1="15.5" x2="44.5" y2="24.5" />
        <line x1="19.5" y1="24.5" x2="32" y2="46.5" />
        <line x1="44.5" y1="24.5" x2="32" y2="46.5" />
      </g>
      <circle cx="32" cy="15.5" r="2.75" fill={nodeFill} />
      <circle cx="19.5" cy="24.5" r="2.75" fill={nodeFill} />
      <circle cx="44.5" cy="24.5" r="2.75" fill={nodeFill} />
      <circle cx="32" cy="46.5" r="2.75" fill={nodeFill} />
      <path
        d="M12.2 40.5 L32 23.2 L51.8 40.5 L51.8 46.5 L32 29.8 L12.2 46.5 Z"
        fill={chevronFill}
      />
    </g>
  );
}

export function DigitalAndSignageStudio({
  presidentName = 'محمد أبوشريدة',
  onFeedback,
}: DigitalAndSignageStudioProps) {
  const confirm = useConfirm();
  const [subView, setSubView] = useState<StudioSubView>('brand_ref');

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
    'انطلاق ورش التحول الرقمي والأمن السيبراني بالتعاون مع اللجان المختصة.'
  );
  const [storyTitle, setStoryTitle] = useState('ورشة أمن الشبكات');
  const [storyMeta, setStoryMeta] = useState('اليوم · 11:00 ص · معمل 3');
  const [slideTitle, setSlideTitle] = useState('عنوان الورشة التدريبية');
  const [slideCommittee, setSlideCommittee] = useState('تقديم اللجنة العلمية والتقنية');

  const postSvgRef = useRef<SVGSVGElement>(null);
  const storySvgRef = useRef<SVGSVGElement>(null);
  const slideSvgRef = useRef<SVGSVGElement>(null);

  // Signage & Banners
  const [rollupTag, setRollupTag] = useState('فعاليات الموسم 2026');
  const [rollupTitle, setRollupTitle] = useState('ملتقى الابتكار والتحول الرقمي');
  const [rollupSub, setRollupSub] = useState('ورش عمل تخصصية · مسابقات برمجية · مشاريع تخرج طلابية');
  const [backdropTitle, setBackdropTitle] = useState('المؤتمر الطلابي السنوي لتقنية المعلومات');
  const [doorRoom, setDoorRoom] = useState('مقر اتحاد الطلبة');
  const [doorSub, setDoorSub] = useState('مكتب الرئيس واللجان التنفيذية');

  const rollupSvgRef = useRef<SVGSVGElement>(null);
  const backdropSvgRef = useRef<SVGSVGElement>(null);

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
      title: mode === 'cr80-card' ? 'طباعة بطاقة التعريف (CR80)' : 'طباعة البطاقة على ورقة A4',
      message:
        mode === 'cr80-card'
          ? 'سيتم إعداد الصفحة بمقاس البطاقة البلاستيكية الفعلي (85.6 × 54 مم) بدون هوامش زائدة.'
          : 'سيتم طباعة البطاقة بأبعادها الحقيقية (8.5 × 5.5 سم) على ورقة A4 مع حدود قص دقيقة.',
      confirmLabel: 'طباعة الآن',
    });
    if (!confirmed) return;
    triggerIsolatedPrint(idCardRef.current, mode);
  };

  const handlePrintEnvelope = async () => {
    const confirmed = await confirm({
      title: 'طباعة الظرف الرسمي (DL)',
      message: 'سيتم ضبط الطابعة على مقاس الظرف الرسمي DL (220 × 110 مم) دون أي تداخل مع الصفحة.',
      confirmLabel: 'طباعة الظرف',
    });
    if (!confirmed) return;
    triggerIsolatedPrint(dlEnvelopeRef.current, 'dl-envelope');
  };

  const handleDownloadBrandSvg = (id: string, filename: string) => {
    const el = document.getElementById(id) as SVGSVGElement | null;
    if (downloadSvgElementAsSvg(el, filename)) {
      notify(`تم تنزيل ملف الشعار المتجه (${filename}.svg) جاهزاً للطباعة والتطريز.`);
    }
  };

  const buildEmailSignatureHtml = () => {
    return `<table cellpadding="0" cellspacing="0" border="0" dir="rtl" style="font-family: 'IBM Plex Sans Arabic', Cairo, Arial, sans-serif; border-collapse: collapse; background: #ffffff; border: 1px solid #E2E8F0; border-radius: 10px;">
  <tr>
    <td style="padding: 16px 20px; border-left: 3px solid #0284C7; text-align: center; vertical-align: middle;">
      <div style="font-weight: 800; font-size: 16px; color: #0F172A;">اتحاد الطلبة</div>
      <div style="font-size: 11px; color: #475569; margin-top: 2px;">كلية تقنية المعلومات</div>
      <div style="font-family: monospace; font-size: 11px; font-weight: 700; color: #0369A1; letter-spacing: 2px; margin-top: 4px;">ITSU</div>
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

  const tabs: { id: StudioSubView; label: string; icon: typeof Palette }[] = [
    { id: 'brand_ref', label: 'الشعار المرجعي ونسخه الست', icon: Palette },
    { id: 'cards_envelope', label: 'بطاقة التعريف والظرف (CR80 / DL)', icon: Printer },
    { id: 'social_slides', label: 'منشورات التواصل والعروض (PNG/SVG)', icon: MonitorPlay },
    { id: 'signage', label: 'اللافتات الميدانية واللوحات', icon: Signpost },
    { id: 'email_sig', label: 'توقيع البريد الموحد', icon: Mail },
  ];

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-[#0369A1]">
            استوديو الهوية والمقاسات غير المطبوعة على A4 · جامعة سبها
          </div>
          <h2 className="font-display text-xl font-extrabold text-[#0F172A]">
            مرجع الشعار، البطاقات (CR80)، الأظرف (DL)، المخرجات الرقمية، واللافتات
          </h2>
          <p className="text-xs text-[#475569] max-w-3xl">
            كل قالب هنا يعمل بمقاسه الفعلي المستقل: البطاقات بمقاس 85.6×54 مم، الأظرف بمقاس DL (220×110 مم)، ومنشورات التواصل واللافتات بتصدير PNG/SVG مباشر بدون إقحامها في ورق A4.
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

      {/* 1. Reference Brand Marks (6 Variants matching reference image) */}
      {subView === 'brand_ref' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Horizontal */}
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-6 flex items-center justify-center min-h-[140px]">
                <ItsuLogo variant="horizontal" appearance="color" svgId="brand-svg-horiz" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">الشعار الأفقي</h3>
                  <p className="text-xs text-[#475569]">للترويسات الرسمية والبنرات والعروض</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadBrandSvg('brand-svg-horiz', 'ITSU-Mark-Color')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                  <span>SVG</span>
                </button>
              </div>
            </article>

            {/* Vertical */}
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-5 flex items-center justify-center min-h-[140px]">
                <ItsuLogo variant="vertical" appearance="color" svgId="brand-svg-vert" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">الشعار الرأسي</h3>
                  <p className="text-xs text-[#475569]">للملصقات والشهادات وأغلفة التقارير</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadBrandSvg('brand-svg-vert', 'ITSU-Mark-Vertical')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                  <span>SVG</span>
                </button>
              </div>
            </article>

            {/* Standalone Icon */}
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-6 flex items-center justify-center min-h-[140px]">
                <ItsuMark appearance="color" size={76} svgId="brand-svg-icon" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">الأيقونة المنفردة</h3>
                  <p className="text-xs text-[#475569]">لصور الحسابات والعلامات المائية</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadBrandSvg('brand-svg-icon', 'ITSU-Icon-Standalone')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                  <span>SVG</span>
                </button>
              </div>
            </article>

            {/* Dark Monochrome */}
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-6 flex items-center justify-center min-h-[140px]">
                <ItsuLogo variant="horizontal" appearance="mono-dark" svgId="brand-svg-mono-dark" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">نسخة أحادية داكنة</h3>
                  <p className="text-xs text-[#475569]">للأختام والطباعة بلون واحد</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadBrandSvg('brand-svg-mono-dark', 'ITSU-Mono-Dark')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                  <span>SVG</span>
                </button>
              </div>
            </article>

            {/* White Monochrome on Dark Navy */}
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-6 flex items-center justify-center min-h-[140px]">
                <ItsuLogo variant="horizontal" appearance="mono-light" svgId="brand-svg-mono-light" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">نسخة أحادية بيضاء</h3>
                  <p className="text-xs text-[#475569]">للخلفيات الداكنة والتطريز</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadBrandSvg('brand-svg-mono-light', 'ITSU-Mono-White')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                  <span>SVG</span>
                </button>
              </div>
            </article>

            {/* Official Seal */}
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 flex items-center justify-center min-h-[140px]">
                <ItsuOfficialSeal size={114} svgId="brand-svg-seal" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">الختم الرسمي</h3>
                  <p className="text-xs text-[#475569]">لاعتماد الورقة الرسمية والشهادات</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadBrandSvg('brand-svg-seal', 'ITSU-Official-Seal')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                  <span>SVG</span>
                </button>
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
                { hex: '#0F172A', name: 'أزرق داكن عميق', role: 'أساسي (17:1)', dark: true },
                { hex: '#0284C7', name: 'أزرق سماوي تقني', role: 'ثانوي عناصر', dark: true },
                { hex: '#0369A1', name: 'سماوي نصي', role: 'روابط (5.9:1)', dark: true },
                { hex: '#10B981', name: 'أخضر زمردي', role: 'تمييز وشعار', dark: true },
                { hex: '#047857', name: 'أخضر غامق', role: 'أزرار (5.5:1)', dark: true },
                { hex: '#F8FAFC', name: 'أبيض ثلجي', role: 'خلفية 60%', dark: false },
                { hex: '#475569', name: 'رمادي أردوازي', role: 'نصوص فرعية', dark: true },
                { hex: '#E2E8F0', name: 'رمادي فاتح', role: 'حدود 1px', dark: false },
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
        </div>
      )}

      {/* 2. ID Card (CR80 8.5x5.5) + DL Envelope (220x110mm) */}
      {subView === 'cards_envelope' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* ID Card Builder */}
          <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  بطاقة التعريف الرسمية للجان (8.5 × 5.5 سم)
                </h3>
                <p className="text-xs text-[#475569]">
                  تُطبع بمقاس CR80 الفعلي أو على ورقة A4 بدون أي تمديد.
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

            {/* Live Card Preview matching Page 5 of Guidelines */}
            <div className="flex justify-center py-2">
              <div
                ref={idCardRef}
                className="relative overflow-hidden rounded-xl border border-[#CBD5E1] bg-white w-full max-w-[360px] aspect-[85.6/54] flex"
              >
                {/* Right Dark Spine */}
                <div className="w-8 bg-[#0F172A] text-white flex items-center justify-center shrink-0">
                  <span
                    className="font-mono-tabular text-[10px] font-bold tracking-[0.22em] text-[#10B981] whitespace-nowrap"
                    style={{ writingMode: 'vertical-rl' }}
                  >
                    ITSU 2026
                  </span>
                </div>

                <div className="flex-1 p-4 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <ItsuLogo variant="horizontal" appearance="color" />
                    <span className="font-mono-tabular text-[11px] font-bold text-[#0369A1] bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 rounded">
                      {idBadgeCode}
                    </span>
                  </div>

                  <div className="flex items-end justify-between gap-3 pt-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-display text-base font-extrabold text-[#0F172A] truncate">
                        {idHolderName}
                      </div>
                      <div className="text-[11px] font-semibold text-[#0369A1] truncate">
                        {idHolderRole}
                      </div>
                      <div className="text-[10px] text-[#475569]">
                        بطاقة تعريف لجان الاتحاد · {idYear}
                      </div>
                    </div>
                    <QrCodeSvg value={`ITSU-STAFF:${idBadgeCode}:${idHolderName}`} size={54} />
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
                <Printer className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                <span>طباعة على ورقة A4</span>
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
                  مصحح باسم جامعة سبها، مع عزل تام أثناء الطباعة بمقاس DL الفعلي.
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

            {/* Live DL Envelope Preview */}
            <div
              ref={dlEnvelopeRef}
              className="relative rounded-xl border border-[#CBD5E1] bg-white p-6 aspect-[220/110] flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-4">
                <ItsuLogo variant="horizontal" appearance="color" />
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

            <button
              type="button"
              onClick={() => void handlePrintEnvelope()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة الظرف بمقاس DL (220 × 110 مم)</span>
            </button>
          </section>
        </div>
      )}

      {/* 3. Digital Outputs (Social Post, Story, 16:9 Slide) */}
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

            <svg
              ref={postSvgRef}
              viewBox="0 0 360 450"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white"
              role="img"
              aria-label="معاينة منشور الإعلان الرقمي"
            >
              <defs>
                <linearGradient id="postStripGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#0F172A" />
                  <stop offset="100%" stopColor="#0284C7" />
                </linearGradient>
              </defs>
              <rect width="360" height="450" fill="#FFFFFF" />
              {/* 8% Left Brand Strip */}
              <rect x="0" y="0" width="28" height="450" fill="url(#postStripGrad)" />
              <EmbeddedLogoMarkSvg x={175} y={40} scale={1.1} />
              <text x="165" y="64" textAnchor="end" fill="#0F172A" fontSize="16" fontWeight="800" fontFamily="Cairo, sans-serif">
                اتحاد الطلبة
              </text>
              <text x="165" y="81" textAnchor="end" fill="#475569" fontSize="10" fontFamily="Cairo, sans-serif">
                كلية تقنية المعلومات · جامعة سبها
              </text>
              <text x="165" y="96" textAnchor="end" fill="#0369A1" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                ITSU
              </text>

              <rect x="172" y="148" width="144" height="28" rx="6" fill="#047857" />
              <text x="244" y="166" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="Cairo, sans-serif">
                {postBadgeDate}
              </text>

              <foreignObject x="48" y="196" width="272" height="190">
                <div
                  style={{
                    direction: 'rtl',
                    textAlign: 'right',
                    fontFamily: 'Cairo, IBM Plex Sans Arabic, sans-serif',
                  }}
                >
                  <div style={{ fontSize: '21px', fontWeight: 800, color: '#0F172A', lineHeight: 1.35 }}>
                    {postTitle}
                  </div>
                  <div style={{ fontSize: '12px', color: '#475569', marginTop: '12px', lineHeight: 1.65 }}>
                    {postDesc}
                  </div>
                </div>
              </foreignObject>

              <line x1="48" y1="408" x2="324" y2="408" stroke="#E2E8F0" strokeWidth="1.5" />
              <text x="324" y="428" textAnchor="end" fill="#475569" fontSize="10" fontFamily="JetBrains Mono, monospace">
                itsu.it.edu.ly · SEBHA UNIV.
              </text>
            </svg>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  void downloadSvgElementAsPng(postSvgRef.current, 'ITSU-Post-1080x1350', 1080, 1350)
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تصدير PNG</span>
              </button>
              <button
                type="button"
                onClick={() => downloadSvgElementAsSvg(postSvgRef.current, 'ITSU-Post-1080x1350')}
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                SVG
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

            <div className="flex justify-center">
              <svg
                ref={storySvgRef}
                viewBox="0 0 270 480"
                className="w-56 rounded-xl border border-[#1E293B]"
                role="img"
                aria-label="معاينة القصة الرقمية"
              >
                <defs>
                  <linearGradient id="storyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#0F172A" />
                    <stop offset="100%" stopColor="#0B2239" />
                  </linearGradient>
                </defs>
                <rect width="270" height="480" fill="url(#storyGrad)" />
                <text x="24" y="34" fill="#10B981" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  LIVE · ITSU
                </text>
                <EmbeddedLogoMarkSvg monoLight x={200} y={18} scale={0.75} />
                <text x="135" y="210" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="800" fontFamily="Cairo, sans-serif">
                  {storyTitle}
                </text>
                <text x="135" y="240" textAnchor="middle" fill="#CBD5E1" fontSize="11" fontFamily="Cairo, sans-serif">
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
                <span>تصدير PNG</span>
              </button>
              <button
                type="button"
                onClick={() => downloadSvgElementAsSvg(storySvgRef.current, 'ITSU-Story-1080x1920')}
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                SVG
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

            <svg
              ref={slideSvgRef}
              viewBox="0 0 480 270"
              className="w-full rounded-lg border border-[#E2E8F0]"
              role="img"
              aria-label="معاينة غلاف العرض التقديمي"
            >
              <defs>
                <linearGradient id="slideGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0F172A" />
                  <stop offset="100%" stopColor="#0284C7" />
                </linearGradient>
              </defs>
              <rect width="480" height="270" fill="url(#slideGrad)" />
              <EmbeddedLogoMarkSvg monoLight x={208} y={36} scale={1.0} />
              <text x="240" y="122" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="700" fontFamily="Cairo, sans-serif">
                اتحاد الطلبة · كلية تقنية المعلومات (جامعة سبها)
              </text>
              <text x="240" y="168" textAnchor="middle" fill="#FFFFFF" fontSize="24" fontWeight="800" fontFamily="Cairo, sans-serif">
                {slideTitle}
              </text>
              <text x="240" y="198" textAnchor="middle" fill="#10B981" fontSize="13" fontWeight="700" fontFamily="Cairo, sans-serif">
                {slideCommittee}
              </text>
              <text x="240" y="246" textAnchor="middle" fill="#CBD5E1" fontSize="10" fontFamily="JetBrains Mono, monospace">
                ITSU · SEBHA UNIVERSITY · 2026 / 2027
              </text>
            </svg>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  void downloadSvgElementAsPng(slideSvgRef.current, 'ITSU-Slide-16x9', 1920, 1080)
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تصدير PNG</span>
              </button>
              <button
                type="button"
                onClick={() => downloadSvgElementAsSvg(slideSvgRef.current, 'ITSU-Slide-16x9')}
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                SVG
              </button>
            </div>
          </article>
        </div>
      )}

      {/* 4. Signage & Banners (Roll-up, Backdrop, Door Plates) */}
      {subView === 'signage' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Stage Backdrop 300x220cm + Door Plates */}
            <div className="lg:col-span-7 space-y-6">
              <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0F172A]">
                      خلفية المنصة والمسرح (Stage Backdrop)
                    </h3>
                    <p className="text-xs text-[#475569]">
                      300 × 220 سم · آخر 70 سم في الأسفل منطقة أمان خالية من النصوص خلف المتحدثين.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadSvgElementAsSvg(backdropSvgRef.current, 'ITSU-Backdrop-300x220cm')
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                    <span>تصدير SVG للمطبعة</span>
                  </button>
                </div>

                <input
                  type="text"
                  value={backdropTitle}
                  aria-label="عنوان خلفية المسرح"
                  onChange={(e) => setBackdropTitle(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs font-semibold"
                />

                <svg
                  ref={backdropSvgRef}
                  viewBox="0 0 600 440"
                  className="w-full rounded-xl border border-[#CBD5E1]"
                  role="img"
                  aria-label="معاينة خلفية المسرح"
                >
                  <defs>
                    <linearGradient id="stageGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#0F172A" />
                      <stop offset="100%" stopColor="#0284C7" />
                    </linearGradient>
                  </defs>
                  <rect width="600" height="440" fill="url(#stageGrad)" />
                  <EmbeddedLogoMarkSvg monoLight x={510} y={28} scale={0.9} />
                  <text x="498" y="52" textAnchor="end" fill="#FFFFFF" fontSize="16" fontWeight="800" fontFamily="Cairo, sans-serif">
                    اتحاد الطلبة
                  </text>
                  <text x="498" y="70" textAnchor="end" fill="#CBD5E1" fontSize="11" fontFamily="Cairo, sans-serif">
                    كلية تقنية المعلومات · جامعة سبها
                  </text>
                  <text x="36" y="52" fill="#E2E8F0" fontSize="12" fontFamily="JetBrains Mono, monospace">
                    ITSU · 2026 / 2027
                  </text>
                  <text x="300" y="195" textAnchor="middle" fill="#FFFFFF" fontSize="24" fontWeight="800" fontFamily="Cairo, sans-serif">
                    {backdropTitle}
                  </text>
                  <text x="300" y="226" textAnchor="middle" fill="#10B981" fontSize="13" fontWeight="700" fontFamily="Cairo, sans-serif">
                    اتحاد الطلبة — كلية تقنية المعلومات · جامعة سبها
                  </text>
                  {/* 70cm Podium Safety Zone */}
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
              </section>

              {/* Door Plates 30x12cm */}
              <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    اللوحات البابية والإرشادية (أكريليك 30 × 12 سم)
                  </h3>
                  <span className="font-mono-tabular text-xs text-[#475569]">Wayfinding</span>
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
                <div className="bg-[#0F172A] text-white rounded-xl p-4 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="font-display text-base font-bold">{doorRoom}</div>
                    <div className="text-xs text-slate-300">{doorSub}</div>
                  </div>
                  <ItsuMark appearance="mono-light" size={38} />
                </div>
              </section>
            </div>

            {/* Roll-up 85x200cm */}
            <section className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    لافتة الوقوف (Roll-up)
                  </h3>
                  <p className="text-xs text-[#475569]">85 × 200 سم · أمان سفلي 15 سم</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadSvgElementAsSvg(rollupSvgRef.current, 'ITSU-Rollup-85x200cm')
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                  <span>SVG</span>
                </button>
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

              <div className="flex justify-center">
                <svg
                  ref={rollupSvgRef}
                  viewBox="0 0 255 560"
                  className="w-60 rounded-xl border border-[#CBD5E1]"
                  role="img"
                  aria-label="معاينة لافتة الوقوف Roll-up"
                >
                  <defs>
                    <linearGradient id="rollupTop" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#0F172A" />
                      <stop offset="100%" stopColor="#0284C7" />
                    </linearGradient>
                  </defs>
                  <rect width="255" height="560" fill="#FFFFFF" />
                  <rect width="255" height="200" fill="url(#rollupTop)" />
                  <EmbeddedLogoMarkSvg monoLight x={96} y={24} scale={1.0} />
                  <text x="127.5" y="114" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="800" fontFamily="Cairo, sans-serif">
                    اتحاد الطلبة
                  </text>
                  <text x="127.5" y="134" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontFamily="Cairo, sans-serif">
                    كلية تقنية المعلومات · جامعة سبها
                  </text>
                  <text x="127.5" y="152" textAnchor="middle" fill="#10B981" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    ITSU
                  </text>

                  <rect x="64" y="232" width="127" height="24" rx="5" fill="#047857" />
                  <text x="127.5" y="248" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700" fontFamily="Cairo, sans-serif">
                    {rollupTag}
                  </text>
                  <foreignObject x="20" y="274" width="215" height="120">
                    <div
                      style={{
                        direction: 'rtl',
                        textAlign: 'center',
                        fontFamily: 'Cairo, IBM Plex Sans Arabic, sans-serif',
                      }}
                    >
                      <div style={{ fontSize: '19px', fontWeight: 800, color: '#0F172A', lineHeight: 1.3 }}>
                        {rollupTitle}
                      </div>
                      <div style={{ fontSize: '10px', color: '#475569', marginTop: '10px', lineHeight: 1.5 }}>
                        {rollupSub}
                      </div>
                    </div>
                  </foreignObject>

                  {/* Bottom Dark Footer */}
                  <rect x="0" y="425" width="255" height="92" fill="#0F172A" />
                  <text x="195" y="468" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="Cairo, sans-serif">
                    سجّل حضورك
                  </text>
                  <text x="195" y="485" textAnchor="middle" fill="#38BDF8" fontSize="9" fontFamily="JetBrains Mono, monospace">
                    itsu.it.edu.ly
                  </text>
                  <rect x="24" y="444" width="54" height="54" rx="6" fill="#FFFFFF" />
                  <rect x="33" y="453" width="12" height="12" fill="#0F172A" />
                  <rect x="57" y="453" width="12" height="12" fill="#0F172A" />
                  <rect x="33" y="477" width="12" height="12" fill="#0F172A" />
                  <rect x="50" y="470" width="16" height="16" fill="#0284C7" />

                  {/* 15cm Bottom Safety Zone */}
                  <rect x="0" y="517" width="255" height="43" fill="#E2E8F0" />
                  <text x="127.5" y="542" textAnchor="middle" fill="#475569" fontSize="9" fontFamily="Cairo, sans-serif">
                    منطقة أمان سفلية 15 سم داخل البكرة
                  </text>
                </svg>
              </div>
            </section>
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
