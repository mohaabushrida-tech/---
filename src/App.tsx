import {
  BookOpen,
  Building2,
  Camera,
  CheckSquare,
  FileText,
  Palette,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ConfirmDialogProvider } from './components/ConfirmDialog';
import { ErrorBoundary } from './components/ErrorBoundary';
import type { MediaStudioTab } from './components/MediaStudioSection';
import { OfflineIndicator } from './components/PWAInstallButton';
import { PortalFooter } from './components/PortalFooter';
import { PortalMainContent } from './components/PortalMainContent';
import { PortalStatusBanners, type WorkspaceTabItem } from './components/PortalStatusBanners';
import { ToastProvider } from './components/ToastProvider';
import { TopBar } from './components/TopBar';
import { usePortalAuth } from './hooks/usePortalAuth';
import { usePortalSubscriptions } from './hooks/usePortalSubscriptions';
import {
  markNotificationsRead,
  refreshCurrentAuthUser,
  resendUserVerificationEmail,
} from './services/itsuService';
import type { NavSection, NotificationItem } from './types/itsu';
import {
  buildPortalSectionUrl,
  parsePortalDeepLink,
  type GuideSectionTab,
  type PortalDeepLink,
} from './utils/cardVerification';
import {
  applyColorModeToDocument,
  persistColorMode,
  resolveInitialColorMode,
  toggleColorMode,
  type ColorMode,
} from './utils/colorMode';
import { resolveHomeCustomization } from './utils/homeConfig';
import { calculateMonthlyReport } from './utils/metrics';
import {
  getReadNotificationsStorageKey,
  getUnreadNotifications,
  hasMissingReadNotificationIds,
  loadLocalReadNotificationIds,
  mergeReadNotificationIds,
  saveLocalReadNotificationIds,
} from './utils/notifications';
import {
  canParticipateInSafetyValveVote,
  type DashboardSubTab,
  filterVisibleNotifications,
  getRoleLabel,
  getVisibleDashboardGroups,
  getVisibleSections,
  hasMinRole,
  hasPermission,
  resolveDepartments,
} from './utils/rbac';

function ItsuPortalApp() {
  const [deepLink, setDeepLink] = useState<PortalDeepLink>(() => {
    if (typeof window === 'undefined') return {};
    return parsePortalDeepLink(window.location.search);
  });
  const [activeSection, setActiveSection] = useState<NavSection>(deepLink.section ?? 'overview');
  const [dashboardSubTab, setDashboardSubTab] = useState<DashboardSubTab>('analytics');
  const [mediaStudioTab, setMediaStudioTab] = useState<MediaStudioTab>('certificates');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [preselectedCommitteeName, setPreselectedCommitteeName] = useState<string | null>(null);
  const [broadcastPrefillCommitteeId, setBroadcastPrefillCommitteeId] = useState<string | null>(null);
  const [colorMode, setColorMode] = useState<ColorMode>(() => resolveInitialColorMode());

  const navigateToSection = useCallback((section: NavSection, guideTab?: GuideSectionTab) => {
    setActiveSection(section);
    setDeepLink((prev) => ({
      section,
      guideTab: section === 'guide' ? guideTab : undefined,
      verifyCardCode: section === 'guide' && guideTab === 'verifier' ? prev.verifyCardCode : undefined,
    }));
    if (typeof window !== 'undefined') {
      const nextUrl = buildPortalSectionUrl(window.location.href, section, guideTab);
      const currentRelative = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (nextUrl !== currentRelative) {
        window.history.pushState({ section, guideTab }, '', nextUrl);
      }
    }
  }, []);

  const resetSlicesRef = useRef<() => void>(() => {});
  const hadAuthBeforeRef = useRef(false);

  const {
    authUser,
    emailVerifiedOverride,
    setEmailVerifiedOverride,
    authLoading,
    authNotice,
    setAuthNotice,
    authModalOpen,
    setAuthModalOpen,
    authInitialTab,
    setAuthInitialTab,
    userRole,
    userCommitteeId,
    grantedPermissions,
    userProfile,
    roleSyncError,
    roleSyncRetrying,
    retryRoleSync,
    openAuthModal,
    handleGoogleSignIn,
    handleSignOut,
  } = usePortalAuth({
    onSignedOut: () => {
      resetSlicesRef.current();
      if (hadAuthBeforeRef.current) {
        hadAuthBeforeRef.current = false;
        navigateToSection('overview');
      }
    },
  });

  useEffect(() => {
    if (authUser) {
      hadAuthBeforeRef.current = true;
    }
  }, [authUser]);

  const onNavigateInitiatives = useCallback(() => {
    navigateToSection('initiatives');
  }, [navigateToSection]);

  const {
    isApprovedAccess,
    committees,
    taskForces,
    mediaPhotos,
    supportTickets,
    councilProfiles,
    memberDirectory,
    auditLogs,
    budgetEntries,
    events,
    newsPosts,
    notifications,
    memberScopedNotifications,
    scopedInitiativeNotifications,
    tasks,
    archiveDocs,
    allUsers,
    allRoles,
    safetyValveGovernance,
    userEventRsvpIds,
    persistedRsvps,
    unionSettings,
    unionSettingsReady,
    initiatives,
    userInitiativeApplications,
    allInitiativeApplications,
    profileChangeRequests,
    lostCardRequests,
    emailNotifications,
    academicSessionStudentId,
    academicSessionPasses,
    activeParticipantInitiativeIds,
    liveToast,
    setLiveToast,
    resetProtectedSlices,
    refreshAcademicSessionPasses,
    handleAcademicIdSignIn,
    handleAcademicIdSignOut,
    refreshEventRsvpState,
    hasMoreNews,
    hasMoreEvents,
    hasMoreInitiatives,
    hasMoreTasks,
    hasMoreUsers,
    hasMoreApplications,
    loadMoreNews,
    loadMoreEvents,
    loadMoreInitiatives,
    loadMoreTasks,
    loadMoreUsers,
    loadMoreApplications,
  } = usePortalSubscriptions({
    authUser,
    activeSection,
    userRole,
    grantedPermissions,
    userProfile,
    onNavigateInitiatives,
  });

  useEffect(() => {
    resetSlicesRef.current = resetProtectedSlices;
  }, [resetProtectedSlices]);

  const safetyValveEvaluation = useMemo(
    () =>
      canParticipateInSafetyValveVote({
        actorUid: authUser?.uid ?? null,
        roles: allRoles,
        users: allUsers,
        governance: safetyValveGovernance,
      }),
    [authUser?.uid, allRoles, allUsers, safetyValveGovernance]
  );

  const visibleSections = useMemo(
    () =>
      getVisibleSections({
        isSignedIn: Boolean(authUser),
        role: userRole,
        membershipStatus: userProfile?.membershipStatus,
        grantedPermissions,
        canEmergencyAppointPresident: safetyValveEvaluation.allowed,
      }),
    [
      authUser,
      userRole,
      userProfile?.membershipStatus,
      grantedPermissions,
      safetyValveEvaluation.allowed,
    ]
  );

  useEffect(() => {
    const handlePopState = () => {
      const parsed = parsePortalDeepLink(window.location.search);
      setDeepLink(parsed);
      setActiveSection(parsed.section ?? 'overview');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (!visibleSections.includes(activeSection)) {
      setActiveSection('overview');
    }
  }, [visibleSections, activeSection]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeSection]);

  useEffect(() => {
    applyColorModeToDocument(colorMode);
  }, [colorMode]);

  const handleToggleColorMode = useCallback(() => {
    setColorMode((prev) => persistColorMode(toggleColorMode(prev)));
  }, []);

  const visibleNotifications = useMemo(() => {
    const mergedMap = new Map<string, NotificationItem>();
    for (const item of [
      ...notifications,
      ...memberScopedNotifications,
      ...scopedInitiativeNotifications,
    ]) {
      mergedMap.set(item.id, item);
    }
    const matchedCommitteeName =
      committees.find((c) => c.id === userCommitteeId)?.name ??
      userProfile?.committeeInterest ??
      null;
    return filterVisibleNotifications({
      notifications: Array.from(mergedMap.values()).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      ),
      isApprovedMember: isApprovedAccess,
      isCouncilMember: hasMinRole(userRole, 'council_member'),
      activeParticipantInitiativeIds,
      userUid: authUser?.uid ?? null,
      isExecutiveAdmin: hasMinRole(userRole, 'executive'),
      userCommitteeId: userCommitteeId ?? null,
      userCommitteeName: matchedCommitteeName,
      rsvpEventIds: userEventRsvpIds,
    });
  }, [
    notifications,
    memberScopedNotifications,
    scopedInitiativeNotifications,
    committees,
    userCommitteeId,
    userProfile?.committeeInterest,
    isApprovedAccess,
    userRole,
    activeParticipantInitiativeIds,
    authUser?.uid,
    userEventRsvpIds,
  ]);

  const hasInitiativeNotifications = activeParticipantInitiativeIds.length > 0;
  const readStorageKey = useMemo(
    () =>
      getReadNotificationsStorageKey({
        uid: authUser?.uid,
        studentId: academicSessionStudentId,
      }),
    [authUser?.uid, academicSessionStudentId]
  );

  const [localReadIds, setLocalReadIds] = useState<string[]>(() =>
    loadLocalReadNotificationIds(readStorageKey)
  );

  useEffect(() => {
    setLocalReadIds(loadLocalReadNotificationIds(readStorageKey));
  }, [readStorageKey]);

  const readIds = useMemo(
    () => mergeReadNotificationIds(userProfile?.readNotificationIds ?? [], localReadIds),
    [userProfile?.readNotificationIds, localReadIds]
  );

  const unreadCount = useMemo(
    () => getUnreadNotifications(visibleNotifications, readIds).length,
    [visibleNotifications, readIds]
  );

  useEffect(() => {
    if (liveToast && readIds.includes(liveToast.id)) {
      setLiveToast(null);
    }
  }, [liveToast, readIds, setLiveToast]);

  const lastPersistedReadKeyRef = useRef<string>('');

  const handleMarkAllRead = useCallback(async () => {
    setLiveToast(null);
    if (visibleNotifications.length === 0) return;

    const visibleIds = visibleNotifications.map((n) => n.id);
    const mergedIds = mergeReadNotificationIds(readIds, visibleIds);

    if (hasMissingReadNotificationIds(localReadIds, visibleIds)) {
      const saved = saveLocalReadNotificationIds(readStorageKey, mergedIds);
      setLocalReadIds(saved);
    }

    if (!authUser || !userProfile) return;
    const remoteReadIds = userProfile.readNotificationIds ?? [];
    if (!hasMissingReadNotificationIds(remoteReadIds, visibleIds)) return;

    const writeKey = `${authUser.uid}:${mergedIds.join(',')}`;
    if (lastPersistedReadKeyRef.current === writeKey) return;
    lastPersistedReadKeyRef.current = writeKey;

    try {
      await markNotificationsRead(authUser.uid, visibleIds, remoteReadIds);
    } catch {
      if (lastPersistedReadKeyRef.current === writeKey) {
        lastPersistedReadKeyRef.current = '';
      }
    }
  }, [
    visibleNotifications,
    readIds,
    localReadIds,
    readStorageKey,
    authUser,
    userProfile,
    setLiveToast,
  ]);

  const handleOpenNotifications = useCallback(() => {
    setNotificationsOpen(true);
    void handleMarkAllRead();
  }, [handleMarkAllRead]);

  useEffect(() => {
    if (notificationsOpen && visibleNotifications.length > 0) {
      void handleMarkAllRead();
    }
  }, [notificationsOpen, visibleNotifications, handleMarkAllRead]);

  const departments = useMemo(() => resolveDepartments(unionSettings), [unionSettings]);

  const activeMembersCount = useMemo(() => {
    const counted = allUsers.filter((u) => u.membershipStatus === 'active').length;
    if (counted > 0) return counted;
    return userProfile?.membershipStatus === 'active' || userRole === 'super_admin' ? 1 : 0;
  }, [allUsers, userProfile?.membershipStatus, userRole]);

  const report = useMemo(
    () =>
      calculateMonthlyReport({
        tasks,
        events,
        committees,
        rsvps: persistedRsvps,
        registeredStudentsCount: activeMembersCount,
        termLabel: unionSettings.activeTermLabel,
      }),
    [tasks, events, committees, persistedRsvps, activeMembersCount, unionSettings.activeTermLabel]
  );

  const pendingMembershipsCount = allUsers.filter((u) => u.membershipStatus === 'pending').length;
  const canManageCommittees =
    userRole === 'super_admin' ||
    userRole === 'executive' ||
    hasPermission(userRole, grantedPermissions, 'manage_committees');
  const isElectorListed = Boolean(
    authUser?.uid && safetyValveEvaluation.electors.some((e) => e.uid === authUser.uid)
  );
  const visibleDashboardGroups = useMemo(
    () =>
      getVisibleDashboardGroups({
        role: userRole,
        grantedPermissions,
        canManageCommittees,
        safetyValveAllowed: safetyValveEvaluation.allowed,
        isElectorListed,
      }),
    [
      userRole,
      grantedPermissions,
      canManageCommittees,
      safetyValveEvaluation.allowed,
      isElectorListed,
    ]
  );
  const resolvedDashboardSubTab = useMemo<DashboardSubTab>(() => {
    const allVisibleTabs = visibleDashboardGroups.flatMap((g) => g.items);
    return allVisibleTabs.includes(dashboardSubTab)
      ? dashboardSubTab
      : allVisibleTabs[0] ?? 'analytics';
  }, [visibleDashboardGroups, dashboardSubTab]);

  const activePresidentName = 'رئيس اتحاد الطلبة';

  const workspaceTabs: WorkspaceTabItem[] = [
    ...(visibleSections.includes('initiatives')
      ? [{ id: 'initiatives' as const, label: 'المبادرات والدورات', Icon: BookOpen }]
      : []),
    ...(visibleSections.includes('tasks')
      ? [{ id: 'tasks' as const, label: 'نظام مهام المجلس', Icon: CheckSquare }]
      : []),
    ...(visibleSections.includes('media_admin')
      ? [{ id: 'media_admin' as const, label: 'معرض فريق الإعلام', Icon: Camera }]
      : []),
    ...(visibleSections.includes('media_studio')
      ? [{ id: 'media_studio' as const, label: 'استوديو الإعلام والشهادات', Icon: Palette }]
      : []),
    ...(visibleSections.includes('official_templates')
      ? [{ id: 'official_templates' as const, label: 'القوالب الإدارية والأرشيف', Icon: FileText }]
      : []),
    ...(visibleSections.includes('committees_admin')
      ? [{ id: 'committees_admin' as const, label: 'إدارة اللجان', Icon: Building2 }]
      : []),
  ];

  const brandIdentity = unionSettings.brandIdentity;
  const resolvedHomeChrome = resolveHomeCustomization(unionSettings);
  const usePrimaryFooter = resolvedHomeChrome.chromeStyle !== 'light_clean';

  return (
    <div className="min-h-screen itsu-theme-bg flex flex-col overflow-x-clip pb-[calc(3.75rem+env(safe-area-inset-bottom))] lg:pb-0">
      <TopBar
        activeSection={activeSection}
        onNavigate={navigateToSection}
        isSignedIn={Boolean(authUser)}
        isApprovedMember={isApprovedAccess}
        hasInitiativeNotifications={hasInitiativeNotifications}
        visibleSections={visibleSections}
        userEmail={authUser?.email ?? null}
        userName={userProfile?.fullName ?? authUser?.displayName ?? null}
        userRoleLabel={getRoleLabel(userRole)}
        pendingMembershipsCount={pendingMembershipsCount}
        academicSessionStudentId={academicSessionStudentId}
        unreadNotificationsCount={unreadCount}
        visibleNotificationsCount={visibleNotifications.length}
        onOpenNotifications={handleOpenNotifications}
        onSignIn={() => openAuthModal()}
        onSignOut={handleSignOut}
        authLoading={authLoading}
        brandName={brandIdentity?.unionName}
        institutionSubtitle={brandIdentity?.institutionLabel}
        brandCode={brandIdentity?.unionCode}
        chromeStyle={resolvedHomeChrome.chromeStyle}
        colorMode={colorMode}
        onToggleColorMode={handleToggleColorMode}
        visibleDashboardGroups={visibleDashboardGroups}
        activeDashboardSubTab={resolvedDashboardSubTab}
        onSelectDashboardTool={(tab) => {
          setDashboardSubTab(tab);
          navigateToSection('dashboard');
        }}
      />

      <PortalStatusBanners
        isSignedIn={Boolean(authUser)}
        isApprovedAccess={isApprovedAccess}
        academicSessionStudentId={academicSessionStudentId}
        academicSessionPassesCount={academicSessionPasses.length}
        hasInitiativeNotifications={hasInitiativeNotifications}
        visibleNotificationsCount={visibleNotifications.length}
        userProfile={userProfile}
        userRole={userRole}
        activeSection={activeSection}
        workspaceTabs={workspaceTabs}
        visibleDashboardGroups={visibleDashboardGroups}
        activeDashboardSubTab={resolvedDashboardSubTab}
        pendingMembershipsCount={pendingMembershipsCount}
        onSelectDashboardTool={(tab) => {
          setDashboardSubTab(tab);
          navigateToSection('dashboard');
        }}
        liveToast={liveToast}
        authNotice={authNotice}
        roleSyncError={roleSyncError}
        roleSyncRetrying={roleSyncRetrying}
        onNavigate={navigateToSection}
        onOpenNotifications={handleOpenNotifications}
        onAcademicIdSignOut={handleAcademicIdSignOut}
        onDismissLiveToast={() => setLiveToast(null)}
        onDismissAuthNotice={() => setAuthNotice(null)}
        onRetryRoleSync={retryRoleSync}
      />

      <PortalMainContent
        activeSection={activeSection}
        visibleSections={visibleSections}
        deepLink={deepLink}
        authUser={authUser}
        authLoading={authLoading}
        emailVerifiedOverride={emailVerifiedOverride}
        onEmailVerifiedOverride={() => setEmailVerifiedOverride(true)}
        onResendVerificationEmail={resendUserVerificationEmail}
        onRefreshCurrentAuthUser={refreshCurrentAuthUser}
        isApprovedAccess={isApprovedAccess}
        userRole={userRole}
        userCommitteeId={userCommitteeId}
        grantedPermissions={grantedPermissions}
        userProfile={userProfile}
        committees={committees}
        taskForces={taskForces}
        councilProfiles={councilProfiles}
        memberDirectory={memberDirectory}
        auditLogs={auditLogs}
        budgetEntries={budgetEntries}
        mediaPhotos={mediaPhotos}
        newsPosts={newsPosts}
        events={events}
        initiatives={initiatives}
        tasks={tasks}
        archiveDocs={archiveDocs}
        supportTickets={supportTickets}
        allUsers={allUsers}
        allRoles={allRoles}
        safetyValveGovernance={safetyValveGovernance}
        unionSettings={unionSettings}
        unionSettingsReady={unionSettingsReady}
        brandIdentity={brandIdentity}
        departments={departments}
        report={report}
        activePresidentName={activePresidentName}
        userEventRsvpIds={userEventRsvpIds}
        userInitiativeApplications={userInitiativeApplications}
        allInitiativeApplications={allInitiativeApplications}
        profileChangeRequests={profileChangeRequests}
        lostCardRequests={lostCardRequests}
        emailNotifications={emailNotifications}
        visibleNotifications={visibleNotifications}
        readIds={readIds}
        academicSessionStudentId={academicSessionStudentId}
        academicSessionPasses={academicSessionPasses}
        preselectedCommitteeName={preselectedCommitteeName}
        mediaStudioTab={mediaStudioTab}
        resolvedDashboardSubTab={resolvedDashboardSubTab}
        broadcastPrefillCommitteeId={broadcastPrefillCommitteeId}
        authModalOpen={authModalOpen}
        authInitialTab={authInitialTab}
        notificationsOpen={notificationsOpen}
        onNavigate={navigateToSection}
        onSelectPreselectedCommittee={setPreselectedCommitteeName}
        onOpenAuthModal={openAuthModal}
        onCloseAuthModal={() => {
          setAuthModalOpen(false);
          setAuthInitialTab(undefined);
        }}
        onGoogleSignIn={handleGoogleSignIn}
        onAcademicIdSignIn={handleAcademicIdSignIn}
        onAcademicIdSignOut={handleAcademicIdSignOut}
        onRefreshAcademicPasses={refreshAcademicSessionPasses}
        onRefreshEventRsvpState={refreshEventRsvpState}
        onSelectMediaStudioTab={setMediaStudioTab}
        onSelectDashboardSubTab={setDashboardSubTab}
        onOpenCommitteeBroadcast={(committeeId) => {
          setBroadcastPrefillCommitteeId(committeeId);
          setDashboardSubTab('broadcast');
          navigateToSection('dashboard');
        }}
        onClearBroadcastPrefill={() => setBroadcastPrefillCommitteeId(null)}
        onCloseNotifications={() => setNotificationsOpen(false)}
        onMarkAllRead={handleMarkAllRead}
        hasMoreNews={hasMoreNews}
        hasMoreEvents={hasMoreEvents}
        hasMoreInitiatives={hasMoreInitiatives}
        hasMoreTasks={hasMoreTasks}
        hasMoreUsers={hasMoreUsers}
        hasMoreApplications={hasMoreApplications}
        onLoadMoreNews={loadMoreNews}
        onLoadMoreEvents={loadMoreEvents}
        onLoadMoreInitiatives={loadMoreInitiatives}
        onLoadMoreTasks={loadMoreTasks}
        onLoadMoreUsers={loadMoreUsers}
        onLoadMoreApplications={loadMoreApplications}
      />

      <PortalFooter
        activeSection={activeSection}
        usePrimaryFooter={usePrimaryFooter}
        footerSummary={resolvedHomeChrome.footerSummary}
        brandIdentity={brandIdentity}
      />
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ConfirmDialogProvider>
        <ToastProvider>
          <ItsuPortalApp />
        </ToastProvider>
      </ConfirmDialogProvider>
    </ErrorBoundary>
  );
}
