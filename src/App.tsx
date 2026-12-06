import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { Bell, BookOpen, Camera, CheckSquare, Clock3, FileText, IdCard, LayoutDashboard, Palette, X } from 'lucide-react';
import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from 'react';
import { AdminDashboardRibbon } from './components/AdminDashboardRibbon';
import { ConfirmDialogProvider, useConfirm } from './components/ConfirmDialog';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OverviewSection } from './components/OverviewSection';
import { OfflineIndicator } from './components/PWAInstallButton';
import { ToastProvider } from './components/ToastProvider';
import { TopBar } from './components/TopBar';
import { formatFirestoreUiError } from './utils/errorMessages';
import {
  resolveAccessibleThemeTokens,
  resolveHomeCustomization,
} from './utils/homeConfig';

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
    throw lastError;
  });
}

const AuthModal = lazyWithRetry(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);
const ConfidentialSupportSection = lazyWithRetry(() =>
  import('./components/ConfidentialSupportSection').then((m) => ({
    default: m.ConfidentialSupportSection,
  }))
);
const EventsSection = lazyWithRetry(() =>
  import('./components/EventsSection').then((m) => ({ default: m.EventsSection }))
);
const InitiativesSection = lazyWithRetry(() =>
  import('./components/InitiativesSection').then((m) => ({ default: m.InitiativesSection }))
);
const MediaGalleryAdminSection = lazyWithRetry(() =>
  import('./components/MediaGalleryAdminSection').then((m) => ({
    default: m.MediaGalleryAdminSection,
  }))
);
const MediaStudioSection = lazyWithRetry(() =>
  import('./components/MediaStudioSection').then((m) => ({
    default: m.MediaStudioSection,
  }))
);
const MembershipCardSection = lazyWithRetry(() =>
  import('./components/MembershipCardSection').then((m) => ({
    default: m.MembershipCardSection,
  }))
);
const NewsSection = lazyWithRetry(() =>
  import('./components/NewsSection').then((m) => ({ default: m.NewsSection }))
);
const NotificationsDrawer = lazyWithRetry(() =>
  import('./components/NotificationsDrawer').then((m) => ({
    default: m.NotificationsDrawer,
  }))
);
const OfficialTemplatesSection = lazyWithRetry(() =>
  import('./components/OfficialTemplatesSection').then((m) => ({
    default: m.OfficialTemplatesSection,
  }))
);
const SmartDashboardSection = lazyWithRetry(() =>
  import('./components/SmartDashboardSection').then((m) => ({
    default: m.SmartDashboardSection,
  }))
);
const TasksSection = lazyWithRetry(() =>
  import('./components/TasksSection').then((m) => ({ default: m.TasksSection }))
);
const UnionGuideSection = lazyWithRetry(() =>
  import('./components/UnionGuideSection').then((m) => ({
    default: m.UnionGuideSection,
  }))
);
import {
  SEED_COMMITTEES,
  SEED_UNION_SETTINGS,
} from './data/seedData';
import { OFFICIAL_PORTAL_DISPLAY } from './utils/cardVerification';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './lib/firebase';
import {
  REVOKED_ACCOUNT_ERROR_CODE,
  ensureInitialSeedForAdmin,
  ensureUserRoleDoc,
  fetchAllEventRsvpsForMetrics,
  fetchUserEventRsvpIds,
  lookupPassesByAcademicId,
  markNotificationsRead,
  refreshCurrentAuthUser,
  resendUserVerificationEmail,
  subscribeAllInitiativeApplications,
  subscribeAllRoles,
  subscribeAuditLogs,
  subscribeBudgetEntries,
  subscribeCouncilNotifications,
  subscribeCouncilTasks,
  subscribeEmailNotifications,
  subscribeExecutiveAdminData,
  subscribeLostCardRequests,
  subscribeMemberDirectory,
  subscribeMemberScopedNotifications,
  subscribeMemberWorkspaceData,
  subscribeOfficialArchive,
  subscribeProfileChangeRequests,
  subscribePublicData,
  subscribeSafetyValveGovernance,
  subscribeScopedInitiativeNotifications,
  subscribeUserInitiativeApplications,
  subscribeUserSupportTickets,
  touchUserActivity,
} from './services/itsuService';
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
} from './types/itsu';
import {
  buildPortalSectionUrl,
  parsePortalDeepLink,
  type GuideSectionTab,
  type PortalDeepLink,
} from './utils/cardVerification';
import { calculateMonthlyReport } from './utils/metrics';
import {
  canApproveMembership,
  canAssignMemberCommittee,
  canManageInitiatives,
  canParticipateInSafetyValveVote,
  canPrintOfficialCards,
  type DashboardSubTab,
  filterVisibleNotifications,
  getActiveParticipantInitiativeIds,
  getRoleLabel,
  getVisibleDashboardGroups,
  getVisibleSections,
  hasAnySupportUnitAccess,
  hasMinRole,
  hasPermission,
  isApprovedMemberAccess,
  isBootstrappedAdminEmail,
  normalizeStudentId,
  resolveDepartments,
} from './utils/rbac';
import { resolveActivePresidentName } from './utils/unionPlan';

const ACADEMIC_SESSION_KEY = 'itsu_academic_student_id';

function ItsuPortalApp() {
  const confirm = useConfirm();
  const [deepLink, setDeepLink] = useState<PortalDeepLink>(() => {
    if (typeof window === 'undefined') return {};
    return parsePortalDeepLink(window.location.search);
  });
  const [activeSection, setActiveSection] = useState<NavSection>(
    deepLink.section ?? 'overview'
  );
  const [dashboardSubTab, setDashboardSubTab] = useState<DashboardSubTab>('analytics');
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [emailVerifiedOverride, setEmailVerifiedOverride] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authInitialTab, setAuthInitialTab] = useState<
    'member' | 'academic' | 'new_initiative' | 'emergency' | undefined
  >(() => {
    if (typeof window === 'undefined') return undefined;
    const params = new URLSearchParams(window.location.search);
    return params.get('recovery') === '1' ? 'emergency' : undefined;
  });

  const [userRole, setUserRole] = useState<UserRole>('student');
  const [userCommitteeId, setUserCommitteeId] = useState<string | undefined>(undefined);
  const [grantedPermissions, setGrantedPermissions] = useState<PermissionKey[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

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
  const [tasks, setTasks] = useState<CouncilTask[]>([]);
  const [archiveDocs, setArchiveDocs] = useState<ArchiveDocument[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allRoles, setAllRoles] = useState<RoleAssignment[]>([]);
  const [safetyValveGovernance, setSafetyValveGovernance] = useState<SafetyValveGovernance | null>(null);

  const [persistedRsvps, setPersistedRsvps] = useState<EventRsvp[]>([]);
  const [userEventRsvpIds, setUserEventRsvpIds] = useState<string[]>([]);

  const [unionSettings, setUnionSettings] = useState<UnionSettings>(SEED_UNION_SETTINGS);
  const [initiatives, setInitiatives] = useState<Initiative[]>([]);
  const [userInitiativeApplications, setUserInitiativeApplications] = useState<InitiativeApplication[]>([]);
  const [allInitiativeApplications, setAllInitiativeApplications] = useState<InitiativeApplication[]>([]);
  const [scopedInitiativeNotifications, setScopedInitiativeNotifications] = useState<NotificationItem[]>([]);
  const [profileChangeRequests, setProfileChangeRequests] = useState<ProfileChangeRequest[]>([]);
  const [lostCardRequests, setLostCardRequests] = useState<LostCardRequest[]>([]);
  const [emailNotifications, setEmailNotifications] = useState<EmailNotificationRecord[]>([]);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [liveToast, setLiveToast] = useState<NotificationItem | null>(null);
  const previousNotifIdsRef = useRef<Set<string>>(new Set());
  const lastActivityTouchKeyRef = useRef<string>('');
  const hadSignedInUserRef = useRef<boolean>(false);

  const pushIncomingAlert = useCallback((newest: NotificationItem | undefined) => {
    if (!newest || previousNotifIdsRef.current.has(newest.id)) return;
    previousNotifIdsRef.current.add(newest.id);
    setLiveToast(newest);
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'granted'
    ) {
      try {
        new window.Notification(newest.title, {
          body: newest.body,
          dir: 'rtl',
          lang: 'ar',
        });
      } catch {
        // Ignore platform browser notification failure
      }
    }
  }, []);

  const isApprovedAccess = useMemo(
    () =>
      isApprovedMemberAccess({
        isSignedIn: Boolean(authUser),
        role: userRole,
        membershipStatus: userProfile?.membershipStatus,
      }),
    [authUser, userRole, userProfile?.membershipStatus]
  );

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
    [authUser, userRole, userProfile?.membershipStatus, grantedPermissions, safetyValveEvaluation.allowed]
  );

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
    const tokens = resolveAccessibleThemeTokens(unionSettings.brandIdentity);
    const root = document.documentElement.style;
    root.setProperty('--itsu-bg', tokens.bgHex);
    root.setProperty('--itsu-surface', tokens.surfaceHex);
    root.setProperty('--itsu-border', tokens.borderHex);
    root.setProperty('--itsu-primary', tokens.primaryHex);
    root.setProperty('--itsu-primary-hover', tokens.primaryHoverHex);
    root.setProperty('--itsu-primary-soft', tokens.primarySoftHex);
    root.setProperty('--itsu-primary-contrast', tokens.primaryContrastTextHex);
    root.setProperty('--itsu-primary-muted', tokens.primaryMutedOnContrastHex);
    root.setProperty('--itsu-neutral', tokens.mutedTextHex);
    root.setProperty('--itsu-interactive', tokens.interactiveHex);
    root.setProperty('--itsu-interactive-hover', tokens.interactiveHoverHex);
    root.setProperty('--itsu-interactive-soft', tokens.interactiveSoftHex);
    root.setProperty('--itsu-interactive-border', tokens.interactiveBorderHex);
    root.setProperty('--itsu-interactive-text', tokens.interactiveOnBgTextHex);
    root.setProperty('--itsu-interactive-contrast', tokens.interactiveContrastTextHex);
  }, [unionSettings.brandIdentity]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setEmailVerifiedOverride(false);
      if (!user) {
        setUserRole('student');
        setUserCommitteeId(undefined);
        setGrantedPermissions([]);
        setUserProfile(null);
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
        setUserEventRsvpIds([]);
        setPersistedRsvps([]);
        lastActivityTouchKeyRef.current = '';
        if (hadSignedInUserRef.current) {
          hadSignedInUserRef.current = false;
          navigateToSection('overview');
        }
        return;
      }

      hadSignedInUserRef.current = true;

      try {
        const roleDoc = await ensureUserRoleDoc(user.uid, user.email, user.displayName);
        setUserRole(roleDoc.role);
        setUserCommitteeId(roleDoc.committeeId ?? undefined);
        setGrantedPermissions(roleDoc.grantedPermissions ?? []);

        if (isBootstrappedAdminEmail(user.email)) {
          await ensureInitialSeedForAdmin(user.uid, user.email);
        }
      } catch (err) {
        if (err instanceof Error && err.message === REVOKED_ACCOUNT_ERROR_CODE) {
          await signOut(auth);
          setAuthNotice('تم حذف أو إيقاف هذا الحساب نهائياً من قبل إدارة الاتحاد.');
          return;
        }
        throw err;
      }
    });
    return () => unsub();
  }, [navigateToSection]);

  useEffect(() => {
    if (!authUser) return;
    const resolvedName = userProfile?.fullName ?? authUser.displayName ?? '';
    const touchKey = `${authUser.uid}:${resolvedName}`;
    if (lastActivityTouchKeyRef.current === touchKey) return;
    lastActivityTouchKeyRef.current = touchKey;
    void touchUserActivity(authUser.uid, resolvedName || null);
  }, [authUser, userProfile?.fullName]);

  useEffect(() => {
    if (!authUser) return;
    const unsubProfile = onSnapshot(
      doc(db, 'users', authUser.uid),
      (snap) => {
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${authUser.uid}`)
    );

    const unsubRole = onSnapshot(
      doc(db, 'roles', authUser.uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as RoleAssignment;
          setUserRole(data.role);
          setUserCommitteeId(data.committeeId ?? undefined);
          setGrantedPermissions(data.grantedPermissions ?? []);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `roles/${authUser.uid}`)
    );

    return () => {
      unsubProfile();
      unsubRole();
    };
  }, [authUser]);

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

  useEffect(() => {
    const unsubs = subscribePublicData({
      onCommittees: setCommittees,
      onMediaGallery: setMediaPhotos,
      onEvents: setEvents,
      onUnionSettings: setUnionSettings,
      onInitiatives: setInitiatives,
      onCouncilProfiles: setCouncilProfiles,
      onNewsPosts: setNewsPosts,
      onPublicNotifications: (items) => {
        const ctx = publicNotifContextRef.current;
        if (!ctx.isCouncilMember) {
          setNotifications(items);
          if (ctx.uid) {
            pushIncomingAlert(items[0]);
          }
        }
      },
    });
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [pushIncomingAlert]);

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
      navigateToSection('initiatives');
      return passes;
    },
    [initiatives, navigateToSection]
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
      const unsub = subscribeCouncilNotifications((items) => {
        setNotifications(items);
        pushIncomingAlert(items[0]);
      });
      return () => unsub();
    }

    const unsubs: Array<() => void> = [];
    if (authUser && isApprovedAccess) {
      unsubs.push(
        subscribeMemberScopedNotifications((items) => {
          setMemberScopedNotifications(items);
          pushIncomingAlert(items[0]);
        })
      );
    } else {
      setMemberScopedNotifications([]);
    }

    if (activeParticipantInitiativeIds.length > 0) {
      unsubs.push(
        subscribeScopedInitiativeNotifications(
          activeParticipantInitiativeIds,
          (items) => {
            setScopedInitiativeNotifications(items);
            pushIncomingAlert(items[0]);
          }
        )
      );
    } else {
      setScopedInitiativeNotifications([]);
    }

    return unsubs.length > 0 ? () => unsubs.forEach((u) => u()) : undefined;
  }, [authUser, isApprovedAccess, userRole, activeParticipantInitiativeIds, pushIncomingAlert]);

  useEffect(() => {
    if (!authUser || !isApprovedAccess || !canManageInitiatives(userRole)) {
      return;
    }
    const unsub = subscribeAllInitiativeApplications(setAllInitiativeApplications);
    return () => unsub();
  }, [authUser, isApprovedAccess, userRole]);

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
    if (!authUser || !isApprovedAccess || !hasMinRole(userRole, 'council_member')) {
      setMemberDirectory([]);
      return;
    }
    const unsub = subscribeMemberDirectory(setMemberDirectory);
    return () => unsub();
  }, [authUser, isApprovedAccess, userRole]);

  useEffect(() => {
    if (!authUser || !isApprovedAccess || !hasMinRole(userRole, 'executive')) {
      setAuditLogs([]);
      setBudgetEntries([]);
      return;
    }
    const unsubLogs = subscribeAuditLogs(setAuditLogs);
    const unsubBudget = subscribeBudgetEntries(setBudgetEntries);
    return () => {
      unsubLogs();
      unsubBudget();
    };
  }, [authUser, isApprovedAccess, userRole]);

  useEffect(() => {
    if (!authUser) return;
    const hasFull =
      isApprovedAccess && hasPermission(userRole, grantedPermissions, 'confidential_support');
    const hasMale =
      isApprovedAccess && hasPermission(userRole, grantedPermissions, 'confidential_support_male');
    const hasFemale =
      isApprovedAccess && hasPermission(userRole, grantedPermissions, 'confidential_support_female');
    const supportScope: 'all' | 'male_affairs' | 'female_affairs' | 'none' =
      hasFull || (hasMale && hasFemale)
        ? 'all'
        : hasMale
          ? 'male_affairs'
          : hasFemale
            ? 'female_affairs'
            : 'none';

    const unsub = subscribeUserSupportTickets({
      uid: authUser.uid,
      canManageSupport: supportScope !== 'none' && hasAnySupportUnitAccess(userRole, grantedPermissions),
      supportScope,
      onSupportTickets: setSupportTickets,
    });
    return () => unsub();
  }, [authUser, isApprovedAccess, userRole, grantedPermissions]);

  useEffect(() => {
    if (!authUser || !isApprovedAccess || !hasMinRole(userRole, 'council_member')) {
      return;
    }
    const unsub = subscribeCouncilTasks(setTasks);
    return () => unsub();
  }, [authUser, isApprovedAccess, userRole]);

  useEffect(() => {
    if (!authUser || !isApprovedAccess || !hasPermission(userRole, grantedPermissions, 'official_docs')) {
      return;
    }
    const unsub = subscribeOfficialArchive(setArchiveDocs);
    return () => unsub();
  }, [authUser, isApprovedAccess, userRole, grantedPermissions]);

  useEffect(() => {
    const canManageMembersOrCards =
      hasMinRole(userRole, 'executive') ||
      canApproveMembership(userRole, grantedPermissions) ||
      canAssignMemberCommittee(userRole, grantedPermissions) ||
      canPrintOfficialCards(userRole, grantedPermissions);
    if (!authUser || !isApprovedAccess) {
      return;
    }
    if (canManageMembersOrCards) {
      const unsubs = subscribeExecutiveAdminData({
        onAllUsers: setAllUsers,
        onAllRoles: setAllRoles,
      });
      return () => {
        unsubs.forEach((u) => u());
      };
    }
    if (hasMinRole(userRole, 'committee_head') || grantedPermissions.length > 0) {
      const unsub = subscribeAllRoles(setAllRoles);
      return () => unsub();
    }
    return undefined;
  }, [authUser, isApprovedAccess, userRole, grantedPermissions]);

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
    if (!authUser || !isApprovedAccess) {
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
  }, [authUser, isApprovedAccess, userRole, grantedPermissions]);

  useEffect(() => {
    if (!authUser) {
      setEmailNotifications([]);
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
  }, [authUser, isApprovedAccess, userRole, grantedPermissions]);

  const refreshEventRsvpState = useCallback(async () => {
    if (!authUser || events.length === 0) {
      setUserEventRsvpIds([]);
      setPersistedRsvps([]);
      return;
    }
    const eventIds = events.map((e) => e.id);
    const ids = await fetchUserEventRsvpIds(authUser.uid, eventIds);
    setUserEventRsvpIds(ids);

    if (isApprovedAccess && hasMinRole(userRole, 'committee_head')) {
      const allRsvps = await fetchAllEventRsvpsForMetrics(eventIds);
      setPersistedRsvps(allRsvps);
    }
  }, [authUser, isApprovedAccess, events, userRole]);

  useEffect(() => {
    void refreshEventRsvpState();
  }, [refreshEventRsvpState]);

  const openAuthModal = useCallback(() => {
    setAuthNotice(null);
    setAuthInitialTab(undefined);
    setAuthModalOpen(true);
  }, []);

  useEffect(() => {
    if (authInitialTab === 'emergency') {
      setAuthModalOpen(true);
    }
  }, [authInitialTab]);

  const handleGoogleSignIn = async () => {
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = formatFirestoreUiError(error, 'تعذر إتمام تسجيل الدخول.');
      setAuthNotice(`ملاحظة تسجيل الدخول: ${msg}`);
      throw error;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    const confirmed = await confirm({
      title: 'تأكيد تسجيل الخروج',
      message: 'هل أنت متأكد من رغبتك في تسجيل الخروج من بوابة اتحاد الطلبة؟',
      confirmLabel: 'تسجيل الخروج',
      tone: 'danger',
    });
    if (!confirmed) return;
    await signOut(auth);
  };

  const visibleNotifications = useMemo(() => {
    const mergedMap = new Map<string, NotificationItem>();
    for (const item of [
      ...notifications,
      ...memberScopedNotifications,
      ...scopedInitiativeNotifications,
    ]) {
      mergedMap.set(item.id, item);
    }
    return filterVisibleNotifications({
      notifications: Array.from(mergedMap.values()).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      ),
      isApprovedMember: isApprovedAccess,
      isCouncilMember: hasMinRole(userRole, 'council_member'),
      activeParticipantInitiativeIds,
    });
  }, [
    notifications,
    memberScopedNotifications,
    scopedInitiativeNotifications,
    isApprovedAccess,
    userRole,
    activeParticipantInitiativeIds,
  ]);

  const hasInitiativeNotifications = activeParticipantInitiativeIds.length > 0;
  const readIds = userProfile?.readNotificationIds ?? [];
  const unreadCount = visibleNotifications.filter((n) => !readIds.includes(n.id)).length;

  const handleMarkAllRead = async () => {
    if (!authUser || !userProfile) return;
    if (unreadCount === 0) return;
    await markNotificationsRead(
      authUser.uid,
      visibleNotifications.map((n) => n.id)
    );
  };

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
    [userRole, grantedPermissions, canManageCommittees, safetyValveEvaluation.allowed, isElectorListed]
  );
  const resolvedDashboardSubTab = useMemo<DashboardSubTab>(() => {
    const allVisibleTabs = visibleDashboardGroups.flatMap((g) => g.items);
    return allVisibleTabs.includes(dashboardSubTab)
      ? dashboardSubTab
      : allVisibleTabs[0] ?? 'analytics';
  }, [visibleDashboardGroups, dashboardSubTab]);

  const activePresidentName = useMemo(
    () =>
      resolveActivePresidentName({
        allRoles,
        allUsers,
        fallbackName:
          userRole === 'super_admin'
            ? userProfile?.fullName ?? authUser?.displayName ?? undefined
            : undefined,
      }),
    [allRoles, allUsers, userRole, userProfile?.fullName, authUser?.displayName]
  );

  const workspaceTabs: {
    id: NavSection;
    label: string;
    Icon: typeof CheckSquare;
    badge?: number;
  }[] = [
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
    ...(visibleSections.includes('dashboard')
      ? [
          {
            id: 'dashboard' as const,
            label: 'لوحة الإدارة واللجان',
            Icon: LayoutDashboard,
            badge: pendingMembershipsCount > 0 ? pendingMembershipsCount : undefined,
          },
        ]
      : []),
  ];

  const brandIdentity = unionSettings.brandIdentity;
  const resolvedHomeChrome = resolveHomeCustomization(unionSettings);
  const resolvedHomeFooter = resolvedHomeChrome.footerSummary;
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
        onOpenNotifications={() => setNotificationsOpen(true)}
        onSignIn={openAuthModal}
        onSignOut={handleSignOut}
        authLoading={authLoading}
        brandName={brandIdentity?.unionName}
        institutionSubtitle={brandIdentity?.institutionLabel}
        brandCode={brandIdentity?.unionCode}
        chromeStyle={resolvedHomeChrome.chromeStyle}
      />

      {/* Two-Tier Admin Dashboard Ribbon — flush beneath TopBar */}
      {activeSection === 'dashboard' && visibleSections.includes('dashboard') && (
        <AdminDashboardRibbon
          visibleGroups={visibleDashboardGroups}
          activeSubTab={resolvedDashboardSubTab}
          onSelectSubTab={setDashboardSubTab}
          pendingMembershipsCount={pendingMembershipsCount}
        />
      )}

      {/* Academic-ID Session Bar for Initiative Applicants / Guests */}
      {!authUser && academicSessionStudentId && (
        <div className="bg-white border-b border-[#E2E8F0]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 text-[#0F172A]">
              <IdCard className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />
              <span>
                دخول بالرقم الأكاديمي:{' '}
                <strong className="font-mono-tabular">{academicSessionStudentId}</strong>
                {academicSessionPasses.length > 0
                  ? ` · ${academicSessionPasses.length} مبادرة مسجلة`
                  : ' · لا توجد طلبات مسجلة لهذا الرقم حالياً'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {hasInitiativeNotifications && (
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(true)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 text-[#0369A1] font-semibold hover:underline"
                >
                  <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>إشعارات المبادرة ({visibleNotifications.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => navigateToSection('initiatives')}
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#047857] text-white font-medium hover:bg-[#065F46] transition-colors"
              >
                نافذة المبادرات وبطاقاتي
              </button>
              <button
                type="button"
                onClick={handleAcademicIdSignOut}
                className="min-h-[40px] px-2 text-[#475569] hover:text-[#B91C1C] font-medium"
              >
                خروج الرقم الأكاديمي
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Signed-in Pending / Unsubmitted / Scoped Initiative Participant Notice */}
      {authUser && !isApprovedAccess && (
        <div className="bg-white border-b border-[#E2E8F0]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 text-[#0F172A]">
              <Clock3 className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
              <span>
                {hasInitiativeNotifications
                  ? 'حساب مشارك في مبادرة نشطة — يقتصر دخولك على نافذة المبادرة وإشعاراتها فقط حتى انتهائها.'
                  : userProfile?.membershipStatus === 'suspended'
                    ? 'حالة العضوية موقوفة — يرجى مراجعة الأمانة العامة أو إرسال استفسار في الشكاوى.'
                    : userProfile?.membershipStatus === 'pending'
                      ? 'طلب عضويتك قيد المراجعة — لا تُصدر البطاقة الرقمية ولا تُفتح بقية النوافذ إلا بعد القبول من الإدارة.'
                      : 'يمكنك التقديم في المبادرات والدورات المفتوحة أو استكمال استمارة عضوية الاتحاد للمراجعة.'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {hasInitiativeNotifications && (
                <button
                  type="button"
                  onClick={() => navigateToSection('initiatives')}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#047857] text-white font-medium hover:bg-[#065F46] transition-colors whitespace-nowrap"
                >
                  نافذة المبادرة وبطاقتي
                </button>
              )}
              <button
                type="button"
                onClick={() => navigateToSection('membership')}
                className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#0F172A] text-white font-medium hover:bg-[#1E293B] transition-colors whitespace-nowrap"
              >
                {userProfile ? 'متابعة حالة الطلب' : 'تقديم استمارة العضوية'}
              </button>
              <button
                type="button"
                onClick={() => navigateToSection('support')}
                className="min-h-[40px] px-2 text-[#0369A1] font-medium hover:underline whitespace-nowrap"
              >
                الشكاوى والدعم
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Architectural Sub-Header Workspace Rail for Approved Members */}
      {authUser && isApprovedAccess && (
        <div className="hidden lg:block bg-white border-b border-[#E2E8F0]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-12 flex items-center justify-between gap-6">
            <div className="flex items-center gap-6 overflow-x-auto">
              {workspaceTabs.length > 0 ? (
                workspaceTabs.map(({ id, label, Icon, badge }) => {
                  const isActive = activeSection === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => navigateToSection(id)}
                      className={`relative h-12 inline-flex items-center gap-2 text-xs whitespace-nowrap transition-colors ${
                        isActive
                          ? 'text-[#0F172A] font-bold'
                          : 'text-[#475569] font-medium hover:text-[#0F172A]'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 ${isActive ? 'text-[#0284C7]' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{label}</span>
                      {badge && (
                        <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-[#0284C7] text-white text-[10px]">
                          {badge}
                        </span>
                      )}
                      {isActive && (
                        <span
                          className="absolute bottom-0 right-0 left-0 h-[2px] bg-[#0F172A]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })
              ) : (
                <span className="text-xs text-[#475569] whitespace-nowrap">
                  عضو معتمد · كلية تقنية المعلومات
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs text-[#475569] shrink-0">
              <span className="whitespace-nowrap">
                الصلاحية: <strong className="text-[#0F172A]">{getRoleLabel(userRole)}</strong>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Live Incoming Notification Toast */}
      {(authUser && isApprovedAccess || hasInitiativeNotifications) && liveToast && (
        <div role="status" className="max-w-[1280px] mx-auto w-full px-4 sm:px-8 pt-4">
          <div className="bg-[#0F172A] text-white rounded-lg px-4 py-3 flex items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <Bell className="w-4 h-4 text-[#10B981] shrink-0" aria-hidden="true" />
              <span className="font-semibold truncate">
                تنبيه فوري جديد: {liveToast.title}
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen(true);
                  setLiveToast(null);
                }}
                className="text-[#7DD3FC] hover:underline"
              >
                عرض التفاصيل
              </button>
              <button
                type="button"
                onClick={() => setLiveToast(null)}
                aria-label="إغلاق التنبيه"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {authNotice && (
        <div className="max-w-[1280px] mx-auto w-full px-4 sm:px-8 pt-4">
          <div className="bg-white border border-[#E2E8F0] rounded-lg px-4 py-3 flex items-center justify-between gap-4 text-xs text-[#475569]">
            <span>{authNotice}</span>
            <button type="button" onClick={() => setAuthNotice(null)} aria-label="إغلاق">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Canvas */}
      <main className="flex-1 max-w-[1280px] mx-auto w-full px-3.5 sm:px-8 py-5 sm:py-10">
        <Suspense
          fallback={
            <div
              role="status"
              className="bg-white border border-[#E2E8F0] rounded-xl p-10 text-center space-y-2 text-xs text-[#475569]"
            >
              <div className="inline-block w-6 h-6 rounded-full border-2 border-[#0284C7] border-t-transparent animate-spin" />
              <div className="font-semibold text-[#0F172A]">جارٍ تحميل القسم...</div>
            </div>
          }
        >
        <div key={activeSection} className="itsu-section-enter">
          {activeSection === 'overview' && (
            <OverviewSection
              isSignedIn={Boolean(authUser)}
              isApprovedMember={isApprovedAccess}
              committees={committees.filter((c) => c.isActive !== false)}
              councilProfiles={councilProfiles}
              activeTermLabel={unionSettings.activeTermLabel}
              mediaPhotos={mediaPhotos}
              newsPosts={newsPosts}
              events={events}
              brandIdentity={brandIdentity}
              unionSettings={unionSettings}
              report={report}
              onNavigate={navigateToSection}
              onRequireAuth={openAuthModal}
            />
          )}

          {activeSection === 'news' && visibleSections.includes('news') && (
            <NewsSection
              posts={newsPosts}
              committees={committees.filter((c) => c.isActive !== false)}
              userUid={authUser?.uid ?? null}
              userName={userProfile?.fullName ?? authUser?.displayName ?? null}
              userRole={userRole}
              userCommitteeId={userCommitteeId}
              onRequireAuth={openAuthModal}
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
              onNavigate={navigateToSection}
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
              onResendVerificationEmail={resendUserVerificationEmail}
              onRefreshVerification={async () => {
                const verified = await refreshCurrentAuthUser();
                if (verified) setEmailVerifiedOverride(true);
                return verified;
              }}
              committees={committees.filter((c) => c.isActive !== false)}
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
              onRequireAuth={openAuthModal}
            />
          )}

          {activeSection === 'initiatives' && visibleSections.includes('initiatives') && (
            <InitiativesSection
              initiatives={initiatives}
              userApplications={userInitiativeApplications}
              allApplications={allInitiativeApplications}
              notifications={visibleNotifications}
              committees={committees.filter((c) => c.isActive !== false)}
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
              onAcademicIdSignIn={handleAcademicIdSignIn}
              onAcademicIdSignOut={handleAcademicIdSignOut}
              onRefreshAcademicPasses={refreshAcademicSessionPasses}
              onRequireAuth={openAuthModal}
            />
          )}

          {activeSection === 'events' && visibleSections.includes('events') && (
            <EventsSection
              events={events}
              committees={committees.filter((c) => c.isActive !== false)}
              userUid={authUser?.uid ?? null}
              userName={userProfile?.fullName ?? authUser?.displayName ?? null}
              userRole={userRole}
              userCommitteeId={userCommitteeId}
              activeTermLabel={unionSettings.activeTermLabel}
              rsvpEventIds={userEventRsvpIds}
              onRequireAuth={openAuthModal}
              onRsvpChanged={() => {
                void refreshEventRsvpState();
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
              committees={committees.filter((c) => c.isActive !== false)}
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
              onRequireAuth={openAuthModal}
              onNavigate={navigateToSection}
            />
          )}

          {activeSection === 'media_admin' && visibleSections.includes('media_admin') && (
            <MediaGalleryAdminSection
              mediaPhotos={mediaPhotos}
              committees={committees.filter((c) => c.isActive !== false)}
              unionSettings={unionSettings}
              userUid={authUser?.uid ?? null}
              userName={userProfile?.fullName ?? authUser?.displayName ?? null}
              userRole={userRole}
              grantedPermissions={grantedPermissions}
              onRequireAuth={openAuthModal}
            />
          )}

          {activeSection === 'media_studio' && visibleSections.includes('media_studio') && (
            <MediaStudioSection
              userRole={userRole}
              grantedPermissions={grantedPermissions}
              unionSettings={unionSettings}
              presidentName={activePresidentName}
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
                onRequireAuth={openAuthModal}
              />
            )}

          {activeSection === 'dashboard' && visibleSections.includes('dashboard') && (
            <SmartDashboardSection
              report={report}
              userUid={authUser?.uid ?? null}
              userName={userProfile?.fullName ?? authUser?.displayName ?? null}
              userRole={userRole}
              grantedPermissions={grantedPermissions}
              committees={committees}
              departments={departments}
              taskForces={taskForces}
              councilProfiles={councilProfiles}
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
              presidentName={activePresidentName}
              activeSubTab={resolvedDashboardSubTab}
              onSelectSubTab={setDashboardSubTab}
              onRequireAuth={openAuthModal}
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
            onClose={() => {
              setAuthModalOpen(false);
              setAuthInitialTab(undefined);
            }}
            onGoogleSignIn={handleGoogleSignIn}
            onNavigateToMembership={() => navigateToSection('membership')}
            onAcademicIdSignIn={handleAcademicIdSignIn}
            initiatives={initiatives}
            userUid={authUser?.uid ?? null}
            userName={userProfile?.fullName ?? authUser?.displayName ?? null}
            authLoading={authLoading}
          />
        )}

        {notificationsOpen && (
          <NotificationsDrawer
            isOpen={notificationsOpen}
            onClose={() => setNotificationsOpen(false)}
            notifications={visibleNotifications}
            readIds={readIds}
            canMarkRead={Boolean(authUser && userProfile)}
            onMarkAllRead={handleMarkAllRead}
          />
        )}
      </Suspense>

      {/* Institutional Footer aligned with 60/30/10 Visual Identity */}
      <footer
        className={`mt-14 border-t ${
          usePrimaryFooter
            ? 'itsu-primary-bg border-white/15'
            : 'itsu-surface-card itsu-border-theme itsu-neutral-text'
        }`}
      >
        <div
          className={`h-[3px] w-full ${usePrimaryFooter ? 'itsu-accent-bar opacity-85' : 'itsu-identity-ribbon'}`}
          aria-hidden="true"
        />
        <div
          className={`max-w-[1280px] mx-auto px-4 sm:px-8 py-7 flex flex-col gap-3 text-xs ${
            usePrimaryFooter ? 'itsu-primary-muted' : 'itsu-neutral-text'
          }`}
        >
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-right">
            <div className={usePrimaryFooter ? 'font-medium text-inherit' : 'itsu-primary-text font-medium'}>
              {resolvedHomeFooter}
            </div>
            <div className="font-mono-tabular flex flex-wrap items-center justify-center gap-2">
              <span dir="ltr" className="inline-block">
                {brandIdentity?.officialEmail || 'itsu@it.edu.ly'}
              </span>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="inline-block">
                {brandIdentity?.officialDomain &&
                !['it.sebhau.edu.ly/itsu', 'union.institution.edu'].includes(
                  brandIdentity.officialDomain.trim()
                )
                  ? brandIdentity.officialDomain
                  : OFFICIAL_PORTAL_DISPLAY}
              </span>
            </div>
          </div>
          <div
            className={`pt-3 border-t text-center text-[11px] font-medium ${
              usePrimaryFooter ? 'border-white/15 opacity-80' : 'itsu-border-theme itsu-neutral-text'
            }`}
          >
            جميع الحقوق محفوظة © {new Date().getFullYear()} · محمد ابوشريده
          </div>
        </div>
      </footer>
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
