import { Suspense } from 'react';
import { usePortalContext } from '../context/PortalContext';
import { lazyWithRetry } from '../utils/lazyWithRetry';
import { OverviewSection } from './OverviewSection';

const AuthModal = lazyWithRetry(() =>
  import('./AuthModal').then((m) => ({ default: m.AuthModal }))
);
const NotificationsDrawer = lazyWithRetry(() =>
  import('./NotificationsDrawer').then((m) => ({ default: m.NotificationsDrawer }))
);
const NewsSection = lazyWithRetry(() =>
  import('./NewsSection').then((m) => ({ default: m.NewsSection }))
);
const EventsSection = lazyWithRetry(() =>
  import('./EventsSection').then((m) => ({ default: m.EventsSection }))
);
const InitiativesSection = lazyWithRetry(() =>
  import('./InitiativesSection').then((m) => ({ default: m.InitiativesSection }))
);
const ConfidentialSupportSection = lazyWithRetry(() =>
  import('./ConfidentialSupportSection').then((m) => ({
    default: m.ConfidentialSupportSection,
  }))
);
const MediaGalleryAdminSection = lazyWithRetry(() =>
  import('./MediaGalleryAdminSection').then((m) => ({
    default: m.MediaGalleryAdminSection,
  }))
);
const MediaStudioSection = lazyWithRetry(() =>
  import('./MediaStudioSection').then((m) => ({
    default: m.MediaStudioSection,
  }))
);
const MembershipCardSection = lazyWithRetry(() =>
  import('./MembershipCardSection').then((m) => ({
    default: m.MembershipCardSection,
  }))
);
const OfficialTemplatesSection = lazyWithRetry(() =>
  import('./OfficialTemplatesSection').then((m) => ({
    default: m.OfficialTemplatesSection,
  }))
);
const SmartDashboardSection = lazyWithRetry(() =>
  import('./SmartDashboardSection').then((m) => ({
    default: m.SmartDashboardSection,
  }))
);
const TasksSection = lazyWithRetry(() =>
  import('./TasksSection').then((m) => ({ default: m.TasksSection }))
);
const CommitteeHubSection = lazyWithRetry(() =>
  import('./CommitteeHubSection').then((m) => ({
    default: m.CommitteeHubSection,
  }))
);
const CommitteesManagementSection = lazyWithRetry(() =>
  import('./CommitteesManagementSection').then((m) => ({
    default: m.CommitteesManagementSection,
  }))
);
const UnionGuideSection = lazyWithRetry(() =>
  import('./UnionGuideSection').then((m) => ({
    default: m.UnionGuideSection,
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
    onSelectDashboardSubTab,
    onOpenCommitteeBroadcast,
    onClearBroadcastPrefill,
    onCloseNotifications,
    onMarkAllRead,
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
  } = usePortalContext();

  const activeCommittees = committees.filter((c) => c.isActive !== false);

  return (
    <>
      <main className="flex-1 max-w-[1280px] mx-auto w-full px-3.5 sm:px-8 py-5 sm:py-10">
        <Suspense
          fallback={
            <div
              role="status"
              className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-10 text-center space-y-2 text-xs text-[#475569] dark:text-[#94A3B8]"
            >
              <div className="inline-block w-6 h-6 rounded-full border-2 border-[#0284C7] dark:border-[#38BDF8] border-t-transparent animate-spin" />
              <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">جارٍ تحميل القسم...</div>
            </div>
          }
        >
          <div key={activeSection} className="itsu-section-enter">
            {activeSection === 'overview' && (
              <OverviewSection
                isSignedIn={Boolean(authUser)}
                isApprovedMember={isApprovedAccess}
                committees={activeCommittees}
                councilProfiles={councilProfiles}
                activeTermLabel={unionSettings.activeTermLabel}
                mediaPhotos={mediaPhotos}
                newsPosts={newsPosts}
                events={events}
                initiatives={initiatives}
                brandIdentity={brandIdentity}
                unionSettings={unionSettings}
                isSettingsLoading={!unionSettingsReady}
                report={report}
                onNavigate={onNavigate}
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
                tasks={tasks}
                events={events}
                initiatives={initiatives}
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
                onNavigate={onNavigate}
                onOpenTask={onOpenTask}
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
                taskCapabilities={taskCapabilities}
                hasMoreTasks={hasMoreTasks}
                onLoadMoreTasks={onLoadMoreTasks}
                onRequireAuth={() => onOpenAuthModal()}
                onNavigate={onNavigate}
              />
            )}

            {activeSection === 'media_admin' && visibleSections.includes('media_admin') && (
              <MediaGalleryAdminSection
                mediaPhotos={mediaPhotos}
                committees={activeCommittees}
                userUid={authUser?.uid ?? null}
                userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                userRole={userRole}
                grantedPermissions={grantedPermissions}
                activeMediaTaskId={taskCapabilities.mediaUploadTaskId}
                onRequireAuth={() => onOpenAuthModal()}
                onOpenHomeCustomizer={() => {
                  onSelectDashboardSubTab('appearance');
                  onNavigate('dashboard');
                }}
              />
            )}

            {activeSection === 'media_studio' && visibleSections.includes('media_studio') && (
              <MediaStudioSection
                userRole={userRole}
                grantedPermissions={grantedPermissions}
                hasTemporaryCertificateGrant={taskCapabilities.hasCapability('certificates_issue')}
                certificateGrantTaskId={taskCapabilities.certificatesTaskId}
                unionSettings={unionSettings}
                presidentName={activePresidentName}
                mediaPhotos={mediaPhotos}
                userUid={authUser?.uid ?? null}
                userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                committees={activeCommittees}
                initialTab={mediaStudioTab}
              />
            )}

            {activeSection === 'official_templates' &&
              visibleSections.includes('official_templates') && (
                <OfficialTemplatesSection
                  userUid={authUser?.uid ?? null}
                  userRole={userRole}
                  userCommitteeId={userCommitteeId}
                  grantedPermissions={grantedPermissions}
                  committees={committees}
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
            onOpenLinkedTask={(taskId) => {
              onCloseNotifications();
              onOpenTask(taskId);
            }}
          />
        )}
      </Suspense>
    </>
  );
}
