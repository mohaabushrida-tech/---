/**
 * مساحة فريق الاتحاد · إدارة الاتحاد وتخصيص البوابة
 * أبرز الصادرات: SmartDashboardSection
 */
import {
  BarChart3,
  BellPlus,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  Inbox,
  Shield,
  Wallet,
  X,
} from 'lucide-react';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { ContextHelpButton } from '../../core/ui/ContextHelpButton';
import type { AccurateDashboardCounts } from '../../core/services/itsuService';
import {
  fetchIncomingCommitteeRequests,
  fetchPendingCommitteeRequestsForExecutive,
} from '../../core/services/domain/studiosService';
import type {
  AcademicEvent,
  AuditLogEntry,
  BudgetEntry,
  Committee,
  CommitteeRequest,
  CouncilTask,
  EmailNotificationRecord,
  Initiative,
  LostCardRequest,
  MediaPhoto,
  MemberDirectoryEntry,
  NavSection,
  NewsPost,
  NotificationTargetAudience,
  PermissionKey,
  ProfileChangeRequest,
  RoleAssignment,
  SafetyValveGovernance,
  SupportTicket,
  TaskForce,
  UnionSettings,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import {
  resolveStudioIdForCommittee,
  STUDIO_SECTION_BY_TARGET,
} from '../../utils/management/dashboardWorkflow';
import { lazyWithRetry } from '../../utils/core/lazyWithRetry';
import type { MonthlyPerformanceReport } from '../../utils/management/metrics';
import { buildAdminInboxSummary } from '../../utils/communications/notificationEvents';
import {
  canParticipateInSafetyValveVote,
  DASHBOARD_TAB_META,
  type DashboardSubTab,
  getRoleLabel,
  hasPermission,
  isDashboardSubTabVisible,
} from '../../utils/rbac/rbac';
import { SectionLoadingSkeleton } from '../../core/ui/SectionLoadingSkeleton';

const AuditLogsPanel = lazyWithRetry(() =>
  import('./ExecutiveGovernanceTabs').then((m) => ({ default: m.AuditLogsPanel }))
);
const BudgetLedgerPanel = lazyWithRetry(() =>
  import('./ExecutiveGovernanceTabs').then((m) => ({ default: m.BudgetLedgerPanel }))
);
const MembershipApprovalsTab = lazyWithRetry(() =>
  import('./MembershipApprovalsTab').then((m) => ({ default: m.MembershipApprovalsTab }))
);
const OfficialCardsPrintTab = lazyWithRetry(() =>
  import('../templates-print/OfficialCardsPrintTab').then((m) => ({ default: m.OfficialCardsPrintTab }))
);
const UnionPlanSection = lazyWithRetry(() =>
  import('./UnionPlanSection').then((m) => ({ default: m.UnionPlanSection }))
);
const DashboardAnalyticsTab = lazyWithRetry(() =>
  import('./DashboardAnalyticsTab').then((m) => ({ default: m.DashboardAnalyticsTab }))
);
const DashboardBroadcastTab = lazyWithRetry(() =>
  import('./DashboardBroadcastTab').then((m) => ({ default: m.DashboardBroadcastTab }))
);
const DashboardInboxTab = lazyWithRetry(() =>
  import('./DashboardInboxTab').then((m) => ({ default: m.DashboardInboxTab }))
);
const DashboardRbacSafetyTab = lazyWithRetry(() =>
  import('./DashboardRbacSafetyTab').then((m) => ({ default: m.DashboardRbacSafetyTab }))
);

function DashboardTabFallback() {
  return (
    <SectionLoadingSkeleton
      variant="dashboard"
      label="جارٍ تحميل تبويب لوحة التحكم..."
    />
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
  supportTickets?: SupportTicket[];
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
  onNavigateSection?: (section: NavSection) => void;
  onSelectSubTab?: (tab: DashboardSubTab) => void;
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
  supportTickets = [],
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
  onNavigateSection,
  onSelectSubTab,
}: SmartDashboardSectionProps) {
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [pendingCrossRequests, setPendingCrossRequests] = useState<CommitteeRequest[]>([]);
  const [broadcastPrefill, setBroadcastPrefill] = useState<{
    audience: NotificationTargetAudience;
    committeeId?: string;
    eventId?: string;
  } | null>(null);

  useEffect(() => {
    if (!userUid) {
      setPendingCrossRequests([]);
      return;
    }
    let cancelled = false;
    const isExec = userRole === 'super_admin' || userRole === 'executive';
    const ownStudioId = resolveStudioIdForCommittee(userCommitteeId);
    const canReadOwnPr =
      ownStudioId !== 'pr' ||
      userRole === 'committee_head' ||
      userRole === 'committee_deputy';

    const loader = isExec
      ? fetchPendingCommitteeRequestsForExecutive()
      : ownStudioId && ownStudioId !== 'presidency' && canReadOwnPr
        ? fetchIncomingCommitteeRequests(ownStudioId).then((rows) =>
            rows.filter((r) => r.status === 'new' || r.status === 'in_progress')
          )
        : Promise.resolve([] as CommitteeRequest[]);

    loader
      .then((rows) => {
        if (!cancelled) setPendingCrossRequests(rows);
      })
      .catch(() => {
        if (!cancelled) setPendingCrossRequests([]);
      });

    return () => {
      cancelled = true;
    };
  }, [userUid, userRole, userCommitteeId, grantedPermissions]);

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

  const ownStudioTargetSection = useMemo(() => {
    if (userRole === 'super_admin' || userRole === 'executive') return undefined;
    const ownStudio = resolveStudioIdForCommittee(userCommitteeId);
    return ownStudio ? STUDIO_SECTION_BY_TARGET[ownStudio] : undefined;
  }, [userRole, userCommitteeId]);

  const inboxItems = useMemo(
    () =>
      buildAdminInboxSummary({
        userRole,
        grantedPermissions,
        allUsers,
        supportTickets,
        lostCardRequests,
        profileChangeRequests,
        tasks,
        committeeRequests: pendingCrossRequests,
        committeeRequestActionSection: ownStudioTargetSection,
      }),
    [
      userRole,
      grantedPermissions,
      allUsers,
      supportTickets,
      lostCardRequests,
      profileChangeRequests,
      tasks,
      pendingCrossRequests,
      ownStudioTargetSection,
    ]
  );

  const pendingInboxTotal = useMemo(
    () => inboxItems.reduce((sum, item) => sum + item.count, 0),
    [inboxItems]
  );
  const pendingMembershipsCount = useMemo(
    () =>
      inboxItems
        .filter((i) => i.kind === 'pending_memberships' || i.kind === 'profile_changes')
        .reduce((sum, i) => sum + i.count, 0),
    [inboxItems]
  );
  const pendingCardsCount = useMemo(
    () =>
      inboxItems
        .filter((i) => i.kind === 'lost_cards' || i.kind === 'undelivered_cards')
        .reduce((sum, i) => sum + i.count, 0),
    [inboxItems]
  );

  const allSubTabs: {
    id: DashboardSubTab;
    label: string;
    description: string;
    icon: typeof BarChart3;
    visible: boolean;
    badge?: number;
  }[] = [
    {
      id: 'inbox',
      label: DASHBOARD_TAB_META.inbox.label,
      description: DASHBOARD_TAB_META.inbox.description,
      icon: Inbox,
      badge: pendingInboxTotal,
      visible: isDashboardSubTabVisible({
        tab: 'inbox',
        role: userRole,
        grantedPermissions,
        safetyValveAllowed: safetyValveEval.allowed,
        isElectorListed,
      }),
    },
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
      badge: pendingMembershipsCount,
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
      badge: pendingCardsCount,
      visible: isDashboardSubTabVisible({
        tab: 'cards_print',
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
  const subTab = activeSubTab ?? subTabs[0]?.id ?? 'inbox';
  const resolvedSubTab: DashboardSubTab = subTabs.some((t) => t.id === subTab)
    ? subTab
    : subTabs[0]?.id ?? 'inbox';
  const activeTabItem =
    subTabs.find((t) => t.id === resolvedSubTab) ?? subTabs[0];

  return (
    <div className="space-y-5">
      {activeTabItem && (
        <header className="itsu-surface-card border rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-lg bg-[#E8F4FE] dark:bg-[#0C2A44] text-[#0369A1] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
              <activeTabItem.icon className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="space-y-0.5 min-w-0">
              <div className="text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                {DASHBOARD_TAB_META[resolvedSubTab].group === 'operations'
                  ? 'العمل اليومي'
                  : DASHBOARD_TAB_META[resolvedSubTab].group === 'reports'
                    ? 'المتابعة والتقارير'
                    : 'الإعدادات المتقدمة'}
              </div>
              <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                {activeTabItem.label}
              </h1>
              <p className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
                {activeTabItem.description}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-center">
            <ContextHelpButton
              title="لوحة القيادة والإدارة"
              summary="لوحة تنفيذية مرتّبة بالأولوية: ابدأ بالاعتمادات العاجلة، ثم راجع مقارنة أداء اللجان، ثم الإعدادات والحوكمة."
              steps={[
                'تابع عدّاد الطلبات العاجلة بالأعلى وتوجّه مباشرة للاعتماد.',
                'استعرض ترتيب اللجان ونسب إنجاز المهام من شريط المقارنة السريع.',
                'انتقل للأدوات المتقدمة (الصلاحيات، الميزانية، السجل) من الشريط الجانبي.',
              ]}
            />
            <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              الصلاحية: <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{getRoleLabel(userRole)}</strong>
            </div>
          </div>
        </header>
      )}

      {(resolvedSubTab === 'inbox' || resolvedSubTab === 'analytics') && (
        <section
          aria-label="ملخص تنفيذي سريع"
          className="grid grid-cols-1 sm:grid-cols-3 gap-3.5"
        >
          <button
            type="button"
            onClick={() => onSelectSubTab?.('inbox')}
            className={`itsu-glass-card border rounded-2xl p-4 text-right flex items-center justify-between gap-3 transition-all hover:border-[#0284C7] ${
              resolvedSubTab === 'inbox' ? 'border-[#0284C7]/60' : ''
            }`}
          >
            <div className="space-y-0.5 min-w-0">
              <div className="text-[11px] font-bold itsu-accent-text">1. الاعتمادات والمتابعات</div>
              <div className="font-display font-mono-tabular text-2xl font-extrabold itsu-primary-text">
                {pendingInboxTotal}
              </div>
              <div className="text-[11px] itsu-neutral-text truncate">
                {pendingMembershipsCount > 0
                  ? `${pendingMembershipsCount} عضوية · ${pendingCrossRequests.length} تعاون`
                  : pendingCrossRequests.length > 0
                    ? `${pendingCrossRequests.length} طلب تعاون بين اللجان`
                    : 'صندوق اليوم المباشر'}
              </div>
            </div>
            <Inbox className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onSelectSubTab?.('analytics')}
            className={`itsu-glass-card border rounded-2xl p-4 text-right flex items-center justify-between gap-3 transition-all hover:border-[#047857] ${
              resolvedSubTab === 'analytics' ? 'border-[#047857]/60' : ''
            }`}
          >
            <div className="space-y-0.5 min-w-0">
              <div className="text-[11px] font-bold text-[#047857] dark:text-[#34D399]">
                2. أداء اللجان العام
              </div>
              <div className="font-display font-mono-tabular text-2xl font-extrabold itsu-primary-text">
                {report.activityAndCompletionRate}%
              </div>
              <div className="text-[11px] itsu-neutral-text truncate">
                عبر {report.committeeRows.length} لجان · {pendingCardsCount} بطاقة للمتابعة
              </div>
            </div>
            <BarChart3 className="w-5 h-5 text-[#047857] dark:text-[#34D399] shrink-0" aria-hidden="true" />
          </button>

          {userRole === 'super_admin' ||
          userRole === 'executive' ||
          hasPermission(userRole, grantedPermissions, 'confidential_support') ||
          hasPermission(userRole, grantedPermissions, 'confidential_support_male') ||
          hasPermission(userRole, grantedPermissions, 'confidential_support_female') ? (
            <button
              type="button"
              onClick={() => onNavigateSection?.('support')}
              className="itsu-glass-card border rounded-2xl p-4 text-right flex items-center justify-between gap-3 transition-all hover:border-[#B91C1C]"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="text-[11px] font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
                  3. الشكاوى المفتوحة
                </div>
                <div className="font-display font-mono-tabular text-2xl font-extrabold itsu-primary-text">
                  {openSupportCount}
                </div>
                <div className="text-[11px] itsu-neutral-text truncate">
                  انقر لفتح صندوق الدعم السري
                </div>
              </div>
              <Shield className="w-5 h-5 text-[#B91C1C] dark:text-[#FCA5A5] shrink-0" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelectSubTab?.('memberships')}
              className="itsu-glass-card border rounded-2xl p-4 text-right flex items-center justify-between gap-3 transition-all hover:border-[#0F172A] dark:hover:border-[#38BDF8]"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="text-[11px] font-bold itsu-neutral-text">
                  3. العضويات المعلقة
                </div>
                <div className="font-display font-mono-tabular text-2xl font-extrabold itsu-primary-text">
                  {pendingMembershipsCount}
                </div>
                <div className="text-[11px] itsu-neutral-text truncate">
                  انقر لمراجعة طلبات الانضمام
                </div>
              </div>
              <CheckCircle2 className="w-5 h-5 text-[#0F172A] dark:text-[#CBD5E1] shrink-0" aria-hidden="true" />
            </button>
          )}
        </section>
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
        {resolvedSubTab === 'inbox' && (
          <DashboardInboxTab
            items={inboxItems}
            availableTabs={subTabs.map((t) => t.id)}
            onNavigateSection={(section) => onNavigateSection?.(section)}
            onSelectSubTab={(tab) => onSelectSubTab?.(tab)}
          />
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
            brandIdentity={unionSettings.brandIdentity}
            onFeedback={setStatusFeedback}
          />
        )}

        {resolvedSubTab === 'rbac' && (
          <DashboardRbacSafetyTab
            userUid={userUid}
            userRole={userRole}
            allUsers={allUsers}
            allRoles={allRoles}
            committees={committees}
            unionSettings={unionSettings}
            initiatives={initiatives}
            events={events}
            tasks={tasks}
            budgetEntries={budgetEntries}
            auditLogs={auditLogs}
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
