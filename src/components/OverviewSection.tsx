import {
  Activity,
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  Camera,
  GraduationCap,
  IdCard,
  LogIn,
  MapPin,
  Maximize2,
  Megaphone,
  MessageSquareWarning,
  Newspaper,
  Pin,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import heroCampusImg from '../assets/images/hero_itsu_campus_1795699900789.jpg';
import type {
  AcademicEvent,
  BrandIdentityConfig,
  Committee,
  CouncilProfile,
  HomeCtaTarget,
  HomeSectionKey,
  MediaPhoto,
  NavSection,
  NewsCategory,
  NewsPost,
  UnionSettings,
} from '../types/itsu';
import {
  formatCommitteePublicCoordinator,
  resolveHomeCustomization,
} from '../utils/homeConfig';
import {
  resolvePublicMetricsDisplay,
  type MonthlyPerformanceReport,
} from '../utils/metrics';
import { CommitteeMarker } from './CommitteeMarker';
import { EmptyState } from './EmptyState';

interface OverviewSectionProps {
  isSignedIn: boolean;
  isApprovedMember: boolean;
  committees: Committee[];
  councilProfiles?: CouncilProfile[];
  activeTermLabel?: string;
  mediaPhotos: MediaPhoto[];
  newsPosts?: NewsPost[];
  events?: AcademicEvent[];
  brandIdentity?: BrandIdentityConfig;
  unionSettings?: UnionSettings;
  report: MonthlyPerformanceReport;
  onNavigate: (section: NavSection) => void;
  onRequireAuth: () => void;
}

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
        wrapperClass: 'bg-[#ECFDF5] border-b border-[#A7F3D0] text-[#047857]',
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

export function OverviewSection({
  isSignedIn,
  isApprovedMember,
  committees,
  activeTermLabel,
  mediaPhotos,
  newsPosts = [],
  events = [],
  brandIdentity,
  unionSettings,
  report,
  onNavigate,
  onRequireAuth,
}: OverviewSectionProps) {
  const [selectedPhoto, setSelectedPhoto] = useState<MediaPhoto | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const resolvedTerm = activeTermLabel?.trim() || '2026 / 2027';
  const institutionLabel =
    brandIdentity?.institutionLabel?.trim() || 'كلية تقنية المعلومات';
  const brandCode = brandIdentity?.unionCode?.trim() || 'ITSU';

  const resolvedHome = useMemo(
    () =>
      resolveHomeCustomization(unionSettings, {
        isApprovedMember,
        isSignedIn,
      }),
    [unionSettings, isApprovedMember, isSignedIn]
  );

  const radiusClass =
    resolvedHome.cardRadius === 'sharp'
      ? 'rounded-lg'
      : resolvedHome.cardRadius === 'soft'
        ? 'rounded-2xl'
        : 'rounded-xl';

  const heroRadiusClass =
    resolvedHome.cardRadius === 'sharp'
      ? 'rounded-xl'
      : resolvedHome.cardRadius === 'soft'
        ? 'rounded-3xl'
        : 'rounded-2xl';

  const handleCtaAction = (target: HomeCtaTarget | 'auth') => {
    if (target === 'auth') {
      if (isSignedIn) {
        onNavigate('initiatives');
      } else {
        onRequireAuth();
      }
      return;
    }
    if (target === 'membership' && isApprovedMember && !isSignedIn) {
      onRequireAuth();
      return;
    }
    onNavigate(target);
  };

  const activeCommittees = useMemo(
    () =>
      committees
        .filter((c) => c.isActive !== false)
        .slice()
        .sort((a, b) => a.order - b.order),
    [committees]
  );

  const visibleCommittees = useMemo(
    () => activeCommittees.slice(0, resolvedHome.committeesLimit),
    [activeCommittees, resolvedHome.committeesLimit]
  );

  const latestNews = useMemo(() => {
    return newsPosts
      .slice()
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      })
      .slice(0, resolvedHome.newsLimit);
  }, [newsPosts, resolvedHome.newsLimit]);

  const upcomingEvents = useMemo(() => {
    return events
      .filter((ev) => ev.status !== 'completed')
      .slice()
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      .slice(0, resolvedHome.eventsLimit);
  }, [events, resolvedHome.eventsLimit]);

  const resolvedMetrics = useMemo(
    () => resolvePublicMetricsDisplay(report, unionSettings),
    [report, unionSettings]
  );

  const featuredPhotos = useMemo(
    () => mediaPhotos.filter((p) => p.isFeaturedPublic).slice(0, resolvedHome.mediaLimit),
    [mediaPhotos, resolvedHome.mediaLimit]
  );
  const leadPhoto = featuredPhotos[0] ?? null;
  const secondaryPhotos = featuredPhotos.slice(1);

  const heroImageSrc = resolvedHome.heroImageUrl || heroCampusImg;

  useEffect(() => {
    setHeroImgFailed(false);
  }, [heroImageSrc]);

  const renderSectionByKey = (key: HomeSectionKey) => {
    if (!resolvedHome.visibleSections[key]) return null;
    const heading = resolvedHome.sectionHeadings[key];

    if (key === 'services') {
      const visibleCards = resolvedHome.serviceCards.filter((card) => card.visible);
      if (visibleCards.length === 0) return null;

      const gridColsClass =
        resolvedHome.servicesGridColumns === 2
          ? 'grid-cols-1 sm:grid-cols-2'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

      return (
        <section key="services" aria-label={heading.title} className="space-y-3">
          <div className={`grid ${gridColsClass} gap-3.5`}>
            {visibleCards.map((card, index) => {
              const Icon = SERVICE_ICONS[card.id] ?? ShieldCheck;
              const isPrimaryAccentCard = index % 2 === 0;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleCtaAction(card.target)}
                  className={`itsu-surface-card border ${radiusClass} p-4 text-right transition-colors space-y-2.5 group flex flex-col justify-between itsu-card-hover`}
                >
                  <div className="flex items-center justify-between w-full">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                        isPrimaryAccentCard ? 'itsu-accent-soft' : 'itsu-primary-soft'
                      }`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <ArrowLeft
                      className="w-4 h-4 itsu-neutral-text group-hover:text-[var(--itsu-interactive-text,#0369A1)] transition-colors"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="font-display text-sm font-bold itsu-primary-text">
                      {card.id === 'membership' && isApprovedMember && card.title === 'العضوية ودخول الأعضاء'
                        ? 'بطاقتي والعضوية'
                        : card.title}
                    </div>
                    <p className="text-xs itsu-neutral-text leading-relaxed">{card.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      );
    }

    if (key === 'news_events') {
      const bothEmpty = latestNews.length === 0 && upcomingEvents.length === 0;
      if (bothEmpty && resolvedHome.hideEmptyPublicSections) {
        return null;
      }

      return (
        <section
          key="news_events"
          aria-label={heading.title}
          className="space-y-4"
        >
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
                <span>الفعاليات ({events.length})</span>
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
                  <div
                    className={`grid grid-cols-1 ${
                      upcomingEvents.length > 0 ? 'sm:grid-cols-2' : 'md:grid-cols-3'
                    } gap-4`}
                  >
                    {latestNews.map((post) => {
                      const catVis = getNewsCategoryVisual(post.category);
                      const CatIcon = catVis.icon;
                      return (
                        <article
                          key={post.id}
                          className={`itsu-surface-card border itsu-card-hover transition-colors ${radiusClass} overflow-hidden flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]`}
                        >
                          <div>
                            {post.imageDataUrl ? (
                              <button
                                type="button"
                                onClick={() => onNavigate('news')}
                                className="block w-full aspect-[16/9] itsu-primary-soft overflow-hidden"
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
                              <div
                                className={`px-4 py-2.5 ${catVis.wrapperClass} flex items-center justify-between`}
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
                            <div className="p-4 pb-0 space-y-2">
                              {post.imageDataUrl && (
                                <div className="flex items-center justify-between gap-2 text-xs itsu-neutral-text">
                                  <span className="font-semibold itsu-accent-text inline-flex items-center gap-1">
                                    {post.isPinned && (
                                      <Pin className="w-3 h-3 text-[#047857]" aria-hidden="true" />
                                    )}
                                    <span>{post.category}</span>
                                  </span>
                                  <span className="font-mono-tabular">
                                    {(post.createdAt || '').slice(0, 10)}
                                  </span>
                                </div>
                              )}
                              <h3 className="font-display text-sm sm:text-base font-bold itsu-primary-text leading-snug line-clamp-2">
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
                              className="font-semibold itsu-accent-text hover:underline shrink-0"
                            >
                              التفاصيل
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}

              {upcomingEvents.length > 0 && (
                <div
                  className={
                    latestNews.length > 0
                      ? 'lg:col-span-5 flex flex-col gap-3'
                      : 'lg:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-4'
                  }
                >
                  {upcomingEvents.map((ev) => (
                    <article
                      key={ev.id}
                      className={`itsu-surface-card border itsu-card-hover transition-colors ${radiusClass} p-4 flex flex-col justify-between gap-2.5`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold itsu-accent-text">{ev.category}</span>
                          <span className="font-mono-tabular itsu-neutral-text">{ev.dateLabel}</span>
                        </div>
                        <h3 className="font-display text-sm font-bold itsu-primary-text line-clamp-1">
                          {ev.title}
                        </h3>
                        <p className="text-xs itsu-neutral-text inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{ev.location}</span>
                        </p>
                      </div>
                      <div className="pt-2 border-t itsu-border-theme flex items-center justify-between text-xs">
                        <span className="itsu-neutral-text truncate">{ev.committeeName}</span>
                        <button
                          type="button"
                          onClick={() => onNavigate('events')}
                          className="font-semibold itsu-accent-text hover:underline shrink-0"
                        >
                          التسجيل
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      );
    }

    if (key === 'committees') {
      if (visibleCommittees.length === 0 && resolvedHome.hideEmptyPublicSections) {
        return null;
      }

      return (
        <section key="committees" aria-label={heading.title} className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b itsu-border-theme">
            <div>
              <div className="text-[13px] font-semibold itsu-accent-text mb-1">
                {heading.kicker}
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold itsu-primary-text">
                {heading.title}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleCommittees.map((committee) => (
              <article
                key={committee.id}
                className={`itsu-surface-card border ${radiusClass} p-4 sm:p-5 flex flex-col justify-between gap-3 itsu-card-hover transition-colors`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <CommitteeMarker
                      committeeId={committee.id}
                      committeeName={committee.name}
                      compact
                    />
                    <span className="text-[11px] font-semibold text-[#047857]">لجنة نشطة</span>
                  </div>
                  <p className="text-[13px] itsu-neutral-text leading-relaxed">
                    {committee.description}
                  </p>
                </div>
                <div className="pt-3 border-t itsu-border-theme flex items-center justify-between text-xs itsu-neutral-text">
                  {resolvedHome.showCommitteeSupervisor ? (
                    <span>
                      الإشراف:{' '}
                      <strong className="itsu-primary-text">
                        {formatCommitteePublicCoordinator(committee.headName)}
                      </strong>
                    </span>
                  ) : (
                    <span className="font-mono-tabular">
                      هدف سنوي: {committee.plannedGoal} أنشطة
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('membership')}
                    className="font-semibold itsu-accent-text hover:underline"
                  >
                    انضم للجنة
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      );
    }

    if (key === 'metrics') {
      if (!resolvedMetrics.isVisibleOnOverview) return null;
      const metricTitle =
        resolvedHome.sectionHeadings.metrics.title !== 'حصيلة وإنجازات الفصل'
          ? heading.title
          : resolvedMetrics.headline;

      return (
        <section key="metrics" aria-label={metricTitle} className="space-y-4">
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
            className={`itsu-surface-card border ${radiusClass} shadow-[0_1px_3px_rgba(15,23,42,0.04)] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-[var(--itsu-border,#E2E8F0)]`}
          >
            <article className="p-5 sm:p-6 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold itsu-accent-text">
                <Activity className="w-4 h-4" aria-hidden="true" />
                <span>نسبة الإنجاز والتنفيذ</span>
              </div>
              <div className="font-mono-tabular text-3xl sm:text-4xl font-bold itsu-primary-text">
                {resolvedMetrics.completionRate}%
              </div>
              <div className="w-full h-1.5 itsu-primary-soft rounded-full overflow-hidden">
                <div
                  className="h-full itsu-accent-bar transition-all duration-300"
                  style={{ width: `${resolvedMetrics.completionRate}%` }}
                />
              </div>
            </article>

            <article className="p-5 sm:p-6 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold itsu-accent-text">
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>الطلبة المستفيدون والحضور</span>
              </div>
              <div className="text-3xl sm:text-4xl font-bold itsu-primary-text flex items-baseline gap-2">
                <span className="font-mono-tabular">{resolvedMetrics.beneficiariesCount}</span>
                <span className="font-display text-lg font-bold itsu-neutral-text">طالب</span>
              </div>
              <p className="text-xs itsu-neutral-text">
                المشاركون في الورش والندوات والأنشطة الطلابية
              </p>
            </article>

            <article className="p-5 sm:p-6 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#047857]">
                <Award className="w-4 h-4" aria-hidden="true" />
                <span>تقييم ورضا الطلبة</span>
              </div>
              <div className="font-mono-tabular text-3xl sm:text-4xl font-bold itsu-primary-text">
                <span dir="ltr" className="inline-block">
                  {resolvedMetrics.satisfactionScore} / 5
                </span>
              </div>
              <div className="w-full h-1.5 itsu-primary-soft rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#10B981] transition-all duration-300"
                  style={{ width: `${resolvedMetrics.satisfactionPercentage}%` }}
                />
              </div>
            </article>
          </div>

          {resolvedMetrics.showCommitteeTargetsPublicly && report.committeeRows.length > 0 && (
            <div className={`itsu-surface-card border ${radiusClass} overflow-x-auto`}>
              <table className="w-full text-right text-sm border-collapse">
                <thead className="itsu-primary-bg text-xs">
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
                      <td className="py-3 px-4 font-mono-tabular text-[#047857] font-semibold">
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

    if (key === 'media') {
      if (featuredPhotos.length === 0 && resolvedHome.hideEmptyPublicSections) {
        return null;
      }

      const renderPhotoCard = (photo: MediaPhoto, aspect = 'aspect-[16/10]') => (
        <article
          key={photo.id}
          className={`group itsu-surface-card border itsu-card-hover transition-colors ${radiusClass} overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between`}
        >
          <div>
            <button
              type="button"
              onClick={() => setSelectedPhoto(photo)}
              className={`relative block w-full ${aspect} itsu-primary-bg overflow-hidden text-right`}
              aria-label={`تكبير صورة ${photo.title}`}
            >
              <img
                src={photo.imageDataUrl}
                alt={photo.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
              />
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
              onClick={() => setSelectedPhoto(photo)}
              className="font-medium itsu-accent-text hover:underline shrink-0"
            >
              معاينة
            </button>
          </div>
        </article>
      );

      return (
        <section key="media" aria-label={heading.title} className="space-y-5">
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {featuredPhotos.map((photo) => renderPhotoCard(photo))}
            </div>
          ) : resolvedHome.mediaLayout === 'compact' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {featuredPhotos.map((photo) => renderPhotoCard(photo, 'aspect-[4/3]'))}
            </div>
          ) : (
            <div className="space-y-5">
              {leadPhoto && (
                <article
                  className={`itsu-surface-card border itsu-card-hover transition-colors ${radiusClass} overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)] grid grid-cols-1 lg:grid-cols-12 items-stretch`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedPhoto(leadPhoto)}
                    className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto lg:min-h-[280px] itsu-primary-bg overflow-hidden group text-right"
                    aria-label={`تكبير صورة ${leadPhoto.title}`}
                  >
                    <img
                      src={leadPhoto.imageDataUrl}
                      alt={leadPhoto.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                    />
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
                        onClick={() => setSelectedPhoto(leadPhoto)}
                        className="font-semibold itsu-accent-text hover:underline"
                      >
                        عرض التوثيق
                      </button>
                    </div>
                  </div>
                </article>
              )}

              {secondaryPhotos.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {secondaryPhotos.map((photo) => renderPhotoCard(photo))}
                </div>
              )}
            </div>
          )}
        </section>
      );
    }

    return null;
  };

  const isPrimaryBandHero =
    resolvedHome.heroSurfaceStyle === 'primary_band' ||
    resolvedHome.heroLayout === 'banner';

  const heroWrapperSurfaceClass =
    resolvedHome.heroSurfaceStyle === 'primary_band'
      ? 'itsu-primary-bg border-white/15'
      : resolvedHome.heroSurfaceStyle === 'tinted'
        ? 'itsu-primary-soft border'
        : 'itsu-surface-card border';

  const heroTitleColorClass = isPrimaryBandHero
    ? 'text-inherit'
    : 'itsu-primary-text';
  const heroSubtitleColorClass = isPrimaryBandHero
    ? 'itsu-primary-muted'
    : 'itsu-neutral-text';
  const heroBadgeColorClass = isPrimaryBandHero
    ? 'itsu-primary-muted font-bold'
    : 'itsu-accent-text font-semibold';

  const renderHeroButtons = (centered = false) => (
    <div
      className={`flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1 ${
        centered ? 'justify-center' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => handleCtaAction(resolvedHome.heroPrimaryCtaTarget)}
        className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg itsu-btn-theme text-sm font-semibold transition-colors whitespace-nowrap"
      >
        <IdCard className="w-4 h-4" aria-hidden="true" />
        <span>{resolvedHome.heroPrimaryCtaLabel}</span>
      </button>

      <button
        type="button"
        onClick={() => handleCtaAction(resolvedHome.heroSecondaryCtaTarget)}
        className={`min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border text-sm font-semibold transition-colors whitespace-nowrap ${
          isPrimaryBandHero
            ? 'border-white/30 bg-white/10 text-white hover:bg-white/20'
            : 'bg-white itsu-border-theme itsu-card-hover itsu-primary-text'
        }`}
      >
        {resolvedHome.heroSecondaryCtaTarget === 'auth' && !isSignedIn ? (
          <LogIn
            className={`w-4 h-4 ${isPrimaryBandHero ? 'text-white' : 'itsu-accent-text'}`}
            aria-hidden="true"
          />
        ) : (
          <BookOpen
            className={`w-4 h-4 ${isPrimaryBandHero ? 'text-white' : 'itsu-accent-text'}`}
            aria-hidden="true"
          />
        )}
        <span>{resolvedHome.heroSecondaryCtaLabel}</span>
      </button>
    </div>
  );

  const renderHeroMetaBar = () => {
    if (!resolvedHome.showHeroStatsBar) return null;
    return (
      <div
        className={`pt-4 border-t flex flex-wrap items-center justify-between gap-2 sm:gap-4 text-xs sm:text-[13px] ${
          isPrimaryBandHero
            ? 'border-white/15 itsu-primary-muted'
            : 'itsu-border-theme itsu-neutral-text'
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-3.5 sm:gap-x-5 gap-y-1.5">
          <span>
            الهوية المعتمدة:{' '}
            <strong
              className={`font-mono-tabular ${
                isPrimaryBandHero ? 'text-inherit' : 'itsu-primary-text'
              }`}
            >
              {brandCode}
            </strong>
          </span>
          <span
            aria-hidden="true"
            className={`hidden sm:inline ${isPrimaryBandHero ? 'opacity-40' : 'opacity-50'}`}
          >
            |
          </span>
          <span>
            اللجان الفعّالة:{' '}
            <strong
              className={`font-mono-tabular ${
                isPrimaryBandHero ? 'text-inherit' : 'itsu-primary-text'
              }`}
            >
              {activeCommittees.length}
            </strong>{' '}
            لجان
          </span>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('support')}
          className={`min-h-[44px] inline-flex items-center gap-1.5 text-[13px] font-semibold hover:underline whitespace-nowrap ${
            isPrimaryBandHero ? 'text-white' : 'itsu-accent-text'
          }`}
        >
          <MessageSquareWarning className="w-3.5 h-3.5" aria-hidden="true" />
          <span>تقديم شكوى أو مقترح سري</span>
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-7 sm:space-y-9">
      {/* Optional Spotlight Announcement Ribbon */}
      {resolvedHome.spotlightBanner.enabled && resolvedHome.spotlightBanner.text && (
        <div
          className={`itsu-primary-bg ${radiusClass} px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 border border-white/15`}
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium min-w-0">
            <span className="w-6 h-6 rounded-md itsu-accent-bar flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-white" aria-hidden="true" />
            </span>
            <span className="truncate sm:whitespace-normal">{resolvedHome.spotlightBanner.text}</span>
          </div>
          {resolvedHome.spotlightBanner.linkLabel && (
            <button
              type="button"
              onClick={() => handleCtaAction(resolvedHome.spotlightBanner.target ?? 'initiatives')}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg itsu-btn-theme text-xs font-bold shrink-0 whitespace-nowrap"
            >
              <span>{resolvedHome.spotlightBanner.linkLabel}</span>
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Configurable Welcome Hero (Split / Banner / Compact + 60/30/10 Visual Identity) */}
      {resolvedHome.heroLayout === 'banner' ? (
        <section
          className={`relative overflow-hidden itsu-primary-bg border border-white/15 ${heroRadiusClass} shadow-[0_1px_3px_rgba(15,23,42,0.08)]`}
        >
          <div className="h-[4px] w-full itsu-identity-ribbon" aria-hidden="true" />
          <div className="relative p-6 sm:p-10 lg:p-12">
            {!heroImgFailed && (
              <>
                <img
                  src={heroImageSrc}
                  alt="صورة واجهة اتحاد طلبة كلية تقنية المعلومات"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="absolute inset-0 w-full h-full object-cover opacity-25 mix-blend-luminosity pointer-events-none"
                />
                <div className="absolute inset-0 itsu-hero-scrim pointer-events-none" aria-hidden="true" />
              </>
            )}
            <div className="relative max-w-3xl space-y-5">
              <div className="text-xs sm:text-[13px] font-bold opacity-90">
                {resolvedHome.heroBadge}
              </div>
              <h1 className="font-display text-[1.75rem] sm:text-5xl font-extrabold leading-[1.2] text-balance">
                {resolvedHome.heroTitle}
              </h1>
              <p className="text-sm sm:text-base opacity-90 leading-relaxed max-w-2xl">
                {resolvedHome.heroSubtitle}
              </p>
              {renderHeroButtons()}
              {renderHeroMetaBar()}
            </div>
          </div>
        </section>
      ) : resolvedHome.heroLayout === 'compact' ? (
        <section
          className={`relative overflow-hidden ${heroWrapperSurfaceClass} ${heroRadiusClass} shadow-[0_1px_3px_rgba(15,23,42,0.04)]`}
        >
          <div className="h-[4px] w-full itsu-identity-ribbon" aria-hidden="true" />
          <div className="p-6 sm:p-8 lg:p-10 space-y-5">
            <div className="max-w-3xl space-y-3.5">
              <div className={`text-xs sm:text-[13px] ${heroBadgeColorClass}`}>
                {resolvedHome.heroBadge}
              </div>
              <h1 className={`font-display text-2xl sm:text-4xl font-extrabold leading-[1.22] text-balance ${heroTitleColorClass}`}>
                {resolvedHome.heroTitle}
              </h1>
              <p className={`text-sm sm:text-base leading-relaxed max-w-2xl ${heroSubtitleColorClass}`}>
                {resolvedHome.heroSubtitle}
              </p>
            </div>
            {renderHeroButtons()}
            {renderHeroMetaBar()}
          </div>
        </section>
      ) : (
        <section
          className={`relative overflow-hidden ${heroWrapperSurfaceClass} ${heroRadiusClass} shadow-[0_1px_3px_rgba(15,23,42,0.04)]`}
        >
          <div className="h-[4px] w-full itsu-identity-ribbon" aria-hidden="true" />
          <div className="relative p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-stretch">
            <div
              className="pointer-events-none absolute top-0 right-0 w-36 h-36 itsu-dot-grid-theme opacity-65"
              aria-hidden="true"
            />
            <div className="relative lg:col-span-7 flex flex-col justify-between gap-5 sm:gap-7">
              <div className="space-y-3.5 sm:space-y-4">
                <div className={`text-xs sm:text-[13px] ${heroBadgeColorClass}`}>
                  {resolvedHome.heroBadge}
                </div>

                <h1 className={`font-display text-[1.65rem] sm:text-5xl font-extrabold leading-[1.2] text-balance ${heroTitleColorClass}`}>
                  {resolvedHome.heroTitle}
                </h1>

                <p className={`text-sm sm:text-base leading-relaxed max-w-xl ${heroSubtitleColorClass}`}>
                  {resolvedHome.heroSubtitle}
                </p>

                {renderHeroButtons()}
              </div>

              {renderHeroMetaBar()}
            </div>

            {/* Clean Hero Editorial Frame */}
            <div className="lg:col-span-5">
              <div className={`relative h-full min-h-[200px] sm:min-h-[250px] lg:min-h-[300px] ${radiusClass} overflow-hidden border itsu-border-theme itsu-primary-bg`}>
                {!heroImgFailed ? (
                  <img
                    src={heroImageSrc}
                    alt="طلبة كلية تقنية المعلومات خلال جلسة عمل ومشاريع تقنية داخل الحرم الجامعي"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-8 text-center text-sm itsu-primary-muted">
                    {institutionLabel} — مركز الأنشطة والمشاريع الطلابية
                  </div>
                )}
                <div
                  className="pointer-events-none absolute top-0 left-0 w-24 h-24 itsu-dot-grid opacity-45"
                  aria-hidden="true"
                />
                <div
                  className="absolute inset-0 itsu-hero-scrim"
                  aria-hidden="true"
                />
                <div className="absolute bottom-0 right-0 left-0 p-4 sm:p-6 text-white space-y-1">
                  <div className="text-xs font-semibold opacity-90">
                    بوابة {institutionLabel} · {brandCode}
                  </div>
                  <div className="font-display text-sm sm:text-lg font-bold leading-snug">
                    {resolvedHome.heroImageCaption}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Dynamic Configurable Homepage Sections */}
      {resolvedHome.sectionOrder.map((sectionKey) => renderSectionByKey(sectionKey))}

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
            className="itsu-sheet-enter itsu-surface-card border rounded-t-2xl sm:rounded-xl max-w-3xl w-full overflow-hidden pb-[env(safe-area-inset-bottom)] sm:pb-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto mt-2.5 sm:hidden"
              aria-hidden="true"
            />
            <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b itsu-border-theme">
              <div>
                <div className="text-xs font-semibold itsu-accent-text">
                  {selectedPhoto.projectTag}
                </div>
                <h3
                  id="lightbox-photo-title"
                  className="font-display text-base sm:text-lg font-bold itsu-primary-text"
                >
                  {selectedPhoto.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPhoto(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg itsu-neutral-text hover:bg-[var(--itsu-primary-soft,#F8FAFC)] itsu-primary-text"
                aria-label="إغلاق عرض الصورة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="itsu-primary-bg flex items-center justify-center max-h-[55dvh] sm:max-h-[60vh] overflow-hidden">
              <img
                src={selectedPhoto.imageDataUrl}
                alt={selectedPhoto.title}
                referrerPolicy="no-referrer"
                className="w-full h-full max-h-[55dvh] sm:max-h-[60vh] object-contain"
              />
            </div>
            <div className="p-5 sm:p-6 space-y-3">
              <p className="text-sm itsu-primary-text leading-relaxed">{selectedPhoto.caption}</p>
              <div className="flex items-center justify-between text-[13px] itsu-neutral-text pt-3 border-t itsu-border-theme">
                <span>عدسة وتوثيق: {selectedPhoto.uploaderName}</span>
                <span className="font-mono-tabular">
                  {(selectedPhoto.createdAt || '').slice(0, 10)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
