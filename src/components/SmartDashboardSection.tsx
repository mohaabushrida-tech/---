import {
  BarChart3,
  BellPlus,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  Paintbrush,
  Shield,
  Wallet,
  X,
} from 'lucide-react';
import { Suspense, useEffect, useMemo, useState } from 'react';
import type { AccurateDashboardCounts } from '../services/itsuService';
import type {
  AcademicEvent,
  AuditLogEntry,
  BudgetEntry,
  Committee,
  CouncilTask,
  EmailNotificationRecord,
  Initiative,
  LostCardRequest,
  MediaPhoto,
  MemberDirectoryEntry,
  NewsPost,
  NotificationTargetAudience,
  PermissionKey,
  ProfileChangeRequest,
  RoleAssignment,
  SafetyValveGovernance,
  TaskForce,
  UnionSettings,
  UserProfile,
  UserRole,
} from '../types/itsu';
import { lazyWithRetry } from '../utils/lazyWithRetry';
import type { MonthlyPerformanceReport } from '../utils/metrics';
import {
  canParticipateInSafetyValveVote,
  DASHBOARD_TAB_META,
  type DashboardSubTab,
  getRoleLabel,
  isDashboardSubTabVisible,
} from '../utils/rbac';

const AuditLogsPanel = lazyWithRetry(() =>
  import('./ExecutiveGovernanceTabs').then((m) => ({ default: m.AuditLogsPanel }))
);
const BudgetLedgerPanel = lazyWithRetry(() =>
  import('./ExecutiveGovernanceTabs').then((m) => ({ default: m.BudgetLedgerPanel }))
);
const HomeCustomizerPanel = lazyWithRetry(() =>
  import('./HomeCustomizerPanel').then((m) => ({ default: m.HomeCustomizerPanel }))
);
const MembershipApprovalsTab = lazyWithRetry(() =>
  import('./MembershipApprovalsTab').then((m) => ({ default: m.MembershipApprovalsTab }))
);
const OfficialCardsPrintTab = lazyWithRetry(() =>
  import('./OfficialCardsPrintTab').then((m) => ({ default: m.OfficialCardsPrintTab }))
);
const UnionPlanSection = lazyWithRetry(() =>
  import('./UnionPlanSection').then((m) => ({ default: m.UnionPlanSection }))
);
const DashboardAnalyticsTab = lazyWithRetry(() =>
  import('./dashboard/DashboardAnalyticsTab').then((m) => ({ default: m.DashboardAnalyticsTab }))
);
const DashboardBroadcastTab = lazyWithRetry(() =>
  import('./dashboard/DashboardBroadcastTab').then((m) => ({ default: m.DashboardBroadcastTab }))
);
const DashboardRbacSafetyTab = lazyWithRetry(() =>
  import('./dashboard/DashboardRbacSafetyTab').then((m) => ({ default: m.DashboardRbacSafetyTab }))
);

function DashboardTabFallback() {
  return (
    <div
      role="status"
      className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-10 text-center space-y-2 text-xs text-[#475569] dark:text-[#94A3B8]"
    >
      <div className="inline-block w-6 h-6 rounded-full border-2 border-[#0284C7] dark:border-[#38BDF8] border-t-transparent animate-spin" />
      <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">جارٍ تحميل تبويب لوحة التحكم...</div>
    </div>
  );
}

interface SmartDashboardSectionProps {
  report: MonthlyPerformanceReport;
  userUid: string | null;
  userName: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  grantedPermissions: PermissionKey[];
  tasks?: CouncilTask[];
  events?: AcademicEvent[];
  committees: Committee[];
  departments: string[];
  taskForces: TaskForce[];
  memberDirectory?: MemberDirectoryEntry[];
  auditLogs?: AuditLogEntry[];
  budgetEntries?: BudgetEntry[];
  openSupportCount?: number;
  initiatives: Initiative[];
  unionSettings: UnionSettings;
  safetyValveGovernance: SafetyValveGovernance | null;
  allUsers: UserProfile[];
  allRoles: RoleAssignment[];
  profileChangeRequests: ProfileChangeRequest[];
  lostCardRequests: LostCardRequest[];
  emailNotifications?: EmailNotificationRecord[];
  mediaPhotos?: MediaPhoto[];
  newsPosts?: NewsPost[];
  serverCounts?: AccurateDashboardCounts | null;
  presidentName?: string;
  activeSubTab?: DashboardSubTab;
  broadcastPrefillCommitteeId?: string | null;
  onClearBroadcastPrefill?: () => void;
  hasMoreUsers?: boolean;
  onLoadMoreUsers?: () => void;
  onRequireAuth: () => void;
}

export function SmartDashboardSection({
  report,
  userUid,
  userName,
  userRole,
  userCommitteeId,
  grantedPermissions,
  tasks = [],
  events = [],
  committees,
  departments,
  taskForces,
  memberDirectory = [],
  auditLogs = [],
  budgetEntries = [],
  openSupportCount = 0,
  initiatives,
  unionSettings,
  safetyValveGovernance,
  allUsers,
  allRoles,
  profileChangeRequests,
  lostCardRequests,
  emailNotifications = [],
  mediaPhotos = [],
  newsPosts = [],
  serverCounts = null,
  presidentName,
  activeSubTab,
  broadcastPrefillCommitteeId = null,
  onClearBroadcastPrefill,
  hasMoreUsers = false,
  onLoadMoreUsers,
  onRequireAuth,
}: SmartDashboardSectionProps) {
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [broadcastPrefill, setBroadcastPrefill] = useState<{
    audience: NotificationTargetAudience;
    committeeId?: string;
    eventId?: string;
  } | null>(null);

  useEffect(() => {
    if (broadcastPrefillCommitteeId) {
      setBroadcastPrefill({
        audience: 'committee_members',
        committeeId: broadcastPrefillCommitteeId,
      });
      onClearBroadcastPrefill?.();
    }
  }, [broadcastPrefillCommitteeId, onClearBroadcastPrefill]);

  const safetyValveEval = useMemo(
    () =>
      canParticipateInSafetyValveVote({
        actorUid: userUid,
        roles: allRoles,
        users: allUsers,
        governance: safetyValveGovernance,
      }),
    [userUid, allRoles, allUsers, safetyValveGovernance]
  );

  const isElectorListed = Boolean(
    userUid && safetyValveEval.electors.some((e) => e.uid === userUid)
  );

  const allSubTabs: {
    id: DashboardSubTab;
    label: string;
    description: string;
    icon: typeof BarChart3;
    visible: boolean;
  }[] = [
    {
      id: 'analytics',
      label: DASHBOARD_TAB_META.analytics.label,
      description: DASHBOARD_TAB_META.analytics.description,
      icon: BarChart3,
      visible: isDashboardSubTabVisible({
        tab: 'analytics',
        role: userRole,
        grantedPermissions,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
    {
      id: 'budget',
      label: DASHBOARD_TAB_META.budget.label,
      description: DASHBOARD_TAB_META.budget.description,
      icon: Wallet,
      visible: isDashboardSubTabVisible({
        tab: 'budget',
        role: userRole,
        grantedPermissions,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
    {
      id: 'audit',
      label: DASHBOARD_TAB_META.audit.label,
      description: DASHBOARD_TAB_META.audit.description,
      icon: ClipboardList,
      visible: isDashboardSubTabVisible({
        tab: 'audit',
        role: userRole,
        grantedPermissions,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
    {
      id: 'memberships',
      label: DASHBOARD_TAB_META.memberships.label,
      description: DASHBOARD_TAB_META.memberships.description,
      icon: CheckCircle2,
      visible: isDashboardSubTabVisible({
        tab: 'memberships',
        role: userRole,
        grantedPermissions,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
    {
      id: 'broadcast',
      label: DASHBOARD_TAB_META.broadcast.label,
      description: DASHBOARD_TAB_META.broadcast.description,
      icon: BellPlus,
      visible: isDashboardSubTabVisible({
        tab: 'broadcast',
        role: userRole,
        grantedPermissions,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
    {
      id: 'cards_print',
      label: DASHBOARD_TAB_META.cards_print.label,
      description: DASHBOARD_TAB_META.cards_print.description,
      icon: CreditCard,
      visible: isDashboardSubTabVisible({
        tab: 'cards_print',
        role: userRole,
        grantedPermissions,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
    {
      id: 'appearance',
      label: DASHBOARD_TAB_META.appearance.label,
      description: DASHBOARD_TAB_META.appearance.description,
      icon: Paintbrush,
      visible: isDashboardSubTabVisible({
        tab: 'appearance',
        role: userRole,
        grantedPermissions,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
    {
      id: 'rbac',
      label: DASHBOARD_TAB_META.rbac.label,
      description: DASHBOARD_TAB_META.rbac.description,
      icon: Shield,
      visible: isDashboardSubTabVisible({
        tab: 'rbac',
        role: userRole,
        grantedPermissions,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
    {
      id: 'union_plan',
      label: DASHBOARD_TAB_META.union_plan.label,
      description: DASHBOARD_TAB_META.union_plan.description,
      icon: FileSpreadsheet,
      visible: isDashboardSubTabVisible({
        tab: 'union_plan',
        role: userRole,
        grantedPermissions,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
  ];

  const subTabs = allSubTabs.filter((t) => t.visible);
  const subTab = activeSubTab ?? subTabs[0]?.id ?? 'analytics';
  const resolvedSubTab: DashboardSubTab = subTabs.some((t) => t.id === subTab)
    ? subTab
    : subTabs[0]?.id ?? 'analytics';
  const activeTabItem =
    subTabs.find((t) => t.id === resolvedSubTab) ?? subTabs[0];

  return (
    <div className="space-y-6">
      {activeTabItem && (
        <header className="itsu-surface-card border rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <span className="w-11 h-11 rounded-xl bg-[#E8F4FE] dark:bg-[#0C2A44] text-[#0369A1] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
              <activeTabItem.icon className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="space-y-1 min-w-0">
              <div className="text-[11px] font-bold text-[#0369A1] dark:text-[#38BDF8]">
                {DASHBOARD_TAB_META[resolvedSubTab].group === 'reports'
                  ? 'المتابعة والتقارير'
                  : DASHBOARD_TAB_META[resolvedSubTab].group === 'operations'
                    ? 'الأعضاء والمظهر والتنبيهات'
                    : 'الإدارة العليا'}
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                {activeTabItem.label}
              </h1>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]">
                {activeTabItem.description}
              </p>
            </div>
          </div>
          <div className="text-xs text-[#0F172A] dark:text-[#F1F5F9] shrink-0 itsu-panel-tinted border rounded-lg px-3.5 py-2 self-start sm:self-center">
            الصلاحية: <strong className="text-[#0369A1] dark:text-[#38BDF8]">{getRoleLabel(userRole)}</strong>
          </div>
        </header>
      )}

      {statusFeedback && (
        <div
          role="status"
          className="p-3.5 rounded-lg bg-[#ECFDF5] dark:bg-[#0B2922] border border-[#A7F3D0] dark:border-[#155E4B] text-xs font-medium text-[#047857] dark:text-[#6EE7B7] flex items-center justify-between"
        >
          <span>{statusFeedback}</span>
          <button type="button" onClick={() => setStatusFeedback(null)} aria-label="إغلاق">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <Suspense fallback={<DashboardTabFallback />}>
        {resolvedSubTab === 'analytics' && (
          <DashboardAnalyticsTab
            report={report}
            userUid={userUid}
            userRole={userRole}
            committees={committees}
            initiatives={initiatives}
            unionSettings={unionSettings}
            budgetEntries={budgetEntries}
            allUsers={allUsers}
            openSupportCount={openSupportCount}
            newsPostsCount={newsPosts.length}
            serverCounts={serverCounts}
            presidentName={presidentName}
            onFeedback={setStatusFeedback}
          />
        )}

        {resolvedSubTab === 'budget' && (
          <BudgetLedgerPanel
            budgetEntries={budgetEntries}
            committees={committees}
            events={events}
            userUid={userUid}
            userName={userName}
            userRole={userRole}
            onFeedback={(msg) => setStatusFeedback(msg)}
          />
        )}

        {resolvedSubTab === 'audit' && <AuditLogsPanel auditLogs={auditLogs} />}

        {resolvedSubTab === 'broadcast' && (
          <DashboardBroadcastTab
            userUid={userUid}
            userName={userName}
            userRole={userRole}
            userCommitteeId={userCommitteeId}
            committees={committees}
            events={events}
            initiatives={initiatives}
            preselectedTarget={broadcastPrefill}
            onFeedback={setStatusFeedback}
            onRequireAuth={onRequireAuth}
          />
        )}

        {resolvedSubTab === 'memberships' && (
          <MembershipApprovalsTab
            userUid={userUid}
            userRole={userRole}
            grantedPermissions={grantedPermissions}
            unionSettings={unionSettings}
            committees={committees}
            allUsers={allUsers}
            allRoles={allRoles}
            profileChangeRequests={profileChangeRequests}
            emailNotifications={emailNotifications}
            hasMoreUsers={hasMoreUsers}
            onLoadMoreUsers={onLoadMoreUsers}
            onFeedback={setStatusFeedback}
          />
        )}

        {resolvedSubTab === 'cards_print' && (
          <OfficialCardsPrintTab
            userUid={userUid}
            userRole={userRole}
            grantedPermissions={grantedPermissions}
            allUsers={allUsers}
            allRoles={allRoles}
            lostCardRequests={lostCardRequests}
            activeTermLabel={unionSettings.activeTermLabel}
            onFeedback={setStatusFeedback}
          />
        )}

        {resolvedSubTab === 'appearance' && (
          <HomeCustomizerPanel
            unionSettings={unionSettings}
            mediaPhotos={mediaPhotos}
            userUid={userUid}
            onFeedback={(msg) => setStatusFeedback(msg)}
          />
        )}

        {resolvedSubTab === 'rbac' && (
          <DashboardRbacSafetyTab
            userUid={userUid}
            userRole={userRole}
            allUsers={allUsers}
            allRoles={allRoles}
            committees={committees}
            safetyValveGovernance={safetyValveGovernance}
            safetyValveEval={safetyValveEval}
            onFeedback={setStatusFeedback}
          />
        )}

        {resolvedSubTab === 'union_plan' && userRole === 'super_admin' && (
          <UnionPlanSection
            unionSettings={unionSettings}
            departments={departments}
            committees={committees}
            taskForces={taskForces}
            initiatives={initiatives}
            tasks={tasks}
            budgetEntries={budgetEntries}
            safetyValveGovernance={safetyValveGovernance}
            allUsers={allUsers}
            memberDirectory={memberDirectory}
            allRoles={allRoles}
            report={report}
            presidentName={presidentName}
          />
        )}
      </Suspense>
    </div>
  );
}
