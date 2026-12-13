import type { User } from 'firebase/auth';
import { Suspense, lazy, type ComponentType } from 'react';
import { AuthModal } from './AuthModal';
import { ConfidentialSupportSection } from './ConfidentialSupportSection';
import { EventsSection } from './EventsSection';
import { InitiativesSection } from './InitiativesSection';
import { NewsSection } from './NewsSection';
import { NotificationsDrawer } from './NotificationsDrawer';
import { OverviewSection } from './OverviewSection';
import type {
  AcademicEvent,
  ArchiveDocument,
  AuditLogEntry,
  BrandIdentityConfig,
  BudgetEntry,
  Committee,
  CouncilProfile,
  CouncilTask,
  EmailNotificationRecord,
  Initiative,
  InitiativeApplication,
  InitiativePass,
  LostCardRequest,
  MediaPhoto,
  MemberDirectoryEntry,
  NavSection,
  NewsPost,
  NotificationItem,
  PermissionKey,
  ProfileChangeRequest,
  RoleAssignment,
  SafetyValveGovernance,
  SupportTicket,
  TaskForce,
  UnionSettings,
  UserProfile,
  UserRole,
} from '../types/itsu';
import type { GuideSectionTab, PortalDeepLink } from '../utils/cardVerification';
import type { MonthlyPerformanceReport } from '../utils/metrics';
import {
  isDynamicImportError,
  triggerBrowserModuleReload,
} from '../utils/moduleRecovery';
import type { DashboardSubTab } from '../utils/rbac';
import type { MediaStudioTab } from './MediaStudioSection';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  retries = 2
) {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        return await importer();
      } catch (err) {
        lastError = err;
        if (attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
        }
      }
    }
    if (isDynamicImportError(lastError) && triggerBrowserModuleReload()) {
      return new Promise<{ default: T }>(() => {
        // Hold Suspense fallback briefly while browser reloads the updated module graph
      });
    }
    throw lastError;
  });
}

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

interface PortalMainContentProps {
  activeSection: NavSection;
  visibleSections: NavSection[];
  deepLink: PortalDeepLink;
  authUser: User | null;
  authLoading: boolean;
  emailVerifiedOverride: boolean;
  onEmailVerifiedOverride: () => void;
  onResendVerificationEmail: () => Promise<void>;
  onRefreshCurrentAuthUser: () => Promise<boolean>;
  isApprovedAccess: boolean;
  userRole: UserRole;
  userCommitteeId: string | undefined;
  grantedPermissions: PermissionKey[];
  userProfile: UserProfile | null;
  committees: Committee[];
  taskForces: TaskForce[];
  councilProfiles: CouncilProfile[];
  memberDirectory: MemberDirectoryEntry[];
  auditLogs: AuditLogEntry[];
  budgetEntries: BudgetEntry[];
  mediaPhotos: MediaPhoto[];
  newsPosts: NewsPost[];
  events: AcademicEvent[];
  initiatives: Initiative[];
  tasks: CouncilTask[];
  archiveDocs: ArchiveDocument[];
  supportTickets: SupportTicket[];
  allUsers: UserProfile[];
  allRoles: RoleAssignment[];
  safetyValveGovernance: SafetyValveGovernance | null;
  unionSettings: UnionSettings;
  unionSettingsReady?: boolean;
  brandIdentity?: BrandIdentityConfig;
  departments: string[];
  report: MonthlyPerformanceReport;
  activePresidentName: string;
  userEventRsvpIds: string[];
  userInitiativeApplications: InitiativeApplication[];
  allInitiativeApplications: InitiativeApplication[];
  profileChangeRequests: ProfileChangeRequest[];
  lostCardRequests: LostCardRequest[];
  emailNotifications: EmailNotificationRecord[];
  visibleNotifications: NotificationItem[];
  readIds: string[];
  academicSessionStudentId: string | null;
  academicSessionPasses: InitiativePass[];
  preselectedCommitteeName: string | null;
  mediaStudioTab: MediaStudioTab;
  resolvedDashboardSubTab: DashboardSubTab;
  broadcastPrefillCommitteeId?: string | null;
  authModalOpen: boolean;
  authInitialTab?: 'member' | 'academic' | 'new_initiative' | 'support_tracker' | 'emergency';
  notificationsOpen: boolean;
  onNavigate: (section: NavSection, guideTab?: GuideSectionTab) => void;
  onSelectPreselectedCommittee: (committeeName: string | null) => void;
  onOpenAuthModal: (tab?: 'member' | 'academic' | 'new_initiative' | 'support_tracker' | 'emergency') => void;
  onCloseAuthModal: () => void;
  onGoogleSignIn: () => Promise<void>;
  onAcademicIdSignIn: (studentId: string) => Promise<InitiativePass[]>;
  onAcademicIdSignOut: () => void;
  onRefreshAcademicPasses: (studentIdOverride?: string | null) => Promise<InitiativePass[]>;
  onRefreshEventRsvpState: () => Promise<void>;
  onSelectMediaStudioTab: (tab: MediaStudioTab) => void;
  onSelectDashboardSubTab: (tab: DashboardSubTab) => void;
  onOpenCommitteeBroadcast?: (committeeId: string) => void;
  onClearBroadcastPrefill?: () => void;
  onCloseNotifications: () => void;
  onMarkAllRead: () => Promise<void>;
  hasMoreNews?: boolean;
  hasMoreEvents?: boolean;
  hasMoreInitiatives?: boolean;
  hasMoreTasks?: boolean;
  hasMoreUsers?: boolean;
  hasMoreApplications?: boolean;
  onLoadMoreNews?: () => void;
  onLoadMoreEvents?: () => void;
  onLoadMoreInitiatives?: () => void;
  onLoadMoreTasks?: () => void;
  onLoadMoreUsers?: () => void;
  onLoadMoreApplications?: () => void;
}

export function PortalMainContent({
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
  safetyValveGovernance,
  unionSettings,
  unionSettingsReady = true,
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
  broadcastPrefillCommitteeId = null,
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
  onSelectDashboardSubTab,
  onOpenCommitteeBroadcast,
  onClearBroadcastPrefill,
  onCloseNotifications,
  onMarkAllRead,
  hasMoreNews = false,
  hasMoreEvents = false,
  hasMoreInitiatives = false,
  hasMoreTasks = false,
  hasMoreUsers = false,
  hasMoreApplications = false,
  onLoadMoreNews,
  onLoadMoreEvents,
  onLoadMoreInitiatives,
  onLoadMoreTasks,
  onLoadMoreUsers,
  onLoadMoreApplications,
}: PortalMainContentProps) {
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
                onClearPreselectedCommittee={() => onSelectPreselectedCommittee(null)}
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
                hasMoreInitiatives={hasMoreInitiatives}
                hasMoreApplications={hasMoreApplications}
                onLoadMoreInitiatives={onLoadMoreInitiatives}
                onLoadMoreApplications={onLoadMoreApplications}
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
                userUid={authUser?.uid ?? null}
                userName={userProfile?.fullName ?? authUser?.displayName ?? null}
                userRole={userRole}
                userCommitteeId={userCommitteeId}
                activeTermLabel={unionSettings.activeTermLabel}
                rsvpEventIds={userEventRsvpIds}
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
                unionSettings={unionSettings}
                presidentName={activePresidentName}
                mediaPhotos={mediaPhotos}
                userUid={authUser?.uid ?? null}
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
                openSupportCount={supportTickets.filter((t) => t.status !== 'resolved').length}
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
          />
        )}
      </Suspense>
    </>
  );
}
