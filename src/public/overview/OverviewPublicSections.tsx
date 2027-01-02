/**
 * بوابة الطلبة العامة · الصفحة الرئيسية والترحيب
 * أبرز الصادرات: OverviewPublicSections
 */
import {
  Activity,
  ArrowLeft,
  Award,
  BookMarked,
  BookOpen,
  Calendar,
  Camera,
  GraduationCap,
  IdCard,
  MapPin,
  Maximize2,
  Megaphone,
  Newspaper,
  Pin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type {
  AcademicEvent,
  Committee,
  HomeCtaTarget,
  HomeSectionKey,
  Initiative,
  MediaPhoto,
  NavSection,
  NewsCategory,
  NewsPost,
} from '../../types/itsu';
import type { ResolvedHomeCustomization } from '../../utils/portal/homeConfig';
import type { MonthlyPerformanceReport, ResolvedPublicMetricsDisplay } from '../../utils/management/metrics';
import { CommitteeMarker } from '../../core/ui/CommitteeMarker';
import { EmptyState } from '../../core/ui/EmptyState';
import {
  AnimatedMetricValue,
  StaggerGrid,
  StaggerItem,
} from '../../core/ui/MotionPrimitives';

function getNewsCategoryVisual(category: NewsCategory) {
  switch (category) {
    case 'بيان رسمي':
      return {
        icon: Megaphone,
        wrapperClass: 'itsu-accent-soft border-b',
      };
    case 'إعلان أكاديمي':
      return {
        icon: GraduationCap,
        wrapperClass: 'bg-[#ECFDF5] dark:bg-[#0A2E26] border-b border-[#A7F3D0] dark:border-[#1A5247] text-[#047857] dark:text-[#6EE7B7]',
      };
    case 'تقرير إنجاز':
      return {
        icon: Award,
        wrapperClass: 'itsu-primary-soft border-b',
      };
    case 'خبر طلابي':
    default:
      return {
        icon: Newspaper,
        wrapperClass: 'itsu-accent-soft border-b',
      };
  }
}

const SERVICE_ICONS = {
  news_events: Calendar,
  initiatives: BookOpen,
  membership: IdCard,
  support: ShieldCheck,
} as const;

interface OverviewPublicSectionsProps {
  sectionKey: HomeSectionKey;
  resolvedHome: ResolvedHomeCustomization;
  resolvedTerm: string;
  radiusClass: string;
  isApprovedMember: boolean;
  canViewShowcase?: boolean;
  initiatives: Initiative[];
  newsPosts: NewsPost[];
  events: AcademicEvent[];
  latestNews: NewsPost[];
  upcomingEvents: AcademicEvent[];
  visibleCommittees: Committee[];
  resolvedMetrics: ResolvedPublicMetricsDisplay;
  report: MonthlyPerformanceReport;
  featuredPhotos: MediaPhoto[];
  onCtaAction: (target: HomeCtaTarget | 'auth') => void;
  onNavigate: (section: NavSection) => void;
  onJoinCommittee?: (committeeName: string) => void;
  onSelectPhoto: (photo: MediaPhoto) => void;
}

export function OverviewPublicSections({
  sectionKey,
  resolvedHome,
  resolvedTerm,
  radiusClass,
  isApprovedMember,
  canViewShowcase = false,
  initiatives,
  newsPosts,
  events,
  latestNews,
  upcomingEvents,
  visibleCommittees,
  resolvedMetrics,
  report,
  featuredPhotos,
  onCtaAction,
  onNavigate,
  onJoinCommittee,
  onSelectPhoto,
}: OverviewPublicSectionsProps) {
  if (!resolvedHome.visibleSections[sectionKey]) return null;
  const heading = resolvedHome.sectionHeadings[sectionKey];
  const leadPhoto = featuredPhotos[0] ?? null;
  const secondaryPhotos = featuredPhotos.slice(1);

  if (sectionKey === 'services') {
    const visibleCards = resolvedHome.serviceCards.filter((card) => card.visible);
    if (visibleCards.length === 0) return null;

    const gridColsClass =
      resolvedHome.servicesGridColumns === 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

    return (
      <section aria-label={heading.title} className="space-y-3">
        <StaggerGrid
          className={`itsu-panel-tinted border ${radiusClass} overflow-hidden grid ${gridColsClass} divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-[#C7E3FA] dark:divide-[#203959]`}
        >
          {visibleCards.map((card, index) => {
            const Icon = SERVICE_ICONS[card.id] ?? ShieldCheck;
            const stepNum = String(index + 1).padStart(2, '0');
            return (
              <StaggerItem key={card.id} className="flex">
                <button
                  type="button"
                  onClick={() => onCtaAction(card.target)}
                  className="w-full p-4 sm:p-5 text-right transition-colors hover:bg-white/60 dark:hover:bg-[#132944]/70 space-y-3 group flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="inline-flex items-center gap-2">
                      <span className="font-mono-tabular text-[11px] font-bold itsu-accent-text">
                        {stepNum}
                      </span>
                      <Icon
                        className="w-4 h-4 itsu-primary-text group-hover:text-[var(--itsu-interactive-text,#0369A1)] transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                    <ArrowLeft
                      className="w-4 h-4 itsu-neutral-text group-hover:-translate-x-0.5 group-hover:text-[var(--itsu-interactive-text,#0369A1)] transition-all"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="font-display text-sm sm:text-[15px] font-bold itsu-primary-text">
                      {card.id === 'membership' && isApprovedMember && card.title === 'العضوية ودخول الأعضاء'
                        ? 'بطاقتي والعضوية'
                        : card.title}
                    </div>
                    <p className="text-xs itsu-neutral-text leading-relaxed">{card.description}</p>
                  </div>
                </button>
              </StaggerItem>
            );
          })}
        </StaggerGrid>

        <nav
          aria-label="بوابات سريعة للطلبة"
          className="flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-2 px-1 pt-1 text-xs sm:text-[13px]"
        >
          <span className="text-[11px] font-semibold itsu-neutral-text">
            روابط إضافية:
          </span>
          <button
            type="button"
            onClick={() => onNavigate('resources')}
            className="min-h-[38px] inline-flex items-center gap-1.5 font-semibold itsu-primary-text hover:text-[#0369A1] dark:hover:text-[#38BDF8] transition-colors"
          >
            <BookMarked className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399] shrink-0" aria-hidden="true" />
            <span>بنك المقررات والمصادر</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="min-h-[38px] inline-flex items-center gap-1.5 font-semibold itsu-primary-text hover:text-[#0369A1] dark:hover:text-[#38BDF8] transition-colors"
          >
            <Calendar className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
            <span>التقويم الموحّد</span>
          </button>

          {canViewShowcase && (
            <button
              type="button"
              onClick={() => onNavigate('showcase')}
              className="min-h-[38px] inline-flex items-center gap-1.5 font-semibold itsu-primary-text hover:text-[#0369A1] dark:hover:text-[#38BDF8] transition-colors"
            >
              <Award className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24] shrink-0" aria-hidden="true" />
              <span>حصاد الفصل الدراسي</span>
            </button>
          )}
        </nav>
      </section>
    );
  }

  if (sectionKey === 'news_events') {
    const bothEmpty = latestNews.length === 0 && upcomingEvents.length === 0;
    const openInitiatives = initiatives.filter((item) => item.status === 'open').slice(0, 3);
    if (bothEmpty && resolvedHome.hideEmptyPublicSections) {
      return (
        <section
          aria-label="الأنشطة والمبادرات المتاحة الآن"
          className="space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b itsu-border-theme">
            <div>
              <div className="text-[13px] font-semibold itsu-accent-text mb-1">
                بوابة المشاركة الطلابية
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold itsu-primary-text">
                {openInitiatives.length > 0
                  ? 'المبادرات والدورات المفتوحة للتسجيل'
                  : 'النشاط الطلابي والتحقق المباشر'}
              </h2>
            </div>
            <div className="flex items-center gap-4 text-[13px] font-semibold">
              <button
                type="button"
                onClick={() => onNavigate('initiatives')}
                className="min-h-[40px] inline-flex items-center gap-1 itsu-accent-text hover:underline"
              >
                <span>
                  {initiatives.length > 0 ? `جميع المبادرات (${initiatives.length})` : 'جميع المبادرات'}
                </span>
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('guide')}
                className="min-h-[40px] inline-flex items-center gap-1 itsu-accent-text hover:underline"
              >
                <span>دليل الاتحاد</span>
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {openInitiatives.length > 0 ? (
            <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {openInitiatives.map((ini) => (
                <StaggerItem key={ini.id} className="h-full">
                  <article
                    className={`h-full group itsu-glass-card border itsu-card-hover transition-all ${radiusClass} overflow-hidden flex flex-col justify-between hover:shadow-[0_12px_30px_rgba(2,132,199,0.1)]`}
                  >
                    <div>
                      <div className="h-24 w-full itsu-gradient-bg p-4 flex flex-col justify-between relative overflow-hidden">
                        <div className="absolute inset-0 itsu-hex-grid opacity-55 pointer-events-none" aria-hidden="true" />
                        <div className="relative flex items-center justify-between text-[11px] font-bold text-[#7DD3FC]">
                          <span>{ini.category}</span>
                          <span className="px-2 py-0.5 rounded bg-white/15 text-white">متاح الآن</span>
                        </div>
                        <div className="relative text-xs font-semibold text-white/90 truncate">
                          {ini.committeeName}
                        </div>
                      </div>
                      <div className="p-4 sm:p-5 space-y-2">
                        <h3 className="font-display text-base font-extrabold itsu-primary-text leading-snug line-clamp-2">
                          {ini.title}
                        </h3>
                        <p className="text-xs itsu-neutral-text leading-relaxed line-clamp-2">
                          {ini.description}
                        </p>
                      </div>
                    </div>
                    <div className="px-4 sm:px-5 pb-4 pt-2">
                      <button
                        type="button"
                        onClick={() => onNavigate('initiatives')}
                        className="w-full min-h-[42px] px-4 rounded-xl itsu-btn-growth-gradient text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <span>التسجيل في المبادرة</span>
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                </StaggerItem>
              ))}
            </StaggerGrid>
          ) : (
            <div
              className={`itsu-panel-tinted border ${radiusClass} p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-5 items-center`}
            >
              <div className="md:col-span-2 space-y-1.5">
                <h3 className="font-display text-base sm:text-lg font-bold itsu-primary-text">
                  ابدأ مشاركتك الطلابية لهذا الفصل ({resolvedTerm})
                </h3>
                <p className="text-xs sm:text-sm itsu-neutral-text leading-relaxed">
                  يمكنك التقديم في الدورات والورش مباشرة برقم قيدك الجامعي، أو استعراض اللجان التطوعية والتقدم للعضوية الرقمية.
                </p>
              </div>
              <div className="flex flex-wrap md:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('initiatives')}
                  className="min-h-[42px] px-4 py-2 rounded-lg itsu-btn-growth-gradient text-xs font-semibold whitespace-nowrap"
                >
                  استعراض المبادرات
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('guide')}
                  className="min-h-[42px] px-4 py-2 rounded-lg itsu-btn-soft-theme text-xs font-semibold whitespace-nowrap"
                >
                  التحقق من بطاقة
                </button>
              </div>
            </div>
          )}
        </section>
      );
    }

    return (
      <section aria-label={heading.title} className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b itsu-border-theme">
          <div>
            <div className="text-[13px] font-semibold itsu-accent-text mb-1">
              {heading.kicker}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold itsu-primary-text">
              {heading.title}
            </h2>
          </div>
          <div className="flex items-center gap-4 text-[13px] font-semibold">
            <button
              type="button"
              onClick={() => onNavigate('news')}
              className="min-h-[40px] inline-flex items-center gap-1 itsu-accent-text hover:underline"
            >
              <span>الأخبار ({newsPosts.length})</span>
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('events')}
              className="min-h-[40px] inline-flex items-center gap-1 itsu-accent-text hover:underline"
            >
              <span>{events.length > 0 ? `الفعاليات (${events.length})` : 'الفعاليات'}</span>
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {bothEmpty ? (
          <EmptyState
            icon={Newspaper}
            illustration="news"
            title="مركز أخبار وفعاليات الطلبة"
            description="تُنشر هنا أخبار الكلية وبيانات الاتحاد وجدول الورش والفعاليات فور اعتمادها."
            actionLabel="تصفح الأخبار"
            onAction={() => onNavigate('news')}
            secondaryActionLabel="استعراض الفعاليات"
            onSecondaryAction={() => onNavigate('events')}
            compact
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {latestNews.length > 0 && (
              <div
                className={
                  upcomingEvents.length > 0 ? 'lg:col-span-7 space-y-3' : 'lg:col-span-12 space-y-3'
                }
              >
                <StaggerGrid
                  className={`grid grid-cols-1 ${
                    upcomingEvents.length > 0 ? 'sm:grid-cols-2' : 'md:grid-cols-3'
                  } gap-4`}
                >
                  {latestNews.map((post, idx) => {
                    const catVis = getNewsCategoryVisual(post.category);
                    const CatIcon = catVis.icon;
                    const isLeadEditorial = idx === 0 && latestNews.length >= 2 && upcomingEvents.length > 0;
                    return (
                      <StaggerItem
                        key={post.id}
                        className={isLeadEditorial ? 'sm:col-span-2 h-full' : 'h-full'}
                      >
                      <article
                        className={`h-full itsu-glass-card border itsu-card-hover transition-all ${radiusClass} overflow-hidden flex flex-col justify-between hover:shadow-[0_12px_28px_rgba(2,132,199,0.1)]`}
                      >
                        <div className={isLeadEditorial && post.imageDataUrl ? 'grid grid-cols-1 sm:grid-cols-12' : ''}>
                          {post.imageDataUrl ? (
                            <button
                              type="button"
                              onClick={() => onNavigate('news')}
                              className={`block w-full itsu-primary-soft overflow-hidden ${
                                isLeadEditorial
                                  ? 'sm:col-span-5 aspect-[16/10] sm:aspect-auto sm:h-full'
                                  : 'aspect-[16/9]'
                              }`}
                              aria-label={`اقرأ خبر ${post.title}`}
                            >
                              <img
                                src={post.imageDataUrl}
                                alt={post.title}
                                loading="lazy"
                                decoding="async"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ) : (
                            <div
                              className={`px-4 py-2.5 ${catVis.wrapperClass} flex items-center justify-between ${
                                isLeadEditorial ? 'sm:col-span-12' : ''
                              }`}
                            >
                              <div className="inline-flex items-center gap-1.5 text-xs font-bold">
                                <CatIcon className="w-4 h-4" aria-hidden="true" />
                                <span>{post.category}</span>
                              </div>
                              <span className="font-mono-tabular text-[11px] itsu-neutral-text">
                                {(post.createdAt || '').slice(0, 10)}
                              </span>
                            </div>
                          )}
                          <div
                            className={`p-4 ${
                              isLeadEditorial && post.imageDataUrl
                                ? 'sm:col-span-7 sm:p-5 space-y-2'
                                : 'pb-0 space-y-2'
                            }`}
                          >
                            {post.imageDataUrl && (
                              <div className="flex items-center gap-2 text-xs itsu-neutral-text">
                                <span className="font-semibold itsu-accent-text inline-flex items-center gap-1">
                                  {post.isPinned && (
                                    <Pin className="w-3 h-3 text-[#047857]" aria-hidden="true" />
                                  )}
                                  <span>{post.category}</span>
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular">
                                  {(post.createdAt || '').slice(0, 10)}
                                </span>
                              </div>
                            )}
                            <h3
                              className={`font-display ${
                                isLeadEditorial ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
                              } font-bold itsu-primary-text leading-snug line-clamp-2`}
                            >
                              {post.title}
                            </h3>
                            <p className="text-xs itsu-neutral-text leading-relaxed line-clamp-2">
                              {post.summary}
                            </p>
                          </div>
                        </div>
                        <div className="mx-4 mb-4 mt-3 pt-2.5 border-t itsu-border-theme flex items-center justify-between text-xs itsu-neutral-text">
                          <span className="truncate">{post.committeeName || post.authorName}</span>
                          <button
                            type="button"
                            onClick={() => onNavigate('news')}
                            className="min-h-[40px] px-2 -my-1.5 inline-flex items-center font-semibold itsu-accent-text hover:underline shrink-0"
                          >
                            التفاصيل
                          </button>
                        </div>
                      </article>
                      </StaggerItem>
                    );
                  })}
                </StaggerGrid>
              </div>
            )}

            {upcomingEvents.length > 0 && (
              <div
                className={
                  latestNews.length > 0 ? 'lg:col-span-5 flex flex-col' : 'lg:col-span-12'
                }
              >
                <div
                  className={`itsu-card-growth border ${radiusClass} overflow-hidden h-full flex flex-col justify-between`}
                >
                  <div className="px-4 py-3 border-b border-[#B7EBD6] dark:border-[#1A5247] bg-gradient-to-l from-[#E2F7EE] to-[#EFF7FF] dark:from-[#0A2D26] dark:to-[#0E243D] flex items-center justify-between">
                    <span className="font-display text-xs font-bold itsu-primary-text">
                      جدول الفعاليات القادمة
                    </span>
                    <span className="font-mono-tabular text-[11px] itsu-neutral-text">
                      {upcomingEvents.length} فعاليات
                    </span>
                  </div>
                  <div
                    className={`flex-1 divide-y divide-[var(--itsu-border,#E2E8F0)] ${
                      latestNews.length === 0
                        ? 'grid grid-cols-1 md:grid-cols-3 md:divide-y-0 md:divide-x md:divide-x-reverse'
                        : 'flex flex-col'
                    }`}
                  >
                    {upcomingEvents.map((ev) => (
                      <article
                        key={ev.id}
                        className="p-4 flex flex-col justify-between gap-2.5 hover:bg-[var(--itsu-primary-soft,#F8FAFC)] transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-[11px] itsu-neutral-text">
                            <span className="font-bold itsu-accent-text">{ev.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">{ev.dateLabel}</span>
                          </div>
                          <h3 className="font-display text-sm font-bold itsu-primary-text line-clamp-1">
                            {ev.title}
                          </h3>
                          <p className="text-xs itsu-neutral-text inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{ev.location}</span>
                          </p>
                        </div>
                        <div className="pt-1.5 flex items-center justify-between text-xs">
                          <span className="itsu-neutral-text truncate">{ev.committeeName}</span>
                          <button
                            type="button"
                            onClick={() => onNavigate('events')}
                            className="min-h-[40px] px-2 -my-1.5 inline-flex items-center font-semibold itsu-accent-text hover:underline shrink-0"
                          >
                            التسجيل
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    );
  }

  if (sectionKey === 'committees') {
    if (visibleCommittees.length === 0 && resolvedHome.hideEmptyPublicSections) {
      return null;
    }

    return (
      <section aria-label="تعريف باللجان" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b itsu-border-theme">
          <div>
            <div className="text-[13px] font-semibold itsu-accent-text mb-1">
              {heading.kicker}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold itsu-primary-text">
              تعريف باللجان
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('guide')}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-[13px] font-semibold itsu-accent-text hover:underline self-start sm:self-auto"
          >
            <span>دليل الاتحاد والتحقق</span>
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleCommittees.map((committee) => (
            <StaggerItem key={committee.id} className="h-full">
              <article
                className={`h-full itsu-glass-card border ${radiusClass} p-4 sm:p-5 flex flex-col justify-between gap-3 itsu-card-hover transition-all hover:shadow-[0_10px_24px_rgba(2,132,199,0.08)]`}
              >
                <div className="space-y-2">
                  <CommitteeMarker
                    committeeId={committee.id}
                    committeeName={committee.name}
                    compact
                  />
                  <p className="text-[13px] itsu-neutral-text leading-relaxed">
                    {committee.description}
                  </p>
                </div>
                <div className="pt-3 border-t itsu-border-theme flex items-center justify-between text-xs itsu-neutral-text">
                  <span>لجنة طلابية تطوعية</span>
                  <button
                    type="button"
                    onClick={() =>
                      onJoinCommittee ? onJoinCommittee(committee.name) : onNavigate('membership')
                    }
                    className="min-h-[40px] px-2 -my-1.5 inline-flex items-center font-semibold itsu-accent-text hover:underline shrink-0"
                  >
                    انضم للجنة
                  </button>
                </div>
              </article>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>
    );
  }

  if (sectionKey === 'metrics') {
    if (!resolvedMetrics.isVisibleOnOverview) return null;
    const metricTitle =
      resolvedHome.sectionHeadings.metrics.title !== 'حصيلة وإنجازات الفصل'
        ? heading.title
        : resolvedMetrics.headline;

    return (
      <section aria-label={metricTitle} className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b itsu-border-theme">
          <div>
            <div className="text-[13px] font-semibold itsu-accent-text mb-1">
              {resolvedMetrics.mode === 'manual_override'
                ? 'تقديرات وتوقعات معتمدة من رئاسة الاتحاد'
                : heading.kicker || `إحصائيات الفصل ${resolvedTerm}`}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold itsu-primary-text">
              {metricTitle}
            </h2>
            {resolvedMetrics.note && (
              <p className="text-xs itsu-neutral-text mt-1">{resolvedMetrics.note}</p>
            )}
          </div>
        </div>

        <div
          className={`relative overflow-hidden itsu-gradient-bg border border-white/15 ${radiusClass} shadow-[0_6px_24px_rgba(15,23,42,0.1)]`}
        >
          {resolvedHome.displaySystem !== 'clean_editorial' && (
            <div
              className="pointer-events-none absolute top-0 left-0 w-56 h-56 itsu-hex-grid opacity-60"
              aria-hidden="true"
            />
          )}
          <div className="relative grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-white/10">
            <article className="p-5 sm:p-6 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#7DD3FC]">
                <Activity className="w-4 h-4" aria-hidden="true" />
                <span>نسبة الإنجاز والتنفيذ</span>
              </div>
              <div className="font-mono-tabular text-3xl sm:text-4xl font-bold text-white">
                <AnimatedMetricValue value={resolvedMetrics.completionRate} suffix="%" />
              </div>
              <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full itsu-gradient-bar transition-all duration-300"
                  style={{ width: `${resolvedMetrics.completionRate}%` }}
                />
              </div>
            </article>

            <article className="p-5 sm:p-6 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#7DD3FC]">
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>الطلبة المستفيدون والحضور</span>
              </div>
              <div className="text-3xl sm:text-4xl font-bold text-white flex items-baseline gap-2">
                <AnimatedMetricValue value={resolvedMetrics.beneficiariesCount} />
                <span className="font-display text-lg font-bold itsu-primary-muted">طالب</span>
              </div>
              <p className="text-xs itsu-primary-muted">
                المشاركون في الورش والندوات والأنشطة الطلابية
              </p>
            </article>

            <article className="p-5 sm:p-6 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#6EE7B7]">
                <Award className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
                <span>تقييم ورضا الطلبة</span>
              </div>
              <div className="font-mono-tabular text-3xl sm:text-4xl font-bold text-white">
                <span dir="ltr" className="inline-block">
                  {resolvedMetrics.satisfactionScore} / 5
                </span>
              </div>
              <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full itsu-achievement-bar transition-all duration-300"
                  style={{ width: `${resolvedMetrics.satisfactionPercentage}%` }}
                />
              </div>
            </article>
          </div>
        </div>

        {resolvedMetrics.showCommitteeTargetsPublicly && report.committeeRows.length > 0 && (
          <div className={`itsu-surface-card border ${radiusClass} overflow-x-auto`}>
            <table className="w-full text-right text-sm border-collapse">
              <thead className="itsu-gradient-bg text-xs">
                <tr>
                  <th className="py-3 px-4 font-semibold">اللجنة</th>
                  <th className="py-3 px-4 font-semibold">مهام مكتملة</th>
                  <th className="py-3 px-4 font-semibold">الفعاليات</th>
                  <th className="py-3 px-4 font-semibold">نسبة الإنجاز</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--itsu-border,#E2E8F0)]">
                {report.committeeRows.map((row) => (
                  <tr key={row.committeeId} className="hover:bg-[var(--itsu-primary-soft,#F8FAFC)]">
                    <td className="py-3 px-4">
                      <CommitteeMarker
                        committeeId={row.committeeId}
                        committeeName={row.committeeName}
                        compact
                      />
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[#047857] dark:text-[#34D399] font-semibold">
                      {row.completedTasks}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular">{row.eventsCount}</td>
                    <td className="py-3 px-4 font-mono-tabular font-bold">
                      {row.completionRate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }

  if (sectionKey === 'media') {
    if (featuredPhotos.length === 0 && resolvedHome.hideEmptyPublicSections) {
      return null;
    }

    const showMediaFrame = resolvedHome.displaySystem !== 'clean_editorial';
    const isImpactShowcase = resolvedHome.displaySystem === 'impact_showcase';

    const renderPhotoCard = (photo: MediaPhoto, aspect = 'aspect-[16/10]') => (
      <article
        key={photo.id}
        className={`group itsu-surface-card border itsu-card-hover transition-colors ${radiusClass} overflow-hidden ${
          isImpactShowcase ? 'border-[#BAE6FD] dark:border-[#1D4B73] shadow-[0_3px_14px_rgba(2,132,199,0.08)]' : 'shadow-[0_1px_3px_rgba(15,23,42,0.04)]'
        } flex flex-col justify-between`}
      >
        <div>
          {showMediaFrame && (
            <div className={`${isImpactShowcase ? 'h-1.5' : 'h-1'} w-full itsu-gradient-bar`} aria-hidden="true" />
          )}
          <button
            type="button"
            onClick={() => onSelectPhoto(photo)}
            className={`relative block w-full ${aspect} itsu-primary-bg overflow-hidden text-right`}
            aria-label={`تكبير صورة ${photo.title}`}
          >
            <img
              src={photo.imageDataUrl}
              alt={photo.title}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
            />
            {showMediaFrame && (
              <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-[#0F172A]/85 border border-white/20 font-mono-tabular text-[10px] font-bold tracking-wider text-white">
                ITSU
              </span>
            )}
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md itsu-primary-bg text-xs font-medium opacity-90">
              <Maximize2 className="w-3 h-3" aria-hidden="true" />
              <span>تكبير</span>
            </span>
          </button>

          <div className="p-4 sm:p-5 space-y-2">
            <div className="text-[13px] itsu-neutral-text flex items-center gap-2">
              <span className="font-semibold itsu-accent-text">{photo.projectTag}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{(photo.createdAt || '').slice(0, 10)}</span>
            </div>
            <h3 className="font-display text-base sm:text-lg font-bold itsu-primary-text leading-snug line-clamp-2">
              {photo.title}
            </h3>
            {resolvedHome.mediaLayout !== 'compact' && (
              <p className="text-[13px] itsu-neutral-text leading-relaxed line-clamp-2">
                {photo.caption}
              </p>
            )}
          </div>
        </div>

        <div className="px-4 sm:px-5 py-3 border-t itsu-border-theme flex items-center justify-between text-[13px] itsu-neutral-text">
          <span className="truncate">{photo.uploaderName}</span>
          <button
            type="button"
            onClick={() => onSelectPhoto(photo)}
            className="min-h-[40px] px-2 -my-1.5 inline-flex items-center font-medium itsu-accent-text hover:underline shrink-0"
          >
            معاينة
          </button>
        </div>
      </article>
    );

    return (
      <section aria-label={heading.title} className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b itsu-border-theme">
          <div>
            <div className="text-[13px] font-semibold itsu-accent-text mb-1">
              {heading.kicker}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold itsu-primary-text">
              {heading.title}
            </h2>
          </div>
          {featuredPhotos.length > 0 && (
            <span className="font-mono-tabular text-[13px] itsu-neutral-text">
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
        ) : resolvedHome.mediaLayout === 'grid' ? (
          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {featuredPhotos.map((photo) => (
              <StaggerItem key={photo.id} className="h-full">
                {renderPhotoCard(photo)}
              </StaggerItem>
            ))}
          </StaggerGrid>
        ) : resolvedHome.mediaLayout === 'compact' ? (
          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredPhotos.map((photo) => (
              <StaggerItem key={photo.id} className="h-full">
                {renderPhotoCard(photo, 'aspect-[4/3]')}
              </StaggerItem>
            ))}
          </StaggerGrid>
        ) : (
          <div className="space-y-5">
            {leadPhoto && (
              <article
                className={`itsu-surface-card border itsu-card-hover transition-colors ${radiusClass} overflow-hidden ${
                  isImpactShowcase ? 'border-[#BAE6FD] dark:border-[#1D4B73] shadow-[0_4px_16px_rgba(2,132,199,0.1)]' : 'shadow-[0_1px_3px_rgba(15,23,42,0.04)]'
                }`}
              >
                {showMediaFrame && (
                  <div className={`${isImpactShowcase ? 'h-1.5' : 'h-1'} w-full itsu-gradient-bar`} aria-hidden="true" />
                )}
                <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                  <button
                    type="button"
                    onClick={() => onSelectPhoto(leadPhoto)}
                    className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto lg:min-h-[280px] itsu-primary-bg overflow-hidden group text-right"
                    aria-label={`تكبير صورة ${leadPhoto.title}`}
                  >
                    <img
                      src={leadPhoto.imageDataUrl}
                      alt={leadPhoto.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                    />
                    {showMediaFrame && (
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded bg-[#0F172A]/85 border border-white/20 font-mono-tabular text-[10px] font-bold tracking-wider text-white">
                        ITSU · توثيق معتمد
                      </span>
                    )}
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md itsu-primary-bg text-xs font-medium opacity-90">
                      <Maximize2 className="w-3 h-3" aria-hidden="true" />
                      <span>تكبير</span>
                    </span>
                  </button>

                  <div className="lg:col-span-5 p-5 sm:p-7 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="text-[13px] itsu-neutral-text flex items-center gap-2">
                      <span className="font-semibold itsu-accent-text">
                        {leadPhoto.projectTag}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {(leadPhoto.createdAt || '').slice(0, 10)}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-bold itsu-primary-text leading-snug">
                      {leadPhoto.title}
                    </h3>
                    <p className="text-sm itsu-neutral-text leading-relaxed">{leadPhoto.caption}</p>
                  </div>

                  <div className="pt-3 border-t itsu-border-theme flex items-center justify-between text-[13px] itsu-neutral-text">
                    <span>{leadPhoto.uploaderName}</span>
                    <button
                      type="button"
                      onClick={() => onSelectPhoto(leadPhoto)}
                      className="min-h-[40px] px-2 -my-1.5 inline-flex items-center font-semibold itsu-accent-text hover:underline shrink-0"
                    >
                      عرض التوثيق
                    </button>
                  </div>
                </div>
                </div>
              </article>
            )}

            {secondaryPhotos.length > 0 && (
              <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {secondaryPhotos.map((photo) => (
                  <StaggerItem key={photo.id} className="h-full">
                    {renderPhotoCard(photo)}
                  </StaggerItem>
                ))}
              </StaggerGrid>
            )}
          </div>
        )}
      </section>
    );
  }

  return null;
}
