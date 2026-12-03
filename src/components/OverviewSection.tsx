import {
  Activity,
  ArrowLeft,
  Award,
  Camera,
  IdCard,
  LogIn,
  Maximize2,
  MessageSquareWarning,
  Newspaper,
  Pin,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import heroCampusImg from '../assets/images/hero_itsu_campus_1795699900789.jpg';
import type { BrandIdentityConfig, MediaPhoto, NavSection, NewsPost } from '../types/itsu';
import type { MonthlyPerformanceReport } from '../utils/metrics';
import { CommitteeMarker } from './CommitteeMarker';
import { EmptyState } from './EmptyState';

interface OverviewSectionProps {
  isSignedIn: boolean;
  isApprovedMember: boolean;
  activeCommitteesCount: number;
  activeTermLabel?: string;
  mediaPhotos: MediaPhoto[];
  newsPosts?: NewsPost[];
  brandIdentity?: BrandIdentityConfig;
  report: MonthlyPerformanceReport;
  onNavigate: (section: NavSection) => void;
  onRequireAuth: () => void;
}

const HERO_CAMPUS_IMAGE = heroCampusImg;

export function OverviewSection({
  isSignedIn,
  isApprovedMember,
  activeCommitteesCount,
  activeTermLabel,
  mediaPhotos,
  newsPosts = [],
  brandIdentity,
  report,
  onNavigate,
  onRequireAuth,
}: OverviewSectionProps) {
  const [selectedPhoto, setSelectedPhoto] = useState<MediaPhoto | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const resolvedTerm = activeTermLabel?.trim() || '2026 / 2027';
  const unionDisplayTitle =
    brandIdentity?.unionName?.trim() || 'اتحاد طلبة كلية تقنية المعلومات';
  const institutionLabel =
    brandIdentity?.institutionLabel?.trim() || 'كلية تقنية المعلومات';
  const brandCode = brandIdentity?.unionCode?.trim() || 'ITSU';

  const latestNews = useMemo(() => {
    return newsPosts
      .slice()
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.createdAt.localeCompare(a.createdAt);
      })
      .slice(0, 3);
  }, [newsPosts]);

  const featuredPhotos = mediaPhotos.filter((p) => p.isFeaturedPublic);
  const leadPhoto = featuredPhotos[0] ?? null;
  const secondaryPhotos = featuredPhotos.slice(1);
  const isFreshSemester =
    report.totalTasksCount === 0 && report.executedEventsCount === 0 && report.totalBeneficiaries === 0;

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Focused Asymmetric Institutional Editorial Hero */}
      <section className="relative overflow-hidden bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-8 lg:p-10 shadow-[0_1px_3px_rgba(15,23,42,0.04)] grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-stretch">
        <div
          className="pointer-events-none absolute top-0 right-0 w-36 h-36 itsu-dot-grid-sky opacity-60"
          aria-hidden="true"
        />
        <div className="relative lg:col-span-7 flex flex-col justify-between gap-6 sm:gap-8">
          <div className="space-y-4 sm:space-y-5">
            <div className="text-xs sm:text-[13px] font-semibold text-[#0369A1]">
              {institutionLabel} · الفصل الدراسي {resolvedTerm}
            </div>

            <h1 className="font-display text-[1.75rem] sm:text-5xl font-extrabold text-[#0F172A] leading-[1.2] text-balance">
              {unionDisplayTitle}
            </h1>

            <p className="text-sm sm:text-base lg:text-[17px] text-[#475569] leading-relaxed max-w-2xl">
              البوابة الرسمية لإدارة الأنشطة الأكاديمية، ومؤشرات إنجاز اللجان، والعضوية والمبادرات الطلابية برقم القيد، مع نافذة شكاوى سرية وتغطيات إعلامية موثقة.
            </p>

            {/* Clear Focal Hierarchy: 1 Dominant Emerald Join/Card CTA + 1 Crisp Secondary Action */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('membership')}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <IdCard className="w-4 h-4" aria-hidden="true" />
                <span>{isApprovedMember ? 'بطاقتي الرقمية' : 'استمارة التسجيل والعضوية'}</span>
              </button>

              {!isSignedIn ? (
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-white border border-[#CBD5E1] hover:border-[#0284C7] hover:text-[#0369A1] text-[#0F172A] text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                  <span>دخول الأعضاء والمبادرات</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('events')}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-white border border-[#CBD5E1] hover:border-[#0284C7] hover:text-[#0369A1] text-[#0F172A] text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <span>استعراض الفعاليات</span>
                </button>
              )}
            </div>
          </div>

          <div className="pt-4 sm:pt-5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 sm:gap-4 text-xs sm:text-[13px] text-[#475569]">
            <div className="flex flex-wrap items-center gap-x-3.5 sm:gap-x-5 gap-y-1.5">
              <span>
                الهوية المعتمدة:{' '}
                <strong className="font-mono-tabular text-[#0F172A]">{brandCode} · 2026</strong>
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-[#CBD5E1]">|</span>
              <span>
                اللجان الفعّالة:{' '}
                <strong className="font-mono-tabular text-[#0F172A]">{activeCommitteesCount}</strong> لجان
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-[#CBD5E1]">|</span>
              <span>
                الإنجاز العام:{' '}
                <strong className="font-mono-tabular text-[#047857]">
                  {report.activityAndCompletionRate}%
                </strong>
              </span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('support')}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0369A1] hover:underline whitespace-nowrap"
            >
              <MessageSquareWarning className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تقديم شكوى أو مقترح سري</span>
            </button>
          </div>
        </div>

        {/* Clean Hero Editorial Frame */}
        <div className="lg:col-span-5">
          <div className="relative h-full min-h-[210px] sm:min-h-[260px] lg:min-h-[340px] rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#0F172A]">
            {!heroImgFailed ? (
              <img
                src={HERO_CAMPUS_IMAGE}
                alt="طلبة كلية تقنية المعلومات خلال جلسة عمل ومشاريع تقنية داخل الحرم الجامعي"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-8 text-center text-sm text-slate-300">
                كلية تقنية المعلومات — مركز الأنشطة والمشاريع الطلابية
              </div>
            )}
            <div
              className="pointer-events-none absolute top-0 left-0 w-24 h-24 itsu-dot-grid opacity-45"
              aria-hidden="true"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-[#0F172A]/25 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute bottom-0 right-0 left-0 p-4 sm:p-6 text-white space-y-1">
              <div className="text-xs font-semibold text-[#7DD3FC]">
                بوابة {institutionLabel} · {brandCode}
              </div>
              <div className="font-display text-sm sm:text-lg font-bold leading-snug">
                الحرم الجامعي · مشاريع وأنشطة الطلبة
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* First-Visit Orientation Strip */}
      <section
        aria-label="دليل البداية السريع للطلبة"
        className="bg-white border border-[#E2E8F0] rounded-xl grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-[#E2E8F0]"
      >
        <button
          type="button"
          onClick={() => onNavigate('guide')}
          className="p-5 text-right hover:bg-[#F8FAFC] transition-colors space-y-1.5 group"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono-tabular font-bold text-[#0369A1]">01</span>
            <span className="text-[#0369A1] font-semibold group-hover:underline">استعرض الدليل</span>
          </div>
          <div className="font-display text-[15px] font-bold text-[#0F172A]">
            تعرّف على اللجان واللوائح
          </div>
          <p className="text-[13px] text-[#475569] leading-relaxed">
            هيكل اللجان التطوعية، الساعات المكتبية، والتحقق الفوري من صلاحية البطاقات.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('initiatives')}
          className="p-5 text-right hover:bg-[#F8FAFC] transition-colors space-y-1.5 group"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono-tabular font-bold text-[#0369A1]">02</span>
            <span className="text-[#0369A1] font-semibold group-hover:underline">المبادرات والدورات</span>
          </div>
          <div className="font-display text-[15px] font-bold text-[#0F172A]">
            سجّل برقم القيد فقط
          </div>
          <p className="text-[13px] text-[#475569] leading-relaxed">
            قدّم في الورش والمسابقات بالاسم ورقم القيد والهاتف دون إنشاء كلمة مرور.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('events')}
          className="p-5 text-right hover:bg-[#F8FAFC] transition-colors space-y-1.5 group"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono-tabular font-bold text-[#0369A1]">03</span>
            <span className="text-[#0369A1] font-semibold group-hover:underline">جدول الأنشطة</span>
          </div>
          <div className="font-display text-[15px] font-bold text-[#0F172A]">
            احجز مقعدك وشارك بالتقييم
          </div>
          <p className="text-[13px] text-[#475569] leading-relaxed">
            احضر الندوات والمسابقات وقيّم جودة التنفيذ لرفع مؤشر رضا الطلبة بالكلية.
          </p>
        </button>
      </section>

      {/* Latest Official News & Statements Strip */}
      <section aria-label="آخر الأخبار والبيانات الرسمية" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
          <div>
            <div className="text-[13px] font-semibold text-[#0369A1] mb-1">
              المركز الإعلامي والقرارات الطلابية
            </div>
            <h2 className="font-display text-2xl font-bold text-[#0F172A]">
              آخر الأخبار والبيانات الرسمية
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('news')}
            className="min-h-[44px] inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0369A1] hover:underline self-start sm:self-auto"
          >
            <span>تصفح كافة الأخبار والبيانات ({newsPosts.length})</span>
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {latestNews.length === 0 ? (
          <EmptyState
            icon={Newspaper}
            title="بوابة الأخبار والبيانات الرسمية"
            description="ستظهر هنا القرارات الرسمية للاتحاد وإعلانات المسابقات والنتائج فور اعتمادها ونشرها من رئاسة الاتحاد ومنسقي اللجان."
            actionLabel="زيارة قسم الأخبار"
            onAction={() => onNavigate('news')}
            secondaryActionLabel="استعراض الفعاليات"
            onSecondaryAction={() => onNavigate('events')}
            compact
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {latestNews.map((post) => (
              <article
                key={post.id}
                className="bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] transition-colors rounded-xl p-5 flex flex-col justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#475569]">
                    <span className="font-semibold text-[#0369A1] inline-flex items-center gap-1">
                      {post.isPinned && (
                        <Pin className="w-3 h-3 text-[#047857]" aria-hidden="true" />
                      )}
                      <span>{post.category}</span>
                    </span>
                    <span className="font-mono-tabular">{post.createdAt.slice(0, 10)}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0F172A] leading-snug line-clamp-2">
                    {post.title}
                  </h3>
                  <p className="text-[13px] text-[#475569] leading-relaxed line-clamp-3">
                    {post.summary}
                  </p>
                </div>
                <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#475569]">
                  <span className="truncate">{post.committeeName || post.authorName}</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('news')}
                    className="font-semibold text-[#0369A1] hover:underline shrink-0"
                  >
                    اقرأ التفاصيل
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Architectural Full-Width KPI Ledger */}
      <section aria-label="ملخص مؤشرات الأداء الشهرية" className="space-y-3">
        {isFreshSemester && (
          <div className="px-4 py-2.5 rounded-lg bg-[#F0F9FF] border border-[#BAE6FD] flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#0369A1]">
            <span className="font-semibold">
              افتتاح الفصل {resolvedTerm}: تبدأ المؤشرات من الصفر وتُحتسب تلقائياً فور اعتماد مهام اللجان والفعاليات المنفذة.
            </span>
            <span className="font-mono-tabular text-xs font-bold">
              {activeCommitteesCount} لجان جاهزة للتنفيذ
            </span>
          </div>
        )}

        <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-[#E2E8F0]">
          <article className="p-6 space-y-3">
            <div className="flex items-center justify-between text-[13px] text-[#475569]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0369A1]">
                <Activity className="w-4 h-4" aria-hidden="true" />
                <span>01 · النشاط والإنجاز</span>
              </span>
              <span className="font-mono-tabular text-xs">{resolvedTerm}</span>
            </div>
            <div className="font-mono-tabular text-3xl sm:text-4xl font-bold text-[#0F172A]">
              {report.activityAndCompletionRate}%
            </div>
            <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0284C7] transition-all duration-300"
                style={{ width: `${report.activityAndCompletionRate}%` }}
              />
            </div>
            <p className="text-[13px] text-[#475569] leading-relaxed">
              المهام المكتملة{' '}
              <span className="font-mono-tabular font-semibold text-[#0F172A]">
                {report.completedTasksCount}
              </span>{' '}
              من <span className="font-mono-tabular">{report.totalTasksCount}</span> · الفعاليات المنفذة{' '}
              <span className="font-mono-tabular font-semibold text-[#0F172A]">
                {report.executedEventsCount}
              </span>
            </p>
          </article>

          <article className="p-6 space-y-3">
            <div className="flex items-center justify-between text-[13px] text-[#475569]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0369A1]">
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>02 · الحضور والمشاركة</span>
              </span>
              <span className="font-mono-tabular text-xs">{report.attendanceReachRate}% وصول</span>
            </div>
            <div className="text-3xl sm:text-4xl font-bold text-[#0F172A] flex items-baseline gap-2">
              <span className="font-mono-tabular">{report.totalBeneficiaries}</span>
              <span className="font-display text-lg font-bold text-[#475569]">طالب</span>
            </div>
            <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0F172A] transition-all duration-300"
                style={{ width: `${report.attendanceReachRate}%` }}
              />
            </div>
            <p className="text-[13px] text-[#475569] leading-relaxed">
              إجمالي المستفيدين من الندوات والورش والمسابقات الأكاديمية بالكلية
            </p>
          </article>

          <article className="p-6 space-y-3">
            <div className="flex items-center justify-between text-[13px] text-[#475569]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#047857]">
                <Award className="w-4 h-4" aria-hidden="true" />
                <span>03 · رضا المشاركين</span>
              </span>
              <span className="font-mono-tabular text-xs">{report.satisfactionPercentage}%</span>
            </div>
            <div className="font-mono-tabular text-3xl sm:text-4xl font-bold text-[#0F172A]">
              <span dir="ltr" className="inline-block">
                {report.averageSatisfactionScore} / 5
              </span>
            </div>
            <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#10B981] transition-all duration-300"
                style={{ width: `${report.satisfactionPercentage}%` }}
              />
            </div>
            <p className="text-[13px] text-[#475569] leading-relaxed">
              {report.ratingsCount === 0
                ? 'لا توجد تقييمات طلابية موثقة بعد'
                : 'متوسط تقييم الطلبة المشاركين في استبيانات الفعاليات الموثقة'}
            </p>
          </article>
        </div>
      </section>

      {/* Section 01: Monthly Committees Performance Ledger */}
      <section aria-label="التقارير الشهرية ومؤشرات الإنجاز" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
          <div>
            <div className="text-[13px] font-semibold text-[#0369A1] mb-1">
              التقرير الشهري المعتمد
            </div>
            <h2 className="font-display text-2xl font-bold text-[#0F172A]">
              مؤشرات إنجاز اللجان الفعّالة
            </h2>
          </div>
          <span className="font-mono-tabular text-[13px] text-[#475569]">
            {activeCommitteesCount} لجان نشطة · {resolvedTerm}
          </span>
        </div>

        {/* Mobile Card View for Committee Performance (Zero horizontal scroll on phones) */}
        <div className="md:hidden bg-white border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] divide-y divide-[#E2E8F0]">
          {report.committeeRows.map((row) => (
            <div key={row.committeeId} className="p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <CommitteeMarker
                  committeeId={row.committeeId}
                  committeeName={row.committeeName}
                  compact
                />
                <span className="font-mono-tabular text-sm font-bold text-[#0F172A] shrink-0">
                  {row.completionRate}%
                </span>
              </div>
              <div className="w-full h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    row.completionRate >= 70 ? 'bg-[#047857]' : 'bg-[#0284C7]'
                  }`}
                  style={{ width: `${row.completionRate}%` }}
                />
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 text-xs text-[#475569]">
                <div>
                  الهدف: <strong className="font-mono-tabular text-[#0F172A]">{row.plannedGoal}</strong>
                </div>
                <div>
                  المكتملة: <strong className="font-mono-tabular text-[#047857]">{row.completedTasks}</strong>
                </div>
                <div>
                  الفعاليات: <strong className="font-mono-tabular text-[#0F172A]">{row.eventsCount}</strong>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Ledger Table */}
        <div className="hidden md:block overflow-x-auto bg-white border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <table className="w-full text-right text-sm border-collapse">
            <thead className="bg-[#0F172A] text-white text-[13px]">
              <tr>
                <th className="py-3.5 px-5 font-semibold">اللجنة الفعّالة</th>
                <th className="py-3.5 px-4 font-semibold">الهدف الشهري</th>
                <th className="py-3.5 px-4 font-semibold">مهام مكتملة</th>
                <th className="py-3.5 px-4 font-semibold">الفعاليات</th>
                <th className="py-3.5 px-5 font-semibold">نسبة الإنجاز</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {report.committeeRows.map((row) => (
                <tr key={row.committeeId} className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="py-3.5 px-5">
                    <CommitteeMarker
                      committeeId={row.committeeId}
                      committeeName={row.committeeName}
                      compact
                    />
                  </td>
                  <td className="py-3.5 px-4 font-mono-tabular text-[#475569]">{row.plannedGoal}</td>
                  <td className="py-3.5 px-4 font-mono-tabular text-[#047857] font-semibold">
                    {row.completedTasks}
                  </td>
                  <td className="py-3.5 px-4 font-mono-tabular text-[#0F172A]">{row.eventsCount}</td>
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-3 min-w-[120px]">
                      <div className="flex-1 h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            row.completionRate >= 70 ? 'bg-[#047857]' : 'bg-[#0284C7]'
                          }`}
                          style={{ width: `${row.completionRate}%` }}
                        />
                      </div>
                      <span className="font-mono-tabular text-[13px] font-bold text-[#0F172A] w-10 text-left">
                        {row.completionRate}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 02: Curated Media Showcase (Lead + Secondary Grid) */}
      <section aria-label="صور المشاريع والأنشطة المختارة" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
          <div>
            <div className="text-[13px] font-semibold text-[#0369A1] mb-1">
              توثيق فريق الإعلام
            </div>
            <h2 className="font-display text-2xl font-bold text-[#0F172A]">
              معرض مشاريع وأنشطة الاتحاد
            </h2>
          </div>
          <span className="font-mono-tabular text-[13px] text-[#475569]">
            {featuredPhotos.length === 1
              ? 'مشروع واحد منشور'
              : featuredPhotos.length === 2
                ? 'مشروعان منشوران'
                : `${featuredPhotos.length} مشاريع منشورة`}
          </span>
        </div>

        {featuredPhotos.length === 0 ? (
          <EmptyState
            icon={Camera}
            title="معرض التوثيق الإعلامي جاهز لأولى المشاريع"
            description="ستظهر هنا تغطيات الورش التقنية والمعارض والمسابقات فور نشرها من لجنة الإعلام والهوية البصرية في الاتحاد."
            actionLabel="تصفح المبادرات والدورات"
            onAction={() => onNavigate('initiatives')}
            secondaryActionLabel="جدول الفعاليات"
            onSecondaryAction={() => onNavigate('events')}
          />
        ) : (
          <div className="space-y-6">
            {/* Lead Featured Story */}
            {leadPhoto && (
              <article className="bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] transition-colors rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)] grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <button
                  type="button"
                  onClick={() => setSelectedPhoto(leadPhoto)}
                  className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto lg:min-h-[300px] bg-[#0F172A] overflow-hidden group text-right focus-visible:outline-2 focus-visible:outline-[#0284C7]"
                  aria-label={`تكبير صورة ${leadPhoto.title}`}
                >
                  <img
                    src={leadPhoto.imageDataUrl}
                    alt={leadPhoto.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  />
                  <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0F172A]/85 text-white text-xs font-medium">
                    <Maximize2 className="w-3 h-3" aria-hidden="true" />
                    <span>تكبير</span>
                  </span>
                </button>

                <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div className="space-y-3">
                    <div className="text-[13px] text-[#475569] flex items-center gap-2">
                      <span className="font-semibold text-[#0369A1]">{leadPhoto.projectTag}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{leadPhoto.createdAt.slice(0, 10)}</span>
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A] leading-snug">
                      {leadPhoto.title}
                    </h3>
                    <p className="text-sm text-[#475569] leading-relaxed">
                      {leadPhoto.caption}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-[13px] text-[#475569]">
                    <span>{leadPhoto.uploaderName}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedPhoto(leadPhoto)}
                      className="font-semibold text-[#0369A1] hover:underline"
                    >
                      عرض التوثيق
                    </button>
                  </div>
                </div>
              </article>
            )}

            {/* Secondary Grid */}
            {secondaryPhotos.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {secondaryPhotos.map((photo) => (
                  <article
                    key={photo.id}
                    className="group bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] transition-colors rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedPhoto(photo)}
                        className="relative block w-full aspect-[16/10] bg-[#0F172A] overflow-hidden text-right focus-visible:outline-2 focus-visible:outline-[#0284C7]"
                        aria-label={`تكبير صورة ${photo.title}`}
                      >
                        <img
                          src={photo.imageDataUrl}
                          alt={photo.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                        />
                        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0F172A]/85 text-white text-xs font-medium">
                          <Maximize2 className="w-3 h-3" aria-hidden="true" />
                          <span>تكبير</span>
                        </span>
                      </button>

                      <div className="p-5 sm:p-6 space-y-2">
                        <div className="text-[13px] text-[#475569] flex items-center gap-2">
                          <span className="font-semibold text-[#0369A1]">{photo.projectTag}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{photo.createdAt.slice(0, 10)}</span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#0F172A] leading-snug">
                          {photo.title}
                        </h3>
                        <p className="text-[13px] sm:text-sm text-[#475569] leading-relaxed">
                          {photo.caption}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 sm:px-6 py-3.5 border-t border-[#E2E8F0] flex items-center justify-between text-[13px] text-[#475569]">
                      <span>{photo.uploaderName}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedPhoto(photo)}
                        className="font-medium text-[#0369A1] hover:underline"
                      >
                        معاينة
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Lightbox Modal */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-photo-title"
          onClick={() => setSelectedPhoto(null)}
        >
          <div
            className="itsu-sheet-enter bg-white border border-[#E2E8F0] rounded-t-2xl sm:rounded-xl max-w-3xl w-full overflow-hidden pb-[env(safe-area-inset-bottom)] sm:pb-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto mt-2.5 sm:hidden" aria-hidden="true" />
            <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[#E2E8F0]">
              <div>
                <div className="text-xs font-semibold text-[#0369A1]">
                  {selectedPhoto.projectTag}
                </div>
                <h3 id="lightbox-photo-title" className="font-display text-base sm:text-lg font-bold text-[#0F172A]">
                  {selectedPhoto.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPhoto(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                aria-label="إغلاق عرض الصورة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-[#0F172A] flex items-center justify-center max-h-[55dvh] sm:max-h-[60vh] overflow-hidden">
              <img
                src={selectedPhoto.imageDataUrl}
                alt={selectedPhoto.title}
                referrerPolicy="no-referrer"
                className="w-full h-full max-h-[55dvh] sm:max-h-[60vh] object-contain"
              />
            </div>
            <div className="p-5 sm:p-6 space-y-3">
              <p className="text-sm text-[#0F172A] leading-relaxed">{selectedPhoto.caption}</p>
              <div className="flex items-center justify-between text-[13px] text-[#475569] pt-3 border-t border-[#E2E8F0]">
                <span>عدسة وتوثيق: {selectedPhoto.uploaderName}</span>
                <span className="font-mono-tabular">{selectedPhoto.createdAt.slice(0, 10)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
