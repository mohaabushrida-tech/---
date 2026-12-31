/**
 * نقطة تشغيل التطبيق الرئيسية
 * الوظيفة: نقطة التجميع الرئيسية لتطبيق الاتحاد وإدارة حالة المصادقة والتنقل.
 * أبرز الصادرات: App
 */
import {
  Award,
  BookMarked,
  BookOpen,
  Building2,
  Calendar,
  CheckSquare,
  FileText,
  Users,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ConfirmDialogProvider } from './core/ui/ConfirmDialog';
import { ErrorBoundary } from './core/ui/ErrorBoundary';
import { MemberSidebar } from './core/layout/MemberSidebar';
import { PortalFooter } from './core/layout/PortalFooter';
import { PortalMainContent } from './core/layout/PortalMainContent';
import { PortalStatusBanners, type WorkspaceTabItem } from './core/layout/PortalStatusBanners';
import { QuickJumpModal } from './core/layout/QuickJumpModal';
import { PortalProvider, type PortalContextValue } from './context/PortalContext';
import { MotionConfig } from 'motion/react';
import { ToastProvider } from './core/ui/ToastProvider';
import { TopBar } from './core/layout/TopBar';
import { VisualStylePromptModal } from './core/layout/VisualStylePromptModal';
import { WelcomeIntroOverlay } from './public/overview/WelcomeIntroOverlay';
import { MotionPreferenceProvider, useMotionPreference } from './hooks/useMotionPreference';
import {
  readPrefersReducedMotion,
  readWelcomeIntroSeen,
  shouldShowWelcomeIntro,
} from './utils/portal/welcomeIntro';
import type { QuickJumpItem } from './utils/portal/commandPalette';
import { registerGlobalErrorListeners } from './utils/core/clientTelemetry';
import { usePortalAuth } from './hooks/usePortalAuth';
import { usePortalSubscriptions } from './hooks/usePortalSubscriptions';
import {
  refreshCurrentAuthUser,
  resendUserVerificationEmail,
} from './core/services/authGovernanceService';
import { markNotificationsRead } from './core/services/membershipService';
import type {
  MediaStudioPrefill,
  MediaStudioTab,
  NavSection,
  NewsDraftPrefill,
  NotificationItem,
  TaskPrefill,
  StudioId,
} from './types/itsu';
import { getStudioSection } from './utils/committees/studioCore';
import {
  buildPortalSectionUrl,
  getSectionDocumentTitle,
  parsePortalDeepLink,
  type GuideSectionTab,
  type PortalDeepLink,
} from './utils/media/cardVerification';
import {
  applyColorModeToDocument,
  persistColorMode,
  resolveInitialColorMode,
  toggleColorMode,
  type ColorMode,
} from './utils/portal/colorMode';
import {
  applyVisualStyleToDocument,
  markVisualStylePromptSeen,
  persistVisualStyle,
  readVisualStylePromptSeen,
  resolveInitialVisualStyle,
  shouldShowVisualStylePrompt,
  type VisualStyle,
} from './utils/portal/visualStyle';
import { resolveHomeCustomization } from './utils/portal/homeConfig';
import { calculateMonthlyReport } from './utils/management/metrics';
import {
  getReadNotificationsStorageKey,
  getUnreadNotifications,
  hasMissingReadNotificationIds,
  loadLocalReadNotificationIds,
  mergeReadNotificationIds,
  saveLocalReadNotificationIds,
} from './utils/communications/notifications';
import {
  buildAdminInboxSummary,
  buildAdminIncomingNotificationItems,
} from './utils/communications/notificationEvents';
import {
  canParticipateInSafetyValveVote,
  type DashboardSubTab,
  filterVisibleNotifications,
  getRoleLabel,
  getVisibleDashboardGroups,
  getVisibleMediaStudioTabs,
  getVisibleSections,
  hasMinRole,
  hasPermission,
  resolveDepartments,
} from './utils/rbac/rbac';
import {
  buildActionRequiredQueue,
  isTaskActiveStatus,
  isTaskParticipant,
  resolveActiveTaskCapabilities,
} from './utils/committees/taskWorkflow';

function ItsuPortalApp() {
  const [deepLink, setDeepLink] = useState<PortalDeepLink>(() => {
    if (typeof window === 'undefined') return {};
    return parsePortalDeepLink(window.location.search);
  });
  const [activeSection, setActiveSection] = useState<NavSection>(deepLink.section ?? 'overview');
  const [dashboardSubTab, setDashboardSubTab] = useState<DashboardSubTab>('inbox');
  const [mediaStudioTab, setMediaStudioTab] = useState<MediaStudioTab>('certificates');
  const [studioActiveTabs, setStudioActiveTabs] = useState<
    Partial<Record<Exclude<StudioId, 'media'>, string>>
  >({});
  const [mediaStudioPrefill, setMediaStudioPrefill] = useState<MediaStudioPrefill | null>(null);
  const [newsDraftPrefill, setNewsDraftPrefill] = useState<NewsDraftPrefill | null>(null);
  const [taskPrefill, setTaskPrefill] = useState<TaskPrefill | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [preselectedCommitteeName, setPreselectedCommitteeName] = useState<string | null>(null);
  const [broadcastPrefillCommitteeId, setBroadcastPrefillCommitteeId] = useState<string | null>(null);
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(() => deepLink.taskId ?? null);
  const [colorMode, setColorMode] = useState<ColorMode>(() => resolveInitialColorMode());
  const [visualStyle, setVisualStyle] = useState<VisualStyle>(() => resolveInitialVisualStyle());
  const [visualStylePromptDismissed, setVisualStylePromptDismissed] = useState<boolean>(() =>
    readVisualStylePromptSeen()
  );
  const { isManualLite } = useMotionPreference();
  const [showWelcomeIntro, setShowWelcomeIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const initialDeepLink = parsePortalDeepLink(window.location.search);
    return shouldShowWelcomeIntro({
      hasSeenInSession: readWelcomeIntroSeen(),
      isManualLite,
      prefersReducedMotion: readPrefersReducedMotion(),
      initialSection: initialDeepLink.section ?? 'overview',
      hasVerifyDeepLink: Boolean(initialDeepLink.verifyCardCode),
    });
  });

  const handleFinishWelcomeIntro = useCallback(() => {
    setShowWelcomeIntro(false);
  }, []);

  useEffect(() => {
    if (!showWelcomeIntro || typeof document === 'undefined') return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [showWelcomeIntro]);

  const clearDeepLinkFocus = useCallback(() => {
    setDeepLink((prev) => ({
      section: prev.section,
      guideTab: prev.guideTab,
      verifyCardCode: prev.verifyCardCode,
    }));
  }, []);

  const navigateToSection = useCallback(
    (section: NavSection, guideTab?: GuideSectionTab, verifyCardCode?: string) => {
      setActiveSection(section);
      setDeepLink((prev) => ({
        section,
        guideTab: section === 'guide' ? guideTab : undefined,
        verifyCardCode:
          section === 'guide' && guideTab === 'verifier'
            ? (verifyCardCode ?? prev.verifyCardCode)
            : undefined,
      }));
      if (typeof window !== 'undefined') {
        let nextUrl = buildPortalSectionUrl(window.location.href, section, guideTab);
        if (section === 'guide' && guideTab === 'verifier' && verifyCardCode) {
          const parsed = new URL(nextUrl, window.location.origin);
          parsed.searchParams.set('verify', verifyCardCode);
          nextUrl = `${parsed.pathname}${parsed.search}${parsed.hash}`;
        }
        const currentRelative = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        if (nextUrl !== currentRelative) {
          window.history.pushState({ section, guideTab, verifyCardCode }, '', nextUrl);
        }
      }
    },
    []
  );

  const resetSlicesRef = useRef<() => void>(() => {});
  const hadAuthBeforeRef = useRef(false);

  const {
    authUser,
    emailVerifiedOverride,
    setEmailVerifiedOverride,
    requiresEmailVerification,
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
    directUserNotifications,
    scopedInitiativeNotifications,
    tasks,
    archiveDocs,
    allUsers,
    allRoles,
    serverCounts,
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
    userCommitteeId,
    grantedPermissions,
    userProfile,
    emailVerified: !requiresEmailVerification,
    onNavigateInitiatives,
  });

  useEffect(() => {
    resetSlicesRef.current = resetProtectedSlices;
  }, [resetProtectedSlices]);

  useEffect(() => registerGlobalErrorListeners(), []);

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

  const taskCapabilities = useMemo(
    () => resolveActiveTaskCapabilities(tasks, authUser?.uid),
    [tasks, authUser?.uid]
  );

  const hasAssignedTasks = useMemo(
    () =>
      Boolean(
        authUser?.uid &&
          tasks.some((t) => isTaskActiveStatus(t.status) && isTaskParticipant(t, authUser.uid))
      ),
    [tasks, authUser?.uid]
  );

  const hasCommittee = Boolean(
    userCommitteeId?.trim() || userProfile?.committeeInterest?.trim()
  );

  const visibleSections = useMemo(
    () =>
      getVisibleSections({
        isSignedIn: Boolean(authUser),
        role: userRole,
        membershipStatus: userProfile?.membershipStatus,
        emailVerified: !requiresEmailVerification,
        grantedPermissions,
        canEmergencyAppointPresident: safetyValveEvaluation.allowed,
        hasCommittee,
        committeeId: userCommitteeId,
        hasAssignedTasks,
        activeTaskCapabilities: taskCapabilities.capabilities,
      }),
    [
      authUser,
      userRole,
      userProfile?.membershipStatus,
      requiresEmailVerification,
      grantedPermissions,
      safetyValveEvaluation.allowed,
      hasCommittee,
      userCommitteeId,
      hasAssignedTasks,
      taskCapabilities.capabilities,
    ]
  );

  useEffect(() => {
    const handlePopState = () => {
      const parsed = parsePortalDeepLink(window.location.search);
      setDeepLink(parsed);
      setActiveSection(parsed.section ?? 'overview');
      setFocusedTaskId(parsed.taskId ?? null);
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
    if (typeof document !== 'undefined') {
      document.title = getSectionDocumentTitle(
        activeSection,
        unionSettings.brandIdentity?.unionName,
        unionSettings.brandIdentity?.unionCode
      );
    }
  }, [
    activeSection,
    unionSettings.brandIdentity?.unionName,
    unionSettings.brandIdentity?.unionCode,
  ]);

  useEffect(() => {
    applyColorModeToDocument(colorMode);
  }, [colorMode]);

  useEffect(() => {
    applyVisualStyleToDocument(visualStyle);
  }, [visualStyle]);

  useEffect(() => {
    if (
      visualStyle !== 'honor_glass' ||
      isManualLite ||
      typeof window === 'undefined' ||
      !window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
    ) {
      return;
    }
    const handlePointerMove = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const card = target?.closest('.itsu-card-hover') as HTMLElement | null;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--itsu-mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--itsu-my', `${e.clientY - rect.top}px`);
    };
    document.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => document.removeEventListener('pointermove', handlePointerMove);
  }, [visualStyle, isManualLite]);

  const handleToggleColorMode = useCallback(() => {
    setColorMode((prev) => persistColorMode(toggleColorMode(prev)));
  }, []);

  const handleChangeVisualStyle = useCallback((nextStyle: VisualStyle) => {
    setVisualStyle(persistVisualStyle(nextStyle));
  }, []);

  const handleConfirmVisualStylePrompt = useCallback(() => {
    markVisualStylePromptSeen();
    setVisualStylePromptDismissed(true);
  }, []);

  const showVisualStylePrompt = shouldShowVisualStylePrompt({
    hasSeenPrompt: visualStylePromptDismissed,
    hasVerifyDeepLink: Boolean(deepLink.verifyCardCode),
    isShowingWelcomeIntro: showWelcomeIntro,
  });

  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if (showWelcomeIntro) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickJumpOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [showWelcomeIntro]);

  const adminInboxItems = useMemo(
    () =>
      isApprovedAccess && authUser
        ? buildAdminInboxSummary({
            userRole,
            grantedPermissions,
            allUsers,
            supportTickets,
            lostCardRequests,
            profileChangeRequests,
            tasks,
          })
        : [],
    [
      isApprovedAccess,
      authUser,
      userRole,
      grantedPermissions,
      allUsers,
      supportTickets,
      lostCardRequests,
      profileChangeRequests,
      tasks,
    ]
  );

  const visibleNotifications = useMemo(() => {
    const mergedMap = new Map<string, NotificationItem>();
    for (const item of [
      ...notifications,
      ...memberScopedNotifications,
      ...directUserNotifications,
      ...scopedInitiativeNotifications,
    ]) {
      mergedMap.set(item.id, item);
    }
    const matchedCommitteeName =
      committees.find((c) => c.id === userCommitteeId)?.name ??
      userProfile?.committeeInterest ??
      null;
    const filteredPersistent = filterVisibleNotifications({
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
    const liveAdminItems =
      authUser && adminInboxItems.length > 0
        ? buildAdminIncomingNotificationItems(adminInboxItems, authUser.uid)
        : [];
    return [...liveAdminItems, ...filteredPersistent];
  }, [
    notifications,
    memberScopedNotifications,
    directUserNotifications,
    scopedInitiativeNotifications,
    committees,
    userCommitteeId,
    userProfile?.committeeInterest,
    isApprovedAccess,
    userRole,
    activeParticipantInitiativeIds,
    authUser,
    userEventRsvpIds,
    adminInboxItems,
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

  const unreadCount = useMemo(() => {
    const persistentItems = visibleNotifications.filter((n) => !n.isLiveAdminAlert);
    const liveCount = visibleNotifications.length - persistentItems.length;
    return getUnreadNotifications(persistentItems, readIds).length + liveCount;
  }, [visibleNotifications, readIds]);

  useEffect(() => {
    if (liveToast && readIds.includes(liveToast.id)) {
      setLiveToast(null);
    }
  }, [liveToast, readIds, setLiveToast]);

  const lastPersistedReadKeyRef = useRef<string>('');

  const handleMarkAllRead = useCallback(async () => {
    setLiveToast(null);
    const persistentIds = visibleNotifications
      .filter((n) => !n.isLiveAdminAlert)
      .map((n) => n.id);
    if (persistentIds.length === 0) return;

    const mergedIds = mergeReadNotificationIds(readIds, persistentIds);

    if (hasMissingReadNotificationIds(localReadIds, persistentIds)) {
      const saved = saveLocalReadNotificationIds(readStorageKey, mergedIds);
      setLocalReadIds(saved);
    }

    if (!authUser || !userProfile) return;
    const remoteReadIds = userProfile.readNotificationIds ?? [];
    if (!hasMissingReadNotificationIds(remoteReadIds, persistentIds)) return;

    const writeKey = `${authUser.uid}:${mergedIds.join(',')}`;
    if (lastPersistedReadKeyRef.current === writeKey) return;
    lastPersistedReadKeyRef.current = writeKey;

    try {
      await markNotificationsRead(authUser.uid, persistentIds, remoteReadIds);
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

  const handleMarkOneRead = useCallback(
    async (notificationId: string) => {
      if (!notificationId) return;
      const mergedIds = mergeReadNotificationIds(readIds, [notificationId]);
      if (hasMissingReadNotificationIds(localReadIds, [notificationId])) {
        const saved = saveLocalReadNotificationIds(readStorageKey, mergedIds);
        setLocalReadIds(saved);
      }
      if (liveToast?.id === notificationId) {
        setLiveToast(null);
      }
      if (!authUser || !userProfile) return;
      const remoteReadIds = userProfile.readNotificationIds ?? [];
      if (!hasMissingReadNotificationIds(remoteReadIds, [notificationId])) return;
      try {
        await markNotificationsRead(authUser.uid, [notificationId], remoteReadIds);
      } catch {
        // Non-blocking remote read sync
      }
    },
    [readIds, localReadIds, readStorageKey, liveToast?.id, setLiveToast, authUser, userProfile]
  );

  const handleOpenNotifications = useCallback(() => {
    setLiveToast(null);
    setNotificationsOpen(true);
  }, [setLiveToast]);

  const departments = useMemo(() => resolveDepartments(unionSettings), [unionSettings]);

  const activeMembersCount = useMemo(() => {
    if (
      typeof serverCounts.activeMembersCount === 'number' &&
      serverCounts.activeMembersCount > 0
    ) {
      return serverCounts.activeMembersCount;
    }
    const counted = allUsers.filter((u) => u.membershipStatus === 'active').length;
    if (counted > 0) return counted;
    if (typeof serverCounts.activeMembersCount === 'number') {
      return serverCounts.activeMembersCount;
    }
    return userProfile?.membershipStatus === 'active' || userRole === 'super_admin' ? 1 : 0;
  }, [serverCounts.activeMembersCount, allUsers, userProfile?.membershipStatus, userRole]);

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

  const pendingMembershipsCount =
    typeof serverCounts.pendingMembershipsCount === 'number'
      ? serverCounts.pendingMembershipsCount
      : allUsers.filter((u) => u.membershipStatus === 'pending').length;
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
  const visibleMediaStudioTabs = useMemo(
    () =>
      getVisibleMediaStudioTabs({
        role: userRole,
        grantedPermissions,
        hasCertificatesTaskGrant: taskCapabilities.hasCapability('certificates_issue'),
        hasMediaUploadTaskGrant: taskCapabilities.hasCapability('media_upload'),
      }),
    [userRole, grantedPermissions, taskCapabilities]
  );
  const resolvedMediaStudioTab = useMemo<MediaStudioTab>(
    () =>
      visibleMediaStudioTabs.includes(mediaStudioTab)
        ? mediaStudioTab
        : visibleMediaStudioTabs[0] ?? 'certificates',
    [visibleMediaStudioTabs, mediaStudioTab]
  );
  const resolvedDashboardSubTab = useMemo<DashboardSubTab>(() => {
    const allVisibleTabs = visibleDashboardGroups.flatMap((g) => g.items);
    return allVisibleTabs.includes(dashboardSubTab)
      ? dashboardSubTab
      : allVisibleTabs[0] ?? 'analytics';
  }, [visibleDashboardGroups, dashboardSubTab]);

  const activePresidentName = 'رئيس اتحاد الطلبة';

  const actionRequiredQueue = useMemo(
    () =>
      buildActionRequiredQueue({
        tasks,
        uid: authUser?.uid,
        role: userRole,
        committeeId: userCommitteeId,
      }),
    [tasks, authUser?.uid, userRole, userCommitteeId]
  );

  const actionRequiredSummary = useMemo(() => {
    const topTask =
      actionRequiredQueue.urgentOrOverdue[0] ??
      actionRequiredQueue.unaccepted[0] ??
      actionRequiredQueue.awaitingReview[0] ??
      null;
    return {
      unacceptedCount: actionRequiredQueue.unaccepted.length,
      awaitingReviewCount: actionRequiredQueue.awaitingReview.length,
      urgentOrOverdueCount: actionRequiredQueue.urgentOrOverdue.length,
      nextTaskId: topTask?.id ?? null,
      nextTaskTitle: topTask?.title ?? null,
      totalCount: actionRequiredQueue.totalCount,
    };
  }, [actionRequiredQueue]);

  const workspaceTabs: WorkspaceTabItem[] = useMemo(
    () => [
      ...(visibleSections.includes('committee_hub')
        ? [{ id: 'committee_hub' as const, label: 'فريق لجنتي', Icon: Users }]
        : []),
      ...(visibleSections.includes('initiatives')
        ? [{ id: 'initiatives' as const, label: 'المبادرات', Icon: BookOpen }]
        : []),
      ...(visibleSections.includes('tasks')
        ? [
            {
              id: 'tasks' as const,
              label: 'المهام',
              Icon: CheckSquare,
              badge: actionRequiredQueue.totalCount > 0 ? actionRequiredQueue.totalCount : undefined,
            },
          ]
        : []),
      ...(visibleSections.includes('resources')
        ? [{ id: 'resources' as const, label: 'المقررات', Icon: BookMarked }]
        : []),
      ...(visibleSections.includes('calendar')
        ? [{ id: 'calendar' as const, label: 'التقويم', Icon: Calendar }]
        : []),
      ...(visibleSections.includes('showcase')
        ? [{ id: 'showcase' as const, label: 'حصاد الفصل', Icon: Award }]
        : []),
      ...(visibleSections.includes('official_templates')
        ? [{ id: 'official_templates' as const, label: 'القوالب', Icon: FileText }]
        : []),
      ...(visibleSections.includes('committees_admin')
        ? [{ id: 'committees_admin' as const, label: 'إدارة اللجان', Icon: Building2 }]
        : []),
    ],
    [visibleSections, actionRequiredQueue.totalCount]
  );

  const visibleDashboardTabsFlat = useMemo(
    () => visibleDashboardGroups.flatMap((g) => g.items),
    [visibleDashboardGroups]
  );

  const brandIdentity = unionSettings.brandIdentity;
  const resolvedHomeChrome = useMemo(
    () => resolveHomeCustomization(unionSettings),
    [unionSettings]
  );
  const usePrimaryFooter = resolvedHomeChrome.chromeStyle !== 'light_clean';

  const handleEmailVerifiedOverride = useCallback(() => setEmailVerifiedOverride(true), [
    setEmailVerifiedOverride,
  ]);
  const handleCloseAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthInitialTab(undefined);
  }, [setAuthModalOpen, setAuthInitialTab]);
  const handleOpenCommitteeBroadcast = useCallback(
    (committeeId: string) => {
      setBroadcastPrefillCommitteeId(committeeId);
      setDashboardSubTab('broadcast');
      navigateToSection('dashboard');
    },
    [navigateToSection]
  );
  const handleClearBroadcastPrefill = useCallback(
    () => setBroadcastPrefillCommitteeId(null),
    []
  );
  const handleCloseNotifications = useCallback(() => setNotificationsOpen(false), []);
  const handleClearFocusedTask = useCallback(() => setFocusedTaskId(null), []);
  const handleOpenTask = useCallback(
    (taskId: string) => {
      setFocusedTaskId(taskId);
      navigateToSection('tasks');
    },
    [navigateToSection]
  );
  const handleSelectDashboardTool = useCallback(
    (tab: DashboardSubTab) => {
      setDashboardSubTab(tab);
      navigateToSection('dashboard');
    },
    [navigateToSection]
  );
  const handleSelectMediaStudioTab = useCallback(
    (tab: MediaStudioTab, prefill?: MediaStudioPrefill | null) => {
      setMediaStudioTab(tab);
      setMediaStudioPrefill(prefill ?? null);
      navigateToSection('media_studio');
    },
    [navigateToSection]
  );
  const handleSelectMediaStudioTool = useCallback(
    (tab: MediaStudioTab) => {
      handleSelectMediaStudioTab(tab);
    },
    [handleSelectMediaStudioTab]
  );
  const handleSelectStudioTool = useCallback(
    (studioId: Exclude<StudioId, 'media'>, tabId: string) => {
      setStudioActiveTabs((prev) => ({ ...prev, [studioId]: tabId }));
      navigateToSection(getStudioSection(studioId));
    },
    [navigateToSection]
  );
  const handleClearMediaStudioPrefill = useCallback(() => setMediaStudioPrefill(null), []);
  const handleOpenNewsDraft = useCallback(
    (prefill: NewsDraftPrefill) => {
      setNewsDraftPrefill(prefill);
      navigateToSection('news');
    },
    [navigateToSection]
  );
  const handleClearNewsDraftPrefill = useCallback(() => setNewsDraftPrefill(null), []);
  const handleOpenActivityTask = useCallback(
    (prefill: TaskPrefill) => {
      setTaskPrefill(prefill);
      navigateToSection('tasks');
    },
    [navigateToSection]
  );
  const handleClearTaskPrefill = useCallback(() => setTaskPrefill(null), []);
  const handleOpenNotification = useCallback(
    (item: NotificationItem) => {
      setNotificationsOpen(false);
      if (item.linkedTaskId) {
        handleOpenTask(item.linkedTaskId);
        return;
      }
      if (item.actionSection === 'dashboard') {
        if (item.actionSubTab) {
          setDashboardSubTab(item.actionSubTab as DashboardSubTab);
        }
        navigateToSection('dashboard');
        return;
      }
      if (item.actionSection && visibleSections.includes(item.actionSection)) {
        navigateToSection(item.actionSection);
      }
    },
    [handleOpenTask, navigateToSection, visibleSections]
  );
  const handleOpenSignIn = useCallback(() => openAuthModal(), [openAuthModal]);
  const handleDismissLiveToast = useCallback(() => setLiveToast(null), [setLiveToast]);
  const handleDismissAuthNotice = useCallback(() => setAuthNotice(null), [setAuthNotice]);
  const handleOpenQuickJump = useCallback(() => setQuickJumpOpen(true), []);
  const handleCloseQuickJump = useCallback(() => setQuickJumpOpen(false), []);
  const handleSelectQuickJumpItem = useCallback(
    (item: QuickJumpItem) => {
      if (item.mediaTab) {
        handleSelectMediaStudioTool(item.mediaTab);
        return;
      }
      if (item.dashboardTab) {
        handleSelectDashboardTool(item.dashboardTab);
        return;
      }
      navigateToSection(item.section);
    },
    [handleSelectMediaStudioTool, handleSelectDashboardTool, navigateToSection]
  );

  const portalContextValue: PortalContextValue = useMemo(
    () => ({
      activeSection,
      visibleSections,
      deepLink,
      authUser,
      authLoading,
      emailVerifiedOverride,
      onEmailVerifiedOverride: handleEmailVerifiedOverride,
      onResendVerificationEmail: resendUserVerificationEmail,
      onRefreshCurrentAuthUser: refreshCurrentAuthUser,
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
      mediaStudioTab: resolvedMediaStudioTab,
      visibleMediaStudioTabs,
      studioActiveTabs,
      mediaStudioPrefill,
      newsDraftPrefill,
      taskPrefill,
      resolvedDashboardSubTab,
      broadcastPrefillCommitteeId,
      authModalOpen,
      authInitialTab,
      notificationsOpen,
      onNavigate: navigateToSection,
      onSelectPreselectedCommittee: setPreselectedCommitteeName,
      onOpenAuthModal: openAuthModal,
      onCloseAuthModal: handleCloseAuthModal,
      onGoogleSignIn: handleGoogleSignIn,
      onAcademicIdSignIn: handleAcademicIdSignIn,
      onAcademicIdSignOut: handleAcademicIdSignOut,
      onRefreshAcademicPasses: refreshAcademicSessionPasses,
      onRefreshEventRsvpState: refreshEventRsvpState,
      onSelectMediaStudioTab: handleSelectMediaStudioTab,
      onSelectStudioTool: handleSelectStudioTool,
      onClearMediaStudioPrefill: handleClearMediaStudioPrefill,
      onOpenNewsDraft: handleOpenNewsDraft,
      onClearNewsDraftPrefill: handleClearNewsDraftPrefill,
      onOpenActivityTask: handleOpenActivityTask,
      onClearTaskPrefill: handleClearTaskPrefill,
      onSelectDashboardSubTab: setDashboardSubTab,
      onOpenCommitteeBroadcast: handleOpenCommitteeBroadcast,
      onClearBroadcastPrefill: handleClearBroadcastPrefill,
      onCloseNotifications: handleCloseNotifications,
      onMarkAllRead: handleMarkAllRead,
      onMarkOneRead: handleMarkOneRead,
      onOpenNotification: handleOpenNotification,
      hasMoreNews,
      hasMoreEvents,
      hasMoreInitiatives,
      hasMoreTasks,
      hasMoreUsers,
      hasMoreApplications,
      onLoadMoreNews: loadMoreNews,
      onLoadMoreEvents: loadMoreEvents,
      onLoadMoreInitiatives: loadMoreInitiatives,
      onLoadMoreTasks: loadMoreTasks,
      onLoadMoreUsers: loadMoreUsers,
      onLoadMoreApplications: loadMoreApplications,
      taskCapabilities,
      focusedTaskId,
      onClearFocusedTask: handleClearFocusedTask,
      onOpenTask: handleOpenTask,
      onClearDeepLinkFocus: clearDeepLinkFocus,
      pendingTasksCount: actionRequiredQueue.totalCount,
      actionRequiredSummary,
      onOpenQuickJump: handleOpenQuickJump,
    }),
    [
      activeSection,
      visibleSections,
      deepLink,
      authUser,
      authLoading,
      emailVerifiedOverride,
      handleEmailVerifiedOverride,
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
      resolvedMediaStudioTab,
      visibleMediaStudioTabs,
      studioActiveTabs,
      mediaStudioPrefill,
      newsDraftPrefill,
      taskPrefill,
      resolvedDashboardSubTab,
      broadcastPrefillCommitteeId,
      authModalOpen,
      authInitialTab,
      notificationsOpen,
      navigateToSection,
      openAuthModal,
      handleCloseAuthModal,
      handleGoogleSignIn,
      handleAcademicIdSignIn,
      handleAcademicIdSignOut,
      refreshAcademicSessionPasses,
      refreshEventRsvpState,
      handleSelectMediaStudioTab,
      handleSelectStudioTool,
      handleClearMediaStudioPrefill,
      handleOpenNewsDraft,
      handleClearNewsDraftPrefill,
      handleOpenActivityTask,
      handleClearTaskPrefill,
      handleOpenCommitteeBroadcast,
      handleClearBroadcastPrefill,
      handleCloseNotifications,
      handleMarkAllRead,
      handleMarkOneRead,
      handleOpenNotification,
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
      taskCapabilities,
      focusedTaskId,
      handleClearFocusedTask,
      handleOpenTask,
      clearDeepLinkFocus,
      actionRequiredQueue.totalCount,
      actionRequiredSummary,
      handleOpenQuickJump,
    ]
  );

  return (
    <div className="min-h-screen itsu-theme-bg flex flex-col overflow-x-clip pb-[calc(3.75rem+env(safe-area-inset-bottom))] lg:pb-0">
      {showWelcomeIntro && (
        <WelcomeIntroOverlay
          brandName={brandIdentity?.unionName}
          brandCode={brandIdentity?.unionCode}
          isHeaderLightText={resolvedHomeChrome.chromeStyle === 'dual_primary' || colorMode === 'dark'}
          onFinish={handleFinishWelcomeIntro}
        />
      )}
      <VisualStylePromptModal
        open={showVisualStylePrompt}
        selectedStyle={visualStyle}
        onSelectStyle={handleChangeVisualStyle}
        onConfirm={handleConfirmVisualStylePrompt}
      />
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
        onSignIn={handleOpenSignIn}
        onSignOut={handleSignOut}
        authLoading={authLoading}
        brandName={brandIdentity?.unionName}
        institutionSubtitle={brandIdentity?.institutionLabel}
        brandCode={brandIdentity?.unionCode}
        chromeStyle={resolvedHomeChrome.chromeStyle}
        colorMode={colorMode}
        onToggleColorMode={handleToggleColorMode}
        visualStyle={visualStyle}
        onChangeVisualStyle={handleChangeVisualStyle}
        visibleDashboardGroups={visibleDashboardGroups}
        activeDashboardSubTab={resolvedDashboardSubTab}
        onSelectDashboardTool={handleSelectDashboardTool}
        visibleMediaStudioTabs={visibleMediaStudioTabs}
        activeMediaStudioTab={resolvedMediaStudioTab}
        onSelectMediaStudioTool={handleSelectMediaStudioTool}
        userRole={userRole}
        userCommitteeId={userCommitteeId}
        memberUid={authUser?.uid ?? null}
        committees={committees}
        activeStudioTabs={studioActiveTabs}
        onSelectStudioTool={handleSelectStudioTool}
        onOpenQuickJump={handleOpenQuickJump}
      />

      <PortalStatusBanners
        isSignedIn={Boolean(authUser)}
        isApprovedAccess={isApprovedAccess}
        requiresEmailVerification={requiresEmailVerification}
        userEmail={authUser?.email ?? userProfile?.email ?? null}
        onResendVerificationEmail={resendUserVerificationEmail}
        onRefreshVerification={async () => {
          const verified = await refreshCurrentAuthUser();
          if (verified) handleEmailVerifiedOverride();
          return verified;
        }}
        onSignOut={handleSignOut}
        academicSessionStudentId={academicSessionStudentId}
        academicSessionPassesCount={academicSessionPasses.length}
        hasInitiativeNotifications={hasInitiativeNotifications}
        visibleNotificationsCount={visibleNotifications.length}
        userProfile={userProfile}
        userRole={userRole}
        activeSection={activeSection}
        visibleSections={visibleSections}
        workspaceTabs={workspaceTabs}
        visibleDashboardGroups={visibleDashboardGroups}
        activeDashboardSubTab={resolvedDashboardSubTab}
        pendingMembershipsCount={pendingMembershipsCount}
        onSelectDashboardTool={handleSelectDashboardTool}
        visibleMediaStudioTabs={visibleMediaStudioTabs}
        activeMediaStudioTab={resolvedMediaStudioTab}
        onSelectMediaStudioTool={handleSelectMediaStudioTool}
        liveToast={liveToast}
        authNotice={authNotice}
        roleSyncError={roleSyncError}
        roleSyncRetrying={roleSyncRetrying}
        onNavigate={navigateToSection}
        onOpenNotifications={handleOpenNotifications}
        onAcademicIdSignOut={handleAcademicIdSignOut}
        onDismissLiveToast={handleDismissLiveToast}
        onDismissAuthNotice={handleDismissAuthNotice}
        onRetryRoleSync={retryRoleSync}
        onOpenQuickJump={handleOpenQuickJump}
      />

      <PortalProvider value={portalContextValue}>
        <div className="flex-1 flex w-full min-w-0">
          {Boolean(authUser) && isApprovedAccess && (
            <MemberSidebar
              activeSection={activeSection}
              visibleSections={visibleSections}
              userRole={userRole}
              userCommitteeId={userCommitteeId}
              memberUid={authUser?.uid ?? null}
              committees={committees}
              workspaceTabs={workspaceTabs}
              visibleDashboardGroups={visibleDashboardGroups}
              activeDashboardSubTab={resolvedDashboardSubTab}
              pendingMembershipsCount={pendingMembershipsCount}
              visibleMediaStudioTabs={visibleMediaStudioTabs}
              activeMediaStudioTab={resolvedMediaStudioTab}
              activeStudioTabs={studioActiveTabs}
              onNavigate={navigateToSection}
              onSelectDashboardTool={handleSelectDashboardTool}
              onSelectMediaStudioTool={handleSelectMediaStudioTool}
              onSelectStudioTool={handleSelectStudioTool}
              onOpenQuickJump={handleOpenQuickJump}
            />
          )}
          <div className="flex-1 min-w-0 flex flex-col">
            <PortalMainContent />
          </div>
        </div>
      </PortalProvider>

      <QuickJumpModal
        open={quickJumpOpen}
        visibleSections={visibleSections}
        visibleMediaStudioTabs={visibleMediaStudioTabs}
        visibleDashboardTabs={visibleDashboardTabsFlat}
        newsPosts={newsPosts}
        events={events}
        initiatives={initiatives}
        onClose={handleCloseQuickJump}
        onSelect={handleSelectQuickJumpItem}
      />

      <PortalFooter
        activeSection={activeSection}
        usePrimaryFooter={usePrimaryFooter}
        footerSummary={resolvedHomeChrome.footerSummary}
        brandIdentity={brandIdentity}
        canViewShowcase={visibleSections.includes('showcase')}
        onNavigate={navigateToSection}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionPreferenceProvider>
        <MotionConfig reducedMotion="user">
          <ConfirmDialogProvider>
            <ToastProvider>
              <ItsuPortalApp />
            </ToastProvider>
          </ConfirmDialogProvider>
        </MotionConfig>
      </MotionPreferenceProvider>
    </ErrorBoundary>
  );
}
