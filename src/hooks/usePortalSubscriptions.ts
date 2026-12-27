import type { User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SEED_COMMITTEES, SEED_UNION_SETTINGS } from '../data/seedData';
import {
  SAMPLE_EVAL_ARCHIVE_DOCS,
  SAMPLE_EVAL_BUDGET,
  SAMPLE_EVAL_EVENTS,
  SAMPLE_EVAL_INITIATIVES,
  SAMPLE_EVAL_TASKS,
} from '../data/sampleEvalData';
import {
  fetchAllEventRsvpsForMetrics,
  fetchUserEventRsvpIds,
} from '../services/domain/eventsService';
import { lookupPassesByAcademicId } from '../services/initiativesService';
import {
  fetchAccurateDashboardCounts,
  subscribeAllInitiativeApplications,
  subscribeAllRoles,
  subscribeAllUsersOnly,
  subscribeAuditLogs,
  subscribeBudgetEntries,
  subscribeCouncilNotifications,
  subscribeCouncilProfiles,
  subscribeCouncilTasks,
  subscribeDirectUserNotifications,
  subscribeEmailNotifications,
  subscribeLostCardRequests,
  subscribeMediaGallery,
  subscribeMemberDirectory,
  subscribeMemberScopedNotifications,
  subscribeMemberWorkspaceData,
  subscribeOfficialArchive,
  subscribeProfileChangeRequests,
  subscribePublicData,
  subscribeSafetyValveGovernance,
  subscribeScopedInitiativeNotifications,
  subscribeUserInitiativeApplications,
  type AccurateDashboardCounts,
} from '../services/subscriptionsService';
import { subscribeUserSupportTickets } from '../services/supportService';
import type {
  AcademicEvent,
  ArchiveDocument,
  AuditLogEntry,
  BudgetEntry,
  Committee,
  CouncilProfile,
  CouncilTask,
  EmailNotificationRecord,
  EventRsvp,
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
import { isAssignedActivityTeamMember } from '../utils/activityGovernance';
import {
  getReadNotificationsStorageKey,
  loadLocalReadNotificationIds,
  mergeReadNotificationIds,
  pickIncomingLiveAlert,
} from '../utils/notifications';
import {
  canApproveMembership,
  canManageInitiatives,
  canPrintOfficialCards,
  getActiveParticipantInitiativeIds,
  hasAnySupportUnitAccess,
  hasMinRole,
  hasPermission,
  isApprovedMemberAccess,
  normalizeStudentId,
} from '../utils/rbac';
import {
  loadCachedUnionSettings,
  saveCachedUnionSettings,
} from '../utils/unionSettingsCache';

const ACADEMIC_SESSION_KEY = 'itsu_academic_student_id';

const MEDIA_SECTIONS: ReadonlySet<NavSection> = new Set([
  'overview',
  'media_admin',
  'media_studio',
  'dashboard',
]);

const COUNCIL_PROFILE_SECTIONS: ReadonlySet<NavSection> = new Set([
  'guide',
  'tasks',
  'committees_admin',
  'committee_hub',
  'dashboard',
]);

const USER_LIST_SECTIONS: ReadonlySet<NavSection> = new Set([
  'dashboard',
  'committees_admin',
  'membership',
  'official_templates',
  'events',
  'initiatives',
  'tasks',
  'committee_hub',
]);

const INITIATIVE_APPS_SECTIONS: ReadonlySet<NavSection> = new Set([
  'initiatives',
  'tasks',
  'official_templates',
  'dashboard',
  'committees_admin',
  'committee_hub',
]);

const EVENT_METRICS_SECTIONS: ReadonlySet<NavSection> = new Set([
  'events',
  'dashboard',
  'committees_admin',
  'committee_hub',
]);

const MEMBERSHIP_ADMIN_SECTIONS: ReadonlySet<NavSection> = new Set([
  'membership',
  'dashboard',
  'official_templates',
  'committees_admin',
]);

interface UsePortalSubscriptionsParams {
  authUser: User | null;
  activeSection: NavSection;
  userRole: UserRole;
  userCommitteeId?: string;
  grantedPermissions: PermissionKey[];
  userProfile: UserProfile | null;
  emailVerified?: boolean;
  onNavigateInitiatives: () => void;
}

export function usePortalSubscriptions({
  authUser,
  activeSection,
  userRole,
  userCommitteeId,
  grantedPermissions,
  userProfile,
  emailVerified,
  onNavigateInitiatives,
}: UsePortalSubscriptionsParams) {
  const [academicSessionStudentId, setAcademicSessionStudentId] = useState<string | null>(() => {
    try {
      const saved = window.sessionStorage.getItem(ACADEMIC_SESSION_KEY);
      return saved ? normalizeStudentId(saved) : null;
    } catch {
      return null;
    }
  });
  const [academicSessionPasses, setAcademicSessionPasses] = useState<InitiativePass[]>([]);

  const [committees, setCommittees] = useState<Committee[]>(SEED_COMMITTEES);
  const [taskForces, setTaskForces] = useState<TaskForce[]>([]);
  const [mediaPhotos, setMediaPhotos] = useState<MediaPhoto[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [councilProfiles, setCouncilProfiles] = useState<CouncilProfile[]>([]);
  const [memberDirectory, setMemberDirectory] = useState<MemberDirectoryEntry[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [budgetEntries, setBudgetEntries] = useState<BudgetEntry[]>([]);
  const [events, setEvents] = useState<AcademicEvent[]>([]);
  const [newsPosts, setNewsPosts] = useState<NewsPost[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [memberScopedNotifications, setMemberScopedNotifications] = useState<NotificationItem[]>([]);
  const [directUserNotifications, setDirectUserNotifications] = useState<NotificationItem[]>([]);
  const [tasks, setTasks] = useState<CouncilTask[]>([]);
  const [archiveDocs, setArchiveDocs] = useState<ArchiveDocument[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allRoles, setAllRoles] = useState<RoleAssignment[]>([]);
  const [serverCounts, setServerCounts] = useState<AccurateDashboardCounts>({
    activeMembersCount: null,
    pendingMembershipsCount: null,
    totalTasksCount: null,
    completedTasksCount: null,
    totalEventsCount: null,
    totalInitiativesCount: null,
    openSupportCount: null,
  });

  const [newsLimit, setNewsLimit] = useState(60);
  const [eventsLimit, setEventsLimit] = useState(80);
  const [initiativesLimit, setInitiativesLimit] = useState(60);
  const [tasksLimit, setTasksLimit] = useState(150);
  const [usersLimit, setUsersLimit] = useState(300);
  const [applicationsLimit, setApplicationsLimit] = useState(300);
  const [safetyValveGovernance, setSafetyValveGovernance] =
    useState<SafetyValveGovernance | null>(null);

  const [persistedRsvps, setPersistedRsvps] = useState<EventRsvp[]>([]);
  const [userEventRsvpIds, setUserEventRsvpIds] = useState<string[]>([]);

  const initialCachedSettingsRef = useRef<UnionSettings | null | undefined>(undefined);
  if (initialCachedSettingsRef.current === undefined) {
    initialCachedSettingsRef.current = loadCachedUnionSettings();
  }
  const [unionSettings, setUnionSettings] = useState<UnionSettings>(
    () => initialCachedSettingsRef.current ?? SEED_UNION_SETTINGS
  );
  const [unionSettingsReady, setUnionSettingsReady] = useState<boolean>(
    () => Boolean(initialCachedSettingsRef.current)
  );
  const [initiatives, setInitiatives] = useState<Initiative[]>([]);
  const [userInitiativeApplications, setUserInitiativeApplications] = useState<
    InitiativeApplication[]
  >([]);
  const [allInitiativeApplications, setAllInitiativeApplications] = useState<
    InitiativeApplication[]
  >([]);
  const [scopedInitiativeNotifications, setScopedInitiativeNotifications] = useState<
    NotificationItem[]
  >([]);
  const [profileChangeRequests, setProfileChangeRequests] = useState<ProfileChangeRequest[]>([]);
  const [lostCardRequests, setLostCardRequests] = useState<LostCardRequest[]>([]);
  const [emailNotifications, setEmailNotifications] = useState<EmailNotificationRecord[]>([]);
  const [liveToast, setLiveToast] = useState<NotificationItem | null>(null);

  const knownNotifIdsRef = useRef<Set<string>>(new Set());
  const hydratedChannelsRef = useRef<{
    public: boolean;
    council: boolean;
    member: boolean;
    initiative: boolean;
    direct: boolean;
  }>({
    public: false,
    council: false,
    member: false,
    initiative: false,
    direct: false,
  });

  const liveReadIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const storageKey = getReadNotificationsStorageKey({
      uid: authUser?.uid,
      studentId: academicSessionStudentId,
    });
    const combinedRead = mergeReadNotificationIds(
      userProfile?.readNotificationIds ?? [],
      loadLocalReadNotificationIds(storageKey)
    );
    liveReadIdsRef.current = new Set(combinedRead);
    setLiveToast((prev) => (prev && liveReadIdsRef.current.has(prev.id) ? null : prev));
  }, [authUser?.uid, academicSessionStudentId, userProfile?.readNotificationIds]);

  const handleChannelNotifications = useCallback(
    (
      channel: 'public' | 'council' | 'member' | 'initiative' | 'direct',
      items: NotificationItem[],
      setter: (items: NotificationItem[]) => void,
      shouldAlertUser: boolean
    ) => {
      setter(items);
      const isInitialHydration = !hydratedChannelsRef.current[channel];
      hydratedChannelsRef.current[channel] = true;

      const { alertItem, allItemIds } = pickIncomingLiveAlert({
        items,
        knownIds: knownNotifIdsRef.current,
        readIds: liveReadIdsRef.current,
        isInitialHydration,
      });

      for (const id of allItemIds) {
        knownNotifIdsRef.current.add(id);
      }

      if (!shouldAlertUser || !alertItem) return;

      setLiveToast(alertItem);
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        window.Notification.permission === 'granted'
      ) {
        try {
          new window.Notification(alertItem.title, {
            body: alertItem.body,
            dir: 'rtl',
            lang: 'ar',
          });
        } catch {
          // Ignore platform browser notification failure
        }
      }
    },
    []
  );

  const resetProtectedSlices = useCallback(() => {
    setMemberDirectory([]);
    setAuditLogs([]);
    setBudgetEntries([]);
    setAllUsers([]);
    setAllRoles([]);
    setSafetyValveGovernance(null);
    setSupportTickets([]);
    setUserInitiativeApplications([]);
    setAllInitiativeApplications([]);
    setProfileChangeRequests([]);
    setLostCardRequests([]);
    setEmailNotifications([]);
    setMemberScopedNotifications([]);
    setDirectUserNotifications([]);
    setTasks([]);
    setUserEventRsvpIds([]);
    setPersistedRsvps([]);
    setLiveToast(null);
    setServerCounts((prev) => ({
      ...prev,
      activeMembersCount: null,
      pendingMembershipsCount: null,
      totalTasksCount: null,
      completedTasksCount: null,
      openSupportCount: null,
    }));
    hydratedChannelsRef.current.council = false;
    hydratedChannelsRef.current.member = false;
    hydratedChannelsRef.current.initiative = false;
    hydratedChannelsRef.current.direct = false;
  }, []);

  const isApprovedAccess = useMemo(
    () =>
      isApprovedMemberAccess({
        isSignedIn: Boolean(authUser),
        role: userRole,
        membershipStatus: userProfile?.membershipStatus,
        emailVerified,
      }),
    [authUser, userRole, userProfile?.membershipStatus, emailVerified]
  );

  const publicNotifContextRef = useRef({
    uid: null as string | null,
    isCouncilMember: false,
  });

  useEffect(() => {
    publicNotifContextRef.current = {
      uid: authUser?.uid ?? null,
      isCouncilMember: Boolean(
        authUser && isApprovedAccess && hasMinRole(userRole, 'council_member')
      ),
    };
  }, [authUser, isApprovedAccess, userRole]);

  // Core always-needed public feeds (without heavy media_gallery or council_profiles)
  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => {
      setUnionSettingsReady(true);
    }, 2500);
    const unsubs = subscribePublicData({
      onCommittees: setCommittees,
      onEvents: (items) => {
        setEvents(items.length > 0 ? items : SAMPLE_EVAL_EVENTS);
      },
      onUnionSettings: (nextSettings) => {
        setUnionSettings(nextSettings);
        saveCachedUnionSettings(nextSettings);
        setUnionSettingsReady(true);
      },
      onUnionSettingsSettled: () => {
        window.clearTimeout(fallbackTimer);
        setUnionSettingsReady(true);
      },
      onInitiatives: (items) => {
        setInitiatives(items.length > 0 ? items : SAMPLE_EVAL_INITIATIVES);
      },
      onNewsPosts: setNewsPosts,
      onPublicNotifications: (items) => {
        const ctx = publicNotifContextRef.current;
        if (!ctx.isCouncilMember) {
          handleChannelNotifications('public', items, setNotifications, Boolean(ctx.uid));
        }
      },
      eventsLimit,
      initiativesLimit,
      newsLimit,
    });
    return () => {
      window.clearTimeout(fallbackTimer);
      hydratedChannelsRef.current.public = false;
      unsubs.forEach((u) => u());
    };
  }, [handleChannelNotifications, eventsLimit, initiativesLimit, newsLimit]);

  // Route-aware media_gallery subscription
  useEffect(() => {
    if (!MEDIA_SECTIONS.has(activeSection)) return;
    if (
      activeSection === 'overview' &&
      unionSettings.homeConfig?.visibleSections?.media === false
    ) {
      return;
    }
    const unsub = subscribeMediaGallery(setMediaPhotos);
    return () => unsub();
  }, [activeSection, unionSettings.homeConfig?.visibleSections?.media]);

  // Route-aware council_profiles subscription
  useEffect(() => {
    if (!COUNCIL_PROFILE_SECTIONS.has(activeSection)) return;
    const unsub = subscribeCouncilProfiles(setCouncilProfiles);
    return () => unsub();
  }, [activeSection]);

  useEffect(() => {
    if (!authUser) return;
    const unsub = subscribeUserInitiativeApplications(
      authUser.uid,
      setUserInitiativeApplications
    );
    return () => unsub();
  }, [authUser]);

  const refreshAcademicSessionPasses = useCallback(
    async (studentIdOverride?: string | null) => {
      const targetId = studentIdOverride ?? academicSessionStudentId;
      if (!targetId || initiatives.length === 0) {
        setAcademicSessionPasses([]);
        return [];
      }
      const passes = await lookupPassesByAcademicId(targetId, initiatives);
      setAcademicSessionPasses(passes);
      return passes;
    },
    [academicSessionStudentId, initiatives]
  );

  useEffect(() => {
    void refreshAcademicSessionPasses();
  }, [refreshAcademicSessionPasses]);

  const handleAcademicIdSignIn = useCallback(
    async (studentId: string): Promise<InitiativePass[]> => {
      const norm = normalizeStudentId(studentId);
      setAcademicSessionStudentId(norm);
      try {
        window.sessionStorage.setItem(ACADEMIC_SESSION_KEY, norm);
      } catch {
        // Ignore storage errors
      }
      const passes = await lookupPassesByAcademicId(norm, initiatives);
      setAcademicSessionPasses(passes);
      onNavigateInitiatives();
      return passes;
    },
    [initiatives, onNavigateInitiatives]
  );

  const handleAcademicIdSignOut = useCallback(() => {
    setAcademicSessionStudentId(null);
    setAcademicSessionPasses([]);
    try {
      window.sessionStorage.removeItem(ACADEMIC_SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const activeParticipantInitiativeIds = useMemo(() => {
    const authIds = getActiveParticipantInitiativeIds(userInitiativeApplications, initiatives);
    const byId = new Map(initiatives.map((i) => [i.id, i]));
    const passIds = academicSessionPasses
      .filter((p) => {
        const ini = byId.get(p.initiativeId);
        return p.status === 'active' && ini && ini.status !== 'ended';
      })
      .map((p) => p.initiativeId);
    return Array.from(new Set([...authIds, ...passIds]));
  }, [userInitiativeApplications, academicSessionPasses, initiatives]);

  useEffect(() => {
    if (authUser && isApprovedAccess && hasMinRole(userRole, 'council_member')) {
      setMemberScopedNotifications([]);
      hydratedChannelsRef.current.council = false;
      const unsub = subscribeCouncilNotifications((items) => {
        handleChannelNotifications('council', items, setNotifications, true);
      });
      return () => {
        hydratedChannelsRef.current.council = false;
        unsub();
      };
    }

    const unsubs: Array<() => void> = [];
    if (authUser && isApprovedAccess) {
      hydratedChannelsRef.current.member = false;
      unsubs.push(
        subscribeMemberScopedNotifications((items) => {
          handleChannelNotifications('member', items, setMemberScopedNotifications, true);
        })
      );
    } else {
      setMemberScopedNotifications([]);
    }

    if (activeParticipantInitiativeIds.length > 0) {
      hydratedChannelsRef.current.initiative = false;
      unsubs.push(
        subscribeScopedInitiativeNotifications(
          activeParticipantInitiativeIds,
          (items) => {
            handleChannelNotifications(
              'initiative',
              items,
              setScopedInitiativeNotifications,
              true
            );
          }
        )
      );
    } else {
      setScopedInitiativeNotifications([]);
    }

    return unsubs.length > 0
      ? () => {
          hydratedChannelsRef.current.member = false;
          hydratedChannelsRef.current.initiative = false;
          unsubs.forEach((u) => u());
        }
      : undefined;
  }, [
    authUser,
    isApprovedAccess,
    userRole,
    activeParticipantInitiativeIds,
    handleChannelNotifications,
  ]);

  useEffect(() => {
    if (!authUser) {
      setDirectUserNotifications([]);
      hydratedChannelsRef.current.direct = false;
      return;
    }
    hydratedChannelsRef.current.direct = false;
    const unsub = subscribeDirectUserNotifications(authUser.uid, (items) => {
      handleChannelNotifications('direct', items, setDirectUserNotifications, true);
    });
    return () => {
      hydratedChannelsRef.current.direct = false;
      unsub();
    };
  }, [authUser, handleChannelNotifications]);

  const hasAssignedInitiativeAccess = useMemo(
    () =>
      Boolean(
        authUser &&
          initiatives.some((ini) =>
            isAssignedActivityTeamMember(authUser.uid, ini, taskForces)
          )
      ),
    [authUser, initiatives, taskForces]
  );

  // Route-aware all initiative applications (only in sections that review/export initiatives)
  useEffect(() => {
    if (
      !INITIATIVE_APPS_SECTIONS.has(activeSection) ||
      !authUser ||
      !isApprovedAccess ||
      (!canManageInitiatives(userRole) && !hasAssignedInitiativeAccess)
    ) {
      return;
    }
    const unsub = subscribeAllInitiativeApplications(
      setAllInitiativeApplications,
      applicationsLimit
    );
    return () => unsub();
  }, [activeSection, authUser, isApprovedAccess, userRole, hasAssignedInitiativeAccess, applicationsLimit]);

  useEffect(() => {
    if (!authUser || !isApprovedAccess) return;
    const unsubs = subscribeMemberWorkspaceData({
      onTaskForces: setTaskForces,
    });
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authUser, isApprovedAccess]);

  useEffect(() => {
    if (!authUser || !isApprovedAccess) {
      setMemberDirectory([]);
      return;
    }
    const unsub = subscribeMemberDirectory(setMemberDirectory);
    return () => unsub();
  }, [authUser, isApprovedAccess]);

  useEffect(() => {
    if (
      activeSection !== 'dashboard' ||
      !authUser ||
      !isApprovedAccess ||
      !hasMinRole(userRole, 'executive')
    ) {
      setAuditLogs([]);
      setBudgetEntries([]);
      return;
    }
    const unsubLogs = subscribeAuditLogs(setAuditLogs);
    const unsubBudget = subscribeBudgetEntries((items) => {
      setBudgetEntries(items.length > 0 ? items : SAMPLE_EVAL_BUDGET);
    });
    return () => {
      unsubLogs();
      unsubBudget();
    };
  }, [activeSection, authUser, isApprovedAccess, userRole]);

  const supportScope = useMemo<'all' | 'male_affairs' | 'female_affairs' | 'none'>(() => {
    if (!authUser || !isApprovedAccess) return 'none';
    const hasFull = hasPermission(userRole, grantedPermissions, 'confidential_support');
    const hasMale = hasPermission(userRole, grantedPermissions, 'confidential_support_male');
    const hasFemale = hasPermission(userRole, grantedPermissions, 'confidential_support_female');
    if (hasFull || (hasMale && hasFemale)) return 'all';
    if (hasMale) return 'male_affairs';
    if (hasFemale) return 'female_affairs';
    return 'none';
  }, [authUser, isApprovedAccess, userRole, grantedPermissions]);

  useEffect(() => {
    if (!authUser) return;
    const unsub = subscribeUserSupportTickets({
      uid: authUser.uid,
      canManageSupport:
        supportScope !== 'none' && hasAnySupportUnitAccess(userRole, grantedPermissions),
      supportScope,
      onSupportTickets: setSupportTickets,
    });
    return () => unsub();
  }, [authUser, supportScope, userRole, grantedPermissions]);

  useEffect(() => {
    if (!authUser || !isApprovedAccess) {
      setTasks([]);
      return;
    }
    const unsub = subscribeCouncilTasks((items) => {
      setTasks(items.length > 0 ? items : SAMPLE_EVAL_TASKS);
    }, {
      uid: authUser.uid,
      isExecutiveOrAbove: hasMinRole(userRole, 'executive'),
      isCommitteeLeader: hasMinRole(userRole, 'committee_deputy'),
      committeeId: userCommitteeId,
      limitCount: tasksLimit,
    });
    return () => unsub();
  }, [authUser, isApprovedAccess, userRole, userCommitteeId, tasksLimit]);

  useEffect(() => {
    if (
      activeSection !== 'official_templates' ||
      !authUser ||
      !isApprovedAccess ||
      !hasPermission(userRole, grantedPermissions, 'official_docs')
    ) {
      return;
    }
    const unsub = subscribeOfficialArchive((items) => {
      setArchiveDocs(items.length > 0 ? items : SAMPLE_EVAL_ARCHIVE_DOCS);
    });
    return () => unsub();
  }, [activeSection, authUser, isApprovedAccess, userRole, grantedPermissions]);

  const canManageMembersOrCards = useMemo(
    () =>
      hasMinRole(userRole, 'executive') ||
      canApproveMembership(userRole, grantedPermissions) ||
      canPrintOfficialCards(userRole, grantedPermissions),
    [userRole, grantedPermissions]
  );

  // Roles list stays lightweight; full users PII list is strictly route-aware
  useEffect(() => {
    if (!authUser || !isApprovedAccess) return;
    if (
      canManageMembersOrCards ||
      hasMinRole(userRole, 'committee_head') ||
      hasPermission(userRole, grantedPermissions, 'manage_committees') ||
      grantedPermissions.length > 0
    ) {
      const unsub = subscribeAllRoles(setAllRoles);
      return () => unsub();
    }
    return undefined;
  }, [authUser, isApprovedAccess, canManageMembersOrCards, userRole, grantedPermissions]);

  useEffect(() => {
    if (!authUser || !isApprovedAccess || !canManageMembersOrCards) {
      return;
    }
    if (!USER_LIST_SECTIONS.has(activeSection)) {
      return;
    }
    const unsub = subscribeAllUsersOnly(setAllUsers, usersLimit);
    return () => unsub();
  }, [activeSection, authUser, isApprovedAccess, canManageMembersOrCards, usersLimit]);

  // Lightweight server-side count queries (getCountFromServer) so KPI totals never distort
  const refreshServerCounts = useCallback(async () => {
    const counts = await fetchAccurateDashboardCounts({
      canListUsers: Boolean(authUser && isApprovedAccess && canManageMembersOrCards),
      isApprovedMember: Boolean(authUser && isApprovedAccess),
      canListAllTasks: Boolean(authUser && isApprovedAccess && hasMinRole(userRole, 'executive')),
      canListAllSupport: Boolean(authUser && isApprovedAccess && supportScope === 'all'),
      supportScope,
    });
    setServerCounts(counts);
  }, [authUser, isApprovedAccess, canManageMembersOrCards, supportScope]);

  useEffect(() => {
    void refreshServerCounts();
  }, [refreshServerCounts, activeSection]);

  useEffect(() => {
    if (
      !authUser ||
      !isApprovedAccess ||
      (!hasMinRole(userRole, 'council_member') && grantedPermissions.length === 0)
    ) {
      return;
    }
    const unsub = subscribeSafetyValveGovernance(setSafetyValveGovernance);
    return () => unsub();
  }, [authUser, isApprovedAccess, userRole, grantedPermissions]);

  useEffect(() => {
    if (!authUser || !isApprovedAccess || !MEMBERSHIP_ADMIN_SECTIONS.has(activeSection)) {
      return;
    }
    const canReviewChanges = canApproveMembership(userRole, grantedPermissions);
    const unsubChanges = subscribeProfileChangeRequests({
      uid: authUser.uid,
      canReview: canReviewChanges,
      onRequests: setProfileChangeRequests,
    });
    const canManageCards = canPrintOfficialCards(userRole, grantedPermissions);
    const unsubLostCards = subscribeLostCardRequests({
      uid: authUser.uid,
      canManage: canManageCards,
      onRequests: setLostCardRequests,
    });
    return () => {
      unsubChanges();
      unsubLostCards();
    };
  }, [activeSection, authUser, isApprovedAccess, userRole, grantedPermissions]);

  useEffect(() => {
    if (!authUser) {
      setEmailNotifications([]);
      return;
    }
    if (!MEMBERSHIP_ADMIN_SECTIONS.has(activeSection)) {
      return;
    }
    const canManageEmails =
      isApprovedAccess && canApproveMembership(userRole, grantedPermissions);
    const unsubEmails = subscribeEmailNotifications({
      uid: authUser.uid,
      canManage: canManageEmails,
      onEmailNotifications: setEmailNotifications,
    });
    return () => unsubEmails();
  }, [activeSection, authUser, isApprovedAccess, userRole, grantedPermissions]);

  const refreshEventRsvpState = useCallback(async () => {
    if (!authUser || events.length === 0) {
      setUserEventRsvpIds([]);
      setPersistedRsvps([]);
      return;
    }
    const eventIds = events.map((e) => e.id);
    const ids = await fetchUserEventRsvpIds(authUser.uid, eventIds);
    setUserEventRsvpIds(ids);

    if (
      isApprovedAccess &&
      hasMinRole(userRole, 'committee_head') &&
      EVENT_METRICS_SECTIONS.has(activeSection)
    ) {
      const allRsvps = await fetchAllEventRsvpsForMetrics(eventIds);
      setPersistedRsvps(allRsvps);
    }
  }, [authUser, isApprovedAccess, events, userRole, activeSection]);

  useEffect(() => {
    void refreshEventRsvpState();
  }, [refreshEventRsvpState]);

  const loadMoreNews = useCallback(() => setNewsLimit((n) => n + 60), []);
  const loadMoreEvents = useCallback(() => setEventsLimit((n) => n + 60), []);
  const loadMoreInitiatives = useCallback(() => setInitiativesLimit((n) => n + 60), []);
  const loadMoreTasks = useCallback(() => setTasksLimit((n) => n + 100), []);
  const loadMoreUsers = useCallback(() => setUsersLimit((n) => n + 150), []);
  const loadMoreApplications = useCallback(() => setApplicationsLimit((n) => n + 150), []);

  return {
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
    refreshServerCounts,
    hasMoreNews: newsPosts.length >= newsLimit,
    hasMoreEvents: events.length >= eventsLimit,
    hasMoreInitiatives: initiatives.length >= initiativesLimit,
    hasMoreTasks: tasks.length >= tasksLimit,
    hasMoreUsers: allUsers.length >= usersLimit,
    hasMoreApplications: allInitiativeApplications.length >= applicationsLimit,
    loadMoreNews,
    loadMoreEvents,
    loadMoreInitiatives,
    loadMoreTasks,
    loadMoreUsers,
    loadMoreApplications,
  };
}
