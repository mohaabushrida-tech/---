/**
 * مساحة فريق الاتحاد · استوديو الإعلام والهوية البصرية
 * أبرز الصادرات: BrandReferenceTab
 */
import { Download, FileText, Image as ImageIcon, Printer, Stamp } from 'lucide-react';
import { useRef } from 'react';
import type { PrintFormatId } from '../../utils/media/printSystem';
import { ItsuLogo, ItsuMark, ItsuOfficialSeal } from '../../core/ui/ItsuBrand';

interface BrandReferenceTabProps {
  uid: string;
  canManageOfficialSeal?: boolean;
  onPrintElement: (
    el: HTMLElement | null,
    format: PrintFormatId,
    title: string,
    message: string
  ) => Promise<void>;
  onDownloadSvg: (id: string, filename: string) => void;
  onDownloadPng: (id: string, filename: string, size?: number) => Promise<void>;
}

const OFFICIAL_COLOR_SWATCHES = [
  { hex: '#0F172A', name: 'كحلي مؤسسي', role: 'أساسي 30% (17:1)' },
  { hex: '#0284C7', name: 'أزرق سماوي تقني', role: 'ثانوي تفاعلي 10%' },
  { hex: '#0369A1', name: 'سماوي نصي', role: 'روابط (5.9:1)' },
  { hex: '#10B981', name: 'أخضر زمردي', role: 'تمييز ~2% وشعار' },
  { hex: '#047857', name: 'أخضر غامق', role: 'نجاح (5.5:1)' },
  { hex: '#F8FAFC', name: 'أبيض ثلجي', role: 'خلفية 60%' },
  { hex: '#475569', name: 'رمادي أردوازي', role: 'نصوص فرعية' },
  { hex: '#E2E8F0', name: 'رمادي فاتح', role: 'حدود 1px' },
];

export function BrandReferenceTab({
  uid,
  canManageOfficialSeal = false,
  onPrintElement,
  onDownloadSvg,
  onDownloadPng,
}: BrandReferenceTabProps) {
  const brandGuideSheetRef = useRef<HTMLDivElement>(null);
  const sealProofSheetRef = useRef<HTMLDivElement>(null);
  const logoHorizProofRef = useRef<HTMLDivElement>(null);
  const logoVertProofRef = useRef<HTMLDivElement>(null);
  const logoIconProofRef = useRef<HTMLDivElement>(null);
  const logoMonoDarkProofRef = useRef<HTMLDivElement>(null);
  const logoMonoLightProofRef = useRef<HTMLDivElement>(null);

  return (
    <div className="space-y-6">
      {/* Batch Print / PDF Toolbar for Logos and Seal */}
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold text-[#0369A1] dark:text-[#38BDF8]">
            طباعة وحفظ الشعار والختم الرسمي (A4 / PDF)
          </div>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
            تُعالج الصفحات المعزولة الأبعاد والخطوط والانحناءات النصية للختم والشعارات بالكامل دون أي اقتطاع، مع خيار الحفظ بصيغة PDF.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              void onPrintElement(
                brandGuideSheetRef.current,
                'a4-portrait',
                'طباعة / حفظ PDF ورقة الشعارات الست',
                'سيتم تجهيز ورقة A4 تحتوي على النسخ الست للشعار والختم ولوحة الألوان بدون أي قص.'
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>طباعة / PDF دليل الشعارات (A4)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              void onPrintElement(
                sealProofSheetRef.current,
                'a4-portrait',
                'طباعة / PDF ورقة معايرة الختم الرسمي',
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
        <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="itsu-keep-light bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-6 flex items-center justify-center min-h-[140px]">
            <ItsuLogo variant="horizontal" appearance="color" svgId={`brand-svg-horiz-${uid}`} />
          </div>
          <div className="space-y-3">
            <div>
              <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">الشعار الأفقي</h3>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">للترويسات الرسمية والبنرات والعروض التقديمية</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onDownloadSvg(`brand-svg-horiz-${uid}`, 'ITSU-Mark-Color')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
              >
                <Download className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>SVG</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void onPrintElement(
                    logoHorizProofRef.current,
                    'a4-portrait',
                    'طباعة / PDF الشعار الأفقي',
                    'فتح لوحة الاعتماد للشعار الأفقي للطباعة أو الحفظ بصيغة PDF بدون اقتصاص.'
                  )
                }
                className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>طباعة / PDF</span>
              </button>
            </div>
          </div>
        </article>

        {/* Vertical */}
        <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="itsu-keep-light bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-5 flex items-center justify-center min-h-[140px]">
            <ItsuLogo variant="vertical" appearance="color" svgId={`brand-svg-vert-${uid}`} />
          </div>
          <div className="space-y-3">
            <div>
              <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">الشعار الرأسي</h3>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">للملصقات والشهادات وأغلفة التقارير الدورية</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onDownloadSvg(`brand-svg-vert-${uid}`, 'ITSU-Mark-Vertical')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
              >
                <Download className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>SVG</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void onPrintElement(
                    logoVertProofRef.current,
                    'a4-portrait',
                    'طباعة / PDF الشعار الرأسي',
                    'فتح لوحة الاعتماد للشعار الرأسي للطباعة أو الحفظ بصيغة PDF.'
                  )
                }
                className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>طباعة / PDF</span>
              </button>
            </div>
          </div>
        </article>

        {/* Standalone Icon */}
        <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="itsu-keep-light bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-6 flex items-center justify-center min-h-[140px]">
            <ItsuMark appearance="color" size={76} svgId={`brand-svg-icon-${uid}`} />
          </div>
          <div className="space-y-3">
            <div>
              <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">الأيقونة المنفردة</h3>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">لصور الحسابات الرقمية والعلامات المائية</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onDownloadSvg(`brand-svg-icon-${uid}`, 'ITSU-Icon-Standalone')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
              >
                <Download className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>SVG</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void onDownloadPng(`brand-svg-icon-${uid}`, 'ITSU-Icon-1024', 1024)
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
              >
                <ImageIcon className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void onPrintElement(
                    logoIconProofRef.current,
                    'a4-portrait',
                    'طباعة / PDF الأيقونة المنفردة',
                    'فتح لوحة الاعتماد للأيقونة السداسية بعدة مقاسات للطباعة أو الحفظ PDF.'
                  )
                }
                className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PDF</span>
              </button>
            </div>
          </div>
        </article>

        {/* Dark Monochrome */}
        <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="itsu-keep-light bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-6 flex items-center justify-center min-h-[140px]">
            <ItsuLogo variant="horizontal" appearance="mono-dark" svgId={`brand-svg-mono-dark-${uid}`} />
          </div>
          <div className="space-y-3">
            <div>
              <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">نسخة أحادية داكنة</h3>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">للأختام الرسمية والمستندات والطباعة بلون واحد</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onDownloadSvg(`brand-svg-mono-dark-${uid}`, 'ITSU-Mono-Dark')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
              >
                <Download className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>SVG</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void onPrintElement(
                    logoMonoDarkProofRef.current,
                    'a4-portrait',
                    'طباعة / PDF النسخة الأحادية الداكنة',
                    'فتح النسخة الأحادية الداكنة جاهزة للطباعة أو الحفظ PDF.'
                  )
                }
                className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>طباعة / PDF</span>
              </button>
            </div>
          </div>
        </article>

        {/* White Monochrome on Dark Navy */}
        <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="bg-[#0F172A] border border-[#1E293B] rounded-lg p-6 flex items-center justify-center min-h-[140px]">
            <ItsuLogo variant="horizontal" appearance="mono-light" svgId={`brand-svg-mono-light-${uid}`} />
          </div>
          <div className="space-y-3">
            <div>
              <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">نسخة أحادية بيضاء</h3>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">للخلفيات الداكنة والتطريز على الأزياء</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onDownloadSvg(`brand-svg-mono-light-${uid}`, 'ITSU-Mono-White')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
              >
                <Download className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>SVG</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void onPrintElement(
                    logoMonoLightProofRef.current,
                    'a4-portrait',
                    'طباعة / PDF النسخة الأحادية البيضاء',
                    'فتح لوحة النسخة الأحادية البيضاء على الخلفية الكحلية للطباعة أو PDF.'
                  )
                }
                className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>طباعة / PDF</span>
              </button>
            </div>
          </div>
        </article>

        {/* Official Seal (Strictly President / super_admin only) vs Hex Gradient Swatch for general studio */}
        {canManageOfficialSeal ? (
          <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="itsu-keep-light bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 flex items-center justify-center min-h-[140px]">
              <ItsuOfficialSeal size={114} svgId={`brand-svg-seal-${uid}`} />
            </div>
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">الختم الرسمي المعتمد</h3>
                  <span className="text-[10px] font-bold text-[#0369A1] dark:text-[#38BDF8] bg-[#F0F9FF] dark:bg-[#0C4A6E]/30 border border-[#BAE6FD] dark:border-[#0284C7]/40 rounded px-1.5 py-0.5">
                    حصر الرئيس
                  </span>
                </div>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">لإصدار الختم الحبري المعتمد فقط (محجوب عن الأعضاء)</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onDownloadSvg(`brand-svg-seal-${uid}`, 'ITSU-Official-Seal')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
                >
                  <Download className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                  <span>SVG</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void onDownloadPng(`brand-svg-seal-${uid}`, 'ITSU-Official-Seal-1024', 1024)
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
                  <span>PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void onPrintElement(
                      sealProofSheetRef.current,
                      'a4-portrait',
                      'طباعة / PDF ورقة الختم الرسمي',
                      'سيتم تجهيز ورقة الختم الرسمي بثلاثة مقاسات كاملة (38مم، 45مم، 55مم) لتسليمها لصانع الأختام الحبرية.'
                    )
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>PDF</span>
                </button>
              </div>
            </div>
          </article>
        ) : (
          <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="itsu-gradient-bg itsu-hex-grid rounded-lg p-5 flex flex-col items-center justify-center min-h-[140px] text-white relative overflow-hidden">
              <ItsuMark appearance="mono-light" size={56} />
              <div className="mt-2 text-[10px] font-mono-tabular tracking-widest text-[#BAE6FD]">
                HEX LATTICE · ITSU IDENTITY
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">البصمة السداسية والتدرج الرسمي</h3>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                الخلفية المعيارية للشهادات والبطاقات والمنشورات الإعلامية
              </p>
              <div className="text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-lg px-2.5 py-1.5">
                ملاحظة: الختم الرسمي الحبري محفوظ لرئاسة الاتحاد ولا يُتاح للنسخ.
              </div>
            </div>
          </article>
        )}
      </div>

      {/* Color Palette & Official Multi-Color Gradient Strip */}
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            لوحة الألوان المعتمدة والتدرج المدمج (كحلي + سماوي + زمردي + أبيض ثلجي)
          </h3>
          <span className="text-[11px] font-mono-tabular text-[#0369A1] dark:text-[#38BDF8] font-semibold">
            ITSU GRADIENT IDENTITY
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="itsu-gradient-bg text-white rounded-lg p-3.5 flex items-center justify-between">
            <div>
              <div className="font-display font-bold">التدرج التفاعلي للخلفيات الداكنة</div>
              <div className="text-[11px] text-[#CBD5E1]">دمج الكحلي المؤسسي مع السماوي التقني والزمردي</div>
            </div>
            <span className="font-mono-tabular text-[11px] text-[#38BDF8]">HERO BLEND</span>
          </div>
          <div className="itsu-gradient-soft itsu-keep-light border border-[#CBD5E1] rounded-lg p-3.5 flex items-center justify-between">
            <div>
              <div className="font-display font-bold text-[#0F172A]">التدرج الناعم للبطاقات الفاتحة</div>
              <div className="text-[11px] text-[#475569]">طبقة ثلجية ممزوجة بوهج السماوي والزمردي</div>
            </div>
            <span className="font-mono-tabular text-[11px] text-[#047857]">SOFT BLEND</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 text-xs">
          {OFFICIAL_COLOR_SWATCHES.map((sw) => (
            <div key={sw.hex} className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] overflow-hidden bg-white dark:bg-[#102238]">
              <div className="h-12 w-full border-b border-[#E2E8F0] dark:border-[#203959]" style={{ backgroundColor: sw.hex }} />
              <div className="p-2 space-y-0.5">
                <div className="font-mono-tabular font-bold text-[#0F172A] dark:text-[#F1F5F9]">{sw.hex}</div>
                <div className="font-semibold text-[#0F172A] dark:text-[#E2E8F0] truncate">{sw.name}</div>
                <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">{sw.role}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* HIDDEN PRINT SHEETS FOR LOGOS & OFFICIAL SEAL */}
      <div className="hidden" aria-hidden="true">
        {/* Full 6-Variant A4 Brand Sheet */}
        <div ref={brandGuideSheetRef} dir="rtl" className="itsu-fullpage-sheet itsu-keep-light bg-white p-6 space-y-5 text-[#0F172A]">
          <div>
            <div className="flex items-center justify-between border-b-2 border-[#0F172A] pb-4">
              <div>
                <div className="text-xs font-bold text-[#0369A1]">جامعة سبها · كلية تقنية المعلومات</div>
                <h2 className="font-display text-xl font-extrabold text-[#0F172A]">
                  {canManageOfficialSeal
                    ? 'ورقة الاعتماد المرجعي للشعار الرسمي والختم (ITSU 2026)'
                    : 'ورقة الاعتماد المرجعي للهوية البصرية والشعارات (ITSU 2026)'}
                </h2>
              </div>
              {canManageOfficialSeal ? (
                <ItsuOfficialSeal size={64} />
              ) : (
                <ItsuMark appearance="color" size={56} />
              )}
            </div>

            <div className="grid grid-cols-3 gap-4 mt-5">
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
              {canManageOfficialSeal ? (
                <div className="border border-[#CBD5E1] rounded-xl p-4 flex flex-col items-center justify-between gap-3">
                  <div className="min-h-[96px] flex items-center justify-center">
                    <ItsuOfficialSeal size={92} />
                  </div>
                  <div className="text-xs font-bold">6. الختم الرسمي المعتمد</div>
                </div>
              ) : (
                <div className="border border-[#CBD5E1] rounded-xl p-4 flex flex-col items-center justify-between gap-3">
                  <div className="w-full min-h-[96px] rounded-lg itsu-gradient-bg itsu-hex-grid flex items-center justify-center text-white text-[11px] font-mono-tabular font-bold">
                    HEX · GRADIENT
                  </div>
                  <div className="text-xs font-bold">6. التدرج والنسيج السداسي</div>
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-[#E2E8F0] pt-3 flex items-center justify-between text-[11px] text-[#475569]">
            <span>الألوان: #0F172A · #0284C7 · #10B981 · #F8FAFC</span>
            <span className="font-mono-tabular">ITSU · SEBHA UNIVERSITY · 2026</span>
          </div>
        </div>

        {/* Official Seal 3-Scale Calibration Sheet (President Only) */}
        {canManageOfficialSeal && (
          <div ref={sealProofSheetRef} dir="rtl" className="itsu-fullpage-sheet itsu-keep-light bg-white p-6 space-y-6 text-[#0F172A]">
            <div>
              <div className="flex items-center justify-between border-b-2 border-[#0F172A] pb-4">
                <div>
                  <div className="text-xs font-bold text-[#0369A1]">جامعة سبها · كلية تقنية المعلومات · ITSU</div>
                  <h2 className="font-display text-xl font-extrabold text-[#0F172A]">
                    ورقة معايرة وطباعة الختم الرسمي لاتحاد الطلبة (حجم فعلي)
                  </h2>
                </div>
                <ItsuMark appearance="mono-dark" size={44} />
              </div>

              <div className="grid grid-cols-3 gap-5 items-center text-center pt-6">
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
            </div>

            <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs text-[#475569] space-y-1">
              <div className="font-bold text-[#0F172A]">ملاحظة مطبعية وصناعة الأختام:</div>
              <p>
                يطبع الختم بلون حبر أزرق رسمي أو أسود داكن (#0F172A) بنسبة 100% دون تدرجات ظلية، مع ترك هامش أمان 2 مم حول الحلقة الخارجية للختم.
              </p>
            </div>
          </div>
        )}

        {/* Individual A4 Brand Proof Cards */}
        {[
          { ref: logoHorizProofRef, title: 'ورقة اعتماد الشعار الأفقي الرسمي (ITSU)', variant: 'horizontal' as const, appearance: 'color' as const, darkBg: false },
          { ref: logoVertProofRef, title: 'ورقة اعتماد الشعار الرأسي الرسمي (ITSU)', variant: 'vertical' as const, appearance: 'color' as const, darkBg: false },
          { ref: logoIconProofRef, title: 'ورقة اعتماد الأيقونة السداسية المنفردة (ITSU)', variant: 'icon' as const, appearance: 'color' as const, darkBg: false },
          { ref: logoMonoDarkProofRef, title: 'ورقة اعتماد النسخة الأحادية الداكنة (#0F172A)', variant: 'horizontal' as const, appearance: 'mono-dark' as const, darkBg: false },
          { ref: logoMonoLightProofRef, title: 'ورقة اعتماد النسخة الأحادية البيضاء (#FFFFFF)', variant: 'horizontal' as const, appearance: 'mono-light' as const, darkBg: true },
        ].map((item) => (
          <div key={item.title} ref={item.ref} dir="rtl" className="itsu-keep-light bg-white p-8 space-y-8 text-[#0F172A]">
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
  );
}
