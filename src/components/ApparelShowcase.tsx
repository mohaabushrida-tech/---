import { Camera, Eye, Printer, RotateCw, Tag } from 'lucide-react';
import { useRef, useState } from 'react';
import fieldPressGearStudioImg from '../assets/images/apparel_field_press_gear_studio.webp';
import formalBlazerStudioImg from '../assets/images/apparel_formal_blazer_studio.webp';
import poloHoodieKitStudioImg from '../assets/images/apparel_polo_hoodie_kit_studio.webp';
import { PRINT_FORMAT_SPECS, triggerIsolatedPrint } from '../utils/printSystem';
import {
  DEFAULT_GARMENT_SIZE_MATRIX,
  type GarmentMeasurementField,
  type GarmentSizeRow,
  updateGarmentSizeRow,
} from '../utils/studioSpecs';
import { useConfirm } from './ConfirmDialog';
import { TemplatePrintToolbar, type PaperPresetState } from './TemplatePrintToolbar';
import {
  RealisticEmbroideredCapSvg,
  RealisticExecutiveLeatherFolioSvg,
  RealisticExecutiveOxfordShirtSvg,
  RealisticFieldCrewAndKitSvg,
  RealisticFieldWindbreakerSvg,
  RealisticFlaskAndStickersSvg,
  RealisticFormalBlazerSvg,
  RealisticLanyardSvg,
  RealisticMediaCrewVestSvg,
  RealisticOrganizerVestSvg,
  RealisticPinAndKeychainSvg,
  RealisticPoloSvg,
  RealisticSashAndShirtSvg,
  RealisticTechBackpackSvg,
  RealisticTechHoodieSvg,
  RealisticTechLabCoatSvg,
  StudioPhotoFrame,
  type CapColor,
  type LanyardRole,
  type OxfordColor,
} from './studio/ApparelGarmentSvgs';
import { ApparelSizeAndSpecsSection } from './studio/ApparelSizeAndSpecsSection';

type ApparelScenario =
  | 'all'
  | 'formal'
  | 'campaigns'
  | 'hackathon'
  | 'volunteering'
  | 'media'
  | 'accessories';

type ApparelDisplayMode = 'studio' | 'technical';

interface ApparelShowcaseProps {
  readOnlyCatalog?: boolean;
}

export function ApparelShowcase({ readOnlyCatalog = false }: ApparelShowcaseProps) {
  const confirm = useConfirm();
  const catalogRef = useRef<HTMLDivElement>(null);

  const [displayMode, setDisplayMode] = useState<ApparelDisplayMode>('studio');
  const [scenario, setScenario] = useState<ApparelScenario>('all');
  const [poloView, setPoloView] = useState<'front' | 'back'>('front');
  const [vestView, setVestView] = useState<'front' | 'back'>('front');
  const [blazerView, setBlazerView] = useState<'front' | 'back'>('front');
  const [hoodieView, setHoodieView] = useState<'front' | 'back'>('front');
  const [hoodieColor, setHoodieColor] = useState<'white' | 'navy'>('white');
  const [capColor, setCapColor] = useState<CapColor>('navy');
  const [oxfordColor, setOxfordColor] = useState<OxfordColor>('ice');
  const [lanyardRole, setLanyardRole] = useState<LanyardRole>('member');
  const [sizeMatrix, setSizeMatrix] = useState<GarmentSizeRow[]>(() =>
    DEFAULT_GARMENT_SIZE_MATRIX.map((r) => ({ ...r }))
  );
  const [apparelPaper, setApparelPaper] = useState<PaperPresetState>({
    format: 'a4-portrait',
    custom: {
      widthMm: PRINT_FORMAT_SPECS['a4-portrait'].widthMm,
      heightMm: PRINT_FORMAT_SPECS['a4-portrait'].heightMm,
      marginMm: PRINT_FORMAT_SPECS['a4-portrait'].defaultMarginMm,
      scalePercent: 100,
    },
  });

  const scenarios: { id: ApparelScenario; label: string }[] = [
    { id: 'all', label: 'الكل (16 قطعة)' },
    { id: 'formal', label: 'اللقاءات الرسمية' },
    { id: 'campaigns', label: 'التنظيم والقبعات' },
    { id: 'hackathon', label: 'الهاكاثون والمختبرات' },
    { id: 'volunteering', label: 'التطوع والإرشاد' },
    { id: 'media', label: 'فريق الإعلام' },
    { id: 'accessories', label: 'الإكسسوارات والمقتنيات' },
  ];

  const studioLookbooks: {
    id: string;
    targetScenario: ApparelScenario;
    title: string;
    subtitle: string;
    meta: string;
    src: string;
    alt: string;
  }[] = [
    {
      id: 'formal-lookbook',
      targetScenario: 'formal',
      title: 'مجموعة التمثيل الرسمي والتنفيذي',
      subtitle: 'السترة الكحلية المفصلة مع القميص الأكسفورد والدبوس السداسي ووشاح البروتوكول.',
      meta: 'صوف تويل 295 GSM · تطريز 2 سم · حواف AMF',
      src: formalBlazerStudioImg,
      alt: 'تصوير استوديو واقعي للسترة الرسمية الكحلية وربطة العنق والدبوس السداسي لاتحاد الطلبة',
    },
    {
      id: 'teamwear-lookbook',
      targetScenario: 'campaigns',
      title: 'أطقم اللجان التنظيمية والهاكاثون',
      subtitle: 'بولو قطن بيكيه مسامي وهودي فليس ثقيل مع القبعة المطرزة وشريط التعليق.',
      meta: 'بيكيه 220 GSM · فليس 380 GSM · طباعة سيلك سكرين',
      src: poloHoodieKitStudioImg,
      alt: 'تصوير استوديو مسطح لهودي الهاكاثون الأبيض وقميص البولو الكحلي والقبعة وشريط التعليق',
    },
    {
      id: 'field-lookbook',
      targetScenario: 'volunteering',
      title: 'العدة الميدانية وفريق الإعلام والعتاد',
      subtitle: 'صديري تنظيم متعدد الجيوب بشريط عاكس، سترة واقية للرياح، وحقيبة الظهر التقنية.',
      meta: 'ريبستوب 185 GSM · تاسلان مقاوم للرذاذ · حقيبة 15.6 بوصة',
      src: fieldPressGearStudioImg,
      alt: 'تصوير استوديو للصديري التنظيمي والسترة السماوية الواقية وحقيبة الظهر التقنية',
    },
  ];

  const showSection = (target: ApparelScenario) => scenario === 'all' || scenario === target;

  const updateSizeCell = (
    idx: number,
    field: GarmentMeasurementField,
    rawVal: string
  ) => {
    setSizeMatrix((prev) => updateGarmentSizeRow(prev, idx, field, rawVal));
  };

  const handleResetSizes = () => {
    setSizeMatrix(DEFAULT_GARMENT_SIZE_MATRIX.map((r) => ({ ...r })));
  };

  const handlePrintCatalog = async () => {
    const specLabel = PRINT_FORMAT_SPECS[apparelPaper.format].shortName;
    const confirmed = await confirm({
      title: `طباعة / حفظ كتالوج الأزياء وجدول المقاسات (${specLabel})`,
      message: `سيتم فتح نافذة الطباعة المعزولة بمقاس ${apparelPaper.custom.widthMm ?? 210} × ${apparelPaper.custom.heightMm ?? 297} مم شاملة الأزياء الـ 16 وجدول المقاسات بالسنتيمتر.`,
      confirmLabel: 'طباعة / حفظ PDF',
    });
    if (!confirmed) return;
    triggerIsolatedPrint(catalogRef.current, apparelPaper.format, apparelPaper.custom);
  };

  return (
    <div className="space-y-8">
      {/* Header + Display Mode + Filter Controls */}
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
              دليل الأزياء المعتمدة · 16 قطعة معيارية · خامات ومقاسات فعلية
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
              منظومة الأزياء الرسمية والميدانية والإكسسوارات
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] max-w-3xl leading-relaxed">
              تصوير استوديو واقعي للأقمشة والتفاصيل الملبسية مقترناً بمخطط الخياطة والأبعاد (أمام وخلف) بأنسجة التويل والبيكيه والريبستوب، مع التزام تام بالشعار السداسي المعتمد.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 w-full lg:w-auto">
            <div className="flex flex-wrap sm:inline-flex items-center p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] w-full sm:w-auto gap-1 sm:gap-0">
              <button
                type="button"
                onClick={() => setDisplayMode('studio')}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  displayMode === 'studio'
                    ? 'bg-white dark:bg-[#0E1C2F] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm'
                    : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                <Camera className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>عرض الاستوديو الواقعي</span>
              </button>
              <button
                type="button"
                onClick={() => setDisplayMode('technical')}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  displayMode === 'technical'
                    ? 'bg-white dark:bg-[#0E1C2F] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm'
                    : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                <Eye className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
                <span>المخطط الفني والخياطة</span>
              </button>
            </div>

            {!readOnlyCatalog && (
              <button
                type="button"
                onClick={() => void handlePrintCatalog()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1] whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>طباعة الكتالوج والمقاسات</span>
              </button>
            )}
          </div>
        </div>

        {!readOnlyCatalog && (
          <TemplatePrintToolbar
            value={apparelPaper}
            defaultFormat="a4-portrait"
            onChange={setApparelPaper}
            onPrint={() => void handlePrintCatalog()}
            printButtonLabel="طباعة PDF"
            compact
          />
        )}

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
          {scenarios.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setScenario(item.id)}
              className={`px-3.5 py-1.5 rounded-lg border text-[13px] font-semibold whitespace-nowrap transition-colors ${
                scenario === item.id
                  ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                  : 'bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#203959] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Studio Photography Lookbook Showcase */}
      {displayMode === 'studio' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                جولة الاستوديو الواقعية للأطقم والخامات المعتمدة
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                اضغط على أي مجموعة لاستعراض قطعها ومقاساتها التفصيلية أدناه.
              </p>
            </div>
            <div className="text-xs text-[#475569] dark:text-[#94A3B8]">
              تصوير معياري · إضاءة استوديو طبيعية · خامات فعلية
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {studioLookbooks.map((book) => (
              <article
                key={book.id}
                className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 space-y-3.5 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="space-y-3">
                  <StudioPhotoFrame
                    src={book.src}
                    alt={book.alt}
                    metaLine={book.meta}
                    fallbackTitle={book.title}
                  />
                  <div className="space-y-1">
                    <h4 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {book.title}
                    </h4>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">{book.subtitle}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setScenario(book.targetScenario)}
                  className="w-full py-2 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] hover:text-[#0369A1] dark:hover:text-[#38BDF8] transition-colors"
                >
                  تصفية وعرض قطع هذه المجموعة
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      <div ref={catalogRef} className="space-y-8">
        {/* Scenario 1: Formal Institutional Meetings */}
        {showSection('formal') && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  1. زي اللقاءات الرسمية والتمثيل المؤسسي (3 قطع)
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                  لقاءات عمادة الكلية وإدارة جامعة سبها، المؤتمرات الرسمية، توقيع الاتفاقيات، والاجتماعات التنفيذية.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">تمثيل رسمي</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    السترة الرسمية الكحلية + ربطة العنق والدبوس
                  </h4>
                  <button
                    type="button"
                    onClick={() => setBlazerView((v) => (v === 'front' ? 'back' : 'front'))}
                    className="print:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] whitespace-nowrap shrink-0"
                  >
                    <RotateCw className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                    <span>{blazerView === 'front' ? 'عرض الظهر' : 'عرض الأمام'}</span>
                  </button>
                </div>

                <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-3">
                  <RealisticFormalBlazerSvg view={blazerView} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#475569] dark:text-[#CBD5E1]">
                  <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
                    <strong className="text-[#0F172A] dark:text-[#F1F5F9] block mb-0.5">نسيج صوف تويل (295 GSM)</strong>
                    كحلي داكن `#0F172A` بخياطة ياقة AMF دقيقة وفتحتين خلفيتين.
                  </div>
                  <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
                    <strong className="text-[#0F172A] dark:text-[#F1F5F9] block mb-0.5">دبوس الشعار (Lapel Pin)</strong>
                    مينا مصقول بعرض 2 سم على الصدر مع منديل جيب حرير زمردي.
                  </div>
                </div>
              </article>

              <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    القميص الرسمي المطرز + وشاح التمثيل
                  </h4>
                  <span className="text-xs font-mono-tabular text-[#047857] dark:text-[#34D399] font-semibold whitespace-nowrap">
                    أبيض ثلجي · #F8FAFC
                  </span>
                </div>

                <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-3">
                  <RealisticSashAndShirtSvg />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#475569] dark:text-[#CBD5E1]">
                  <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
                    <strong className="text-[#0F172A] dark:text-[#F1F5F9] block mb-0.5">تطريز الكم والجيب</strong>
                    تطريز أحادي داكن لكلمة ITSU على طرف الكم الفرنسي الأيمن.
                  </div>
                  <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
                    <strong className="text-[#0F172A] dark:text-[#F1F5F9] block mb-0.5">وشاح التمثيل ساتان</strong>
                    كحلي بخط زمردي وسماوي مع الشعار السداسي الأحادي الأبيض.
                  </div>
                </div>
              </article>

              <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    القميص التنفيذي بأكمام مطوية
                  </h4>
                  <button
                    type="button"
                    onClick={() => setOxfordColor((c) => (c === 'ice' ? 'sky' : 'ice'))}
                    className="print:hidden px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] whitespace-nowrap shrink-0"
                  >
                    {oxfordColor === 'ice' ? 'تبديل لسماوي' : 'تبديل لأبيض'}
                  </button>
                </div>

                <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-3">
                  <RealisticExecutiveOxfordShirtSvg color={oxfordColor} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#475569] dark:text-[#CBD5E1]">
                  <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
                    <strong className="text-[#0F172A] dark:text-[#F1F5F9] block mb-0.5">قطن أكسفورد (155 GSM)</strong>
                    مناسب للاجتماعات الصيفية وورش العمل الرسمية برباط كم زمردي.
                  </div>
                  <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
                    <strong className="text-[#0F172A] dark:text-[#F1F5F9] block mb-0.5">تطريز الجيب السداسي</strong>
                    شعار 5.5 سم أعلى الجيب الأيسر مع وسم ITSU · EXEC.
                  </div>
                </div>
              </article>
            </div>
          </section>
        )}

        {/* Scenario 2: Campaigns & Events Management + Standalone Cap */}
        {showSection('campaigns') && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  2. زي تنظيم الحملات والقبعة وأشرطة التعليق
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                  حملات استقبال الطلبة الجدد، معارض التخصصات، مكاتب التسجيل، وإدارة القاعات والضيوف.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">تنظيم ميداني</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    القميص الرسمي (Polo)
                  </h4>
                  <button
                    type="button"
                    onClick={() => setPoloView((v) => (v === 'front' ? 'back' : 'front'))}
                    className="print:hidden inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] whitespace-nowrap"
                  >
                    <RotateCw className="w-3 h-3 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                    <span>{poloView === 'front' ? 'الظهر' : 'الأمام'}</span>
                  </button>
                </div>
                <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-2.5">
                  <RealisticPoloSvg view={poloView} />
                </div>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                  قطن بيكيه مسامي 220 GSM كحلي داكن + ياقة زمردية، تطريز أمامي 7 سم وطباعة خلفية للجنة المنظمة.
                </p>
              </article>

              <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    صديري التنظيم الميداني
                  </h4>
                  <button
                    type="button"
                    onClick={() => setVestView((v) => (v === 'front' ? 'back' : 'front'))}
                    className="print:hidden inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] whitespace-nowrap"
                  >
                    <RotateCw className="w-3 h-3 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                    <span>{vestView === 'front' ? 'الظهر' : 'الأمام'}</span>
                  </button>
                </div>
                <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-2.5">
                  <RealisticOrganizerVestSvg view={vestView} />
                </div>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                  نايلون ريبستوب 185 GSM بسحّاب أمامي وجيوب عملية وشريط عاكس سماوي/زمردي لتمييز فريق التنظيم.
                </p>
              </article>

              <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    القبعة المطرزة المستقلة
                  </h4>
                  <span className="text-[11px] font-semibold text-[#047857] dark:text-[#34D399]">3 ألوان</span>
                </div>
                <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-2.5">
                  <RealisticEmbroideredCapSvg color={capColor} />
                </div>
                <div className="flex items-center gap-1.5 print:hidden">
                  {(
                    [
                      { id: 'navy', label: 'كحلي' },
                      { id: 'white', label: 'أبيض' },
                      { id: 'sky', label: 'سماوي' },
                    ] as { id: CapColor; label: string }[]
                  ).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCapColor(c.id)}
                      className={`flex-1 py-1 rounded-lg border text-[11px] font-semibold ${
                        capColor === c.id
                          ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                          : 'bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#203959]'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                  قماش تويل متين بفتحات تهوية وتطريز 3D بارز للشعار السداسي ووسم ITSU جانبي.
                </p>
              </article>

              <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    شريط التعليق والحامل
                  </h4>
                  <span className="font-mono-tabular text-[11px] text-[#475569] dark:text-[#94A3B8]">20 mm</span>
                </div>
                <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-2.5">
                  <RealisticLanyardSvg role={lanyardRole} />
                </div>
                <div className="flex items-center gap-1.5 print:hidden">
                  {(
                    [
                      { id: 'member', label: 'الأعضاء' },
                      { id: 'guest', label: 'الضيوف' },
                      { id: 'participant', label: 'المشاركون' },
                    ] as { id: LanyardRole; label: string }[]
                  ).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setLanyardRole(r.id)}
                      className={`flex-1 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                        lanyardRole === r.id
                          ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                          : 'bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#203959]'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                  طباعة Sublimation على الوجهين بمشبك معدني دوّار وبطاقة PVC صلبة 54 × 85.6 مم.
                </p>
              </article>
            </div>
          </section>
        )}

        {/* Scenario 3: Hackathon, Labs & Welcome Kit */}
        {showSection('hackathon') && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  3. زي الهاكاثون والمختبرات التقنية وحزمة الترحيب
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                  الهاكاثونات والمسابقات البرمجية، معامل الروبوتات والعتاد، المعسكرات التدريبية، والفرق الطلابية.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#047857] dark:text-[#34D399]">المعسكرات والمعامل</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    هودي الهاكاثون التقني
                  </h4>
                  <div className="flex items-center gap-1 print:hidden">
                    <button
                      type="button"
                      onClick={() => setHoodieColor((c) => (c === 'white' ? 'navy' : 'white'))}
                      className="px-2 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap"
                    >
                      {hoodieColor === 'white' ? 'كحلي' : 'أبيض'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setHoodieView((v) => (v === 'front' ? 'back' : 'front'))}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap"
                    >
                      <RotateCw className="w-3 h-3 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                      <span>{hoodieView === 'front' ? 'الظهر' : 'الأمام'}</span>
                    </button>
                  </div>
                </div>

                <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-2.5">
                  <RealisticTechHoodieSvg view={hoodieView} colorVariant={hoodieColor} />
                </div>

                <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                  فليس ثقيل 380 GSM أبيض ثلجي أو كحلي داكن · طبعة صدر بالشعار الرأسي 12 سم + شريط كم سماوي.
                </p>
              </article>

              <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    معطف المختبرات التقنية
                  </h4>
                  <span className="text-[11px] font-mono-tabular text-[#0369A1] dark:text-[#38BDF8] font-semibold">
                    Lab Coat
                  </span>
                </div>

                <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-2.5">
                  <RealisticTechLabCoatSvg />
                </div>

                <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                  معطف أبيض عملي لورش العتاد والروبوتات والشبكات مزود بجيب علوي بشريط سماوي وجيبين سفليين.
                </p>
              </article>

              <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    تيشيرت العمل + حزمة الترحيب
                  </h4>
                  <span className="text-[11px] font-mono-tabular text-[#047857] dark:text-[#34D399] font-semibold">
                    Merch Pack
                  </span>
                </div>

                <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-2.5">
                  <RealisticFieldCrewAndKitSvg />
                </div>

                <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                  تيشيرت سماوي تقني بأيقونة سداسية ووسم &lt;ITSU/&gt; مع حقيبة قماشية، دفتر A5، وكوب.
                </p>
              </article>
            </div>
          </section>
        )}

        {/* Scenario 4 & 5: Volunteering & Media Crew */}
        {(showSection('volunteering') || showSection('media')) && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  4. زي التطوع والإرشاد وفريق التغطية الإعلامية
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                  حملات الإرشاد الأكاديمي داخل الكلية، المبادرات التطوعية، التغطية الإعلامية والتصوير الميداني.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#047857] dark:text-[#34D399]">العمل الميداني والإعلام</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {showSection('volunteering') && (
                <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4 itsu-print-block">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      السترة الميدانية الواقية + شارة الذراع التعريفية
                    </h4>
                    <span className="text-xs text-[#0369A1] dark:text-[#38BDF8] font-semibold">Field Windbreaker</span>
                  </div>
                  <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-3">
                    <RealisticFieldWindbreakerSvg />
                  </div>
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                    قماش تاسلان 160 GSM مقاوم للرياح بكتف كحلي وياقة مرتفعة، شعار أحادي أبيض عالي التباين، وشارة ذراع زمردية لنص: «إرشاد طلابي / تغطية إعلامية · ITSU».
                  </p>
                </article>
              )}

              {showSection('media') && (
                <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4 itsu-print-block">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      سترة المصور والتغطية الإعلامية
                    </h4>
                    <span className="inline-flex items-center gap-1 text-xs text-[#047857] dark:text-[#34D399] font-semibold">
                      <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Media &amp; Press</span>
                    </span>
                  </div>
                  <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-3">
                    <RealisticMediaCrewVestSvg />
                  </div>
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                    سترة ريبستوب متعددة الجيوب لعدسات التصوير والميكروفونات وبطاقات الذاكرة، بشارة «PRESS» زمردية واضحة تمنح فريق الإعلام حرية الحركة في القاعات.
                  </p>
                </article>
              )}
            </div>
          </section>
        )}

        {/* Scenario 6: Accessories & Official Merch */}
        {showSection('accessories') && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  5. الإكسسوارات والمقتنيات الرسمية للاتحاد (4 أطقم)
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                  مكملات الزي الرسمي والمقتنيات المخصصة لأعضاء المكتب التنفيذي، الضيوف، والمتفوقين.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">إكسسوارات معتمدة</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
              <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    الدبوس المعدني والميدالية
                  </h4>
                  <span className="text-[11px] font-mono-tabular text-[#0369A1] dark:text-[#38BDF8]">Metal</span>
                </div>
                <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-2.5">
                  <RealisticPinAndKeychainSvg />
                </div>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                  دبوس سترة معدني بطلاء مينا مطفي (2 سم) + ميدالية مفاتيح جلدية ومعدنية محفورة بالليزر.
                </p>
              </article>

              <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    حقيبة الظهر التقنية (15.6")
                  </h4>
                  <span className="text-[11px] font-mono-tabular text-[#047857] dark:text-[#34D399]">Tech Pack</span>
                </div>
                <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-2.5">
                  <RealisticTechBackpackSvg />
                </div>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                  حقيبة ريبستوب مقاومة للماء بسحّاب سماوي مبطنة للحاسوب المحمول للمشاركات الخارجية.
                </p>
              </article>

              <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    زمزمية + محفظة بطاقات + ملصقات
                  </h4>
                  <span className="text-[11px] font-mono-tabular text-[#0369A1] dark:text-[#38BDF8]">Merch Kit</span>
                </div>
                <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-2.5">
                  <RealisticFlaskAndStickersSvg />
                </div>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                  زمزمية ستانلس كحلية 500 مل بحفر ليزري أبيض، حافظة بطاقات جلدية، وحزمة ملصقات فينيل.
                </p>
              </article>

              <article className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    حافظة الوثائق الجلدية + قلم
                  </h4>
                  <span className="text-[11px] font-mono-tabular text-[#047857] dark:text-[#34D399]">Exec Folio</span>
                </div>
                <div className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-2.5">
                  <RealisticExecutiveLeatherFolioSvg />
                </div>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                  حافظة مستندات مقاس A4 من الجلد الكحلي بخياطة متينة وختم معدني فضي مع قلم توقيع تنفيذي.
                </p>
              </article>
            </div>
          </section>
        )}

        <ApparelSizeAndSpecsSection
          readOnlyCatalog={readOnlyCatalog}
          sizeMatrix={sizeMatrix}
          onUpdateSizeCell={updateSizeCell}
          onResetSizes={handleResetSizes}
        />
      </div>
    </div>
  );
}
