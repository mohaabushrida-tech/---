/**
 * سياق الحالة العامة للمصادقة والبيانات
 * أبرز الصادرات: PortalContextValue، PortalProvider، usePortalContext
 */
import type { User } from 'firebase/auth';
import { createContext, useContext } from 'react';
import type { AccurateDashboardCounts } from '../core/services/itsuService';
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
  MediaStudioPrefill,
  MediaStudioTab,
  MemberDirectoryEntry,
  NavSection,
  NewsDraftPrefill,
  NewsPost,
  NotificationItem,
  PermissionKey,
  ProfileChangeRequest,
  RoleAssignment,
  SafetyValveGovernance,
  StudioId,
  SupportTicket,
  TaskForce,
  TaskPrefill,
  UnionSettings,
  UserProfile,
  UserRole,
} from '../types/itsu';
import type { GuideSectionTab, PortalDeepLink } from '../utils/media/cardVerification';
import type { MonthlyPerformanceReport } from '../utils/management/metrics';
import type { DashboardSubTab } from '../utils/rbac/rbac';
import type { ActiveTaskCapabilitiesSummary } from '../utils/committees/taskWorkflow';

export interface PortalContextValue {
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
  serverCounts: AccurateDashboardCounts;
  safetyValveGovernance: SafetyValveGovernance | null;
  unionSettings: UnionSettings;
  unionSettingsReady: boolean;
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
  visibleMediaStudioTabs: MediaStudioTab[];
  studioActiveTabs: Partial<Record<Exclude<StudioId, 'media'>, string>>;
  mediaStudioPrefill: MediaStudioPrefill | null;
  newsDraftPrefill: NewsDraftPrefill | null;
  taskPrefill: TaskPrefill | null;
  resolvedDashboardSubTab: DashboardSubTab;
  broadcastPrefillCommitteeId: string | null;
  authModalOpen: boolean;
  authInitialTab?: 'member' | 'academic' | 'new_initiative' | 'support_tracker' | 'emergency';
  notificationsOpen: boolean;
  onNavigate: (section: NavSection, guideTab?: GuideSectionTab, verifyCardCode?: string) => void;
  onSelectPreselectedCommittee: (committeeName: string | null) => void;
  onOpenAuthModal: (
    tab?: 'member' | 'academic' | 'new_initiative' | 'support_tracker' | 'emergency'
  ) => void;
  onCloseAuthModal: () => void;
  onGoogleSignIn: () => Promise<void>;
  onAcademicIdSignIn: (studentId: string) => Promise<InitiativePass[]>;
  onAcademicIdSignOut: () => void;
  onRefreshAcademicPasses: (studentIdOverride?: string | null) => Promise<InitiativePass[]>;
  onRefreshEventRsvpState: () => Promise<void>;
  onSelectMediaStudioTab: (tab: MediaStudioTab, prefill?: MediaStudioPrefill | null) => void;
  onSelectStudioTool: (studioId: Exclude<StudioId, 'media'>, tabId: string) => void;
  onClearMediaStudioPrefill: () => void;
  onOpenNewsDraft: (draft: NewsDraftPrefill) => void;
  onClearNewsDraftPrefill: () => void;
  onOpenActivityTask: (prefill: TaskPrefill) => void;
  onClearTaskPrefill: () => void;
  onSelectDashboardSubTab: (tab: DashboardSubTab) => void;
  onOpenCommitteeBroadcast: (committeeId: string) => void;
  onClearBroadcastPrefill: () => void;
  onCloseNotifications: () => void;
  onMarkAllRead: () => Promise<void>;
  onMarkOneRead: (id: string) => Promise<void>;
  onOpenNotification: (item: NotificationItem) => void;
  hasMoreNews: boolean;
  hasMoreEvents: boolean;
  hasMoreInitiatives: boolean;
  hasMoreTasks: boolean;
  hasMoreUsers: boolean;
  hasMoreApplications: boolean;
  onLoadMoreNews: () => void;
  onLoadMoreEvents: () => void;
  onLoadMoreInitiatives: () => void;
  onLoadMoreTasks: () => void;
  onLoadMoreUsers: () => void;
  onLoadMoreApplications: () => void;
  taskCapabilities: ActiveTaskCapabilitiesSummary;
  focusedTaskId: string | null;
  onClearFocusedTask: () => void;
  onOpenTask: (taskId: string) => void;
  onClearDeepLinkFocus: () => void;
  pendingTasksCount?: number;
  actionRequiredSummary?: {
    unacceptedCount: number;
    awaitingReviewCount: number;
    urgentOrOverdueCount: number;
    nextTaskId?: string | null;
    nextTaskTitle?: string | null;
    totalCount: number;
  };
  onOpenQuickJump?: () => void;
}

const PortalContext = createContext<PortalContextValue | null>(null);

export const PortalProvider = PortalContext.Provider;

export function usePortalContext(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error('usePortalContext must be used within PortalProvider');
  }
  return ctx;
}
