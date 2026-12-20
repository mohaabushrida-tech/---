import { Award, BookMarked, BookOpen, Calendar, ExternalLink, Newspaper, Printer } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchPublicAcademicResources } from '../services/domain/committeeWorkspaceService';
import type {
  AcademicEvent,
  Committee,
  CommitteeResourceItem,
  Initiative,
  NavSection,
  NewsPost,
} from '../types/itsu';
import { buildSemesterShowcaseSummary, getSemesterLabel } from '../utils/committeeTools';
import { triggerIsolatedPrint } from '../utils/printSystem';
import { ItsuLogo } from './ItsuBrand';
import { SectionVisualBanner } from './SectionVisualBanner';

interface SemesterShowcaseSectionProps {
  activeTermLabel?: string;
  events: AcademicEvent[];
  initiatives: Initiative[];
  newsPosts: NewsPost[];
  committees: Committee[];
  onNavigate: (section: NavSection) => void;
}

export function SemesterShowcaseSection({
  activeTermLabel = '2026 / 2027',
  events,
  initiatives,
  newsPosts,
  committees,
  onNavigate,
}: SemesterShowcaseSectionProps) {
  const reportRef = useRef<HTMLDivElement | null>(null);
  const [academicResources, setAcademicResources] = useState<CommitteeResourceItem[]>([]);
  const [loadingResources, setLoadingResources] = useState(true);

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

  const hasAnyActivity =
    summary.totalEvents > 0 ||
    summary.totalInitiatives > 0 ||
    summary.totalReports > 0 ||
    summary.publishedAcademicResources > 0;

  const handlePrint = () => {
    const ok = triggerIsolatedPrint(reportRef.current, 'a4-portrait');
    if (!ok) window.print();
  };

  return (
    <div className="space-y-6">
      <SectionVisualBanner
        section="showcase"
        icon={Award}
        rightSlot={
          <button
            type="button"
            onClick={handlePrint}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-lg bg-white text-[#0F172A] text-xs font-bold hover:bg-[#F1F5F9] shadow-sm whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>طباعة التقرير الفصلي</span>
          </button>
        }
      />

      <div
        ref={reportRef}
        dir="rtl"
        className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 sm:p-8 space-y-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#203959] pb-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <ItsuLogo variant="icon" className="w-11 h-11 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                تقرير حصاد الفصل الدراسي ({summary.activeTermLabel})
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                اتحاد طلبة كلية تقنية المعلومات — جامعة سبها · ملخص عام موثّق للطلبة وعمادة الكلية
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] p-4 space-y-1">
            <div className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
              <span>الفعاليات والورش</span>
            </div>
            <div className="font-display font-mono-tabular text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
              {summary.totalEvents}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              {summary.completedEvents > 0
                ? `${summary.completedEvents} فعالية مكتملة وموثّقة`
                : 'تُحدّث تلقائياً فور التنفيذ'}
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] p-4 space-y-1">
            <div className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" />
              <span>المبادرات والدورات</span>
            </div>
            <div className="font-display font-mono-tabular text-2xl font-extrabold text-[#047857] dark:text-[#34D399]">
              {summary.totalInitiatives}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              برامج تدريبية وتطوعية
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] p-4 space-y-1">
            <div className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5">
              <BookMarked className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />
              <span>مصادر بنك المقررات</span>
            </div>
            <div className="font-display font-mono-tabular text-2xl font-extrabold text-[#0F766E] dark:text-[#2DD4BF]">
              {loadingResources ? '—' : summary.publishedAcademicResources}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              ملخصات ومراجع منشورة للطلبة
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] p-4 space-y-1">
            <div className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5">
              <Newspaper className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24]" />
              <span>تقارير الإنجاز المنشورة</span>
            </div>
            <div className="font-display font-mono-tabular text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
              {summary.totalReports}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              عبر {summary.activeCommitteesCount} لجان نشطة
            </div>
          </div>
        </div>

        {!hasAnyActivity && !loadingResources ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#244166] p-8 text-center space-y-2">
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              بداية موسم جديد — الحصاد جاهز للتوثيق
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-md mx-auto leading-relaxed">
              تتجمع في هذه الصفحة تلقائياً كل الفعاليات والمبادرات والمصادر العلمية وتقارير الإنجاز فور نشرها من لجان الاتحاد.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  أبرز الفعاليات والمبادرات
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('events')}
                  className="text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline print:hidden"
                >
                  عرض الكل
                </button>
              </div>
              <ul className="divide-y divide-[#E2E8F0] dark:divide-[#203959] border border-[#E2E8F0] dark:border-[#203959] rounded-lg text-xs">
                {[...summary.highlights.events, ...summary.highlights.initiatives]
                  .slice(0, 6)
                  .map((item) => (
                    <li key={item.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F172A] dark:text-[#E2E8F0] truncate">
                        {item.title}
                      </span>
                      <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] shrink-0">
                        {item.committeeName}
                      </span>
                    </li>
                  ))}
                {summary.highlights.events.length === 0 &&
                  summary.highlights.initiatives.length === 0 && (
                    <li className="px-3.5 py-3 text-[#64748B] dark:text-[#94A3B8]">
                      لم تُضف فعاليات أو مبادرات بعد.
                    </li>
                  )}
              </ul>
            </section>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  أحدث مصادر بنك المقررات المنشورة
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('resources')}
                  className="text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline print:hidden"
                >
                  تصفح البنك
                </button>
              </div>
              <ul className="divide-y divide-[#E2E8F0] dark:divide-[#203959] border border-[#E2E8F0] dark:border-[#203959] rounded-lg text-xs">
                {summary.highlights.resources.map((res) => (
                  <li key={res.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#0F172A] dark:text-[#E2E8F0] truncate">
                        {res.title}
                      </div>
                      <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {res.categoryTag} · {getSemesterLabel(res.semester)}
                      </div>
                    </div>
                    {res.url && (
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0369A1] dark:text-[#38BDF8] shrink-0 print:hidden"
                        aria-label={`فتح ${res.title}`}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </li>
                ))}
                {summary.highlights.resources.length === 0 && (
                  <li className="px-3.5 py-3 text-[#64748B] dark:text-[#94A3B8]">
                    لا توجد مصادر علمية منشورة بعد.
                  </li>
                )}
              </ul>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
