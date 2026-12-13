import {
  Activity,
  BarChart3,
  BellPlus,
  Building2,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  LayoutDashboard,
  Paintbrush,
  Shield,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  AcademicEvent,
  AuditLogEntry,
  BudgetEntry,
  Committee,
  CouncilProfile,
  CouncilTask,
  EmailNotificationRecord,
  Initiative,
  LostCardRequest,
  MediaPhoto,
  MemberDirectoryEntry,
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
import type { MonthlyPerformanceReport } from '../utils/metrics';
import {
  canParticipateInSafetyValveVote,
  DASHBOARD_TAB_META,
  type DashboardSubTab,
  getRoleLabel,
  hasPermission,
  isDashboardSubTabVisible,
} from '../utils/rbac';
import {
  AuditLogsPanel,
  BudgetLedgerPanel,
} from './ExecutiveGovernanceTabs';
import { MembershipApprovalsTab } from './MembershipApprovalsTab';
import { OfficialCardsPrintTab } from './OfficialCardsPrintTab';
import { HomeCustomizerPanel } from './HomeCustomizerPanel';
import { SectionVisualBanner } from './SectionVisualBanner';
import { UnionPlanSection } from './UnionPlanSection';
import { DashboardAnalyticsTab } from './dashboard/DashboardAnalyticsTab';
import { DashboardBroadcastTab } from './dashboard/DashboardBroadcastTab';
import { DashboardCommitteesTab } from './dashboard/DashboardCommitteesTab';
import { DashboardRbacSafetyTab } from './dashboard/DashboardRbacSafetyTab';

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
  councilProfiles: CouncilProfile[];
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
  presidentName?: string;
  activeSubTab?: DashboardSubTab;
  onSelectSubTab?: (tab: DashboardSubTab) => void;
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
  councilProfiles,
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
  presidentName,
  activeSubTab,
  onSelectSubTab,
  hasMoreUsers = false,
  onLoadMoreUsers,
  onRequireAuth,
}: SmartDashboardSectionProps) {
  const [internalSubTab, setInternalSubTab] = useState<DashboardSubTab>('analytics');
  const subTab = activeSubTab ?? internalSubTab;
  const setSubTab = onSelectSubTab ?? setInternalSubTab;
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [broadcastPrefill, setBroadcastPrefill] = useState<{
    audience: NotificationTargetAudience;
    committeeId?: string;
    eventId?: string;
  } | null>(null);

  const canManageCommittees =
    userRole === 'super_admin' ||
    userRole === 'executive' ||
    hasPermission(userRole, grantedPermissions, 'manage_committees');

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

  const pendingMembershipsCount = allUsers.filter(
    (u) => u.membershipStatus === 'pending'
  ).length;
  const isElectorListed = Boolean(
    userUid && safetyValveEval.electors.some((e) => e.uid === userUid)
  );

  const allSubTabs: {
    id: DashboardSubTab;
    label: string;
    description: string;
    group: 'reports' | 'operations' | 'leadership';
    icon: typeof BarChart3;
    visible: boolean;
    badge?: number;
  }[] = [
    {
      id: 'analytics',
      label: DASHBOARD_TAB_META.analytics.label,
      description: DASHBOARD_TAB_META.analytics.description,
      group: DASHBOARD_TAB_META.analytics.group,
      icon: BarChart3,
      visible: isDashboardSubTabVisible({
        tab: 'analytics',
        role: userRole,
        grantedPermissions,
        canManageCommittees,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
    {
      id: 'budget',
      label: DASHBOARD_TAB_META.budget.label,
      description: DASHBOARD_TAB_META.budget.description,
      group: DASHBOARD_TAB_META.budget.group,
      icon: Wallet,
      visible: isDashboardSubTabVisible({
        tab: 'budget',
        role: userRole,
        grantedPermissions,
        canManageCommittees,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
    {
      id: 'audit',
      label: DASHBOARD_TAB_META.audit.label,
      description: DASHBOARD_TAB_META.audit.description,
      group: DASHBOARD_TAB_META.audit.group,
      icon: ClipboardList,
      visible: isDashboardSubTabVisible({
        tab: 'audit',
        role: userRole,
        grantedPermissions,
        canManageCommittees,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
    {
      id: 'memberships',
      label: DASHBOARD_TAB_META.memberships.label,
      description: DASHBOARD_TAB_META.memberships.description,
      group: DASHBOARD_TAB_META.memberships.group,
      icon: CheckCircle2,
      visible: isDashboardSubTabVisible({
        tab: 'memberships',
        role: userRole,
        grantedPermissions,
        canManageCommittees,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
      badge: pendingMembershipsCount > 0 ? pendingMembershipsCount : undefined,
    },
    {
      id: 'committees',
      label: DASHBOARD_TAB_META.committees.label,
      description: DASHBOARD_TAB_META.committees.description,
      group: DASHBOARD_TAB_META.committees.group,
      icon: Building2,
      visible: isDashboardSubTabVisible({
        tab: 'committees',
        role: userRole,
        grantedPermissions,
        canManageCommittees,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
    {
      id: 'broadcast',
      label: DASHBOARD_TAB_META.broadcast.label,
      description: DASHBOARD_TAB_META.broadcast.description,
      group: DASHBOARD_TAB_META.broadcast.group,
      icon: BellPlus,
      visible: isDashboardSubTabVisible({
        tab: 'broadcast',
        role: userRole,
        grantedPermissions,
        canManageCommittees,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
    {
      id: 'cards_print',
      label: DASHBOARD_TAB_META.cards_print.label,
      description: DASHBOARD_TAB_META.cards_print.description,
      group: DASHBOARD_TAB_META.cards_print.group,
      icon: CreditCard,
      visible: isDashboardSubTabVisible({
        tab: 'cards_print',
        role: userRole,
        grantedPermissions,
        canManageCommittees,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
    {
      id: 'appearance',
      label: DASHBOARD_TAB_META.appearance.label,
      description: DASHBOARD_TAB_META.appearance.description,
      group: DASHBOARD_TAB_META.appearance.group,
      icon: Paintbrush,
      visible: isDashboardSubTabVisible({
        tab: 'appearance',
        role: userRole,
        grantedPermissions,
        canManageCommittees,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
    {
      id: 'rbac',
      label: DASHBOARD_TAB_META.rbac.label,
      description: DASHBOARD_TAB_META.rbac.description,
      group: DASHBOARD_TAB_META.rbac.group,
      icon: Shield,
      visible: isDashboardSubTabVisible({
        tab: 'rbac',
        role: userRole,
        grantedPermissions,
        canManageCommittees,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
    {
      id: 'union_plan',
      label: DASHBOARD_TAB_META.union_plan.label,
      description: DASHBOARD_TAB_META.union_plan.description,
      group: DASHBOARD_TAB_META.union_plan.group,
      icon: FileSpreadsheet,
      visible: isDashboardSubTabVisible({
        tab: 'union_plan',
        role: userRole,
        grantedPermissions,
        canManageCommittees,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
  ];

  const subTabs = allSubTabs.filter((t) => t.visible);
  const resolvedSubTab: DashboardSubTab = subTabs.some((t) => t.id === subTab)
    ? subTab
    : subTabs[0]?.id ?? 'analytics';
  const activeTabItem =
    subTabs.find((t) => t.id === resolvedSubTab) ?? subTabs[0];
  const activeMembersTotal = allUsers.filter((u) => u.membershipStatus === 'active').length;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <SectionVisualBanner
          section="dashboard"
          icon={LayoutDashboard}
          rightSlot={
            <div className="text-xs text-[#0F172A] dark:text-[#F1F5F9] shrink-0 itsu-panel-tinted border rounded-lg px-3.5 py-2">
              صلاحيتك الحالية: <strong className="text-[#0369A1] dark:text-[#38BDF8]">{getRoleLabel(userRole)}</strong>
            </div>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="itsu-surface-card border rounded-xl px-4 py-3 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">الأعضاء المعتمدون</div>
              <div className="font-mono-tabular text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                {activeMembersTotal}
              </div>
            </div>
            <span className="w-9 h-9 rounded-lg bg-[#E8F4FE] dark:bg-[#0C2A44] text-[#0369A1] dark:text-[#38BDF8] flex items-center justify-center">
              <Users className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>

          <button
            type="button"
            disabled={!subTabs.some((t) => t.id === 'memberships')}
            onClick={() => setSubTab('memberships')}
            className="text-right itsu-surface-card itsu-card-hover border rounded-xl px-4 py-3 flex items-center justify-between transition-all"
          >
            <div>
              <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">طلبات بانتظار الاعتماد</div>
              <div
                className={`font-mono-tabular text-xl font-extrabold ${
                  pendingMembershipsCount > 0 ? 'text-[#0284C7] dark:text-[#38BDF8]' : 'text-[#0F172A] dark:text-[#F1F5F9]'
                }`}
              >
                {pendingMembershipsCount}
              </div>
            </div>
            <span className="w-9 h-9 rounded-lg bg-[#DCFCE7] dark:bg-[#0A2E25] text-[#047857] dark:text-[#34D399] flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            </span>
          </button>

          <div className="itsu-surface-card border rounded-xl px-4 py-3 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">شكاوى واستفسارات مفتوحة</div>
              <div
                className={`font-mono-tabular text-xl font-extrabold ${
                  openSupportCount > 0 ? 'text-[#B45309] dark:text-[#FBBF24]' : 'text-[#0F172A] dark:text-[#F1F5F9]'
                }`}
              >
                {openSupportCount}
              </div>
            </div>
            <span className="w-9 h-9 rounded-lg bg-[#FEF3C7] dark:bg-[#3A2809] text-[#B45309] dark:text-[#FBBF24] flex items-center justify-center">
              <Activity className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-bold text-[#475569] dark:text-[#94A3B8] ml-1">
            أبرز الإجراءات السريعة:
          </span>
          {subTabs.some((t) => t.id === 'memberships') && (
            <button
              type="button"
              onClick={() => setSubTab('memberships')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg itsu-btn-surface-tint text-xs font-semibold"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
              <span>مراجعة العضويات ({pendingMembershipsCount})</span>
            </button>
          )}
          {subTabs.some((t) => t.id === 'committees') && (
            <button
              type="button"
              onClick={() => setSubTab('committees')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg itsu-btn-soft-theme text-xs font-bold"
            >
              <Building2 className="w-3.5 h-3.5 text-[#0369A1] dark:text-[#38BDF8]" aria-hidden="true" />
              <span>إدارة اللجان والتخصصات</span>
            </button>
          )}
          {subTabs.some((t) => t.id === 'broadcast') && (
            <button
              type="button"
              onClick={() => setSubTab('broadcast')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg itsu-btn-surface-tint text-xs font-semibold"
            >
              <BellPlus className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
              <span>إرسال إشعار عام</span>
            </button>
          )}
          {subTabs.some((t) => t.id === 'appearance') && (
            <button
              type="button"
              onClick={() => setSubTab('appearance')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg itsu-btn-growth-gradient text-xs font-bold"
            >
              <Paintbrush className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تخصيص الواجهة والمحتوى</span>
            </button>
          )}
        </div>
      </div>

      {activeTabItem && (
        <div className="itsu-panel-tinted border rounded-xl px-4 py-3 flex items-center gap-2.5">
          <activeTabItem.icon className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
          <div className="text-xs">
            <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{activeTabItem.label}:</strong>{' '}
            <span className="text-[#334155] dark:text-[#CBD5E1]">{activeTabItem.description}</span>
          </div>
        </div>
      )}

      {statusFeedback && (
        <div
          role="status"
          className="p-3.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#047857] flex items-center justify-between"
        >
          <span>{statusFeedback}</span>
          <button type="button" onClick={() => setStatusFeedback(null)} aria-label="إغلاق">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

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
          presidentName={presidentName}
          onFeedback={setStatusFeedback}
        />
      )}

      {resolvedSubTab === 'budget' && (
        <BudgetLedgerPanel
          budgetEntries={budgetEntries}
          committees={committees}
          userUid={userUid}
          userName={userName}
          userRole={userRole}
          onFeedback={(msg) => setStatusFeedback(msg)}
        />
      )}

      {resolvedSubTab === 'audit' && <AuditLogsPanel auditLogs={auditLogs} />}

      {resolvedSubTab === 'committees' && (
        <DashboardCommitteesTab
          userUid={userUid}
          userRole={userRole}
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
          onOpenCommitteeBroadcast={(committeeId) => {
            setBroadcastPrefill({ audience: 'committee_members', committeeId });
            setSubTab('broadcast');
          }}
          onFeedback={setStatusFeedback}
          onRequireAuth={onRequireAuth}
        />
      )}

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
    </div>
  );
}
