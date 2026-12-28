/**
 * مساحة فريق الاتحاد · استوديو الإعلام والهوية البصرية
 * أبرز الصادرات: ApparelShowcase
 */
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Printer,
  RotateCw,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PRINT_FORMAT_SPECS, triggerIsolatedPrint } from '../../utils/media/printSystem';
import {
  DEFAULT_GARMENT_SIZE_MATRIX,
  type GarmentMeasurementField,
  type GarmentSizeRow,
  updateGarmentSizeRow,
} from '../../utils/committees/studioSpecs';
import { useConfirm } from '../../core/ui/ConfirmDialog';
import { ItsuLogo, ItsuMark } from '../../core/ui/ItsuBrand';
import { TemplatePrintToolbar, type PaperPresetState } from '../templates-print/TemplatePrintToolbar';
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
  type CapColor,
  type LanyardRole,
  type OxfordColor,
} from './ApparelGarmentSvgs';
import { ApparelSizeAndSpecsSection } from './ApparelSizeAndSpecsSection';

type ApparelScenario =
  | 'all'
  | 'formal'
  | 'campaigns'
  | 'hackathon'
  | 'volunteering'
  | 'media'
  | 'accessories';

type GarmentId =
  | 'blazer'
  | 'sash_shirt'
  | 'oxford'
  | 'polo'
  | 'organizer_vest'
  | 'cap'
  | 'lanyard'
  | 'hoodie'
  | 'lab_coat'
  | 'crew_kit'
  | 'windbreaker'
  | 'media_vest'
  | 'pin_keychain'
  | 'backpack'
  | 'flask_kit'
  | 'leather_folio';

interface ApparelCatalogItem {
  id: GarmentId;
  category: Exclude<ApparelScenario, 'all'>;
  categoryLabel: string;
  title: string;
  fabricLine: string;
  gsmLabel: string;
  usage: string;
  logoPlacement: string;
  details: string;
  hasBackView?: boolean;
  variantKind?: 'oxford' | 'cap' | 'lanyard' | 'hoodie';
}

const APPAREL_ITEMS: ApparelCatalogItem[] = [
  {
    id: 'blazer',
    category: 'formal',
    categoryLabel: 'تمثيل رسمي',
    title: 'السترة الرسمية الكحلية + ربطة العنق والدبوس',
    fabricLine: 'صوف تويل كحلي داكن',
    gsmLabel: '295 GSM',
    usage: 'لقاءات عمادة الكلية وإدارة الجامعة والمؤتمرات الرسمية وتوقيع الاتفاقيات.',
    logoPlacement: 'دبوس مينا مصقول بعرض 2 سم على الصدر الأيسر مع منديل جيب زمردي.',
    details: 'خياطة ياقة AMF دقيقة وفتحتان خلفيتان مع أزرار مصقولة بلون كحلي متجانس.',
    hasBackView: true,
  },
  {
    id: 'sash_shirt',
    category: 'formal',
    categoryLabel: 'تمثيل رسمي',
    title: 'القميص الرسمي المطرز + وشاح التمثيل',
    fabricLine: 'قطن أبيض ثلجي ووشاح ساتان',
    gsmLabel: '150 GSM',
    usage: 'حفلات التكريم والمراسم الطلابية الرسمية ووفود الاتحاد.',
    logoPlacement: 'تطريز أحادي داكن على الكم الفرنسي الأيمن + شعار أبيض على الوشاح.',
    details: 'وشاح ساتان كحلي بخط زمردي وسماوي مزدوج يحمل الشعار السداسي المعتمد.',
  },
  {
    id: 'oxford',
    category: 'formal',
    categoryLabel: 'تمثيل رسمي',
    title: 'القميص التنفيذي بأكمام مطوية',
    fabricLine: 'قطن أكسفورد مسامي',
    gsmLabel: '155 GSM',
    usage: 'الاجتماعات الصيفية وورش العمل الرسمية ولجان التحكيم.',
    logoPlacement: 'تطريز الشعار السداسي بعرض 5.5 سم أعلى الجيب الأيسر.',
    details: 'متوفر بلونين (أبيض ثلجي وسماوي هادئ) مع شريط داخلي زمردي لطيّ الكم.',
    variantKind: 'oxford',
  },
  {
    id: 'polo',
    category: 'campaigns',
    categoryLabel: 'تنظيم ميداني',
    title: 'قميص البولو الرسمي للجان',
    fabricLine: 'قطن بيكيه مسامي',
    gsmLabel: '220 GSM',
    usage: 'حملات استقبال الطلبة الجدد ومعارض التخصصات ومكاتب التسجيل.',
    logoPlacement: 'تطريز أمامي 7 سم على الصدر + طباعة خلفية لاسم اللجنة المنظمة.',
    details: 'كحلي داكن مع حافة ياقة زمردية دقيقة تحفظ وضوح فريق التنظيم في القاعات.',
    hasBackView: true,
  },
  {
    id: 'organizer_vest',
    category: 'campaigns',
    categoryLabel: 'تنظيم ميداني',
    title: 'صديري التنظيم الميداني',
    fabricLine: 'نايلون ريبستوب عملي',
    gsmLabel: '185 GSM',
    usage: 'إدارة القاعات والمسارح وتنظيم حركة الحضور في الفعاليات الكبرى.',
    logoPlacement: 'شعار أمامي 6.5 سم مع شريط عاكس سماوي/زمردي للتمييز الميداني.',
    details: 'مزود بسحّاب أمامي وجيوب عملية لحفظ الأقلام وبطاقات التنظيم وأجهزة النداء.',
    hasBackView: true,
  },
  {
    id: 'cap',
    category: 'campaigns',
    categoryLabel: 'تنظيم ميداني',
    title: 'القبعة المطرزة المستقلة',
    fabricLine: 'قماش تويل متين بفتحات تهوية',
    gsmLabel: '260 GSM',
    usage: 'الأنشطة الخارجية والرحلات الطلابية وحملات التعريف في الساحات.',
    logoPlacement: 'تطريز بارز ثلاثي الأبعاد للشعار السداسي في المقدمة مع وسم جانبي.',
    details: 'متوفرة بثلاثة ألوان متناسقة مع الهوية: كحلي، أبيض، وسماوي.',
    variantKind: 'cap',
  },
  {
    id: 'lanyard',
    category: 'campaigns',
    categoryLabel: 'تنظيم ميداني',
    title: 'شريط التعليق وحامل البطاقة',
    fabricLine: 'بوليستر ساتان + بطاقة PVC',
    gsmLabel: '20 mm',
    usage: 'تمييز الأعضاء والضيوف والمدربين والمشاركين طوال أيام الفعالية.',
    logoPlacement: 'طباعة حرارية مزدوجة الوجه للشعار السداسي والاسم الرسمي.',
    details: 'مشبك معدني دوّار مع بطاقة معيارية 54 × 85.6 مم بثلاث فئات لونية واضحة.',
    variantKind: 'lanyard',
  },
  {
    id: 'hoodie',
    category: 'hackathon',
    categoryLabel: 'هاكاثون ومعامل',
    title: 'هودي الهاكاثون التقني',
    fabricLine: 'قطن فليس ثقيل',
    gsmLabel: '380 GSM',
    usage: 'المسابقات البرمجية والهاكاثونات والمعسكرات التدريبية الشتوية.',
    logoPlacement: 'طبعة صدر رأسية بعرض 12 سم مع شريط كم سماوي.',
    details: 'متوفر بالأبيض الثلجي والكحلي الداكن مع خيار عرض الأمام والظهر.',
    hasBackView: true,
    variantKind: 'hoodie',
  },
  {
    id: 'lab_coat',
    category: 'hackathon',
    categoryLabel: 'هاكاثون ومعامل',
    title: 'معطف المختبرات التقنية',
    fabricLine: 'قطن مخلوط مقاوم للاستخدام',
    gsmLabel: '210 GSM',
    usage: 'معامل الروبوتات والعتاد والشبكات والورش التطبيقية داخل الكلية.',
    logoPlacement: 'تطريز صدر 7 سم أعلى الجيب العلوي المحدد بشريط سماوي.',
    details: 'أبيض عملي بثلاثة جيوب واسعة لحمل الأدوات وبطاقة الهوية الجامعية.',
  },
  {
    id: 'crew_kit',
    category: 'hackathon',
    categoryLabel: 'هاكاثون ومعامل',
    title: 'تيشيرت العمل + حزمة الترحيب',
    fabricLine: 'قطن جيرسيه + مقتنيات A5',
    gsmLabel: '190 GSM',
    usage: 'حزم استقبال المشاركين الجدد في الدورات والهاكاثونات السنوية.',
    logoPlacement: 'شعار سداسي مع وسم <ITSU/> على الصدر والحقيبة القماشية.',
    details: 'تشمل تيشيرت تقني سماوي، حقيبة قماشية، دفتر ملاحظات A5، وكوب رسمي.',
  },
  {
    id: 'windbreaker',
    category: 'volunteering',
    categoryLabel: 'تطوع وإرشاد',
    title: 'السترة الميدانية الواقية + شارة الذراع',
    fabricLine: 'تاسلان مقاوم للرياح والرذاذ',
    gsmLabel: '160 GSM',
    usage: 'حملات الإرشاد الأكاديمي والمبادرات التطوعية الخارجية.',
    logoPlacement: 'شعار أحادي أبيض عالي التباين + شارة ذراع زمردية قابلة للاستبدال.',
    details: 'كتف كحلي وياقة مرتفعة مع شارة «إرشاد طلابي / تغطية إعلامية · ITSU».',
  },
  {
    id: 'media_vest',
    category: 'media',
    categoryLabel: 'فريق الإعلام',
    title: 'سترة المصور والتغطية الإعلامية',
    fabricLine: 'ريبستوب متعدد الجيوب',
    gsmLabel: '185 GSM',
    usage: 'فرق التصوير والتوثيق الميداني والبث المباشر داخل القاعات.',
    logoPlacement: 'شارة PRESS زمردية واضحة على الصدر والظهر مع الشعار السداسي.',
    details: 'جيوب مخصصة لعدسات التصوير والميكروفونات وبطاقات الذاكرة والبطاريات.',
  },
  {
    id: 'pin_keychain',
    category: 'accessories',
    categoryLabel: 'إكسسوارات رسمية',
    title: 'الدبوس المعدني والميدالية',
    fabricLine: 'معدن مصقول ومينا مطفي',
    gsmLabel: '20 mm',
    usage: 'مكمل الزي الرسمي لأعضاء المكتب التنفيذي وهدايا الضيوف.',
    logoPlacement: 'حفر ليزري دقيق للشعار السداسي على الميدالية الجلدية والمعدنية.',
    details: 'ثبات عالي للون ومشبك خلفي آمن لا يتلف أقمشة السترات الرسمية.',
  },
  {
    id: 'backpack',
    category: 'accessories',
    categoryLabel: 'إكسسوارات رسمية',
    title: 'حقيبة الظهر التقنية (15.6")',
    fabricLine: 'ريبستوب مقاوم للماء',
    gsmLabel: '15.6 in',
    usage: 'المشاركات الخارجية وتمثيل الكلية وحمل الحواسيب المحمولة.',
    logoPlacement: 'تطريز أحادي ناعم في الواجهة مع سحّاب سماوي متباين.',
    details: 'جيب مبطن لحماية اللابتوب وأقسام داخلية منظمة للشواحن والمستندات.',
  },
  {
    id: 'flask_kit',
    category: 'accessories',
    categoryLabel: 'إكسسوارات رسمية',
    title: 'زمزمية + محفظة بطاقات + ملصقات',
    fabricLine: 'ستانلس ستيل + جلد + فينيل',
    gsmLabel: '500 ml',
    usage: 'هدايا المتفوقين والمدربين وحزم التميز للفرق الفائزة.',
    logoPlacement: 'حفر ليزري أبيض على الزمزمية وطباعة فينيل مقاومة للماء.',
    details: 'مجموعة متكاملة تحفظ الهوية البصرية في الاستخدام اليومي داخل الكلية.',
  },
  {
    id: 'leather_folio',
    category: 'accessories',
    categoryLabel: 'إكسسوارات رسمية',
    title: 'حافظة الوثائق الجلدية + قلم',
    fabricLine: 'جلد صناعي فاخر مقاس A4',
    gsmLabel: 'A4',
    usage: 'الاجتماعات التنفيذية وتوقيع المذكرات والخطابات الرسمية.',
    logoPlacement: 'ختم معدني فضي على الغلاف الخارجي وقلم توقيع رسمي.',
    details: 'خياطة حواف متينة باللون الكحلي مع جيوب داخلية للبطاقات والمستندات.',
  },
];

const SCENARIOS: { id: ApparelScenario; label: string }[] = [
  { id: 'all', label: 'الكل (16)' },
  { id: 'formal', label: 'اللقاءات الرسمية' },
  { id: 'campaigns', label: 'التنظيم والقبعات' },
  { id: 'hackathon', label: 'الهاكاثون والمختبرات' },
  { id: 'volunteering', label: 'التطوع والإرشاد' },
  { id: 'media', label: 'فريق الإعلام' },
  { id: 'accessories', label: 'الإكسسوارات' },
];

interface ApparelShowcaseProps {
  readOnlyCatalog?: boolean;
}

export function ApparelShowcase({ readOnlyCatalog = false }: ApparelShowcaseProps) {
  const confirm = useConfirm();
  const catalogRef = useRef<HTMLDivElement>(null);

  const [scenario, setScenario] = useState<ApparelScenario>('all');
  const [selectedId, setSelectedId] = useState<GarmentId | null>(null);
  const [modalMode, setModalMode] = useState<'front' | 'back' | 'crest'>('front');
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

  const filteredItems = useMemo(
    () =>
      scenario === 'all'
        ? APPAREL_ITEMS
        : APPAREL_ITEMS.filter((item) => item.category === scenario),
    [scenario]
  );

  const selectedIndex = selectedId
    ? filteredItems.findIndex((item) => item.id === selectedId)
    : -1;
  const selectedItem = selectedIndex >= 0 ? filteredItems[selectedIndex] : null;

  useEffect(() => {
    if (!selectedItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedId(null);
      } else if (e.key === 'ArrowLeft' && filteredItems.length > 1) {
        const nextIdx = (selectedIndex + 1) % filteredItems.length;
        setSelectedId(filteredItems[nextIdx].id);
      } else if (e.key === 'ArrowRight' && filteredItems.length > 1) {
        const prevIdx = (selectedIndex - 1 + filteredItems.length) % filteredItems.length;
        setSelectedId(filteredItems[prevIdx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItem, selectedIndex, filteredItems]);

  const renderGarmentArtwork = (id: GarmentId): ReactNode => {
    switch (id) {
      case 'blazer':
        return <RealisticFormalBlazerSvg view={blazerView} />;
      case 'sash_shirt':
        return <RealisticSashAndShirtSvg />;
      case 'oxford':
        return <RealisticExecutiveOxfordShirtSvg color={oxfordColor} />;
      case 'polo':
        return <RealisticPoloSvg view={poloView} />;
      case 'organizer_vest':
        return <RealisticOrganizerVestSvg view={vestView} />;
      case 'cap':
        return <RealisticEmbroideredCapSvg color={capColor} />;
      case 'lanyard':
        return <RealisticLanyardSvg role={lanyardRole} />;
      case 'hoodie':
        return <RealisticTechHoodieSvg view={hoodieView} colorVariant={hoodieColor} />;
      case 'lab_coat':
        return <RealisticTechLabCoatSvg />;
      case 'crew_kit':
        return <RealisticFieldCrewAndKitSvg />;
      case 'windbreaker':
        return <RealisticFieldWindbreakerSvg />;
      case 'media_vest':
        return <RealisticMediaCrewVestSvg />;
      case 'pin_keychain':
        return <RealisticPinAndKeychainSvg />;
      case 'backpack':
        return <RealisticTechBackpackSvg />;
      case 'flask_kit':
        return <RealisticFlaskAndStickersSvg />;
      case 'leather_folio':
        return <RealisticExecutiveLeatherFolioSvg />;
    }
  };

  const getBackViewState = (id: GarmentId): { view: 'front' | 'back'; toggle: () => void } | null => {
    if (id === 'blazer') {
      return { view: blazerView, toggle: () => setBlazerView((v) => (v === 'front' ? 'back' : 'front')) };
    }
    if (id === 'polo') {
      return { view: poloView, toggle: () => setPoloView((v) => (v === 'front' ? 'back' : 'front')) };
    }
    if (id === 'organizer_vest') {
      return { view: vestView, toggle: () => setVestView((v) => (v === 'front' ? 'back' : 'front')) };
    }
    if (id === 'hoodie') {
      return { view: hoodieView, toggle: () => setHoodieView((v) => (v === 'front' ? 'back' : 'front')) };
    }
    return null;
  };

  const renderVariantControls = (item: ApparelCatalogItem) => {
    if (!item.variantKind) return null;
    if (item.variantKind === 'oxford') {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">اللون:</span>
          {[
            { id: 'ice' as OxfordColor, label: 'أبيض ثلجي', swatch: '#F8FAFC' },
            { id: 'sky' as OxfordColor, label: 'سماوي هادئ', swatch: '#BAE6FD' },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setOxfordColor(c.id)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                oxfordColor === c.id
                  ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                  : 'bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#E2E8F0] border-[#CBD5E1] dark:border-[#334155]'
              }`}
            >
              <span
                className="w-3 h-3 rounded-sm border border-[#94A3B8]/60"
                style={{ backgroundColor: c.swatch }}
                aria-hidden="true"
              />
              <span>{c.label}</span>
            </button>
          ))}
        </div>
      );
    }

    if (item.variantKind === 'cap') {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">اللون:</span>
          {[
            { id: 'navy' as CapColor, label: 'كحلي', swatch: '#0F172A' },
            { id: 'white' as CapColor, label: 'أبيض', swatch: '#FFFFFF' },
            { id: 'sky' as CapColor, label: 'سماوي', swatch: '#0284C7' },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCapColor(c.id)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                capColor === c.id
                  ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                  : 'bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#E2E8F0] border-[#CBD5E1] dark:border-[#334155]'
              }`}
            >
              <span
                className="w-3 h-3 rounded-sm border border-[#94A3B8]/60"
                style={{ backgroundColor: c.swatch }}
                aria-hidden="true"
              />
              <span>{c.label}</span>
            </button>
          ))}
        </div>
      );
    }

    if (item.variantKind === 'hoodie') {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">اللون:</span>
          {[
            { id: 'white' as const, label: 'أبيض ثلجي', swatch: '#F8FAFC' },
            { id: 'navy' as const, label: 'كحلي داكن', swatch: '#0F172A' },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setHoodieColor(c.id)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                hoodieColor === c.id
                  ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                  : 'bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#E2E8F0] border-[#CBD5E1] dark:border-[#334155]'
              }`}
            >
              <span
                className="w-3 h-3 rounded-sm border border-[#94A3B8]/60"
                style={{ backgroundColor: c.swatch }}
                aria-hidden="true"
              />
              <span>{c.label}</span>
            </button>
          ))}
        </div>
      );
    }

    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">الفئة:</span>
        {[
          { id: 'member' as LanyardRole, label: 'الأعضاء' },
          { id: 'guest' as LanyardRole, label: 'الضيوف' },
          { id: 'participant' as LanyardRole, label: 'المشاركون' },
        ].map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setLanyardRole(r.id)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
              lanyardRole === r.id
                ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                : 'bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#E2E8F0] border-[#CBD5E1] dark:border-[#334155]'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>
    );
  };

  const updateSizeCell = (idx: number, field: GarmentMeasurementField, rawVal: string) => {
    setSizeMatrix((prev) => updateGarmentSizeRow(prev, idx, field, rawVal));
  };

  const handleResetSizes = () => {
    setSizeMatrix(DEFAULT_GARMENT_SIZE_MATRIX.map((r) => ({ ...r })));
  };

  const handlePrintCatalog = async () => {
    const specLabel = PRINT_FORMAT_SPECS[apparelPaper.format].shortName;
    const confirmed = await confirm({
      title: `طباعة / حفظ دليل الأزياء وجدول المقاسات (${specLabel})`,
      message: `سيتم فتح نافذة الطباعة المعزولة بمقاس ${apparelPaper.custom.widthMm ?? 210} × ${apparelPaper.custom.heightMm ?? 297} مم شاملة القطع المعروضة وجدول المقاسات بالسنتيمتر.`,
      confirmLabel: 'طباعة / حفظ PDF',
    });
    if (!confirmed) return;
    triggerIsolatedPrint(catalogRef.current, apparelPaper.format, apparelPaper.custom);
  };

  return (
    <div className="space-y-6">
      {/* Clean Editorial Header & Category Filter */}
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <ItsuLogo
              variant="horizontal"
              theme="dark"
              brandName="اتحاد طلبة كلية تقنية المعلومات"
              institutionSubtitle="دليل الأزياء والمظهر الرسمي المعتمد · جامعة سبها"
              brandCode="ITSU"
              compact
            />
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
              كتالوج الأزياء المعتمدة للاتحاد
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] max-w-2xl leading-relaxed">
              16 قطعة موحّدة بالهوية البصرية الرسمية؛ اضغط على أي قطعة لفتح استوديو الفحص السريع ومعاينة الأمام والظهر وتكبير الشعار المطرز فوق خامة القماش.
            </p>
          </div>

          {!readOnlyCatalog && (
            <button
              type="button"
              onClick={() => void handlePrintCatalog()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1] transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>طباعة الدليل والمقاسات</span>
            </button>
          )}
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

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
          {SCENARIOS.map((item) => {
            const active = scenario === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScenario(item.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white'
                    : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Architectural Lookbook Gallery */}
      <div ref={catalogRef} className="space-y-8">
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredItems.map((item, idx) => {
            const backCtrl = getBackViewState(item.id);
            const codeLabel = `ITSU-${String(idx + 1).padStart(2, '0')}`;
            const swatchColors =
              item.variantKind === 'oxford'
                ? ['#F8FAFC', '#BAE6FD']
                : item.variantKind === 'cap'
                  ? ['#0F172A', '#FFFFFF', '#0284C7']
                  : item.variantKind === 'hoodie'
                    ? ['#F8FAFC', '#0F172A']
                    : item.variantKind === 'lanyard'
                      ? ['#0F172A', '#0284C7', '#10B981']
                      : item.category === 'formal'
                        ? ['#0F172A', '#10B981']
                        : item.category === 'media'
                          ? ['#0F172A', '#059669']
                          : ['#0F172A', '#0284C7'];

            return (
              <article
                key={item.id}
                className="group bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:border-[#0284C7] dark:hover:border-[#38BDF8] hover:shadow-lg itsu-print-block"
              >
                <button
                  type="button"
                  onClick={() => {
                    setModalMode('front');
                    setSelectedId(item.id);
                  }}
                  className="text-right w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7]"
                  aria-label={`معاينة مكبّرة لـ ${item.title}`}
                >
                  <div className="relative aspect-square w-full bg-gradient-to-b from-[#F8FAFC] via-[#EEF4FA] to-[#E4EDF6] dark:from-[#122640] dark:via-[#0E1E34] dark:to-[#091526] p-3.5 overflow-hidden">
                    {/* Subtle plinth shadow */}
                    <div
                      className="pointer-events-none absolute inset-x-10 bottom-3 h-4 rounded-full bg-[#0F172A]/10 dark:bg-black/35 blur-md"
                      aria-hidden="true"
                    />
                    <div className="relative z-10 w-full h-full transition-transform duration-300 group-hover:scale-[1.04]">
                      {renderGarmentArtwork(item.id)}
                    </div>
                  </div>
                </button>

                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                      <span>{item.categoryLabel}</span>
                      <span className="font-mono-tabular text-[10px]">{codeLabel}</span>
                    </div>
                    <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                      {item.title}
                    </h3>
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px] text-[#475569] dark:text-[#CBD5E1] truncate">
                        {item.fabricLine} · <span className="font-mono-tabular">{item.gsmLabel}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0" aria-hidden="true">
                        {swatchColors.map((hex, sIdx) => (
                          <span
                            key={sIdx}
                            className="w-2.5 h-2.5 rounded-full border border-[#94A3B8]/60"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between gap-2 print:hidden">
                    <button
                      type="button"
                      onClick={() => {
                        setModalMode('front');
                        setSelectedId(item.id);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline whitespace-nowrap"
                    >
                      <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>فحص القطعة</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setModalMode('crest');
                          setSelectedId(item.id);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#F1F5F9] dark:bg-[#102238] text-[10.5px] font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white transition-colors whitespace-nowrap"
                        aria-label={`تكبير شعار ${item.title}`}
                      >
                        <Search className="w-3 h-3 text-[#10B981]" aria-hidden="true" />
                        <span>الشعار</span>
                      </button>

                      {backCtrl && (
                        <button
                          type="button"
                          onClick={backCtrl.toggle}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#F1F5F9] dark:bg-[#102238] text-[10.5px] font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white transition-colors whitespace-nowrap"
                        >
                          <RotateCw className="w-3 h-3 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                          <span>{backCtrl.view === 'front' ? 'الظهر' : 'الأمام'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        <ApparelSizeAndSpecsSection
          readOnlyCatalog={readOnlyCatalog}
          sizeMatrix={sizeMatrix}
          onUpdateSizeCell={updateSizeCell}
          onResetSizes={handleResetSizes}
        />
      </div>

      {/* Upgraded Quick View Inspector Modal with Crest Embroidery Loupe */}
      {selectedItem && (() => {
        const backCtrl = getBackViewState(selectedItem.id);
        const fabricHex =
          selectedItem.variantKind === 'oxford' && oxfordColor === 'sky'
            ? '#BAE6FD'
            : selectedItem.variantKind === 'oxford' ||
                (selectedItem.variantKind === 'hoodie' && hoodieColor === 'white') ||
                selectedItem.id === 'lab_coat' ||
                selectedItem.id === 'sash_shirt'
              ? '#F1F5F9'
              : selectedItem.variantKind === 'cap' && capColor === 'white'
                ? '#F8FAFC'
                : selectedItem.variantKind === 'cap' && capColor === 'sky'
                  ? '#0284C7'
                  : '#0F172A';
        const isLightFabric = fabricHex === '#F1F5F9' || fabricHex === '#F8FAFC' || fabricHex === '#BAE6FD';

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/75 backdrop-blur-xs p-4"
            role="dialog"
            aria-modal="true"
            aria-label={selectedItem.title}
            onClick={() => setSelectedId(null)}
          >
            <div
              className="relative w-full max-w-4xl bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-12 max-h-[92vh]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Visual Stage */}
              <div className="md:col-span-6 bg-gradient-to-b from-[#F8FAFC] to-[#E5EEF7] dark:from-[#122640] dark:to-[#081322] p-5 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center p-0.5 rounded-lg bg-white/85 dark:bg-[#0B1728]/85 border border-[#CBD5E1] dark:border-[#203959]">
                    <button
                      type="button"
                      onClick={() => {
                        setModalMode('front');
                        if (backCtrl && backCtrl.view !== 'front') backCtrl.toggle();
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                        modalMode === 'front'
                          ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white'
                          : 'text-[#475569] dark:text-[#CBD5E1]'
                      }`}
                    >
                      الأمام
                    </button>
                    {backCtrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setModalMode('back');
                          if (backCtrl.view !== 'back') backCtrl.toggle();
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                          modalMode === 'back'
                            ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white'
                            : 'text-[#475569] dark:text-[#CBD5E1]'
                        }`}
                      >
                        الظهر
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setModalMode('crest')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                        modalMode === 'crest'
                          ? 'bg-[#059669] text-white'
                          : 'text-[#475569] dark:text-[#CBD5E1]'
                      }`}
                    >
                      <Search className="w-3 h-3" aria-hidden="true" />
                      <span>تكبير الشعار</span>
                    </button>
                  </div>
                </div>

                <div className="flex-1 flex items-center justify-center">
                  {modalMode === 'crest' ? (
                    <div
                      className="w-full max-w-[320px] aspect-square rounded-full border-4 border-white dark:border-[#334155] shadow-2xl flex flex-col items-center justify-center gap-4 p-6 relative overflow-hidden"
                      style={{
                        backgroundColor: fabricHex,
                        backgroundImage:
                          'repeating-linear-gradient(45deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, transparent 2px, transparent 6px)',
                      }}
                    >
                      <ItsuMark
                        appearance={isLightFabric ? 'color' : 'mono-light'}
                        size={132}
                      />
                      <div
                        className={`text-center space-y-0.5 ${
                          isLightFabric ? 'text-[#0F172A]' : 'text-white'
                        }`}
                      >
                        <div className="text-xs font-extrabold font-display">
                          اتحاد طلبة كلية تقنية المعلومات
                        </div>
                        <div className="text-[10px] font-mono-tabular opacity-80">
                          ITSU · تطريز / طباعة معتمدة
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full max-w-[360px] aspect-square">
                      {renderGarmentArtwork(selectedItem.id)}
                    </div>
                  )}
                </div>

                <div className="text-[11px] text-center text-[#475569] dark:text-[#94A3B8]">
                  {modalMode === 'crest'
                    ? 'معاينة مكبّرة للشعار الرسمي الأصلي فوق خامة القطعة الفعلية'
                    : 'استخدم الأسهم ← → للتنقل بين القطع أو Esc للإغلاق'}
                </div>
              </div>

              {/* Specification Panel */}
              <div className="md:col-span-6 p-6 flex flex-col justify-between overflow-y-auto space-y-5">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                        {selectedItem.categoryLabel} ·{' '}
                        <span className="font-mono-tabular">{selectedItem.gsmLabel}</span>
                      </div>
                      <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                        {selectedItem.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedId(null)}
                      className="p-2 rounded-lg text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#162D4C] transition-colors shrink-0"
                      aria-label="إغلاق المعاينة"
                    >
                      <X className="w-5 h-5" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Variant Controls */}
                  {selectedItem.variantKind && (
                    <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
                      {renderVariantControls(selectedItem)}
                    </div>
                  )}

                  {/* Specification Rows */}
                  <dl className="divide-y divide-[#E2E8F0] dark:divide-[#203959] text-xs pt-1">
                    <div className="py-2.5 space-y-0.5">
                      <dt className="font-semibold text-[#64748B] dark:text-[#94A3B8]">الخامة والوزن</dt>
                      <dd className="text-[#0F172A] dark:text-[#F1F5F9] font-medium">
                        {selectedItem.fabricLine} ({selectedItem.gsmLabel})
                      </dd>
                    </div>
                    <div className="py-2.5 space-y-0.5">
                      <dt className="font-semibold text-[#64748B] dark:text-[#94A3B8]">الاستخدام المعتمد</dt>
                      <dd className="text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                        {selectedItem.usage}
                      </dd>
                    </div>
                    <div className="py-2.5 space-y-0.5">
                      <dt className="font-semibold text-[#64748B] dark:text-[#94A3B8]">موضع الشعار والتطريز</dt>
                      <dd className="text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                        {selectedItem.logoPlacement}
                      </dd>
                    </div>
                    <div className="py-2.5 space-y-0.5">
                      <dt className="font-semibold text-[#64748B] dark:text-[#94A3B8]">تفاصيل التنفيذ</dt>
                      <dd className="text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                        {selectedItem.details}
                      </dd>
                    </div>
                  </dl>

                  {/* Compact Size Matrix Strip */}
                  {selectedItem.category !== 'accessories' && (
                    <div className="pt-2 space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                        المقاسات المتاحة (سم — عرض الصدر)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {sizeMatrix.slice(0, 7).map((r) => (
                          <div
                            key={r.size}
                            className="px-2 py-1 rounded-md border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] text-[10.5px] font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]"
                          >
                            <strong>{r.size}</strong>: {r.chestCm}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {filteredItems.length > 1 && (
                  <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setModalMode('front');
                        const prevIdx =
                          (selectedIndex - 1 + filteredItems.length) % filteredItems.length;
                        setSelectedId(filteredItems[prevIdx].id);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#102238] transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      <span>السابق</span>
                    </button>
                    <span className="text-xs font-mono-tabular text-[#64748B] dark:text-[#94A3B8]">
                      {selectedIndex + 1} / {filteredItems.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setModalMode('front');
                        const nextIdx = (selectedIndex + 1) % filteredItems.length;
                        setSelectedId(filteredItems[nextIdx].id);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#102238] transition-colors"
                    >
                      <span>التالي</span>
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
