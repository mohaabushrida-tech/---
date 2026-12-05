import {
  Activity,
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  Camera,
  Compass,
  GraduationCap,
  IdCard,
  LogIn,
  Maximize2,
  Megaphone,
  MessageSquareWarning,
  Newspaper,
  Pin,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import heroCampusImg from '../assets/images/hero_itsu_campus_1795699900789.jpg';
import type {
  BrandIdentityConfig,
  Committee,
  CouncilProfile,
  MediaPhoto,
  NavSection,
  NewsCategory,
  NewsPost,
  UnionSettings,
} from '../types/itsu';
import {
  resolvePublicMetricsDisplay,
  type MonthlyPerformanceReport,
} from '../utils/metrics';
import { CommitteeMarker } from './CommitteeMarker';
import { EmptyState } from './EmptyState';
import { PortalPathsStrip } from './ExplanatoryVisuals';

interface OverviewSectionProps {
  isSignedIn: boolean;
  isApprovedMember: boolean;
  committees: Committee[];
  councilProfiles?: CouncilProfile[];
  activeTermLabel?: string;
  mediaPhotos: MediaPhoto[];
  newsPosts?: NewsPost[];
  brandIdentity?: BrandIdentityConfig;
  unionSettings?: UnionSettings;
  report: MonthlyPerformanceReport;
  onNavigate: (section: NavSection) => void;
  onRequireAuth: () => void;
}

const HERO_CAMPUS_IMAGE = heroCampusImg;

function getNewsCategoryVisual(category: NewsCategory) {
  switch (category) {
    case 'بيان رسمي':
      return { icon: Megaphone, bg: 'bg-[#F0F9FF]', border: 'border-[#BAE6FD]', text: 'text-[#0369A1]' };
    case 'إعلان أكاديمي':
      return { icon: GraduationCap, bg: 'bg-[#ECFDF5]', border: 'border-[#A7F3D0]', text: 'text-[#047857]' };
    case 'تقرير إنجاز':
      return { icon: Award, bg: 'bg-[#F1F5F9]', border: 'border-[#CBD5E1]', text: 'text-[#0F172A]' };
    case 'خبر طلابي':
    default:
      return { icon: Newspaper, bg: 'bg-[#F0F9FF]', border: 'border-[#BAE6FD]', text: 'text-[#0284C7]' };
  }
}

export function OverviewSection({
  isSignedIn,
  isApprovedMember,
  committees,
  councilProfiles = [],
  activeTermLabel,
  mediaPhotos,
  newsPosts = [],
  brandIdentity,
  unionSettings,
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

  const activeCommittees = useMemo(
    () =>
      committees
        .filter((c) => c.isActive !== false)
        .slice()
        .sort((a, b) => a.order - b.order),
    [committees]
  );

  const latestNews = useMemo(() => {
    return newsPosts
      .slice()
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.createdAt.localeCompare(a.createdAt);
      })
      .slice(0, 3);
  }, [newsPosts]);

  const resolvedMetrics = useMemo(
    () => resolvePublicMetricsDisplay(report, unionSettings),
    [report, unionSettings]
  );

  const featuredPhotos = mediaPhotos.filter((p) => p.isFeaturedPublic);
  const leadPhoto = featuredPhotos[0] ?? null;
  const secondaryPhotos = featuredPhotos.slice(1);

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Clean Student-First Welcome Hero */}
      <section className="relative overflow-hidden bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-8 lg:p-10 shadow-[0_1px_3px_rgba(15,23,42,0.04)] grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-stretch">
        <div
          className="pointer-events-none absolute top-0 right-0 w-36 h-36 itsu-dot-grid-sky opacity-60"
          aria-hidden="true"
        />
        <div className="relative lg:col-span-7 flex flex-col justify-between gap-6 sm:gap-8">
          <div className="space-y-4">
            <div className="text-xs sm:text-[13px] font-semibold text-[#0369A1]">
              {institutionLabel} · {resolvedTerm}
            </div>

            <h1 className="font-display text-[1.75rem] sm:text-5xl font-extrabold text-[#0F172A] leading-[1.2] text-balance">
              {unionDisplayTitle}
            </h1>

            <p className="text-sm sm:text-base text-[#475569] leading-relaxed max-w-xl">
              أخبار الكلية وفعالياتها، الدورات برقم القيد، وطلبات العضوية والشكاوى السرية في مكان واحد.
            </p>

            {/* Clear Focal Hierarchy: 1 Primary Join/Card CTA + 1 Clear Secondary CTA */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('membership')}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <IdCard className="w-4 h-4" aria-hidden="true" />
                <span>{isApprovedMember ? 'بطاقتي الرقمية' : 'طلب عضوية الاتحاد'}</span>
              </button>

              {!isSignedIn ? (
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-white border border-[#CBD5E1] hover:border-[#0284C7] hover:text-[#0369A1] text-[#0F172A] text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                  <span>دخول الأعضاء أو برقم القيد</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('initiatives')}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-white border border-[#CBD5E1] hover:border-[#0284C7] hover:text-[#0369A1] text-[#0F172A] text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                  <span>المبادرات والدورات</span>
                </button>
              )}
            </div>
          </div>

          <div className="pt-4 sm:pt-5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 sm:gap-4 text-xs sm:text-[13px] text-[#475569]">
            <div className="flex flex-wrap items-center gap-x-3.5 sm:gap-x-5 gap-y-1.5">
              <span>
                الهوية المعتمدة:{' '}
                <strong className="font-mono-tabular text-[#0F172A]">{brandCode}</strong>
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-[#CBD5E1]">|</span>
              <span>
                اللجان الفعّالة:{' '}
                <strong className="font-mono-tabular text-[#0F172A]">
                  {activeCommittees.length}
                </strong>{' '}
                لجان
              </span>
              {councilProfiles.length > 0 && (
                <>
                  <span aria-hidden="true" className="hidden sm:inline text-[#CBD5E1]">|</span>
                  <span>
                    أعضاء الدليل:{' '}
                    <strong className="font-mono-tabular text-[#0F172A]">
                      {councilProfiles.length}
                    </strong>
                  </span>
                </>
              )}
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
          <div className="relative h-full min-h-[210px] sm:min-h-[260px] lg:min-h-[320px] rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#0F172A]">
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
                الحرم الجامعي · خدمات وأنشطة الطلبة
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Fast Student Quick-Access Grid with Icon Tiles */}
      <section aria-label="الوصول السريع لأقسام البوابة" className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <button
            type="button"
            onClick={() => onNavigate('news')}
            className="bg-white border border-[#E2E8F0] hover:border-[#0284C7] rounded-xl p-4 text-right transition-colors space-y-3 group"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] text-[#0369A1] flex items-center justify-center">
                <Newspaper className="w-5 h-5" aria-hidden="true" />
              </div>
              <ArrowLeft className="w-4 h-4 text-[#94A3B8] group-hover:text-[#0284C7] transition-colors" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="font-display text-sm font-bold text-[#0F172A]">الأخبار والبيانات</div>
              <p className="text-xs text-[#475569] leading-relaxed">
                إعلانات الكلية وقرارات الاتحاد.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('initiatives')}
            className="bg-white border border-[#E2E8F0] hover:border-[#047857] rounded-xl p-4 text-right transition-colors space-y-3 group"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] flex items-center justify-center">
                <BookOpen className="w-5 h-5" aria-hidden="true" />
              </div>
              <ArrowLeft className="w-4 h-4 text-[#94A3B8] group-hover:text-[#047857] transition-colors" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="font-display text-sm font-bold text-[#0F172A]">الدورات والمبادرات</div>
              <p className="text-xs text-[#475569] leading-relaxed">
                سجّل وتابع بطاقتك برقم القيد.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('events')}
            className="bg-white border border-[#E2E8F0] hover:border-[#0284C7] rounded-xl p-4 text-right transition-colors space-y-3 group"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] text-[#0369A1] flex items-center justify-center">
                <Calendar className="w-5 h-5" aria-hidden="true" />
              </div>
              <ArrowLeft className="w-4 h-4 text-[#94A3B8] group-hover:text-[#0284C7] transition-colors" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="font-display text-sm font-bold text-[#0F172A]">الفعاليات والورش</div>
              <p className="text-xs text-[#475569] leading-relaxed">
                احجز مقعدك في الندوات القادمة.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('guide')}
            className="bg-white border border-[#E2E8F0] hover:border-[#0284C7] rounded-xl p-4 text-right transition-colors space-y-3 group"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] text-[#0369A1] flex items-center justify-center">
                <Compass className="w-5 h-5" aria-hidden="true" />
              </div>
              <ArrowLeft className="w-4 h-4 text-[#94A3B8] group-hover:text-[#0284C7] transition-colors" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="font-display text-sm font-bold text-[#0F172A]">دليل الاتحاد والتحقق</div>
              <p className="text-xs text-[#475569] leading-relaxed">
                اللوائح واللجان وفحص البطاقات.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('support')}
            className="bg-white border border-[#E2E8F0] hover:border-[#0F172A] rounded-xl p-4 text-right transition-colors space-y-3 group sm:col-span-2 lg:col-span-1"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] text-[#0F172A] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <ArrowLeft className="w-4 h-4 text-[#94A3B8] group-hover:text-[#0F172A] transition-colors" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="font-display text-sm font-bold text-[#0F172A]">الشكاوى السرية</div>
              <p className="text-xs text-[#475569] leading-relaxed">
                أرسل وتابع الرد برقم الإيصال.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Clear 3-Path Explanatory Strip */}
      <PortalPathsStrip
        onNavigate={onNavigate}
        onRequireAuth={onRequireAuth}
        isSignedIn={isSignedIn}
      />

      {/* Latest Official News & Statements (Visual & Approachable) */}
      <section aria-label="آخر الأخبار والبيانات الرسمية" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
          <div>
            <div className="text-[13px] font-semibold text-[#0369A1] mb-1">
              لجميع طلبة الكلية
            </div>
            <h2 className="font-display text-2xl font-bold text-[#0F172A]">
              آخر الأخبار والبيانات
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('news')}
            className="min-h-[44px] inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0369A1] hover:underline self-start sm:self-auto"
          >
            <span>عرض جميع الأخبار ({newsPosts.length})</span>
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {latestNews.length === 0 ? (
          <EmptyState
            icon={Newspaper}
            illustration="news"
            title="مركز أخبار الطلبة"
            description="تُنشر هنا أخبار الكلية وبيانات الاتحاد وإعلانات الورش والنتائج فور اعتمادها."
            actionLabel="زيارة قسم الأخبار"
            onAction={() => onNavigate('news')}
            secondaryActionLabel="استعراض الفعاليات"
            onSecondaryAction={() => onNavigate('events')}
            compact
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {latestNews.map((post) => {
              const catVis = getNewsCategoryVisual(post.category);
              const CatIcon = catVis.icon;
              return (
                <article
                  key={post.id}
                  className="bg-white border border-[#E2E8F0] hover:border-[#0284C7] transition-colors rounded-xl overflow-hidden flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                >
                  <div>
                    {post.imageDataUrl ? (
                      <button
                        type="button"
                        onClick={() => onNavigate('news')}
                        className="block w-full aspect-[16/9] bg-[#F1F5F9] overflow-hidden"
                        aria-label={`اقرأ خبر ${post.title}`}
                      >
                        <img
                          src={post.imageDataUrl}
                          alt={post.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ) : (
                      <div className={`px-5 py-3 border-b ${catVis.border} ${catVis.bg} flex items-center justify-between`}>
                        <div className={`inline-flex items-center gap-2 text-xs font-bold ${catVis.text}`}>
                          <CatIcon className="w-4 h-4" aria-hidden="true" />
                          <span>{post.category}</span>
                        </div>
                        <span className="font-mono-tabular text-[11px] text-[#475569]">
                          {post.createdAt.slice(0, 10)}
                        </span>
                      </div>
                    )}
                    <div className="p-5 pb-0 space-y-2.5">
                      {post.imageDataUrl && (
                        <div className="flex items-center justify-between gap-2 text-xs text-[#475569]">
                          <span className="font-semibold text-[#0369A1] inline-flex items-center gap-1">
                            {post.isPinned && (
                              <Pin className="w-3 h-3 text-[#047857]" aria-hidden="true" />
                            )}
                            <span>{post.category}</span>
                          </span>
                          <span className="font-mono-tabular">{post.createdAt.slice(0, 10)}</span>
                        </div>
                      )}
                      <h3 className="font-display text-base font-bold text-[#0F172A] leading-snug line-clamp-2">
                        {post.title}
                      </h3>
                      <p className="text-[13px] text-[#475569] leading-relaxed line-clamp-3">
                        {post.summary}
                      </p>
                    </div>
                  </div>
                  <div className="mx-5 mb-5 mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#475569]">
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
              );
            })}
          </div>
        )}
      </section>

      {/* Friendly Student Committees Directory Strip (No confusing 0% tables upfront) */}
      <section aria-label="لجان الاتحاد التطوعية" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
          <div>
            <div className="text-[13px] font-semibold text-[#0369A1] mb-1">
              هيكل العمل التطوعي
            </div>
            <h2 className="font-display text-2xl font-bold text-[#0F172A]">
              لجان الاتحاد ومجالاتها
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('guide')}
            className="min-h-[44px] inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0369A1] hover:underline self-start sm:self-auto"
          >
            <span>تعرّف على اللجان والضوابط في الدليل</span>
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeCommittees.map((committee) => (
            <article
              key={committee.id}
              className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-3 hover:border-[#CBD5E1] transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <CommitteeMarker
                    committeeId={committee.id}
                    committeeName={committee.name}
                    compact
                  />
                  <span className="text-[11px] font-semibold text-[#047857]">لجنة نشطة</span>
                </div>
                <p className="text-[13px] text-[#475569] leading-relaxed">
                  {committee.description}
                </p>
              </div>
              <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-xs text-[#475569]">
                <span>
                  المنسق: <strong className="text-[#0F172A]">{committee.headName}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('membership')}
                  className="font-semibold text-[#0369A1] hover:underline"
                >
                  انضم للجنة
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Optional Editable Union Impact Summary (Shown ONLY when configured or live data exists) */}
      {resolvedMetrics.isVisibleOnOverview && (
        <section aria-label={resolvedMetrics.headline} className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
            <div>
              <div className="text-[13px] font-semibold text-[#0369A1] mb-1">
                {resolvedMetrics.mode === 'manual_override'
                  ? 'تقديرات وتوقعات معتمدة من رئاسة الاتحاد'
                  : `إحصائيات الفصل ${resolvedTerm}`}
              </div>
              <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                {resolvedMetrics.headline}
              </h2>
              {resolvedMetrics.note && (
                <p className="text-xs text-[#475569] mt-1">{resolvedMetrics.note}</p>
              )}
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-[#E2E8F0]">
            <article className="p-6 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0369A1]">
                <Activity className="w-4 h-4" aria-hidden="true" />
                <span>نسبة الإنجاز والتنفيذ</span>
              </div>
              <div className="font-mono-tabular text-3xl sm:text-4xl font-bold text-[#0F172A]">
                {resolvedMetrics.completionRate}%
              </div>
              <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0284C7] transition-all duration-300"
                  style={{ width: `${resolvedMetrics.completionRate}%` }}
                />
              </div>
            </article>

            <article className="p-6 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0369A1]">
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>الطلبة المستفيدون والحضور</span>
              </div>
              <div className="text-3xl sm:text-4xl font-bold text-[#0F172A] flex items-baseline gap-2">
                <span className="font-mono-tabular">{resolvedMetrics.beneficiariesCount}</span>
                <span className="font-display text-lg font-bold text-[#475569]">طالب</span>
              </div>
              <p className="text-xs text-[#475569]">
                المشاركون في الورش والندوات والأنشطة الطلابية
              </p>
            </article>

            <article className="p-6 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#047857]">
                <Award className="w-4 h-4" aria-hidden="true" />
                <span>تقييم ورضا الطلبة</span>
              </div>
              <div className="font-mono-tabular text-3xl sm:text-4xl font-bold text-[#0F172A]">
                <span dir="ltr" className="inline-block">
                  {resolvedMetrics.satisfactionScore} / 5
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#10B981] transition-all duration-300"
                  style={{ width: `${resolvedMetrics.satisfactionPercentage}%` }}
                />
              </div>
            </article>
          </div>

          {resolvedMetrics.showCommitteeTargetsPublicly && report.committeeRows.length > 0 && (
            <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto">
              <table className="w-full text-right text-sm border-collapse">
                <thead className="bg-[#0F172A] text-white text-xs">
                  <tr>
                    <th className="py-3 px-4 font-semibold">اللجنة</th>
                    <th className="py-3 px-4 font-semibold">مهام مكتملة</th>
                    <th className="py-3 px-4 font-semibold">الفعاليات</th>
                    <th className="py-3 px-4 font-semibold">نسبة الإنجاز</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {report.committeeRows.map((row) => (
                    <tr key={row.committeeId} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4">
                        <CommitteeMarker
                          committeeId={row.committeeId}
                          committeeName={row.committeeName}
                          compact
                        />
                      </td>
                      <td className="py-3 px-4 font-mono-tabular text-[#047857] font-semibold">
                        {row.completedTasks}
                      </td>
                      <td className="py-3 px-4 font-mono-tabular">{row.eventsCount}</td>
                      <td className="py-3 px-4 font-mono-tabular font-bold">{row.completionRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Curated Media Showcase */}
      <section aria-label="صور المشاريع والأنشطة المختارة" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
          <div>
            <div className="text-[13px] font-semibold text-[#0369A1] mb-1">
              توثيق الأنشطة والفعاليات
            </div>
            <h2 className="font-display text-2xl font-bold text-[#0F172A]">
              معرض صور الاتحاد
            </h2>
          </div>
          {featuredPhotos.length > 0 && (
            <span className="font-mono-tabular text-[13px] text-[#475569]">
              {featuredPhotos.length === 1
                ? 'تغطية واحدة'
                : featuredPhotos.length === 2
                  ? 'تغطيتان'
                  : `${featuredPhotos.length} تغطيات`}
            </span>
          )}
        </div>

        {featuredPhotos.length === 0 ? (
          <EmptyState
            icon={Camera}
            illustration="media"
            title="معرض الصور جاهز لأولى التغطيات"
            description="تُنشر هنا صور الورش والأنشطة والمسابقات فور توثيقها."
            actionLabel="تصفح المبادرات والدورات"
            onAction={() => onNavigate('initiatives')}
            secondaryActionLabel="جدول الفعاليات"
            onSecondaryAction={() => onNavigate('events')}
            compact
          />
        ) : (
          <div className="space-y-6">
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
