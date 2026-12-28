/**
 * بوابة الطلبة العامة · حصاد الفصل الدراسي
 * أبرز الصادرات: SemesterShowcaseSection
 */
import {
  Award,
  BookMarked,
  BookOpen,
  Calendar,
  Camera,
  Download,
  ExternalLink,
  Filter,
  Newspaper,
  Printer,
  Search,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchPublicAcademicResources } from '../../core/services/domain/committeeWorkspaceService';
import type {
  AcademicEvent,
  Committee,
  CommitteeResourceItem,
  Initiative,
  MediaPhoto,
  NavSection,
  NewsPost,
} from '../../types/itsu';
import {
  buildArchiveCatalog,
  filterArchiveCatalog,
  getArchiveFacetOptions,
  type ArchiveCategoryFilter,
} from '../../utils/management/archiveFilter';
import { buildSemesterShowcaseSummary, getSemesterLabel } from '../../utils/committees/committeeTools';
import { triggerIsolatedPrint } from '../../utils/media/printSystem';
import {
  buildCommitteeBreakdown,
  buildHarvestCsvFilename,
  buildSemesterComparison,
  buildSemesterHarvestCsv,
  computeSemesterDelta,
  getArchiveCategoryLabelAr,
} from '../../utils/activities/semesterHarvest';
import { ContextHelpButton } from '../../core/ui/ContextHelpButton';
import { ItsuLogo } from '../../core/ui/ItsuBrand';
import { SectionVisualBanner } from '../../core/ui/SectionVisualBanner';
import { SemesterComparisonCard } from './SemesterComparisonCard';
import { useToast } from '../../core/ui/ToastProvider';

interface SemesterShowcaseSectionProps {
  activeTermLabel?: string;
  unionName?: string;
  institutionLabel?: string;
  presidentName?: string;
  events: AcademicEvent[];
  initiatives: Initiative[];
  newsPosts: NewsPost[];
  mediaPhotos?: MediaPhoto[];
  committees: Committee[];
  onNavigate: (section: NavSection) => void;
}

const ARCHIVE_CATEGORY_TABS: {
  id: ArchiveCategoryFilter;
  label: string;
  Icon: typeof Award;
}[] = [
  { id: 'all', label: 'الكل', Icon: Award },
  { id: 'events', label: 'الفعاليات', Icon: Calendar },
  { id: 'initiatives', label: 'المبادرات', Icon: BookOpen },
  { id: 'media', label: 'التغطيات المصوّرة', Icon: Camera },
  { id: 'resources', label: 'المصادر العلمية', Icon: BookMarked },
  { id: 'reports', label: 'تقارير الإنجاز', Icon: Newspaper },
];

export function SemesterShowcaseSection({
  activeTermLabel = '2026 / 2027',
  unionName = 'اتحاد طلبة كلية تقنية المعلومات',
  institutionLabel = 'جامعة سبها',
  presidentName = 'رئيس اتحاد طلبة الكلية',
  events,
  initiatives,
  newsPosts,
  mediaPhotos = [],
  committees,
  onNavigate,
}: SemesterShowcaseSectionProps) {
  const toast = useToast();
  const reportRef = useRef<HTMLDivElement | null>(null);
  const [academicResources, setAcademicResources] = useState<CommitteeResourceItem[]>([]);
  const [loadingResources, setLoadingResources] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<ArchiveCategoryFilter>('all');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [semesterFilter, setSemesterFilter] = useState<string>('all');
  const [committeeFilter, setCommitteeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [lightboxPhoto, setLightboxPhoto] = useState<MediaPhoto | null>(null);

  const loadResources = useCallback(async () => {
    setLoadingResources(true);
    try {
      const items = await fetchPublicAcademicResources();
      setAcademicResources(items);
    } catch {
      setAcademicResources([]);
    } finally {
      setLoadingResources(false);
    }
  }, []);

  useEffect(() => {
    void loadResources();
  }, [loadResources]);

  const summary = useMemo(
    () =>
      buildSemesterShowcaseSummary({
        activeTermLabel,
        events,
        initiatives,
        newsPosts,
        academicResources,
        committees,
      }),
    [activeTermLabel, events, initiatives, newsPosts, academicResources, committees]
  );

  const catalog = useMemo(
    () =>
      buildArchiveCatalog({
        events,
        initiatives,
        newsPosts,
        mediaPhotos,
        resources: academicResources,
        activeTermLabel,
      }),
    [events, initiatives, newsPosts, mediaPhotos, academicResources, activeTermLabel]
  );

  const facets = useMemo(() => getArchiveFacetOptions(catalog), [catalog]);

  const filteredEntries = useMemo(
    () =>
      filterArchiveCatalog(catalog, {
        category: categoryFilter,
        year: yearFilter,
        semester: semesterFilter,
        committeeId: committeeFilter,
        search: searchQuery,
      }),
    [catalog, categoryFilter, yearFilter, semesterFilter, committeeFilter, searchQuery]
  );

  const semesterRows = useMemo(
    () => buildSemesterComparison(filteredEntries),
    [filteredEntries]
  );

  const semesterDelta = useMemo(
    () => computeSemesterDelta(semesterRows),
    [semesterRows]
  );

  const committeeRows = useMemo(
    () => buildCommitteeBreakdown(filteredEntries),
    [filteredEntries]
  );

  const generatedDateLabel = useMemo(
    () =>
      new Date().toLocaleDateString('ar-LY', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    []
  );

  const hasFiltersActive =
    categoryFilter !== 'all' ||
    yearFilter !== 'all' ||
    semesterFilter !== 'all' ||
    committeeFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setCategoryFilter('all');
    setYearFilter('all');
    setSemesterFilter('all');
    setCommitteeFilter('all');
    setSearchQuery('');
  };

  const handlePrint = () => {
    const ok = triggerIsolatedPrint(reportRef.current, 'a4-portrait');
    if (!ok) window.print();
  };

  const handleExportCsv = () => {
    try {
      const csv = buildSemesterHarvestCsv({
        unionName,
        institutionLabel,
        activeTermLabel: summary.activeTermLabel,
        semesterRows,
        committeeRows,
        entries: filteredEntries,
      });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = buildHarvestCsvFilename();
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(
        'تم تصدير ملخص CSV',
        `تم حفظ ${filteredEntries.length} سجل مع مقارنة الفصول وتوزيع اللجان.`
      );
    } catch {
      toast.error('تعذر التصدير', 'حدث خطأ أثناء إنشاء ملف CSV.');
    }
  };

  return (
    <div className="space-y-6">
      <SectionVisualBanner
        section="showcase"
        icon={Award}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <ContextHelpButton
              title="حصاد الفصل والأرشيف"
              summary="معرض مؤسسي مفهرس يجمع كل ما أنجزته لجان الاتحاد للطلبة وعمادة الكلية والزوار الخارجيين."
              steps={[
                'راجع مقارنة الفصول وتوزيع المنجزات حسب اللجان من الأرقام الفعلية المسجلة.',
                'استخدم «تصدير CSV» لتحميل ملف منظم يفتح مباشرة في Excel بالعربية.',
                'اضغط «طباعة التقرير الفصلي» لتصدير تقرير A4 رسمي بغلاف ومساحة توقيعات للعمادة.',
              ]}
            />
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-white/40 bg-white/15 backdrop-blur-xs text-white text-xs font-bold hover:bg-white/25 whitespace-nowrap print:hidden"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تصدير CSV</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-lg bg-white text-[#0F172A] text-xs font-bold hover:bg-[#F1F5F9] shadow-sm whitespace-nowrap print:hidden"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة التقرير الفصلي</span>
            </button>
          </div>
        }
      />

      {/* Interactive Indexed Filter Bar (Screen only) */}
      <div className="itsu-glass-card border rounded-2xl p-4 sm:p-5 space-y-4 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          {ARCHIVE_CATEGORY_TABS.map(({ id, label, Icon }) => {
            const active = categoryFilter === id;
            const count =
              id === 'all' ? catalog.length : catalog.filter((e) => e.category === id).length;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setCategoryFilter(id)}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all whitespace-nowrap ${
                  active
                    ? 'itsu-btn-theme border-transparent shadow-sm'
                    : 'bg-white/80 dark:bg-[#0E1C2F] border-[#CBD5E1] dark:border-[#244062] text-[#334155] dark:text-[#CBD5E1] hover:border-[#0284C7]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
                <span className="font-mono-tabular text-[11px] opacity-80">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t itsu-border-theme">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث في الأرشيف والمنجزات..."
              aria-label="بحث في الأرشيف"
              className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#294364] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] pr-9 pl-3 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-[#475569] dark:text-[#CBD5E1]">
            <Filter className="w-3.5 h-3.5 shrink-0 text-[#0284C7]" aria-hidden="true" />
            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              aria-label="تصفية حسب السنة"
              className="flex-1 min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#294364] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 text-xs font-semibold focus:border-[#0284C7] focus:outline-none"
            >
              <option value="all">جميع السنوات</option>
              {facets.years.map((y) => (
                <option key={y} value={y}>
                  سنة {y}
                </option>
              ))}
            </select>
          </label>

          <select
            value={semesterFilter}
            onChange={(e) => setSemesterFilter(e.target.value)}
            aria-label="تصفية حسب الفصل"
            className="min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#294364] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 text-xs font-semibold focus:border-[#0284C7] focus:outline-none"
          >
            <option value="all">جميع الفصول</option>
            {facets.semesters.map((sem) => (
              <option key={sem} value={sem}>
                فصل {sem}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <select
              value={committeeFilter}
              onChange={(e) => setCommitteeFilter(e.target.value)}
              aria-label="تصفية حسب اللجنة"
              className="flex-1 min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#294364] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-2.5 text-xs font-semibold focus:border-[#0284C7] focus:outline-none"
            >
              <option value="all">جميع اللجان</option>
              {committees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {hasFiltersActive && (
              <button
                type="button"
                onClick={resetFilters}
                title="مسح الفلاتر"
                className="min-h-[40px] px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#294364] bg-white dark:bg-[#0E1C2F] text-[#475569] dark:text-[#CBD5E1] hover:text-[#B91C1C] text-xs font-bold shrink-0"
              >
                مسح
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Featured Media Coverage Gallery Strip */}
      {mediaPhotos.length > 0 && (categoryFilter === 'all' || categoryFilter === 'media') && (
        <section aria-label="أبرز التغطيات المصورة" className="space-y-3 print:hidden">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base sm:text-lg font-extrabold itsu-primary-text flex items-center gap-2">
              <Camera className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
              <span>أبرز التغطيات المصوّرة</span>
            </h2>
            <span className="font-mono-tabular text-xs itsu-neutral-text">
              {mediaPhotos.length} لقطة موثّقة
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {mediaPhotos.slice(0, 6).map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightboxPhoto(photo)}
                className="group itsu-glass-card border rounded-2xl overflow-hidden text-right transition-all hover:shadow-[0_12px_28px_rgba(2,132,199,0.12)]"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#0F172A]">
                  <img
                    src={photo.imageDataUrl}
                    alt={photo.title}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-4 space-y-1">
                  <div className="text-[11px] font-bold itsu-accent-text flex items-center justify-between">
                    <span className="truncate">{photo.projectTag}</span>
                    <span className="font-mono-tabular opacity-75">{(photo.createdAt || '').slice(0, 10)}</span>
                  </div>
                  <div className="font-display text-sm font-bold itsu-primary-text line-clamp-1">
                    {photo.title}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Printable Official Semester Summary Report */}
      <div
        ref={reportRef}
        dir="rtl"
        className="itsu-glass-card border rounded-2xl p-6 sm:p-8 space-y-7 print:border-0 print:bg-white print:p-0 print:shadow-none print:text-[#0F172A]"
      >
        {/* Print-Only Official Deanery Cover Header */}
        <header className="hidden print:block border-b-2 border-[#0F172A] pb-5 mb-4 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-0.5 text-right">
              <div className="text-xs font-bold text-[#334155]">بسم الله الرحمن الرحيم</div>
              <div className="text-sm font-extrabold text-[#0F172A]">{institutionLabel}</div>
              <div className="text-xs font-bold text-[#0F172A]">{unionName}</div>
            </div>
            <ItsuLogo variant="icon" className="w-16 h-16 shrink-0" />
            <div className="space-y-0.5 text-left text-xs text-[#334155]">
              <div className="font-bold text-[#0F172A]">تقرير حصاد رسمي</div>
              <div className="font-mono-tabular">الفصل: {summary.activeTermLabel}</div>
              <div className="font-mono-tabular">تاريخ الإصدار: {generatedDateLabel}</div>
            </div>
          </div>

          <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-4 text-center space-y-1.5">
            <h1 className="text-lg font-extrabold text-[#0F172A]">
              التقرير الفصلي لإنجازات {unionName}
            </h1>
            <p className="text-xs text-[#334155]">
              مرفوع إلى: السيد عميد كلية تقنية المعلومات والسيد وكيل الكلية للشؤون الطلابية
            </p>
          </div>
        </header>

        {/* Screen Report Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b itsu-border-theme pb-4 print:hidden">
          <div className="flex items-center gap-3.5 min-w-0">
            <ItsuLogo variant="icon" className="w-11 h-11 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-extrabold itsu-primary-text">
                تقرير حصاد الفصل الدراسي ({summary.activeTermLabel})
              </h2>
              <p className="text-xs itsu-neutral-text">
                {unionName} — {institutionLabel} · أرشيف ومقارنة رقمية موثّقة لعمادة الكلية
              </p>
            </div>
          </div>
          <span className="font-mono-tabular text-xs font-bold itsu-accent-text">
            {filteredEntries.length} سجل مطابق
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-xl border itsu-border-theme bg-white/70 dark:bg-[#0B1726]/70 p-4 space-y-1">
            <div className="text-xs font-semibold itsu-neutral-text flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
              <span>الفعاليات والورش</span>
            </div>
            <div className="font-display font-mono-tabular text-2xl font-extrabold itsu-primary-text">
              {summary.totalEvents}
            </div>
            <div className="text-[11px] itsu-neutral-text">
              {summary.completedEvents > 0
                ? `${summary.completedEvents} فعالية مكتملة`
                : 'محدّث تلقائياً'}
            </div>
          </div>

          <div className="rounded-xl border itsu-border-theme bg-white/70 dark:bg-[#0B1726]/70 p-4 space-y-1">
            <div className="text-xs font-semibold itsu-neutral-text flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" />
              <span>المبادرات والدورات</span>
            </div>
            <div className="font-display font-mono-tabular text-2xl font-extrabold text-[#047857] dark:text-[#34D399]">
              {summary.totalInitiatives}
            </div>
            <div className="text-[11px] itsu-neutral-text">برامج تدريبية وتطوعية</div>
          </div>

          <div className="rounded-xl border itsu-border-theme bg-white/70 dark:bg-[#0B1726]/70 p-4 space-y-1">
            <div className="text-xs font-semibold itsu-neutral-text flex items-center gap-1.5">
              <BookMarked className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />
              <span>مصادر بنك المقررات</span>
            </div>
            <div className="font-display font-mono-tabular text-2xl font-extrabold text-[#0F766E] dark:text-[#2DD4BF]">
              {loadingResources ? '—' : summary.publishedAcademicResources}
            </div>
            <div className="text-[11px] itsu-neutral-text">ملخصات ومراجع منشورة</div>
          </div>

          <div className="rounded-xl border itsu-border-theme bg-white/70 dark:bg-[#0B1726]/70 p-4 space-y-1">
            <div className="text-xs font-semibold itsu-neutral-text flex items-center gap-1.5">
              <Newspaper className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24]" />
              <span>تقارير الإنجاز والتغطيات</span>
            </div>
            <div className="font-display font-mono-tabular text-2xl font-extrabold itsu-primary-text">
              {summary.totalReports + mediaPhotos.length}
            </div>
            <div className="text-[11px] itsu-neutral-text">
              عبر {summary.activeCommitteesCount} لجان نشطة
            </div>
          </div>
        </div>

        {/* Semester Comparison & Committee Breakdown (Real Data Only, Print-Safe) */}
        <SemesterComparisonCard
          semesterRows={semesterRows}
          delta={semesterDelta}
          committeeRows={committeeRows}
        />

        {/* Indexed Archive Results Grid (Screen Only) */}
        {filteredEntries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#244166] p-8 text-center space-y-2 print:hidden">
            <h3 className="font-display text-base font-bold itsu-primary-text">
              {hasFiltersActive ? 'لا توجد نتائج تطابق الفلاتر المحددة' : 'بداية موسم جديد — الحصاد جاهز للتوثيق'}
            </h3>
            <p className="text-xs itsu-neutral-text max-w-md mx-auto leading-relaxed">
              {hasFiltersActive
                ? 'جرّب تغيير السنة أو اللجنة أو مسح كلمة البحث لعرض جميع السجلات.'
                : 'تتجمع هنا تلقائياً جميع الفعاليات والمبادرات والمصادر والتغطيات وتقارير الإنجاز فور نشرها.'}
            </p>
            {hasFiltersActive && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-2 min-h-[38px] px-4 rounded-lg itsu-btn-theme text-xs font-bold"
              >
                عرض جميع السجلات
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 print:hidden">
            {filteredEntries.slice(0, 24).map((entry) => (
              <article
                key={entry.id}
                className="rounded-xl border itsu-border-theme bg-white/85 dark:bg-[#0B1726]/80 overflow-hidden flex flex-col justify-between transition-all hover:border-[#0284C7]/60"
              >
                <div>
                  {entry.imageUrl && (
                    <div className="aspect-[16/9] w-full overflow-hidden bg-[#0F172A]">
                      <img
                        src={entry.imageUrl}
                        alt={entry.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold itsu-accent-text truncate">{entry.badgeLabel}</span>
                      <span className="font-mono-tabular itsu-neutral-text shrink-0">
                        {entry.year} · {entry.semester}
                      </span>
                    </div>
                    <h3 className="font-display text-sm font-extrabold itsu-primary-text leading-snug line-clamp-2">
                      {entry.title}
                    </h3>
                    {entry.description && (
                      <p className="text-xs itsu-neutral-text leading-relaxed line-clamp-2">
                        {entry.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-4 py-2.5 border-t itsu-border-theme flex items-center justify-between gap-2 text-[11px]">
                  <span className="itsu-neutral-text truncate">{entry.committeeName}</span>
                  {entry.externalUrl ? (
                    <a
                      href={entry.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold itsu-accent-text hover:underline shrink-0"
                    >
                      <span>فتح المرجع</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (entry.category === 'events') onNavigate('events');
                        else if (entry.category === 'initiatives') onNavigate('initiatives');
                        else if (entry.category === 'reports') onNavigate('news');
                        else if (entry.category === 'resources') onNavigate('resources');
                      }}
                      className="font-bold itsu-accent-text hover:underline shrink-0"
                    >
                      {entry.category === 'media' ? 'موثّق' : 'عرض القسم'}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Print-Only Non-Splitting Official Records Table */}
        {filteredEntries.length > 0 && (
          <section className="hidden print:block space-y-2 pt-3 border-t border-[#CBD5E1]">
            <h3 className="text-sm font-bold text-[#0F172A]">
              سجل الأنشطة والمنجزات الموثّقة ({filteredEntries.length})
            </h3>
            <table className="w-full text-right text-[11px] border-collapse border border-[#CBD5E1]">
              <thead className="bg-[#F1F5F9] text-[#0F172A]">
                <tr>
                  <th className="py-1.5 px-2 border border-[#CBD5E1] font-bold">#</th>
                  <th className="py-1.5 px-2 border border-[#CBD5E1] font-bold">الفئة</th>
                  <th className="py-1.5 px-2 border border-[#CBD5E1] font-bold">العنوان</th>
                  <th className="py-1.5 px-2 border border-[#CBD5E1] font-bold">اللجنة</th>
                  <th className="py-1.5 px-2 border border-[#CBD5E1] font-bold">الفصل / السنة</th>
                  <th className="py-1.5 px-2 border border-[#CBD5E1] font-bold">التاريخ</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.map((entry, idx) => (
                  <tr key={entry.id} className="break-inside-avoid">
                    <td className="py-1.5 px-2 border border-[#CBD5E1] font-mono-tabular text-center">
                      {idx + 1}
                    </td>
                    <td className="py-1.5 px-2 border border-[#CBD5E1] whitespace-nowrap">
                      {getArchiveCategoryLabelAr(entry.category)}
                    </td>
                    <td className="py-1.5 px-2 border border-[#CBD5E1] font-semibold">
                      {entry.title}
                    </td>
                    <td className="py-1.5 px-2 border border-[#CBD5E1] whitespace-nowrap">
                      {entry.committeeName}
                    </td>
                    <td className="py-1.5 px-2 border border-[#CBD5E1] whitespace-nowrap">
                      {entry.semester} {entry.year}
                    </td>
                    <td className="py-1.5 px-2 border border-[#CBD5E1] font-mono-tabular whitespace-nowrap">
                      {(entry.dateIso || '').slice(0, 10) || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {/* Print-friendly quick resources summary */}
        {summary.highlights.resources.length > 0 && (
          <section className="hidden print:block space-y-2 pt-3 border-t border-[#CBD5E1] break-inside-avoid">
            <h3 className="text-sm font-bold text-[#0F172A]">ملخص أحدث مصادر بنك المقررات</h3>
            <ul className="divide-y divide-[#E2E8F0] text-xs">
              {summary.highlights.resources.slice(0, 8).map((res) => (
                <li key={res.id} className="py-1.5 flex items-center justify-between">
                  <span>{res.title}</span>
                  <span>{getSemesterLabel(res.semester)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Print-Only Formal Deanery Signature Block */}
        <footer className="hidden print:block pt-8 border-t-2 border-[#0F172A] break-inside-avoid space-y-5">
          <div className="grid grid-cols-3 gap-6 text-center text-xs">
            <div className="space-y-8">
              <div className="space-y-0.5">
                <div className="font-bold text-[#0F172A]">إعداد ومراجعة</div>
                <div className="text-[11px] text-[#475569]">أمانة التوثيق والأرشيف</div>
              </div>
              <div className="border-t border-dotted border-[#64748B] pt-1 text-[11px] text-[#475569]">
                التوقيع والتاريخ
              </div>
            </div>

            <div className="space-y-8">
              <div className="space-y-0.5">
                <div className="font-bold text-[#0F172A]">اعتماد رئيس الاتحاد</div>
                <div className="text-[11px] text-[#475569]">{presidentName}</div>
              </div>
              <div className="border-t border-dotted border-[#64748B] pt-1 text-[11px] text-[#475569]">
                التوقيع والختم
              </div>
            </div>

            <div className="space-y-8">
              <div className="space-y-0.5">
                <div className="font-bold text-[#0F172A]">اعتماد عمادة الكلية</div>
                <div className="text-[11px] text-[#475569]">وكيل الشؤون الطلابية / العميد</div>
              </div>
              <div className="border-t border-dotted border-[#64748B] pt-1 text-[11px] text-[#475569]">
                التوقيع والختم الرسمي
              </div>
            </div>
          </div>

          <div className="text-center text-[10px] text-[#64748B] font-mono-tabular">
            تم توليد هذا التقرير آلياً من السجلات الموثّقة لبوابة {unionName} · {generatedDateLabel}
          </div>
        </footer>
      </div>

      {/* Lightbox for Featured Photos */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`معاينة صورة ${lightboxPhoto.title}`}
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-[70] bg-[#07111F]/80 backdrop-blur-xs p-4 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-2xl overflow-hidden bg-white dark:bg-[#0E1C2F] border border-white/15 shadow-2xl"
          >
            <div className="relative bg-[#0F172A]">
              <img
                src={lightboxPhoto.imageDataUrl}
                alt={lightboxPhoto.title}
                className="w-full max-h-[68vh] object-contain mx-auto"
              />
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="إغلاق المعاينة"
                className="absolute top-3 left-3 w-9 h-9 rounded-full bg-[#0F172A]/80 text-white flex items-center justify-center hover:bg-[#0F172A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-5 space-y-1 text-right">
              <div className="text-xs font-bold itsu-accent-text">{lightboxPhoto.projectTag}</div>
              <h3 className="font-display text-base font-extrabold itsu-primary-text">
                {lightboxPhoto.title}
              </h3>
              {lightboxPhoto.caption && (
                <p className="text-xs itsu-neutral-text leading-relaxed">{lightboxPhoto.caption}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
