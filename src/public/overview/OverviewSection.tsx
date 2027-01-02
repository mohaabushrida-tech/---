/**
 * بوابة الطلبة العامة · الصفحة الرئيسية والترحيب
 * أبرز الصادرات: OverviewSection
 */
import { useMemo, useState } from 'react';
import heroCampusImg from '../../assets/images/hero_itsu_tech_lab.webp';
import type {
  AcademicEvent,
  BrandIdentityConfig,
  Committee,
  CouncilProfile,
  HomeCtaTarget,
  Initiative,
  MediaPhoto,
  NavSection,
  NewsPost,
  UnionSettings,
  UserRole,
} from '../../types/itsu';
import { resolveHomeCustomization } from '../../utils/portal/homeConfig';
import { applyUiPreviewHomeOverride } from '../../utils/portal/uiPreview';
import { useUiPreview } from '../../hooks/useUiPreview';
import { resolvePublicMetricsDisplay, type MonthlyPerformanceReport } from '../../utils/management/metrics';
import {
  buildOverviewHighlights,
  sortUpcomingEventsByNearestDate,
} from '../../utils/portal/overviewHighlights';
import { ArchitecturalReveal } from '../../core/ui/MotionPrimitives';
import { MemberDailyStrip, type MemberDailyActionSummary } from './MemberDailyStrip';
import { OverviewHeroSection } from './OverviewHeroSection';
import { OverviewHighlightsStrip } from './OverviewHighlightsStrip';
import { OverviewPhotoLightbox } from './OverviewPhotoLightbox';
import { OverviewPublicSections } from './OverviewPublicSections';
import { FeaturedStudiosStrip } from '../../workspace/committee-studios/FeaturedStudiosStrip';

interface OverviewSectionProps {
  isSignedIn: boolean;
  isApprovedMember: boolean;
  userName?: string | null;
  userRole?: UserRole;
  userCommitteeId?: string;
  hasMediaPermission?: boolean;
  pendingTasksCount?: number;
  actionSummary?: MemberDailyActionSummary;
  canAccessCommitteeHub?: boolean;
  canAccessTasks?: boolean;
  canViewShowcase?: boolean;
  committees: Committee[];
  councilProfiles?: CouncilProfile[];
  activeTermLabel?: string;
  mediaPhotos: MediaPhoto[];
  newsPosts?: NewsPost[];
  events?: AcademicEvent[];
  initiatives?: Initiative[];
  brandIdentity?: BrandIdentityConfig;
  unionSettings?: UnionSettings;
  isSettingsLoading?: boolean;
  report: MonthlyPerformanceReport;
  onNavigate: (section: NavSection) => void;
  onOpenTask?: (taskId: string) => void;
  onOpenQuickJump?: () => void;
  onOpenOnboardingTour?: () => void;
  onJoinCommittee?: (committeeName: string) => void;
  onRequireAuth: () => void;
}

export function OverviewSection({
  isSignedIn,
  isApprovedMember,
  userName,
  userRole = 'student',
  userCommitteeId,
  hasMediaPermission = false,
  pendingTasksCount = 0,
  actionSummary,
  canAccessCommitteeHub = true,
  canAccessTasks = true,
  canViewShowcase = false,
  committees,
  activeTermLabel,
  mediaPhotos,
  newsPosts = [],
  events = [],
  initiatives = [],
  brandIdentity,
  unionSettings,
  isSettingsLoading = false,
  report,
  onNavigate,
  onOpenTask,
  onOpenQuickJump,
  onOpenOnboardingTour,
  onJoinCommittee,
  onRequireAuth,
}: OverviewSectionProps) {
  const [selectedPhoto, setSelectedPhoto] = useState<MediaPhoto | null>(null);

  const resolvedTerm = activeTermLabel?.trim() || '2026 / 2027';
  const institutionLabel =
    brandIdentity?.institutionLabel?.trim() || 'كلية تقنية المعلومات';
  const brandCode = brandIdentity?.unionCode?.trim() || 'ITSU';

  const { previewStyle } = useUiPreview();

  const resolvedHome = useMemo(() => {
    const base = resolveHomeCustomization(unionSettings, {
      isApprovedMember,
      isSignedIn,
    });
    return applyUiPreviewHomeOverride(base, previewStyle);
  }, [unionSettings, isApprovedMember, isSignedIn, previewStyle]);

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

  const upcomingEvents = useMemo(
    () => sortUpcomingEventsByNearestDate(events).slice(0, resolvedHome.eventsLimit),
    [events, resolvedHome.eventsLimit]
  );

  const highlights = useMemo(
    () =>
      buildOverviewHighlights({
        events,
        initiatives,
        newsPosts,
      }),
    [events, initiatives, newsPosts]
  );

  const resolvedMetrics = useMemo(
    () => resolvePublicMetricsDisplay(report, unionSettings),
    [report, unionSettings]
  );

  const featuredPhotos = useMemo(
    () => mediaPhotos.filter((p) => p.isFeaturedPublic).slice(0, resolvedHome.mediaLimit),
    [mediaPhotos, resolvedHome.mediaLimit]
  );

  const heroImageSrc = resolvedHome.heroImageUrl || heroCampusImg;

  const isMemberView = isSignedIn && isApprovedMember;

  return (
    <div className="space-y-6 sm:space-y-9">
      <OverviewHeroSection
        resolvedHome={resolvedHome}
        brandCode={brandCode}
        institutionLabel={institutionLabel}
        activeCommitteesCount={activeCommittees.length}
        heroImageSrc={heroImageSrc}
        isSettingsLoading={isSettingsLoading}
        isSignedIn={isSignedIn}
        radiusClass={radiusClass}
        heroRadiusClass={heroRadiusClass}
        onCtaAction={handleCtaAction}
        onNavigateSupport={() => onNavigate('support')}
      />

      {highlights.hasAny && (
        <ArchitecturalReveal delay={0.02}>
          <OverviewHighlightsStrip
            highlights={highlights}
            radiusClass={radiusClass}
            onNavigate={onNavigate}
          />
        </ArchitecturalReveal>
      )}

      {isMemberView && (
        <>
          <ArchitecturalReveal delay={0.03}>
            <MemberDailyStrip
              userName={userName}
              userRole={userRole}
              userCommitteeId={userCommitteeId}
              hasMediaPermission={hasMediaPermission}
              pendingTasksCount={pendingTasksCount}
              actionSummary={actionSummary}
              canAccessCommitteeHub={canAccessCommitteeHub}
              canAccessTasks={canAccessTasks}
              onNavigate={onNavigate}
              onOpenTask={onOpenTask}
              onOpenQuickJump={onOpenQuickJump}
              onOpenOnboardingTour={onOpenOnboardingTour}
            />
          </ArchitecturalReveal>
          <ArchitecturalReveal delay={0.06}>
            <FeaturedStudiosStrip
              isSignedIn={isSignedIn}
              isApprovedMember={isApprovedMember}
              isMemberView
              userRole={userRole}
              userCommitteeId={userCommitteeId}
              hasMediaPermission={hasMediaPermission}
              onNavigate={onNavigate}
              onRequireAuth={onRequireAuth}
            />
          </ArchitecturalReveal>
        </>
      )}

      {resolvedHome.sectionOrder.map((sectionKey, idx) => (
        <ArchitecturalReveal key={sectionKey} delay={Math.min(idx * 0.04, 0.12)}>
          <OverviewPublicSections
            sectionKey={sectionKey}
            resolvedHome={resolvedHome}
            resolvedTerm={resolvedTerm}
            radiusClass={radiusClass}
            isApprovedMember={isApprovedMember}
            canViewShowcase={canViewShowcase}
            initiatives={initiatives}
            newsPosts={newsPosts}
            events={events}
            latestNews={latestNews}
            upcomingEvents={upcomingEvents}
            visibleCommittees={visibleCommittees}
            resolvedMetrics={resolvedMetrics}
            report={report}
            featuredPhotos={featuredPhotos}
            onCtaAction={handleCtaAction}
            onNavigate={onNavigate}
            onJoinCommittee={onJoinCommittee}
            onSelectPhoto={setSelectedPhoto}
          />
        </ArchitecturalReveal>
      ))}

      <OverviewPhotoLightbox photo={selectedPhoto} onClose={() => setSelectedPhoto(null)} />
    </div>
  );
}
