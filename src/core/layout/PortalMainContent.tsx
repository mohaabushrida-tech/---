/**
 * الأساس المشترك · الهيكل والتنقل العام
 * أبرز الصادرات: PortalMainContent
 */
import { Search, Users } from 'lucide-react';
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { usePortalContext } from '../../context/PortalContext';
import type { NavSection, StudioId } from '../../types/itsu';
import { lazyWithRetry } from '../../utils/core/lazyWithRetry';
import {
  markMemberOnboardingDone,
  shouldShowMemberOnboarding,
} from '../../utils/management/memberOnboarding';
import { canLinkCertificateToInitiative } from '../../utils/media/mediaCertificateWorkflow';
import { filterPublicNewsPosts } from '../../utils/portal/newsEditorial';
import { STUDIO_MAP } from '../../utils/committees/studioCore';
import { CommitteeEmblem } from '../ui/CommitteeEmblem';
import { ContextHelpButton } from '../ui/ContextHelpButton';
import { OverviewSection } from '../../public/overview/OverviewSection';
import { SectionLoadingSkeleton } from '../ui/SectionLoadingSkeleton';

function StudioWorkspaceFrame({
  studioId,
  canOpenTeam,
  onNavigate,
  onOpenQuickJump,
  children,
}: {
  studioId: StudioId;
  canOpenTeam: boolean;
  onNavigate: (section: NavSection) => void;
  onOpenQuickJump?: () => void;
  children: ReactNode;
}) {
  const meta = STUDIO_MAP[studioId];
  return (
    <div data-studio-theme={studioId} className="space-y-4">
      <div className="rounded-xl border itsu-studio-surface px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 print:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <CommitteeEmblem committeeId={studioId} committeeName={meta.label} size={28} />
          <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            <span className="font-extrabold truncate">{meta.label}</span>
            <span className="opacity-50 hidden sm:inline" aria-hidden="true">·</span>
            <span className="opacity-85 hidden sm:inline truncate">{meta.kicker}</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {canOpenTeam && (
            <button
              type="button"
              onClick={() => onNavigate('committee_hub')}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-current/25 bg-white/85 dark:bg-[#0B1728]/75 text-[11px] font-bold hover:opacity-90 whitespace-nowrap transition-opacity"
            >
              <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>فريق لجنتي</span>
            </button>
          )}
          <ContextHelpButton
            title={meta.label}
            summary={meta.description}
            steps={[
              'تُعرض الأدوات اليومية السريعة في أعلى الاستوديو للاستخدام المتكرر.',
              'استخدم زر «فريق لجنتي» لمتابعة الأعضاء والمهام والتعاميم الخاصة بلجنتك.',
              'اضغط «تبديل الأداة» أو Ctrl+K للانتقال المباشر لأي أداة أو استوديو مسموح لك.',
            ]}
          />
          {onOpenQuickJump && (
            <button
              type="button"
              onClick={onOpenQuickJump}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 rounded-lg border itsu-studio-btn-active text-[11px] font-bold whitespace-nowrap transition-colors"
            >
              <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>تبديل الأداة</span>
            </button>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}

const AuthModal = lazyWithRetry(() =>
  import('./AuthModal').then((m) => ({ default: m.AuthModal }))
);
const NotificationsDrawer = lazyWithRetry(() =>
  import('./NotificationsDrawer').then((m) => ({ default: m.NotificationsDrawer }))
);
const MemberOnboardingModal = lazyWithRetry(() =>
  import('../../public/membership/MemberOnboardingModal').then((m) => ({
    default: m.MemberOnboardingModal,
  }))
);
const NewsSection = lazyWithRetry(() =>
  import('../../public/news/NewsSection').then((m) => ({ default: m.NewsSection }))
);
const EventsSection = lazyWithRetry(() =>
  import('../../public/events/EventsSection').then((m) => ({ default: m.EventsSection }))
);
const InitiativesSection = lazyWithRetry(() =>
  import('../../public/initiatives/InitiativesSection').then((m) => ({ default: m.InitiativesSection }))
);
const ConfidentialSupportSection = lazyWithRetry(() =>
  import('../../public/support/ConfidentialSupportSection').then((m) => ({
    default: m.ConfidentialSupportSection,
  }))
);
const FacultyPortalSection = lazyWithRetry(() =>
  import('../../public/faculty/FacultyPortalSection').then((m) => ({
    default: m.FacultyPortalSection,
  }))
);
const AcademicResourcesSection = lazyWithRetry(() =>
  import('../../public/resources/AcademicResourcesSection').then((m) => ({
    default: m.AcademicResourcesSection,
  }))
);
const UnifiedCalendarSection = lazyWithRetry(() =>
  import('../../public/calendar/UnifiedCalendarSection').then((m) => ({
    default: m.UnifiedCalendarSection,
  }))
);
const SemesterShowcaseSection = lazyWithRetry(() =>
  import('../../public/showcase/SemesterShowcaseSection').then((m) => ({
    default: m.SemesterShowcaseSection,
  }))
);
const MediaStudioSection = lazyWithRetry(() =>
  import('../../workspace/media-studio/MediaStudioSection').then((m) => ({
    default: m.MediaStudioSection,
  }))
);
const MembershipCardSection = lazyWithRetry(() =>
  import('../../public/membership/MembershipCardSection').then((m) => ({
    default: m.MembershipCardSection,
  }))
);
const OfficialTemplatesSection = lazyWithRetry(() =>
  import('../../workspace/templates-print/OfficialTemplatesSection').then((m) => ({
    default: m.OfficialTemplatesSection,
  }))
);
const SmartDashboardSection = lazyWithRetry(() =>
  import('../../workspace/management/SmartDashboardSection').then((m) => ({
    default: m.SmartDashboardSection,
  }))
);
const TasksSection = lazyWithRetry(() =>
  import('../../workspace/tasks/TasksSection').then((m) => ({ default: m.TasksSection }))
);
const CommitteeHubSection = lazyWithRetry(() =>
  import('../../workspace/my-committee/CommitteeHubSection').then((m) => ({
    default: m.CommitteeHubSection,
  }))
);
const CommitteesManagementSection = lazyWithRetry(() =>
  import('../../workspace/my-committee/CommitteesManagementSection').then((m) => ({
    default: m.CommitteesManagementSection,
  }))
);
const UnionGuideSection = lazyWithRetry(() =>
  import('../../public/guide/UnionGuideSection').then((m) => ({
    default: m.UnionGuideSection,
  }))
);
const TechStudioSection = lazyWithRetry(() =>
  import('../../workspace/committee-studios/TechStudioSection').then((m) => ({
    default: m.TechStudioSection,
  }))
);
const AcademicStudioSection = lazyWithRetry(() =>
  import('../../workspace/committee-studios/AcademicStudioSection').then((m) => ({
    default: m.AcademicStudioSection,
  }))
);
const ActivitiesStudioSection = lazyWithRetry(() =>
  import('../../workspace/committee-studios/ActivitiesStudioSection').then((m) => ({
    default: m.ActivitiesStudioSection,
  }))
);
const PrStudioSection = lazyWithRetry(() =>
  import('../../workspace/committee-studios/PrStudioSection').then((m) => ({
    default: m.PrStudioSection,
  }))
);

export function PortalMainContent() {
  const {
    activeSection,
    visibleSections,
    deepLink,
    authUser,
    authLoading,
    emailVerifiedOverride,
    onEmailVerifiedOverride,
    onResendVerificationEmail,
    onRefreshCurrentAuthUser,
    isApprovedAccess,
    userRole,
    userCommitteeId,
    grantedPermissions,
    userProfile,
    committees,
    taskForces,
    councilProfiles,
    memberDirectory,
    auditLogs,
    budgetEntries,
    mediaPhotos,
    newsPosts,
    events,
    initiatives,
    tasks,
    archiveDocs,
    supportTickets,
    allUsers,
    allRoles,
    serverCounts,
    safetyValveGovernance,
    unionSettings,
    unionSettingsReady,
    brandIdentity,
    departments,
    report,
    activePresidentName,
    userEventRsvpIds,
    userInitiativeApplications,
    allInitiativeApplications,
    profileChangeRequests,
    lostCardRequests,
    emailNotifications,
    visibleNotifications,
    readIds,
    academicSessionStudentId,
    academicSessionPasses,
    preselectedCommitteeName,
    mediaStudioTab,
    studioActiveTabs,
    mediaStudioPrefill,
    newsDraftPrefill,
    taskPrefill,
    resolvedDashboardSubTab,
    broadcastPrefillCommitteeId,
    authModalOpen,
    authInitialTab,
    notificationsOpen,
    onNavigate,
    onSelectPreselectedCommittee,
    onOpenAuthModal,
    onCloseAuthModal,
    onGoogleSignIn,
    onAcademicIdSignIn,
    onAcademicIdSignOut,
    onRefreshAcademicPasses,
    onRefreshEventRsvpState,
    onSelectMediaStudioTab,
    onClearMediaStudioPrefill,
    onOpenNewsDraft,
    onClearNewsDraftPrefill,
    onOpenActivityTask,
    onClearTaskPrefill,
    onSelectDashboardSubTab,
    onOpenCommitteeBroadcast,
    onClearBroadcastPrefill,
    onCloseNotifications,
    onMarkAllRead,
    onMarkOneRead,
    onOpenNotification,
    hasMoreNews,
    hasMoreEvents,
    hasMoreInitiatives,
    hasMoreTasks,
    hasMoreUsers,
    hasMoreApplications,
    onLoadMoreNews,
    onLoadMoreEvents,
    onLoadMoreInitiatives,
    onLoadMoreTasks,
    onLoadMoreUsers,
    onLoadMoreApplications,
    taskCapabilities,
    focusedTaskId,
    onClearFocusedTask,
    onOpenTask,
    pendingTasksCount,
    actionRequiredSummary,
    onOpenQuickJump,
  } = usePortalContext();

  const activeCommittees = committees.filter((c) => c.isActive !== false);
  const canOpenTeam = visibleSections.includes('committee_hub');

  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [onboardingSessionDismissed, setOnboardingSessionDismissed] = useState<string | null>(
    null
  );

  useEffect(() => {
    const uid = authUser?.uid ?? null;
    if (!uid || !isApprovedAccess) {
      setOnboardingOpen(false);
      return;
    }
    if (onboardingSessionDismissed === uid) return;
    if (
      shouldShowMemberOnboarding({
        isSignedIn: Boolean(authUser),
        isApprovedMember: isApprovedAccess,
        uid,
      })
    ) {
      setOnboardingOpen(true);
    }
  }, [authUser, isApprovedAccess, onboardingSessionDismissed]);

  const handleCloseOnboarding = (markCompleted: boolean) => {
    const uid = authUser?.uid ?? null;
    setOnboardingOpen(false);
    if (uid) {
      setOnboardingSessionDismissed(uid);
      if (markCompleted) {
        markMemberOnboardingDone(uid);
      }
    }
  };

  const handleOpenOnboardingTour = () => {
    if (!authUser || !isApprovedAccess) return;
    setOnboardingOpen(true);
  };
  const metricsSnapshot = {
    periodLabel: unionSettings.activeTermLabel || '2026 / 2027',
    activeMembers: Math.max(
      memberDirectory.length,
      allUsers.filter((u) => u.membershipStatus === 'active').length
    ),
    eventsCount: events.length,
    initiativesCount: initiatives.length,
    completedTasks: report.completedTasksCount,
    completionRatePercent: Math.round(report.activityAndCompletionRate),
    committeesCount: activeCommittees.length,
  };

  return (
    <>
      <main className="flex-1 max-w-[1280px] mx-auto w-full px-3.5 sm:px-8 py-5 sm:py-10">
        <Suspense
          fallback={
            <SectionLoadingSkeleton
              variant={activeSection === 'dashboard' ? 'dashboard' : 'page'}
              label="جارٍ تحميل القسم..."
            />
          }
        >
          <div key={activeSection} className="itsu-section-enter">
            {activeSection === 'overview' && (
              <OverviewSection
                isSignedIn={Boolean(authUser)}
                isApprovedMember={isApprovedAccess}
                userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                userRole={userRole}
                userCommitteeId={userCommitteeId}
                hasMediaPermission={
                  grantedPermissions.includes('templates') ||
                  grantedPermissions.includes('media_gallery')
                }
                pendingTasksCount={pendingTasksCount}
                actionSummary={actionRequiredSummary}
                canAccessCommitteeHub={visibleSections.includes('committee_hub')}
                canAccessTasks={visibleSections.includes('tasks')}
                canViewShowcase={visibleSections.includes('showcase')}
                committees={activeCommittees}
                councilProfiles={councilProfiles}
                activeTermLabel={unionSettings.activeTermLabel}
                mediaPhotos={mediaPhotos}
                newsPosts={filterPublicNewsPosts(newsPosts)}
                events={events}
                initiatives={initiatives}
                brandIdentity={brandIdentity}
                unionSettings={unionSettings}
                isSettingsLoading={!unionSettingsReady}
                report={report}
                onNavigate={onNavigate}
                onOpenTask={onOpenTask}
                onOpenQuickJump={onOpenQuickJump}
                onOpenOnboardingTour={isApprovedAccess ? handleOpenOnboardingTour : undefined}
                onJoinCommittee={(committeeName) => {
                  onSelectPreselectedCommittee(committeeName);
                  onNavigate('membership');
                }}
                onRequireAuth={() => onOpenAuthModal()}
              />
            )}

            {activeSection === 'news' && visibleSections.includes('news') && (
              <NewsSection
                posts={newsPosts}
                committees={activeCommittees}
                userUid={authUser?.uid ?? null}
                userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                userRole={userRole}
                userCommitteeId={userCommitteeId}
                focusedPostId={deepLink.postId}
                draftPrefill={newsDraftPrefill}
                onClearDraftPrefill={onClearNewsDraftPrefill}
                hasMoreNews={hasMoreNews}
                onLoadMoreNews={onLoadMoreNews}
                onRequireAuth={() => onOpenAuthModal()}
              />
            )}

            {activeSection === 'guide' && visibleSections.includes('guide') && (
              <UnionGuideSection
                committees={committees}
                councilProfiles={councilProfiles}
                tasks={tasks}
                allRoles={allRoles}
                memberDirectory={memberDirectory}
                brandIdentity={brandIdentity}
                departments={departments}
                initiatives={initiatives}
                initialTab={deepLink.guideTab}
                initialVerifyCode={deepLink.verifyCardCode}
                onNavigate={onNavigate}
              />
            )}

            {activeSection === 'resources' && visibleSections.includes('resources') && (
              <AcademicResourcesSection
                departments={departments}
                committees={activeCommittees}
                userUid={authUser?.uid ?? null}
                userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                userRole={userRole}
                userCommitteeId={userCommitteeId}
                onNavigate={onNavigate}
                onRequireAuth={() => onOpenAuthModal()}
              />
            )}

            {activeSection === 'calendar' && visibleSections.includes('calendar') && (
              <UnifiedCalendarSection
                events={events}
                initiatives={initiatives}
                tasks={tasks}
                isApprovedMember={isApprovedAccess}
                userUid={authUser?.uid ?? null}
                userRole={userRole}
                userCommitteeId={userCommitteeId}
                onNavigate={onNavigate}
                onOpenTask={onOpenTask}
              />
            )}

            {activeSection === 'showcase' && visibleSections.includes('showcase') && (
              <SemesterShowcaseSection
                activeTermLabel={unionSettings.activeTermLabel}
                unionName={brandIdentity?.unionName}
                institutionLabel={brandIdentity?.institutionLabel}
                presidentName={activePresidentName}
                events={events}
                initiatives={initiatives}
                newsPosts={filterPublicNewsPosts(newsPosts)}
                mediaPhotos={mediaPhotos}
                committees={activeCommittees}
                onNavigate={onNavigate}
              />
            )}

            {activeSection === 'membership' && (
              <MembershipCardSection
                userUid={authUser?.uid ?? null}
                userEmail={authUser?.email ?? null}
                userName={authUser?.displayName ?? null}
                userRole={userRole}
                userProfile={userProfile}
                emailVerified={Boolean(authUser?.emailVerified || emailVerifiedOverride)}
                isPasswordProvider={
                  authUser?.providerData?.some((p) => p.providerId === 'password') ?? false
                }
                hideEmailVerificationBanner={true}
                onResendVerificationEmail={onResendVerificationEmail}
                onRefreshVerification={async () => {
                  const verified = await onRefreshCurrentAuthUser();
                  if (verified) onEmailVerifiedOverride();
                  return verified;
                }}
                committees={activeCommittees}
                departments={departments}
                membershipRegistrationOpen={unionSettings.membershipRegistrationOpen}
                membershipClosedReason={unionSettings.membershipClosedReason}
                profileChangeRequests={profileChangeRequests.filter(
                  (r) => r.applicantUid === authUser?.uid
                )}
                lostCardRequests={lostCardRequests.filter(
                  (r) => r.applicantUid === authUser?.uid
                )}
                emailNotifications={emailNotifications.filter(
                  (item) => item.recipientUid === authUser?.uid
                )}
                preselectedCommitteeName={preselectedCommitteeName}
                activeTermLabel={unionSettings.activeTermLabel}
                brandIdentity={brandIdentity}
                tasks={tasks}
                events={events}
                initiatives={initiatives}
                onVerifyCard={(cardNumber) => onNavigate('guide', 'verifier', cardNumber)}
                onClearPreselectedCommittee={() => onSelectPreselectedCommittee(null)}
                onRequireAuth={() => onOpenAuthModal()}
              />
            )}

            {activeSection === 'committee_hub' && visibleSections.includes('committee_hub') && (
              <CommitteeHubSection
                committees={activeCommittees}
                memberDirectory={memberDirectory}
                tasks={tasks}
                events={events}
                initiatives={initiatives}
                taskForces={taskForces}
                visibleNotifications={visibleNotifications}
                userUid={authUser?.uid ?? null}
                userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                userRole={userRole}
                userCommitteeId={userCommitteeId}
                userProfile={userProfile}
                initialCommitteeId={deepLink.committeeId}
                activeTermLabel={unionSettings.activeTermLabel}
                onNavigate={onNavigate}
                onOpenTask={onOpenTask}
                onOpenActivityTask={onOpenActivityTask}
                onOpenNewsDraft={onOpenNewsDraft}
                onSelectMediaStudioTab={onSelectMediaStudioTab}
                onOpenOnboardingTour={isApprovedAccess ? handleOpenOnboardingTour : undefined}
                onRequireAuth={() => onOpenAuthModal()}
              />
            )}

            {activeSection === 'initiatives' && visibleSections.includes('initiatives') && (
              <InitiativesSection
                initiatives={initiatives}
                userApplications={userInitiativeApplications}
                allApplications={allInitiativeApplications}
                notifications={visibleNotifications}
                committees={activeCommittees}
                taskForces={taskForces}
                memberDirectory={memberDirectory}
                allUsers={allUsers}
                allRoles={allRoles}
                departments={departments}
                userUid={authUser?.uid ?? null}
                userEmail={authUser?.email ?? null}
                userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                userRole={userRole}
                userCommitteeId={userCommitteeId}
                activeTermLabel={unionSettings.activeTermLabel}
                userProfile={userProfile}
                isApprovedMember={isApprovedAccess}
                academicSessionStudentId={academicSessionStudentId}
                academicSessionPasses={academicSessionPasses}
                onAcademicIdSignIn={onAcademicIdSignIn}
                onAcademicIdSignOut={onAcademicIdSignOut}
                onRefreshAcademicPasses={onRefreshAcademicPasses}
                focusedInitiativeId={deepLink.initiativeId}
                hasMoreInitiatives={hasMoreInitiatives}
                hasMoreApplications={hasMoreApplications}
                onLoadMoreInitiatives={onLoadMoreInitiatives}
                onLoadMoreApplications={onLoadMoreApplications}
                reviewGrantedInitiativeIds={taskCapabilities.initiativeReviewIds}
                qrGrantedInitiativeIds={taskCapabilities.eventQrIds}
                tasks={tasks}
                onOpenTask={onOpenTask}
                onOpenActivityTask={onOpenActivityTask}
                onOpenNewsDraft={onOpenNewsDraft}
                onSelectMediaStudioTab={onSelectMediaStudioTab}
                onRequireAuth={() => onOpenAuthModal()}
              />
            )}

            {activeSection === 'events' && visibleSections.includes('events') && (
              <EventsSection
                events={events}
                committees={activeCommittees}
                taskForces={taskForces}
                memberDirectory={memberDirectory}
                allUsers={allUsers}
                allRoles={allRoles}
                departments={departments}
                userUid={authUser?.uid ?? null}
                userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                userRole={userRole}
                userCommitteeId={userCommitteeId}
                activeTermLabel={unionSettings.activeTermLabel}
                rsvpEventIds={userEventRsvpIds}
                qrGrantedEventIds={taskCapabilities.eventQrIds}
                focusedEventId={deepLink.eventId}
                hasMoreEvents={hasMoreEvents}
                onLoadMoreEvents={onLoadMoreEvents}
                tasks={tasks}
                onOpenTask={onOpenTask}
                onOpenActivityTask={onOpenActivityTask}
                onOpenNewsDraft={onOpenNewsDraft}
                onSelectMediaStudioTab={onSelectMediaStudioTab}
                onRequireAuth={() => onOpenAuthModal()}
                onRsvpChanged={() => {
                  void onRefreshEventRsvpState();
                }}
              />
            )}

            {activeSection === 'support' && visibleSections.includes('support') && (
              <ConfidentialSupportSection
                tickets={supportTickets}
                userUid={authUser?.uid ?? null}
                userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                userRole={userRole}
                grantedPermissions={grantedPermissions}
              />
            )}

            {activeSection === 'faculty' && visibleSections.includes('faculty') && (
              <FacultyPortalSection
                departments={departments}
                userUid={authUser?.uid ?? null}
                userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                userEmail={authUser?.email ?? null}
                userRole={userRole}
                userCommitteeId={userCommitteeId}
                onNavigate={onNavigate}
              />
            )}

            {activeSection === 'tasks' && visibleSections.includes('tasks') && (
              <TasksSection
                tasks={tasks}
                committees={activeCommittees}
                taskForces={taskForces}
                councilProfiles={councilProfiles}
                memberDirectory={memberDirectory}
                allUsers={allUsers}
                allRoles={allRoles}
                events={events}
                initiatives={initiatives}
                allInitiativeApplications={allInitiativeApplications}
                supportTickets={supportTickets}
                grantedPermissions={grantedPermissions}
                userUid={authUser?.uid ?? null}
                userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                userRole={userRole}
                userCommitteeId={userCommitteeId}
                activeTermLabel={unionSettings.activeTermLabel}
                initialFocusedTaskId={focusedTaskId}
                onClearFocusedTask={onClearFocusedTask}
                taskPrefill={taskPrefill}
                onClearTaskPrefill={onClearTaskPrefill}
                taskCapabilities={taskCapabilities}
                hasMoreTasks={hasMoreTasks}
                onLoadMoreTasks={onLoadMoreTasks}
                onRequireAuth={() => onOpenAuthModal()}
                onNavigate={onNavigate}
              />
            )}

            {(activeSection === 'media_studio' || activeSection === 'media_admin') &&
              (visibleSections.includes('media_studio') ||
                visibleSections.includes('media_admin')) && (
                <StudioWorkspaceFrame
                  studioId="media"
                  canOpenTeam={canOpenTeam}
                  onNavigate={onNavigate}
                  onOpenQuickJump={onOpenQuickJump}
                >
                  <MediaStudioSection
                    userRole={userRole}
                    grantedPermissions={grantedPermissions}
                    hasTemporaryCertificateGrant={taskCapabilities.hasCapability('certificates_issue')}
                    certificateGrantTaskId={taskCapabilities.certificatesTaskId}
                    activeMediaTaskId={taskCapabilities.mediaUploadTaskId}
                    unionSettings={unionSettings}
                    presidentName={activePresidentName}
                    mediaPhotos={mediaPhotos}
                    userUid={authUser?.uid ?? null}
                    userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                    committees={activeCommittees}
                    initialTab={activeSection === 'media_admin' ? 'gallery' : mediaStudioTab}
                    prefill={mediaStudioPrefill}
                    onClearPrefill={onClearMediaStudioPrefill}
                    onRequireAuth={() => onOpenAuthModal()}
                    onSelectTab={(tab) => onSelectMediaStudioTab(tab)}
                    newsPosts={newsPosts}
                    events={events}
                    initiatives={initiatives}
                    initiativeApplications={
                      canLinkCertificateToInitiative(userRole) ? allInitiativeApplications : []
                    }
                    onNavigate={onNavigate}
                    metricsSnapshot={metricsSnapshot}
                    unionName={brandIdentity?.unionName}
                  />
                </StudioWorkspaceFrame>
              )}

            {activeSection === 'studio_tech' && visibleSections.includes('studio_tech') && (
              <StudioWorkspaceFrame
                studioId="technical"
                canOpenTeam={canOpenTeam}
                onNavigate={onNavigate}
                onOpenQuickJump={onOpenQuickJump}
              >
                <TechStudioSection
                  tasks={tasks}
                  events={events}
                  userUid={authUser?.uid ?? null}
                  userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                  userRole={userRole}
                  userCommitteeId={userCommitteeId}
                  memberToolAccess={committees.find((c) => c.id === 'technical')?.memberToolAccess}
                  requestedTab={studioActiveTabs.technical}
                  onOpenTask={onOpenTask}
                  onRequireAuth={() => onOpenAuthModal()}
                />
              </StudioWorkspaceFrame>
            )}

            {activeSection === 'studio_academic' &&
              visibleSections.includes('studio_academic') && (
                <StudioWorkspaceFrame
                  studioId="academic"
                  canOpenTeam={canOpenTeam}
                  onNavigate={onNavigate}
                  onOpenQuickJump={onOpenQuickJump}
                >
                  <AcademicStudioSection
                    events={events}
                    userUid={authUser?.uid ?? null}
                    userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                    userRole={userRole}
                    userCommitteeId={userCommitteeId}
                    memberToolAccess={committees.find((c) => c.id === 'academic')?.memberToolAccess}
                    requestedTab={studioActiveTabs.academic}
                    onNavigate={onNavigate}
                    onRequireAuth={() => onOpenAuthModal()}
                  />
                </StudioWorkspaceFrame>
              )}

            {activeSection === 'studio_activities' &&
              visibleSections.includes('studio_activities') && (
                <StudioWorkspaceFrame
                  studioId="activities"
                  canOpenTeam={canOpenTeam}
                  onNavigate={onNavigate}
                  onOpenQuickJump={onOpenQuickJump}
                >
                  <ActivitiesStudioSection
                    events={events}
                    userUid={authUser?.uid ?? null}
                    userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                    userRole={userRole}
                    userCommitteeId={userCommitteeId}
                    memberToolAccess={committees.find((c) => c.id === 'activities')?.memberToolAccess}
                    requestedTab={studioActiveTabs.activities}
                    onOpenEvents={() => onNavigate('events')}
                    onOpenOfficialTemplates={
                      visibleSections.includes('official_templates')
                        ? () => onNavigate('official_templates')
                        : undefined
                    }
                    onOpenNewsDraft={(draft) =>
                      onOpenNewsDraft({
                        title: draft.title,
                        summary: draft.summary,
                        body: draft.body,
                        category: 'تقرير إنجاز',
                      })
                    }
                    onRequireAuth={() => onOpenAuthModal()}
                  />
                </StudioWorkspaceFrame>
              )}

            {activeSection === 'studio_pr' && visibleSections.includes('studio_pr') && (
              <StudioWorkspaceFrame
                studioId="pr"
                canOpenTeam={canOpenTeam}
                onNavigate={onNavigate}
                onOpenQuickJump={onOpenQuickJump}
              >
                <PrStudioSection
                  events={events}
                  userUid={authUser?.uid ?? null}
                  userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                  userRole={userRole}
                  userCommitteeId={userCommitteeId}
                  memberToolAccess={committees.find((c) => c.id === 'pr')?.memberToolAccess}
                  requestedTab={studioActiveTabs.pr}
                  onOpenOfficialTemplates={
                    visibleSections.includes('official_templates')
                      ? () => onNavigate('official_templates')
                      : undefined
                  }
                />
              </StudioWorkspaceFrame>
            )}

            {activeSection === 'official_templates' &&
              visibleSections.includes('official_templates') && (
                <OfficialTemplatesSection
                  userUid={authUser?.uid ?? null}
                  userRole={userRole}
                  userCommitteeId={userCommitteeId}
                  grantedPermissions={grantedPermissions}
                  committees={committees}
                  events={events}
                  archiveDocs={archiveDocs}
                  unionSettings={unionSettings}
                  departments={departments}
                  taskForces={taskForces}
                  initiatives={initiatives}
                  safetyValveGovernance={safetyValveGovernance}
                  allUsers={allUsers}
                  allRoles={allRoles}
                  memberDirectory={memberDirectory}
                  initiativeApplications={allInitiativeApplications}
                  report={report}
                  presidentName={activePresidentName}
                  onRequireAuth={() => onOpenAuthModal()}
                />
              )}

            {activeSection === 'committees_admin' &&
              visibleSections.includes('committees_admin') && (
                <CommitteesManagementSection
                  userUid={authUser?.uid ?? null}
                  userRole={userRole}
                  userCommitteeId={userCommitteeId}
                  grantedPermissions={grantedPermissions}
                  committees={committees}
                  departments={departments}
                  taskForces={taskForces}
                  councilProfiles={councilProfiles}
                  allUsers={allUsers}
                  memberDirectory={memberDirectory}
                  allRoles={allRoles}
                  tasks={tasks}
                  events={events}
                  initiatives={initiatives}
                  onOpenCommitteeBroadcast={onOpenCommitteeBroadcast}
                  onRequireAuth={() => onOpenAuthModal()}
                />
              )}

            {activeSection === 'dashboard' && visibleSections.includes('dashboard') && (
              <SmartDashboardSection
                report={report}
                userUid={authUser?.uid ?? null}
                userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                userRole={userRole}
                userCommitteeId={userCommitteeId}
                grantedPermissions={grantedPermissions}
                tasks={tasks}
                events={events}
                committees={committees}
                departments={departments}
                taskForces={taskForces}
                memberDirectory={memberDirectory}
                auditLogs={auditLogs}
                budgetEntries={budgetEntries}
                newsPosts={newsPosts}
                serverCounts={serverCounts}
                supportTickets={supportTickets}
                openSupportCount={
                  serverCounts.openSupportCount ??
                  supportTickets.filter((t) => t.status !== 'resolved').length
                }
                initiatives={initiatives}
                unionSettings={unionSettings}
                safetyValveGovernance={safetyValveGovernance}
                allUsers={allUsers}
                allRoles={allRoles}
                profileChangeRequests={profileChangeRequests}
                lostCardRequests={lostCardRequests}
                emailNotifications={emailNotifications}
                mediaPhotos={mediaPhotos}
                presidentName={activePresidentName}
                activeSubTab={resolvedDashboardSubTab}
                broadcastPrefillCommitteeId={broadcastPrefillCommitteeId}
                onClearBroadcastPrefill={onClearBroadcastPrefill}
                hasMoreUsers={hasMoreUsers}
                onLoadMoreUsers={onLoadMoreUsers}
                onRequireAuth={() => onOpenAuthModal()}
                onNavigateSection={onNavigate}
                onSelectSubTab={onSelectDashboardSubTab}
              />
            )}
          </div>
        </Suspense>
      </main>

      <Suspense fallback={null}>
        {authModalOpen && (
          <AuthModal
            isOpen={authModalOpen}
            initialTab={authInitialTab}
            onClose={onCloseAuthModal}
            onGoogleSignIn={onGoogleSignIn}
            onNavigateToMembership={() => onNavigate('membership')}
            onNavigateToSupport={() => onNavigate('support')}
            onAcademicIdSignIn={onAcademicIdSignIn}
            initiatives={initiatives}
            userUid={authUser?.uid ?? null}
            userName={userProfile?.fullName ?? authUser?.displayName ?? null}
            authLoading={authLoading}
          />
        )}

        {notificationsOpen && (
          <NotificationsDrawer
            isOpen={notificationsOpen}
            onClose={onCloseNotifications}
            notifications={visibleNotifications}
            readIds={readIds}
            canMarkRead
            onMarkAllRead={onMarkAllRead}
            onMarkOneRead={(id) => void onMarkOneRead(id)}
            onOpenNotification={onOpenNotification}
            onOpenLinkedTask={(taskId) => {
              onCloseNotifications();
              onOpenTask(taskId);
            }}
          />
        )}

        {onboardingOpen && isApprovedAccess && (
          <MemberOnboardingModal
            open={onboardingOpen}
            userName={userProfile?.fullName ?? authUser?.displayName ?? null}
            visibleSections={visibleSections}
            onClose={handleCloseOnboarding}
            onNavigate={onNavigate}
          />
        )}
      </Suspense>
    </>
  );
}
