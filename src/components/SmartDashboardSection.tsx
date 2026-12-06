import {
  Activity,
  Award,
  BarChart3,
  BellPlus,
  Building2,
  CalendarRange,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Edit3,
  FileSpreadsheet,
  KeyRound,
  Lock,
  Plus,
  Search,
  Shield,
  SlidersHorizontal,
  Trash2,
  UserCog,
  Users,
  Vote,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  assignUserRoleAndPermissions,
  castSafetyValveVote,
  createCommittee,
  createNotificationBroadcast,
  createTaskForce,
  deleteCommittee,
  deleteCouncilProfile,
  deleteTaskForce,
  deleteUserAccount,
  purgeLegacyDemoSeedData,
  saveSafetyValveGuardians,
  setEmergencyRecoveryKey,
  updateCommittee,
  updateTaskForceStatus,
  updateUnionDepartments,
  updateUnionPublicMetricsConfig,
  updateUnionTermSettings,
  upsertCouncilProfile,
} from '../services/itsuService';
import type {
  AuditLogEntry,
  BudgetEntry,
  Committee,
  CouncilProfile,
  EmailNotificationRecord,
  Initiative,
  LostCardRequest,
  MemberDirectoryEntry,
  NotificationCategory,
  PermissionKey,
  ProfileChangeRequest,
  PublicMetricsMode,
  RoleAssignment,
  SafetyValveGovernance,
  TaskForce,
  UnionSettings,
  UserProfile,
  UserRole,
} from '../types/itsu';
import { formatFirestoreUiError } from '../utils/errorMessages';
import {
  buildCommitteeChartData,
  type CommitteeChartPoint,
  type MonthlyPerformanceReport,
} from '../utils/metrics';
import {
  canApproveMembership,
  canAssignMemberCommittee,
  canAssignRoles,
  canBroadcastNotification,
  canChangeUserRole,
  canDeleteUserAccount,
  canEditPresidentAccount,
  canParticipateInSafetyValveVote,
  canPrintOfficialCards,
  canToggleMembershipRegistration,
  DASHBOARD_TAB_META,
  type DashboardSubTab,
  getRoleLabel,
  hasMinRole,
  hasPermission,
  isDashboardSubTabVisible,
  PERMISSION_DEFINITIONS,
  resolveAvailableTerms,
  ROLE_PERMISSIONS_MATRIX,
  validateCommitteeInput,
  validateDepartmentName,
  validateNotificationInput,
} from '../utils/rbac';
import { resolveCommitteeVisualTheme } from '../utils/committeeIdentity';
import { CommitteeMarker } from './CommitteeMarker';
import { useConfirm } from './ConfirmDialog';
import {
  AuditLogsPanel,
  BudgetLedgerPanel,
  PrintableExecutiveReportButton,
} from './ExecutiveGovernanceTabs';
import { MembershipApprovalsTab } from './MembershipApprovalsTab';
import { OfficialCardsPrintTab } from './OfficialCardsPrintTab';
import { UnionPlanSection } from './UnionPlanSection';

interface SmartDashboardSectionProps {
  report: MonthlyPerformanceReport;
  userUid: string | null;
  userName: string | null;
  userRole: UserRole;
  grantedPermissions: PermissionKey[];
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
  presidentName?: string;
  activeSubTab?: DashboardSubTab;
  onSelectSubTab?: (tab: DashboardSubTab) => void;
  onRequireAuth: () => void;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: CommitteeChartPoint }>;
}

function CompletionRateTooltip({ active, payload }: ChartTooltipProps) {
  const point = active && payload && payload[0] ? payload[0].payload : undefined;
  if (!point) return null;
  return (
    <div
      dir="rtl"
      className="rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-xs shadow-lg space-y-1 text-right"
    >
      <div className="font-display font-bold text-[#0F172A]">{point.committeeName}</div>
      <div className="text-[#047857] font-semibold">
        نسبة الإنجاز: <span className="font-mono-tabular">{point.completionRate}%</span>
      </div>
      <div className="text-[#475569]">
        المهام المكتملة: <span className="font-mono-tabular text-[#0F172A]">{point.completedTasks}</span> من{' '}
        <span className="font-mono-tabular text-[#0F172A]">{point.totalTasks}</span>
      </div>
      <div className="text-[#475569]">
        الفعاليات: <span className="font-mono-tabular text-[#0F172A]">{point.eventsCount}</span> · الهدف المخطط:{' '}
        <span className="font-mono-tabular text-[#0F172A]">{point.plannedGoal}</span>
      </div>
    </div>
  );
}

function TaskStatusBreakdownTooltip({ active, payload }: ChartTooltipProps) {
  const point = active && payload && payload[0] ? payload[0].payload : undefined;
  if (!point) return null;
  return (
    <div
      dir="rtl"
      className="rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-xs shadow-lg space-y-1 text-right"
    >
      <div className="font-display font-bold text-[#0F172A]">{point.committeeName}</div>
      <div className="text-[#047857]">
        مكتملة: <span className="font-mono-tabular font-bold">{point.completedTasks}</span>
      </div>
      <div className="text-[#0369A1]">
        قيد التنفيذ: <span className="font-mono-tabular font-bold">{point.inProgressTasks}</span>
      </div>
      <div className="text-[#B45309]">
        قيد الإعداد / متأخرة: <span className="font-mono-tabular font-bold">{point.pendingTasks}</span>
      </div>
    </div>
  );
}

export function SmartDashboardSection({
  report,
  userUid,
  userName,
  userRole,
  grantedPermissions,
  committees,
  departments,
  taskForces,
  councilProfiles,
  memberDirectory: _memberDirectory = [],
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
  presidentName,
  activeSubTab,
  onSelectSubTab,
  onRequireAuth,
}: SmartDashboardSectionProps) {
  const confirm = useConfirm();
  const [internalSubTab, setInternalSubTab] = useState<DashboardSubTab>('analytics');
  const subTab = activeSubTab ?? internalSubTab;
  const setSubTab = onSelectSubTab ?? setInternalSubTab;
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [rbacError, setRbacError] = useState<string | null>(null);
  const [rbacSearch, setRbacSearch] = useState('');
  const [visibleRbacLimit, setVisibleRbacLimit] = useState(20);
  const [deletingUid, setDeletingUid] = useState<string | null>(null);
  const [newTermInput, setNewTermInput] = useState('');
  const [termSaving, setTermSaving] = useState(false);

  useEffect(() => {
    setVisibleRbacLimit(20);
  }, [rbacSearch]);

  const canManageCommittees =
    userRole === 'super_admin' ||
    userRole === 'executive' ||
    hasPermission(userRole, grantedPermissions, 'manage_committees');
  const canEditDepartments = hasPermission(
    userRole,
    grantedPermissions,
    'manage_committees'
  );

  // Notification Broadcast Form
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [notifCategory, setNotifCategory] = useState<NotificationCategory>('تنبيه أكاديمي');
  const [notifAudience, setNotifAudience] = useState<
    'all_students' | 'members_only' | 'council_only' | 'initiative_participants'
  >('members_only');
  const [notifInitiativeId, setNotifInitiativeId] = useState(
    initiatives.find((i) => i.status !== 'ended')?.id ?? initiatives[0]?.id ?? ''
  );
  const [notifUrgent, setNotifUrgent] = useState(false);
  const [notifError, setNotifError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Public Overview Metrics & Expectations Config
  const [metricsMode, setMetricsMode] = useState<PublicMetricsMode>(
    unionSettings.publicMetricsConfig?.mode ?? 'prep_hidden'
  );
  const [metricsCompletionRate, setMetricsCompletionRate] = useState<string>(
    String(unionSettings.publicMetricsConfig?.completionRate ?? 85)
  );
  const [metricsBeneficiaries, setMetricsBeneficiaries] = useState<string>(
    String(unionSettings.publicMetricsConfig?.beneficiariesCount ?? 150)
  );
  const [metricsSatisfaction, setMetricsSatisfaction] = useState<string>(
    String(unionSettings.publicMetricsConfig?.satisfactionScore ?? 4.7)
  );
  const [metricsHeadline, setMetricsHeadline] = useState<string>(
    unionSettings.publicMetricsConfig?.headline ?? 'مؤشرات وتوقعات البداية للاتحاد'
  );
  const [metricsNote, setMetricsNote] = useState<string>(
    unionSettings.publicMetricsConfig?.note ?? ''
  );
  const [metricsShowCommittees, setMetricsShowCommittees] = useState<boolean>(
    Boolean(unionSettings.publicMetricsConfig?.showCommitteeTargetsPublicly)
  );
  const [savingPublicMetrics, setSavingPublicMetrics] = useState(false);

  useEffect(() => {
    const cfg = unionSettings.publicMetricsConfig;
    if (!cfg) return;
    setMetricsMode(cfg.mode);
    if (typeof cfg.completionRate === 'number') setMetricsCompletionRate(String(cfg.completionRate));
    if (typeof cfg.beneficiariesCount === 'number') setMetricsBeneficiaries(String(cfg.beneficiariesCount));
    if (typeof cfg.satisfactionScore === 'number') setMetricsSatisfaction(String(cfg.satisfactionScore));
    if (cfg.headline !== undefined) setMetricsHeadline(cfg.headline);
    if (cfg.note !== undefined) setMetricsNote(cfg.note);
    setMetricsShowCommittees(Boolean(cfg.showCommitteeTargetsPublicly));
  }, [unionSettings.publicMetricsConfig]);

  // Flexible Committee Add/Edit State
  const [editingCommittee, setEditingCommittee] = useState<Committee | null>(null);
  const [commName, setCommName] = useState('');
  const [commEn, setCommEn] = useState('');
  const [commHead, setCommHead] = useState('');
  const [commGoal, setCommGoal] = useState('5');
  const [commDesc, setCommDesc] = useState('');
  const [commError, setCommError] = useState<string | null>(null);

  // Editable College Departments / Specializations State
  const [newDepartmentName, setNewDepartmentName] = useState('');
  const [editingDeptIdx, setEditingDeptIdx] = useState<number | null>(null);
  const [editingDeptValue, setEditingDeptValue] = useState('');
  const [deptError, setDeptError] = useState<string | null>(null);
  const [deptSaving, setDeptSaving] = useState(false);
  const [purgingDemo, setPurgingDemo] = useState(false);

  // Task Force State
  const [tfTitle, setTfTitle] = useState('');
  const [tfCoord, setTfCoord] = useState('');
  const [tfCommitteeId, setTfCommitteeId] = useState(committees[0]?.id ?? 'activities');
  const [tfMembers, setTfMembers] = useState('');

  // Council Directory CRUD State
  const canManageCouncilProfiles = hasMinRole(userRole, 'executive');
  const [editingProfile, setEditingProfile] = useState<CouncilProfile | null>(null);
  const [cpName, setCpName] = useState('');
  const [cpRoleTitle, setCpRoleTitle] = useState('');
  const [cpCommitteeId, setCpCommitteeId] = useState(committees[0]?.id ?? 'technical');
  const [cpSpec, setCpSpec] = useState(departments[0] ?? 'علوم الحاسوب');
  const [cpHours, setCpHours] = useState('');
  const [cpBio, setCpBio] = useState('');
  const [cpTasksDone, setCpTasksDone] = useState('0');
  const [cpError, setCpError] = useState<string | null>(null);
  const [cpSaving, setCpSaving] = useState(false);

  // Safety-Valve 14-Day Guardians, Voting & Emergency Secret State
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
  const [guardianDraftUids, setGuardianDraftUids] = useState<string[]>([]);
  const [savingGuardians, setSavingGuardians] = useState(false);
  const [emergencyPassphraseInput, setEmergencyPassphraseInput] = useState('');
  const [emergencyConfirmInput, setEmergencyConfirmInput] = useState('');
  const [savingEmergencyKey, setSavingEmergencyKey] = useState(false);
  const [voteCandidateUid, setVoteCandidateUid] = useState('');
  const [castingVote, setCastingVote] = useState(false);

  useEffect(() => {
    setGuardianDraftUids(safetyValveGovernance?.selectedGuardianUids ?? []);
  }, [safetyValveGovernance?.selectedGuardianUids]);

  useEffect(() => {
    const activeInitiatives = initiatives.filter((i) => i.status !== 'ended');
    if (
      activeInitiatives.length > 0 &&
      !activeInitiatives.some((i) => i.id === notifInitiativeId)
    ) {
      setNotifInitiativeId(activeInitiatives[0].id);
    }
  }, [initiatives, notifInitiativeId]);

  useEffect(() => {
    if (committees.length > 0) {
      if (!committees.some((c) => c.id === tfCommitteeId)) {
        setTfCommitteeId(committees[0].id);
      }
      if (!committees.some((c) => c.id === cpCommitteeId)) {
        setCpCommitteeId(committees[0].id);
      }
    }
  }, [committees, tfCommitteeId, cpCommitteeId]);

  const handleBroadcastSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setNotifError(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    const err = validateNotificationInput({ title: notifTitle, body: notifBody });
    if (err) {
      setNotifError(err);
      return;
    }
    const targetInit = initiatives.find((i) => i.id === notifInitiativeId);
    if (notifAudience === 'initiative_participants' && !targetInit) {
      setNotifError('يرجى تحديد المبادرة المستهدفة لإرسال الإشعار لمشاركيها.');
      return;
    }
    const targetLabel =
      notifAudience === 'initiative_participants' && targetInit
        ? `مشاركي مبادرة «${targetInit.title}»`
        : notifAudience === 'council_only'
          ? 'أعضاء المجلس فقط'
          : notifAudience === 'members_only'
            ? 'أعضاء الاتحاد المعتمدين فقط'
            : 'جميع الطلبة والزوار';

    const confirmed = await confirm({
      title: 'تأكيد بث التنبيه الفوري',
      message: `هل تريد إرسال تنبيه «${notifTitle.trim()}» الآن إلى ${targetLabel}؟`,
      confirmLabel: 'إرسال التنبيه',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await createNotificationBroadcast({
        title: notifTitle.trim(),
        body: notifBody.trim(),
        category: notifCategory,
        targetAudience: notifAudience,
        ...(notifAudience === 'initiative_participants' && targetInit
          ? { initiativeId: targetInit.id, initiativeTitle: targetInit.title }
          : {}),
        authorUid: userUid,
        authorName: userName || getRoleLabel(userRole),
        isUrgent: notifUrgent,
      });
      setNotifTitle('');
      setNotifBody('');
      setNotifUrgent(false);
      setStatusFeedback(
        notifAudience === 'initiative_participants' && targetInit
          ? `تم إرسال الإشعار لمشاركي مبادرة «${targetInit.title}» فقط.`
          : `تم إرسال التنبيه إلى ${targetLabel} بنجاح.`
      );
    } catch (err) {
      setNotifError(formatFirestoreUiError(err, 'تعذر بث التنبيه الفوري.'));
    } finally {
      setSubmitting(false);
    }
  };

  const availableTerms = useMemo(
    () => resolveAvailableTerms(unionSettings),
    [unionSettings]
  );
  const activeTermLabel = unionSettings.activeTermLabel || availableTerms[0] || 'خريف 2026';

  const handleSelectActiveTerm = async (nextTerm: string) => {
    if (!userUid || !hasMinRole(userRole, 'executive')) return;
    if (!nextTerm.trim() || nextTerm.trim() === activeTermLabel) return;
    setTermSaving(true);
    try {
      await updateUnionTermSettings({
        activeTermLabel: nextTerm.trim(),
        availableTerms,
        updatedByUid: userUid,
      });
      setStatusFeedback(`تم تفعيل الفصل الدراسي «${nextTerm.trim()}» كمؤشر نشط للبوابة.`);
    } catch (err) {
      setStatusFeedback(formatFirestoreUiError(err, 'تعذر تحديث الفصل الدراسي.'));
    } finally {
      setTermSaving(false);
    }
  };

  const handleAddAndActivateTerm = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid || !hasMinRole(userRole, 'executive')) return;
    const clean = newTermInput.trim();
    if (clean.length < 2 || clean.length > 40) {
      setStatusFeedback('اسم الفصل الدراسي الجديد يجب أن يكون بين حرفين و40 حرفاً.');
      return;
    }
    setTermSaving(true);
    try {
      await updateUnionTermSettings({
        activeTermLabel: clean,
        availableTerms: Array.from(new Set([clean, ...availableTerms])),
        updatedByUid: userUid,
      });
      setNewTermInput('');
      setStatusFeedback(`تمت إضافة وتفعيل الفصل الدراسي «${clean}» بنجاح.`);
    } catch (err) {
      setStatusFeedback(formatFirestoreUiError(err, 'تعذر إضافة الفصل الدراسي.'));
    } finally {
      setTermSaving(false);
    }
  };

  const handleSavePublicMetricsConfig = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid || !hasMinRole(userRole, 'executive')) return;
    setSavingPublicMetrics(true);
    try {
      await updateUnionPublicMetricsConfig({
        updatedByUid: userUid,
        config: {
          mode: metricsMode,
          showCommitteeTargetsPublicly: metricsShowCommittees,
          completionRate: Number(metricsCompletionRate) || 0,
          beneficiariesCount: Number(metricsBeneficiaries) || 0,
          satisfactionScore: Number(metricsSatisfaction) || 0,
          headline: metricsHeadline,
          note: metricsNote,
        },
      });
      setStatusFeedback('تم حفظ إعدادات عرض المؤشرات والتوقعات في الواجهة الرئيسية بنجاح.');
    } catch (err) {
      setStatusFeedback(formatFirestoreUiError(err, 'تعذر حفظ إعدادات المؤشرات.'));
    } finally {
      setSavingPublicMetrics(false);
    }
  };

  const handleRoleAndPermsUpdate = async (
    targetUser: UserProfile,
    nextRole: UserRole,
    nextPermissions: PermissionKey[],
    committeeId?: string
  ) => {
    if (!userUid) return;
    setRbacError(null);
    const existingRoleDoc = allRoles.find((r) => r.uid === targetUser.uid);
    const currentTargetRole: UserRole = existingRoleDoc?.role ?? 'student';
    const check = canChangeUserRole({
      actorRole: userRole,
      actorUid: userUid,
      targetUid: targetUser.uid,
      currentTargetRole,
      nextRole,
      allRoles,
    });
    if (!check.allowed) {
      setRbacError(check.reason ?? 'لا يمكن تعديل هذا الدور حالياً.');
      return;
    }

    const resolvedCommitteeId =
      nextRole === 'committee_head' || nextRole === 'council_member'
        ? committeeId !== undefined
          ? committeeId
          : existingRoleDoc?.committeeId
        : undefined;

    const confirmed = await confirm({
      title: 'تأكيد تعديل الدور والأذونات',
      message: `هل تريد اعتماد الدور الإداري (${getRoleLabel(nextRole)}) والأذونات المحددة للحساب «${targetUser.fullName}»؟`,
      confirmLabel: 'حفظ الصلاحيات',
    });
    if (!confirmed) return;

    try {
      await assignUserRoleAndPermissions({
        targetUid: targetUser.uid,
        targetName: targetUser.fullName,
        targetDepartment: targetUser.department,
        targetCommitteeInterest: targetUser.committeeInterest,
        targetMembershipStatus: targetUser.membershipStatus,
        role: nextRole,
        grantedPermissions: nextPermissions,
        committeeId: resolvedCommitteeId,
        assignedByUid: userUid,
        handoffToUid: check.handoffToUid,
      });
      setStatusFeedback('تم حفظ الدور الإداري والأذونات المخصصة بنجاح.');
    } catch (error) {
      setRbacError(
        formatFirestoreUiError(error, 'تعذر تحديث الدور الإداري.')
      );
    }
  };

  const handleDeleteUserAccountFromRbac = async (targetUser: UserProfile) => {
    if (!userUid) return;
    setRbacError(null);
    const targetRoleDoc = allRoles.find((r) => r.uid === targetUser.uid);
    const targetRole: UserRole = targetRoleDoc?.role ?? 'student';
    const check = canDeleteUserAccount({
      actorRole: userRole,
      actorUid: userUid,
      targetUid: targetUser.uid,
      targetRole,
      allRoles,
    });
    if (!check.allowed) {
      setRbacError(check.reason ?? 'لا يمكن حذف هذا الحساب حالياً.');
      return;
    }

    const confirmed = await confirm({
      title: 'تأكيد حذف الحساب نهائياً',
      message: `سيتم حذف حساب «${targetUser.fullName}» (${targetUser.email}) وبطاقته وجميع طلباته من بوابة الاتحاد نهائياً. هل تريد المتابعة؟`,
      confirmLabel: 'حذف الحساب نهائياً',
      tone: 'danger',
    });
    if (!confirmed) return;

    setDeletingUid(targetUser.uid);
    try {
      await deleteUserAccount({
        targetUid: targetUser.uid,
        targetRole,
        assignedByUid: userUid,
        handoffToUid: check.handoffToUid,
        cardNumber: targetUser.cardNumber,
        username: targetUser.username,
      });
      setStatusFeedback(`تم حذف حساب «${targetUser.fullName}» وتنظيف جميع سجلاته بنجاح.`);
    } catch (error) {
      setRbacError(formatFirestoreUiError(error, 'تعذر حذف الحساب.'));
    } finally {
      setDeletingUid(null);
    }
  };

  const handleCommitteeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCommError(null);
    const goalNum = Number(commGoal);
    const err = validateCommitteeInput({
      name: commName,
      englishName: commEn,
      headName: commHead,
      description: commDesc,
      plannedGoal: goalNum,
    });
    if (err) {
      setCommError(err);
      return;
    }
    const confirmed = await confirm({
      title: editingCommittee ? 'تأكيد تعديل بيانات اللجنة' : 'تأكيد إضافة لجنة جديدة',
      message: editingCommittee
        ? `هل تريد حفظ التعديلات على «${commName.trim()}»؟`
        : `هل تريد إضافة لجنة «${commName.trim()}» إلى هيكلة الاتحاد؟`,
      confirmLabel: editingCommittee ? 'حفظ التعديل' : 'إضافة اللجنة',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      if (editingCommittee) {
        await updateCommittee({
          ...editingCommittee,
          name: commName,
          englishName: commEn,
          headName: commHead,
          plannedGoal: goalNum,
          description: commDesc,
        });
        setEditingCommittee(null);
        setStatusFeedback('تم تحديث بيانات اللجنة بنجاح.');
      } else {
        await createCommittee({
          name: commName,
          englishName: commEn,
          headName: commHead,
          plannedGoal: goalNum,
          description: commDesc,
          order: committees.length + 1,
        });
        setStatusFeedback('تمت إضافة اللجنة الجديدة إلى هيكلة الاتحاد.');
      }
      setCommName('');
      setCommEn('');
      setCommHead('');
      setCommGoal('5');
      setCommDesc('');
    } catch (submitErr) {
      setCommError(formatFirestoreUiError(submitErr, 'تعذر حفظ بيانات اللجنة.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleCommitteeActive = async (c: Committee) => {
    const nextActive = !(c.isActive !== false);
    const confirmed = await confirm({
      title: nextActive ? 'تأكيد تفعيل اللجنة' : 'تأكيد تجميد اللجنة',
      message: nextActive
        ? `هل تريد إعادة تفعيل «${c.name}» في هيكلة الاتحاد؟`
        : `هل تريد تجميد «${c.name}» مؤقتاً؟`,
      confirmLabel: nextActive ? 'تفعيل اللجنة' : 'تجميد اللجنة',
      tone: nextActive ? 'primary' : 'danger',
    });
    if (!confirmed) return;
    try {
      await updateCommittee({ ...c, isActive: nextActive });
      setStatusFeedback(nextActive ? `تم تفعيل «${c.name}» بنجاح.` : `تم تجميد «${c.name}» مؤقتاً.`);
    } catch (err) {
      setCommError(formatFirestoreUiError(err, 'تعذر تحديث حالة اللجنة.'));
    }
  };

  const handleDeleteCommitteeAction = async (c: Committee) => {
    const confirmed = await confirm({
      title: 'تأكيد حذف اللجنة',
      message: `هل أنت متأكد من حذف «${c.name}» من هيكلة الاتحاد نهائياً؟`,
      confirmLabel: 'حذف اللجنة',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await deleteCommittee(c.id);
      setStatusFeedback(`تم حذف «${c.name}» بنجاح.`);
    } catch (err) {
      setCommError(formatFirestoreUiError(err, 'تعذر حذف اللجنة.'));
    }
  };

  const startEditCommittee = (c: Committee) => {
    setEditingCommittee(c);
    setCommName(c.name);
    setCommEn(c.englishName);
    setCommHead(c.headName);
    setCommGoal(String(c.plannedGoal));
    setCommDesc(c.description);
    setCommError(null);
  };

  const handleCreateTaskForce = async (e: FormEvent) => {
    e.preventDefault();
    if (tfTitle.trim().length < 3 || tfCoord.trim().length < 2 || tfMembers.trim().length < 3) {
      setStatusFeedback('يرجى إكمال عنوان الفريق واسم المنسق وأسماء المشاركين (3 أحرف على الأقل).');
      return;
    }
    const committeeObj = committees.find((c) => c.id === tfCommitteeId) ?? committees[0];
    const confirmed = await confirm({
      title: 'تأكيد تشكيل فريق مشروع مؤقت',
      message: `هل تريد تشكيل فريق «${tfTitle.trim()}» تحت إشراف ${committeeObj?.name ?? 'اللجنة المختارة'}؟`,
      confirmLabel: 'تشكيل الفريق',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await createTaskForce({
        title: tfTitle,
        coordinatorName: tfCoord,
        committeeId: committeeObj?.id ?? tfCommitteeId,
        committeeName: committeeObj?.name ?? 'لجنة الأنشطة',
        membersSummary: tfMembers,
      });
      setTfTitle('');
      setTfCoord('');
      setTfMembers('');
      setStatusFeedback('تم تشكيل فريق المشروع المؤقت (Task Force) بنجاح.');
    } catch (err) {
      setStatusFeedback(formatFirestoreUiError(err, 'تعذر تشكيل فريق المشروع المؤقت.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleTaskForce = async (tf: TaskForce) => {
    const nextStatus = tf.status === 'active' ? 'completed' : 'active';
    const confirmed = await confirm({
      title: nextStatus === 'completed' ? 'تأكيد إغلاق الفريق المؤقت' : 'تأكيد إعادة تفعيل الفريق',
      message:
        nextStatus === 'completed'
          ? `هل تريد إغلاق فريق «${tf.title}» وتوثيقه كمكتمل؟`
          : `هل تريد إعادة تفعيل فريق «${tf.title}»؟`,
      confirmLabel: nextStatus === 'completed' ? 'إغلاق الفريق' : 'إعادة التفعيل',
    });
    if (!confirmed) return;
    try {
      await updateTaskForceStatus(tf, nextStatus);
      setStatusFeedback(
        nextStatus === 'completed'
          ? `تم إغلاق فريق «${tf.title}» وتوثيقه كمكتمل.`
          : `تمت إعادة تفعيل فريق «${tf.title}».`
      );
    } catch (err) {
      setStatusFeedback(formatFirestoreUiError(err, 'تعذر تحديث حالة الفريق المؤقت.'));
    }
  };

  const handleDeleteTaskForceAction = async (tf: TaskForce) => {
    const confirmed = await confirm({
      title: 'تأكيد حذف فريق المشروع',
      message: `هل أنت متأكد من حذف فريق «${tf.title}»؟`,
      confirmLabel: 'حذف الفريق',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await deleteTaskForce(tf.id);
      setStatusFeedback(`تم حذف فريق «${tf.title}» بنجاح.`);
    } catch (err) {
      setStatusFeedback(formatFirestoreUiError(err, 'تعذر حذف الفريق المؤقت.'));
    }
  };

  const handleAddDepartment = async (e: FormEvent) => {
    e.preventDefault();
    setDeptError(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    const err = validateDepartmentName(newDepartmentName, departments);
    if (err) {
      setDeptError(err);
      return;
    }
    const confirmed = await confirm({
      title: 'تأكيد إضافة قسم علمي / تخصص',
      message: `هل تريد إضافة «${newDepartmentName.trim()}» إلى قائمة الأقسام والتخصصات المعتمدة؟`,
      confirmLabel: 'إضافة القسم',
    });
    if (!confirmed) return;

    setDeptSaving(true);
    try {
      const next = [...departments, newDepartmentName.trim()];
      await updateUnionDepartments({ departments: next, updatedByUid: userUid });
      setNewDepartmentName('');
      setStatusFeedback('تمت إضافة القسم العلمي / التخصص بنجاح وتحديث استمارات التسجيل.');
    } catch (saveErr) {
      setDeptError(formatFirestoreUiError(saveErr, 'تعذر حفظ القسم الجديد.'));
    } finally {
      setDeptSaving(false);
    }
  };

  const handleSaveDepartmentEdit = async (idx: number) => {
    setDeptError(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    const err = validateDepartmentName(editingDeptValue, departments, idx);
    if (err) {
      setDeptError(err);
      return;
    }
    const confirmed = await confirm({
      title: 'تأكيد تعديل اسم القسم',
      message: `هل تريد تعديل اسم القسم من «${departments[idx]}» إلى «${editingDeptValue.trim()}»؟`,
      confirmLabel: 'حفظ التعديل',
    });
    if (!confirmed) return;

    setDeptSaving(true);
    try {
      const next = departments.map((item, i) =>
        i === idx ? editingDeptValue.trim() : item
      );
      await updateUnionDepartments({ departments: next, updatedByUid: userUid });
      setEditingDeptIdx(null);
      setEditingDeptValue('');
      setStatusFeedback('تم تعديل اسم القسم العلمي / التخصص بنجاح.');
    } catch (saveErr) {
      setDeptError(formatFirestoreUiError(saveErr, 'تعذر تعديل اسم القسم.'));
    } finally {
      setDeptSaving(false);
    }
  };

  const handleDeleteDepartment = async (idx: number) => {
    setDeptError(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    if (departments.length <= 1) {
      setDeptError('يجب الإبقاء على قسم علمي واحد على الأقل داخل الكلية.');
      return;
    }
    const confirmed = await confirm({
      title: 'تأكيد حذف القسم العلمي',
      message: `هل أنت متأكد من حذف قسم «${departments[idx]}» من القائمة المعتمدة؟`,
      confirmLabel: 'حذف القسم',
      tone: 'danger',
    });
    if (!confirmed) return;

    setDeptSaving(true);
    try {
      const next = departments.filter((_, i) => i !== idx);
      await updateUnionDepartments({ departments: next, updatedByUid: userUid });
      if (editingDeptIdx === idx) {
        setEditingDeptIdx(null);
        setEditingDeptValue('');
      }
      setStatusFeedback('تم حذف القسم من القائمة المعتمدة بنجاح.');
    } catch (saveErr) {
      setDeptError(formatFirestoreUiError(saveErr, 'تعذر حذف القسم.'));
    } finally {
      setDeptSaving(false);
    }
  };

  const handlePurgeDemoData = async () => {
    if (!userUid || userRole !== 'super_admin') return;
    const confirmed = await confirm({
      title: 'تأكيد تنظيف البيانات التجريبية',
      message: 'سيتم فحص وحذف أي سجلات تجريبية قديمة متبقية وتصفير الإحصائيات للاستلام الرسمي. هل تريد المتابعة؟',
      confirmLabel: 'فحص وتنظيف',
      tone: 'danger',
    });
    if (!confirmed) return;

    setPurgingDemo(true);
    try {
      const count = await purgeLegacyDemoSeedData(userUid);
      setStatusFeedback(
        count > 0
          ? `تم مسح ${count} سجل تجريبي قديم وتصفير البوابة للاستلام الرسمي.`
          : 'السجلات نظيفة بالفعل — لا توجد أي بيانات تجريبية أو مشاريع مكتملة غير حقيقية.'
      );
    } catch (err) {
      setStatusFeedback(formatFirestoreUiError(err, 'تعذر فحص أو تنظيف السجلات القديمة.'));
    } finally {
      setPurgingDemo(false);
    }
  };

  const handleSaveCouncilProfile = async (e: FormEvent) => {
    e.preventDefault();
    setCpError(null);
    if (
      cpName.trim().length < 2 ||
      cpRoleTitle.trim().length < 2 ||
      cpHours.trim().length < 2 ||
      cpBio.trim().length < 5
    ) {
      setCpError('يرجى تعبئة الاسم، الصفة الإدارية، الساعات المكتبية، والنبذة التعريفية.');
      return;
    }
    const committeeObj = committees.find((c) => c.id === cpCommitteeId) ?? committees[0];
    const confirmed = await confirm({
      title: editingProfile ? 'تأكيد تعديل ملف عضو المجلس' : 'تأكيد إضافة عضو لدليل المجلس',
      message: editingProfile
        ? `هل تريد حفظ التعديلات على ملف «${cpName.trim()}»؟`
        : `هل تريد إضافة «${cpName.trim()}» إلى دليل أعضاء المجلس المعتمدين؟`,
      confirmLabel: editingProfile ? 'حفظ التعديل' : 'إضافة للدليل',
    });
    if (!confirmed) return;

    setCpSaving(true);
    try {
      await upsertCouncilProfile({
        ...(editingProfile ? { id: editingProfile.id } : {}),
        name: cpName,
        roleTitle: cpRoleTitle,
        committeeId: committeeObj?.id ?? cpCommitteeId,
        committeeName: committeeObj?.name ?? 'مكتب الرئاسة',
        specialization: cpSpec,
        bio: cpBio,
        officeHours: cpHours,
        tasksCompleted: Number(cpTasksDone) || 0,
      });
      setEditingProfile(null);
      setCpName('');
      setCpRoleTitle('');
      setCpHours('');
      setCpBio('');
      setCpTasksDone('0');
      setStatusFeedback('تم حفظ ملف عضو المجلس في الدليل بنجاح.');
    } catch (saveErr) {
      setCpError(formatFirestoreUiError(saveErr, 'تعذر حفظ ملف عضو المجلس.'));
    } finally {
      setCpSaving(false);
    }
  };

  const handleDeleteCouncilProfileAction = async (profile: CouncilProfile) => {
    const confirmed = await confirm({
      title: 'تأكيد حذف عضو من الدليل',
      message: `هل تريد حذف «${profile.name}» من دليل أعضاء المجلس؟`,
      confirmLabel: 'حذف من الدليل',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await deleteCouncilProfile(profile.id);
      if (editingProfile?.id === profile.id) {
        setEditingProfile(null);
      }
      setStatusFeedback(`تم حذف «${profile.name}» من دليل أعضاء المجلس.`);
    } catch (err) {
      setStatusFeedback(formatFirestoreUiError(err, 'تعذر حذف عضو المجلس من الدليل.'));
    }
  };

  const handleSaveGuardiansAction = async () => {
    if (!userUid || userRole !== 'super_admin') return;
    setRbacError(null);
    const primaryUid = safetyValveEval.inactivity.primaryPresidentUid ?? userUid;
    const confirmed = await confirm({
      title: 'تأكيد حفظ أمناء صمام الأمان الثلاثة',
      message:
        guardianDraftUids.length > 0
          ? `سيتم اعتماد ${guardianDraftUids.length} حساباً كأمناء لصمام الأمان في حال انقطاع نشاط الرئيس لأكثر من 14 يوماً.`
          : 'عند ترك القائمة فارغة، سيتم اختيار أعلى 3 حسابات صلاحيات تلقائياً كصمام أمان بعد 14 يوماً من عدم النشاط.',
      confirmLabel: 'حفظ قائمة الأمناء',
    });
    if (!confirmed) return;
    setSavingGuardians(true);
    try {
      await saveSafetyValveGuardians({
        primaryPresidentUid: primaryUid,
        selectedGuardianUids: guardianDraftUids,
        updatedByUid: userUid,
      });
      setStatusFeedback('تم حفظ إعدادات أمناء صمام الأمان (14 يوماً) بنجاح.');
    } catch (err) {
      setRbacError(formatFirestoreUiError(err, 'تعذر حفظ أمناء صمام الأمان.'));
    } finally {
      setSavingGuardians(false);
    }
  };

  const handleSetEmergencyKeySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid || userRole !== 'super_admin') return;
    setRbacError(null);
    if (emergencyPassphraseInput.trim().length < 8) {
      setRbacError('عبارة الاسترداد السرية يجب أن لا تقل عن 8 خانات.');
      return;
    }
    if (emergencyPassphraseInput !== emergencyConfirmInput) {
      setRbacError('تأكيد رمز الاسترداد السري غير مطابق.');
      return;
    }
    const confirmed = await confirm({
      title: 'تأكيد حفظ رمز الاسترداد السري للرئاسة',
      message: 'سيتم تشفير العبارة السرية وحفظها في خزنة الطوارئ لاسترداد صلاحيات الرئيس عند فقدان الحساب. احفظها في مكان آمن لأنها لن تُعرض مجدداً.',
      confirmLabel: 'تشفير وحفظ الرمز',
    });
    if (!confirmed) return;

    setSavingEmergencyKey(true);
    try {
      await setEmergencyRecoveryKey({
        passphrase: emergencyPassphraseInput,
        primaryPresidentUid: safetyValveEval.inactivity.primaryPresidentUid ?? userUid,
        updatedByUid: userUid,
      });
      setEmergencyPassphraseInput('');
      setEmergencyConfirmInput('');
      setStatusFeedback('تم تعيين وتشفير رمز الاسترداد السري للطوارئ بنجاح.');
    } catch (err) {
      setRbacError(formatFirestoreUiError(err, 'تعذر حفظ رمز الاسترداد السري.'));
    } finally {
      setSavingEmergencyKey(false);
    }
  };

  const handleCastSafetyValveVoteAction = async () => {
    if (!userUid) return;
    setRbacError(null);
    const chosenUid =
      voteCandidateUid || safetyValveGovernance?.activeVote?.proposedPresidentUid || '';
    if (!chosenUid) {
      setRbacError('يرجى اختيار الحساب المرشح لتولي منصب رئيس الاتحاد.');
      return;
    }
    const candidateUser = allUsers.find((u) => u.uid === chosenUid);
    const candidateRole = allRoles.find((r) => r.uid === chosenUid);
    const candidateName =
      candidateUser?.fullName || candidateRole?.displayName || chosenUid;

    const confirmed = await confirm({
      title: 'تأكيد التصويت في صمام الأمان',
      message: `هل تؤيد التصويت لتنصيب «${candidateName}» رئيساً للاتحاد نظراً لتجاوز عدم نشاط الرئيس 14 يوماً؟`,
      confirmLabel: 'تسجيل التصويت',
    });
    if (!confirmed) return;

    setCastingVote(true);
    try {
      const res = await castSafetyValveVote({
        voterUid: userUid,
        proposedPresidentUid: chosenUid,
        proposedPresidentName: candidateName,
        electors: safetyValveEval.electors,
        currentGovernance: safetyValveGovernance,
        primaryPresidentUid: safetyValveEval.inactivity.primaryPresidentUid ?? '',
      });
      setStatusFeedback(
        res.promoted
          ? `اكتمل النصاب (${res.currentVotes} / ${res.requiredVotes}) وتم تنصيب «${candidateName}» رئيساً للاتحاد بنجاح.`
          : `تم تسجيل صوتك لترشيح «${candidateName}» (${res.currentVotes} / ${res.requiredVotes} أصوات مطلوبة).`
      );
    } catch (err) {
      setRbacError(formatFirestoreUiError(err, 'تعذر تسجيل التصويت.'));
    } finally {
      setCastingVote(false);
    }
  };

  const sortedCommittees = committees.slice().sort((a, b) => a.order - b.order);
  const pendingMembershipsCount = allUsers.filter(
    (u) => u.membershipStatus === 'pending'
  ).length;
  const committeeChartData = useMemo(
    () => buildCommitteeChartData(report.committeeRows),
    [report.committeeRows]
  );
  const hasAnyTaskOrEventData = committeeChartData.some(
    (item) => item.totalTasks > 0 || item.eventsCount > 0
  );
  const chartHeight = Math.max(250, committeeChartData.length * 46);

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
      {/* Compact Header & Instant Snapshot */}
      <div className="border-b border-[#E2E8F0] pb-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#0369A1]">
              الإدارة المركزية المبسطة · ITSU
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
              لوحة الإدارة واللجان
            </h1>
            <p className="text-sm text-[#475569] max-w-2xl">
              استخدم الشريط العلوي للتنقل بين المتابعة والتقارير، الأعضاء واللجان، والإدارة العليا.
            </p>
          </div>

          <div className="text-xs text-[#475569] shrink-0 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2">
            صلاحيتك الحالية: <strong className="text-[#0F172A]">{getRoleLabel(userRole)}</strong>
          </div>
        </div>

        {/* 3-Card Quick Glance Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white border border-[#E2E8F0] rounded-xl px-4 py-3 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-[#475569]">الأعضاء المعتمدون</div>
              <div className="font-mono-tabular text-xl font-extrabold text-[#0F172A]">
                {activeMembersTotal}
              </div>
            </div>
            <span className="w-9 h-9 rounded-lg bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center">
              <Users className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>

          <button
            type="button"
            disabled={!subTabs.some((t) => t.id === 'memberships')}
            onClick={() => setSubTab('memberships')}
            className="text-right bg-white border border-[#E2E8F0] hover:border-[#0284C7] disabled:hover:border-[#E2E8F0] rounded-xl px-4 py-3 flex items-center justify-between transition-colors"
          >
            <div>
              <div className="text-[11px] font-semibold text-[#475569]">طلبات بانتظار الاعتماد</div>
              <div
                className={`font-mono-tabular text-xl font-extrabold ${
                  pendingMembershipsCount > 0 ? 'text-[#0284C7]' : 'text-[#0F172A]'
                }`}
              >
                {pendingMembershipsCount}
              </div>
            </div>
            <span className="w-9 h-9 rounded-lg bg-[#ECFDF5] text-[#047857] flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            </span>
          </button>

          <div className="bg-white border border-[#E2E8F0] rounded-xl px-4 py-3 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-[#475569]">شكاوى واستفسارات مفتوحة</div>
              <div
                className={`font-mono-tabular text-xl font-extrabold ${
                  openSupportCount > 0 ? 'text-[#B45309]' : 'text-[#0F172A]'
                }`}
              >
                {openSupportCount}
              </div>
            </div>
            <span className="w-9 h-9 rounded-lg bg-[#FEF3C7] text-[#B45309] flex items-center justify-center">
              <Activity className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
        </div>

        {/* Fast Admin Quick Actions Strip */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-bold text-[#475569] ml-1">
            أبرز الإجراءات السريعة:
          </span>
          {subTabs.some((t) => t.id === 'memberships') && (
            <button
              type="button"
              onClick={() => setSubTab('memberships')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:border-[#0284C7] text-xs font-semibold text-[#0F172A] transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
              <span>مراجعة العضويات ({pendingMembershipsCount})</span>
            </button>
          )}
          {subTabs.some((t) => t.id === 'committees') && (
            <button
              type="button"
              onClick={() => setSubTab('committees')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#BAE6FD] bg-[#F0F9FF] hover:bg-[#E0F2FE] text-xs font-bold text-[#0369A1] transition-colors"
            >
              <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>إدارة اللجان والتخصصات</span>
            </button>
          )}
          {subTabs.some((t) => t.id === 'broadcast') && (
            <button
              type="button"
              onClick={() => setSubTab('broadcast')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:border-[#0284C7] text-xs font-semibold text-[#0F172A] transition-colors"
            >
              <BellPlus className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
              <span>إرسال إشعار عام</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Tool Helper Banner */}
      {activeTabItem && (
        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-4 py-3 flex items-center gap-2.5">
          <activeTabItem.icon className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
          <div className="text-xs">
            <strong className="text-[#0F172A]">{activeTabItem.label}:</strong>{' '}
            <span className="text-[#475569]">{activeTabItem.description}</span>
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

      {/* TAB 1: Monthly Performance KPIs */}
      {resolvedSubTab === 'analytics' && (
        <div className="space-y-8">
          {/* Active Term Switcher & Dean Executive A4 Briefing */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                <CalendarRange className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                <span>الفصل الدراسي النشط:</span>
              </div>
              <select
                aria-label="اختيار الفصل الدراسي النشط"
                disabled={termSaving}
                value={activeTermLabel}
                onChange={(e) => void handleSelectActiveTerm(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] disabled:opacity-50"
              >
                {availableTerms.map((term) => (
                  <option key={term} value={term}>
                    {term}
                  </option>
                ))}
              </select>

              <form onSubmit={handleAddAndActivateTerm} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newTermInput}
                  onChange={(e) => setNewTermInput(e.target.value)}
                  placeholder="إضافة فصل جديد (مثلاً: ربيع 2027)"
                  aria-label="إضافة فصل دراسي جديد"
                  className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs w-44"
                />
                <button
                  type="submit"
                  disabled={termSaving || newTermInput.trim().length < 2}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#0F172A] text-xs font-semibold text-[#0F172A] disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تفعيل</span>
                </button>
              </form>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <PrintableExecutiveReportButton
                report={report}
                committees={committees}
                initiatives={initiatives}
                unionSettings={unionSettings}
                budgetEntries={budgetEntries}
                allUsers={allUsers}
                activeMembersCount={allUsers.filter((u) => u.membershipStatus === 'active').length}
                openSupportCount={openSupportCount}
                presidentName={presidentName}
              />
            </div>
          </div>

          {userRole === 'super_admin' && (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 text-xs">
                <div className="font-bold text-[#0F172A]">جاهزية الاستلام الرسمي للبوابة</div>
                <p className="text-[#475569]">
                  تبدأ الإحصائيات من الصفر وتُحسب تلقائياً فقط من المهام والفعاليات التي يديرها الاتحاد فعلياً.
                </p>
              </div>
              <button
                type="button"
                disabled={purgingDemo}
                onClick={() => void handlePurgeDemoData()}
                className="px-4 py-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#0F172A] text-xs font-semibold text-[#0F172A] disabled:opacity-50 whitespace-nowrap self-start sm:self-auto"
              >
                {purgingDemo ? 'جارٍ الفحص والتنظيف...' : 'تنظيف أي بيانات تجريبية متبقية'}
              </button>
            </div>
          )}
          {/* Editable Public Overview Metrics & Start-of-Term Expectations Control */}
          <form
            onSubmit={handleSavePublicMetricsConfig}
            className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#F0F9FF] border border-[#BAE6FD] text-[#0284C7] flex items-center justify-center shrink-0">
                  <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    إعدادات واجهة البداية والمؤشرات العامة للطلبة
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5">
                    أخفِ أرقام البداية الصفرية أو اعرض تقديرات وتوقعات معتمدة في الرئيسية.
                  </p>
                </div>
              </div>
              <button
                type="submit"
                disabled={savingPublicMetrics}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-50 shrink-0"
              >
                {savingPublicMetrics ? 'جارٍ الحفظ...' : 'حفظ إعدادات الواجهة'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pub-metrics-mode" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  طريقة العرض في الصفحة الرئيسية
                </label>
                <select
                  id="pub-metrics-mode"
                  value={metricsMode}
                  onChange={(e) => setMetricsMode(e.target.value as PublicMetricsMode)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A]"
                >
                  <option value="prep_hidden">إخفاء أرقام الإنجاز مؤقتاً (فترة الاستعداد والبداية)</option>
                  <option value="manual_override">أرقام تقديرية وتوقعات البداية (تعديل يدوي)</option>
                  <option value="live_auto">عرض الإحصائيات الفعلية تلقائياً</option>
                </select>
              </div>

              <div>
                <label htmlFor="pub-metrics-headline" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  عنوان قسم المؤشرات للطلبة
                </label>
                <input
                  id="pub-metrics-headline"
                  type="text"
                  value={metricsHeadline}
                  onChange={(e) => setMetricsHeadline(e.target.value)}
                  placeholder="مؤشرات وتوقعات البداية للاتحاد"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                />
              </div>
            </div>

            {metricsMode === 'manual_override' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <div>
                  <label htmlFor="pub-rate" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    نسبة النجاح / الإنجاز (%)
                  </label>
                  <input
                    id="pub-rate"
                    type="number"
                    min={0}
                    max={100}
                    value={metricsCompletionRate}
                    onChange={(e) => setMetricsCompletionRate(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="pub-beneficiaries" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    الطلبة المستهدفون / الحضور
                  </label>
                  <input
                    id="pub-beneficiaries"
                    type="number"
                    min={0}
                    value={metricsBeneficiaries}
                    onChange={(e) => setMetricsBeneficiaries(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="pub-sat" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    متوسط التقييم (من 5)
                  </label>
                  <input
                    id="pub-sat"
                    type="number"
                    min={0}
                    max={5}
                    step="0.1"
                    value={metricsSatisfaction}
                    onChange={(e) => setMetricsSatisfaction(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono-tabular"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="pub-note" className="block text-xs font-semibold text-[#0F172A] mb-1">
                    ملاحظة توضيحية للطلبة (اختياري)
                  </label>
                  <input
                    id="pub-note"
                    type="text"
                    value={metricsNote}
                    onChange={(e) => setMetricsNote(e.target.value)}
                    placeholder="أرقام متوقعة لخطة الفصل الحالي قابلة للتحديث"
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}

            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] cursor-pointer">
              <input
                type="checkbox"
                checked={metricsShowCommittees}
                onChange={(e) => setMetricsShowCommittees(e.target.checked)}
                className="rounded border-[#CBD5E1]"
              />
              <span>إظهار جدول نسب إنجاز اللجان التفصيلي في الواجهة الرئيسية للطلبة</span>
            </label>
          </form>

          <section className="bg-white border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-[#E2E8F0]">
            <article className="p-6 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0369A1]">
                <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                <span>نسبة إنجاز المهام</span>
              </div>
              <div className="font-mono-tabular text-3xl font-extrabold text-[#0F172A]">
                {report.activityAndCompletionRate}%
              </div>
              <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0284C7] transition-all duration-300"
                  style={{ width: `${report.activityAndCompletionRate}%` }}
                />
              </div>
              <p className="text-xs text-[#475569]">
                المهام المكتملة: <span className="font-mono-tabular font-semibold text-[#0F172A]">{report.completedTasksCount}</span> من{' '}
                <span className="font-mono-tabular">{report.totalTasksCount}</span> · الفعاليات المنفذة:{' '}
                <span className="font-mono-tabular font-semibold text-[#0F172A]">{report.executedEventsCount}</span>
              </p>
            </article>

            <article className="p-6 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0369A1]">
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>الحضور والمشاركون</span>
              </div>
              <div className="text-3xl font-extrabold text-[#0F172A] flex items-baseline gap-2">
                <span className="font-mono-tabular">{report.totalBeneficiaries}</span>
                <span className="font-display text-lg font-bold">طالب</span>
              </div>
              <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0F172A] transition-all duration-300"
                  style={{ width: `${report.attendanceReachRate}%` }}
                />
              </div>
              <p className="text-xs text-[#475569]">
                نسبة الحضور المسجلة:{' '}
                <span className="font-mono-tabular font-semibold text-[#0F172A]">{report.attendanceReachRate}%</span>
              </p>
            </article>

            <article className="p-6 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857]">
                <Award className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تقييم المشاركين</span>
              </div>
              <div className="font-mono-tabular text-3xl font-extrabold text-[#0F172A]">
                <span dir="ltr" className="inline-block">
                  {report.averageSatisfactionScore} / 5
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#10B981] transition-all duration-300"
                  style={{ width: `${report.satisfactionPercentage}%` }}
                />
              </div>
              <p className="text-xs text-[#475569]">
                متوسط التقييم (<span className="font-mono-tabular font-semibold text-[#0F172A]">{report.satisfactionPercentage}%</span>) بناءً على تقييمات الفعاليات
              </p>
            </article>
          </section>

          {/* Visual Committee Progress Charts (Inside Executive Dashboard Only) */}
          <section aria-label="ملخص تقدم اللجان" className="space-y-4">
            {!hasAnyTaskOrEventData && (
              <div className="p-3.5 rounded-lg bg-white border border-[#E2E8F0] text-xs text-[#475569] flex items-center justify-between gap-3">
                <span>
                  لم تُسجّل مهام أو فعاليات مكتملة بعد في هذا الفصل؛ ستتحدث الرسوم أدناه تلقائياً مع بدء التنفيذ.
                </span>
                <span className="font-mono-tabular font-semibold text-[#0369A1] shrink-0">
                  {committeeChartData.length} لجان نشطة
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <article className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] pb-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#0F172A]">
                      تقدم كل لجنة
                    </h2>
                    <p className="text-xs text-[#475569] mt-0.5">
                      نسبة ما أُنجز من مهام وفعاليات كل لجنة
                    </p>
                  </div>
                  <span className="font-mono-tabular text-xs font-bold text-[#047857] shrink-0">
                    0% – 100%
                  </span>
                </div>

                {committeeChartData.length === 0 ? (
                  <div className="h-[240px] flex items-center justify-center text-xs text-[#475569]">
                    لا توجد لجان نشطة لعرضها في الرسم البياني.
                  </div>
                ) : (
                  <div dir="ltr" className="w-full" style={{ height: chartHeight }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={committeeChartData}
                        layout="vertical"
                        margin={{ top: 6, right: 20, left: 6, bottom: 6 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                        <XAxis
                          type="number"
                          domain={[0, 100]}
                          tickFormatter={(val: number) => `${val}%`}
                          tick={{ fill: '#475569', fontSize: 11 }}
                        />
                        <YAxis
                          type="category"
                          dataKey="shortName"
                          width={145}
                          tick={{ fill: '#0F172A', fontSize: 11, fontWeight: 600 }}
                        />
                        <Tooltip
                          content={<CompletionRateTooltip />}
                          cursor={{ fill: '#F8FAFC' }}
                        />
                        <Bar
                          dataKey="completionRate"
                          name="نسبة الإنجاز"
                          radius={[0, 6, 6, 0]}
                          barSize={20}
                        >
                          {committeeChartData.map((entry) => (
                            <Cell
                              key={entry.committeeId}
                              fill={
                                resolveCommitteeVisualTheme(
                                  entry.committeeId,
                                  entry.committeeName
                                ).accentHex
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </article>

              <article className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] pb-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#0F172A]">
                      حالة المهام في كل لجنة
                    </h2>
                    <p className="text-xs text-[#475569] mt-0.5">
                      المهام المكتملة والجارية وقيد الإعداد
                    </p>
                  </div>
                  <span className="font-mono-tabular text-xs font-semibold text-[#0369A1] shrink-0">
                    {report.totalTasksCount} مهمة
                  </span>
                </div>

                {committeeChartData.length === 0 ? (
                  <div className="h-[240px] flex items-center justify-center text-xs text-[#475569]">
                    لا توجد لجان نشطة لعرضها في الرسم البياني.
                  </div>
                ) : (
                  <div dir="ltr" className="w-full" style={{ height: chartHeight }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={committeeChartData}
                        layout="vertical"
                        margin={{ top: 6, right: 20, left: 6, bottom: 6 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                        <XAxis
                          type="number"
                          allowDecimals={false}
                          tick={{ fill: '#475569', fontSize: 11 }}
                        />
                        <YAxis
                          type="category"
                          dataKey="shortName"
                          width={145}
                          tick={{ fill: '#0F172A', fontSize: 11, fontWeight: 600 }}
                        />
                        <Tooltip
                          content={<TaskStatusBreakdownTooltip />}
                          cursor={{ fill: '#F8FAFC' }}
                        />
                        <Legend
                          wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                        />
                        <Bar
                          dataKey="completedTasks"
                          name="مكتملة"
                          stackId="tasks"
                          fill="#047857"
                          barSize={20}
                        />
                        <Bar
                          dataKey="inProgressTasks"
                          name="قيد التنفيذ"
                          stackId="tasks"
                          fill="#0284C7"
                          barSize={20}
                        />
                        <Bar
                          dataKey="pendingTasks"
                          name="قيد الإعداد / متأخرة"
                          stackId="tasks"
                          fill="#D97706"
                          radius={[0, 6, 6, 0]}
                          barSize={20}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </article>
            </div>
          </section>

          <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-x-auto">
            <table className="w-full text-right text-sm border-collapse">
              <thead className="bg-[#0F172A] text-white text-xs">
                <tr>
                  <th className="py-3.5 px-5 font-semibold">اللجنة الفعّالة</th>
                  <th className="py-3.5 px-4 font-semibold">الهدف المخطط</th>
                  <th className="py-3.5 px-4 font-semibold">مهام مكتملة</th>
                  <th className="py-3.5 px-4 font-semibold">قيد التنفيذ</th>
                  <th className="py-3.5 px-4 font-semibold">قيد الإعداد / متأخرة</th>
                  <th className="py-3.5 px-4 font-semibold">الفعاليات</th>
                  <th className="py-3.5 px-5 font-semibold">نسبة الإنجاز</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {report.committeeRows.map((row) => (
                  <tr key={row.committeeId} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3.5 px-5 font-semibold text-[#0F172A]">
                      <CommitteeMarker
                        committeeId={row.committeeId}
                        committeeName={row.committeeName}
                        compact
                      />
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-[#475569]">{row.plannedGoal}</td>
                    <td className="py-3.5 px-4 font-mono-tabular text-[#047857] font-semibold">
                      {row.completedTasks}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-[#0369A1]">
                      {row.inProgressTasks}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-[#B45309]">
                      {row.pendingTasks}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-[#0F172A]">{row.eventsCount}</td>
                    <td className="py-3.5 px-5 font-mono-tabular font-bold text-[#0F172A]">
                      {row.completionRate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 1B: Budget & Expense Ledger */}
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

      {/* TAB 1C: Immutable Governance Audit Logs */}
      {resolvedSubTab === 'audit' && <AuditLogsPanel auditLogs={auditLogs} />}

      {/* TAB 2: Dynamic Flexible Committees & Task Forces */}
      {resolvedSubTab === 'committees' && (
        <div className="space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Committee List */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[#0F172A]">
                  اللجان المرنة (قابلة للزيادة أو التنقيص)
                </h2>
                <span className="font-mono-tabular text-xs text-[#475569]">
                  الفعّالة: {committees.filter((c) => c.isActive !== false).length} / {committees.length}
                </span>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
                {sortedCommittees.map((c) => (
                  <article
                    key={c.id}
                    className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      c.isActive === false ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono-tabular text-[#0369A1] font-semibold">
                          {c.englishName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            c.isActive !== false
                              ? 'text-[#047857] font-semibold'
                              : 'text-[#B45309] font-semibold'
                          }
                        >
                          {c.isActive !== false ? 'لجنة مفعّلة' : 'مجمّدة مؤقتاً'}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-[#0F172A]">{c.name}</h3>
                      <p className="text-xs text-[#475569]">{c.description}</p>
                      <div className="text-xs text-[#475569]">
                        الرئيس / المنسق: <strong className="text-[#0F172A]">{c.headName}</strong> · الهدف الشهري:{' '}
                        <span className="font-mono-tabular">{c.plannedGoal}</span>
                      </div>
                    </div>

                    {canManageCommittees && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditCommittee(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>تعديل</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleCommitteeActive(c)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0369A1] hover:bg-[#F8FAFC]"
                        >
                          {c.isActive !== false ? 'تجميد' : 'تفعيل'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCommitteeAction(c)}
                          className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#B91C1C] hover:bg-[#FEF2F2]"
                          aria-label={`حذف ${c.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>

            {/* Add/Edit Committee Form */}
            <div className="lg:col-span-5">
              {canManageCommittees ? (
                <form
                  onSubmit={handleCommitteeSubmit}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                    <h3 className="font-display text-base font-bold text-[#0F172A]">
                      {editingCommittee ? 'تعديل بيانات اللجنة' : 'إضافة لجنة جديدة للهيكلة'}
                    </h3>
                    {editingCommittee && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCommittee(null);
                          setCommName('');
                          setCommEn('');
                          setCommHead('');
                          setCommDesc('');
                        }}
                        className="text-xs font-medium text-[#475569] hover:underline"
                      >
                        إلغاء التعديل
                      </button>
                    )}
                  </div>

                  {commError && (
                    <div role="alert" className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                      {commError}
                    </div>
                  )}

                  <div>
                    <label htmlFor="cm-name" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                      اسم اللجنة (عربي)
                    </label>
                    <input
                      id="cm-name"
                      type="text"
                      value={commName}
                      onChange={(e) => setCommName(e.target.value)}
                      placeholder="مثال: لجنة خدمة المجتمع والتطوع"
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="cm-en" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        الاسم المختصر (EN)
                      </label>
                      <input
                        id="cm-en"
                        type="text"
                        value={commEn}
                        onChange={(e) => setCommEn(e.target.value)}
                        placeholder="Community & Volunteering"
                        className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                    </div>
                    <div>
                      <label htmlFor="cm-goal" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                        الهدف الشهري
                      </label>
                      <input
                        id="cm-goal"
                        type="number"
                        min={1}
                        value={commGoal}
                        onChange={(e) => setCommGoal(e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="cm-head" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                      رئيس / منسق اللجنة
                    </label>
                    <input
                      id="cm-head"
                      type="text"
                      value={commHead}
                      onChange={(e) => setCommHead(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="cm-desc" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                      الاختصاصات والمهام
                    </label>
                    <textarea
                      id="cm-desc"
                      rows={3}
                      value={commDesc}
                      onChange={(e) => setCommDesc(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] transition-colors"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>{editingCommittee ? 'حفظ تعديل اللجنة' : 'إضافة اللجنة للهيكلة'}</span>
                  </button>
                </form>
              ) : (
                <div className="p-5 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#475569]">
                  تعديل اللجان أو إضافة لجان جديدة متاح للرئيس والأمانة العامة ومن يملك إذن «إدارة الهيكلة واللجان المرنة».
                </div>
              )}
            </div>
          </div>

          {/* Temporary Task Forces Section */}
          <div className="pt-8 border-t border-[#E2E8F0] space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                فرق المشاريع المؤقتة (Task Force)
              </h2>
              <p className="text-xs text-[#475569] mt-1">
                فرق مرنة تُشكّل لحدث محدد بمشاركة أعضاء من لجان مختلفة وتُغلق فور انتهاء المشروع.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {taskForces.map((tf) => (
                <article
                  key={tf.id}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#0369A1] font-semibold">{tf.committeeName}</span>
                    <span className={tf.status === 'active' ? 'text-[#047857] font-semibold' : 'text-[#475569]'}>
                      {tf.status === 'active' ? 'فريق نشط' : 'مكتمل ومحلول'}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0F172A]">{tf.title}</h3>
                  <p className="text-xs text-[#475569]">{tf.membersSummary}</p>
                  <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
                    <span className="text-[#475569]">
                      المنسق: <strong className="text-[#0F172A]">{tf.coordinatorName}</strong>
                    </span>
                    {canManageCommittees && (
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => void handleToggleTaskForce(tf)}
                          className="text-[#0369A1] font-semibold hover:underline"
                        >
                          {tf.status === 'active' ? 'إغلاق الفريق' : 'إعادة تفعيل'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteTaskForceAction(tf)}
                          className="text-[#B91C1C] font-semibold hover:underline"
                        >
                          حذف
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>

            {canManageCommittees && (
              <form
                onSubmit={handleCreateTaskForce}
                className="bg-white border border-[#E2E8F0] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3.5 items-end"
              >
                <div>
                  <label htmlFor="tf-title" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    اسم فريق المشروع المؤقت
                  </label>
                  <input
                    id="tf-title"
                    type="text"
                    value={tfTitle}
                    onChange={(e) => setTfTitle(e.target.value)}
                    placeholder="فريق معرض المشاريع"
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <div>
                  <label htmlFor="tf-coord" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    منسق الفريق
                  </label>
                  <input
                    id="tf-coord"
                    type="text"
                    value={tfCoord}
                    onChange={(e) => setTfCoord(e.target.value)}
                    placeholder="اسم المنسق"
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <div>
                  <label htmlFor="tf-comm" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    اللجنة الحاضنة
                  </label>
                  <select
                    id="tf-comm"
                    value={tfCommitteeId}
                    onChange={(e) => setTfCommitteeId(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  >
                    {committees.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="tf-mem" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    تشكيلة الأعضاء
                  </label>
                  <input
                    id="tf-mem"
                    type="text"
                    value={tfMembers}
                    onChange={(e) => setTfMembers(e.target.value)}
                    placeholder="عضو تقني + عضو إعلامي..."
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <div className="sm:col-span-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] transition-colors"
                  >
                    تشكيل فريق مشروع مؤقت
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* College Departments & Specializations Management */}
          <div className="pt-8 border-t border-[#E2E8F0] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F172A]">
                  أقسام الكلية والتخصصات (قابلة للإضافة والتعديل والحذف)
                </h2>
                <p className="text-xs text-[#475569] mt-1">
                  تظهر هذه القائمة مباشرة في استمارة العضوية واستمارات المبادرات وطلبات تعديل البيانات.
                </p>
              </div>
              <span className="font-mono-tabular text-xs text-[#475569]">
                {departments.length} أقسام معتمدة
              </span>
            </div>

            {deptError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]"
              >
                {deptError}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
                {departments.map((dept, idx) => (
                  <div
                    key={`${dept}-${idx}`}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    {editingDeptIdx === idx ? (
                      <div className="flex-1 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={editingDeptValue}
                          onChange={(e) => setEditingDeptValue(e.target.value)}
                          aria-label={`تعديل اسم القسم ${dept}`}
                          className="flex-1 min-w-[180px] rounded-lg border border-[#0284C7] px-3 py-1.5 text-sm bg-white focus:outline-2 focus:outline-[#0284C7]/20"
                        />
                        <button
                          type="button"
                          disabled={deptSaving}
                          onClick={() => void handleSaveDepartmentEdit(idx)}
                          className="px-3 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
                        >
                          حفظ
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDeptIdx(null);
                            setEditingDeptValue('');
                            setDeptError(null);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#475569] hover:text-[#0F172A]"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-3">
                          <span className="font-mono-tabular text-xs text-[#475569]">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="font-display text-sm font-bold text-[#0F172A]">
                            {dept}
                          </span>
                        </div>
                        {canEditDepartments && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={deptSaving}
                              onClick={() => {
                                setEditingDeptIdx(idx);
                                setEditingDeptValue(dept);
                                setDeptError(null);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                            >
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>تعديل</span>
                            </button>
                            <button
                              type="button"
                              disabled={deptSaving || departments.length <= 1}
                              onClick={() => void handleDeleteDepartment(idx)}
                              title={
                                departments.length <= 1
                                  ? 'يجب الإبقاء على قسم واحد على الأقل'
                                  : `حذف ${dept}`
                              }
                              aria-label={`حذف قسم ${dept}`}
                              className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </div>

              <div className="lg:col-span-5">
                {canEditDepartments ? (
                  <form
                    onSubmit={handleAddDepartment}
                    className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4"
                  >
                    <h3 className="font-display text-base font-bold text-[#0F172A] border-b border-[#E2E8F0] pb-3">
                      إضافة قسم علمي أو تخصص جديد
                    </h3>
                    <div>
                      <label
                        htmlFor="new-dept-name"
                        className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                      >
                        اسم القسم أو التخصص (عربي)
                      </label>
                      <input
                        id="new-dept-name"
                        type="text"
                        value={newDepartmentName}
                        onChange={(e) => setNewDepartmentName(e.target.value)}
                        placeholder="مثال: الحوسبة السحابية وتطوير الويب"
                        className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={deptSaving}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 transition-colors"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>{deptSaving ? 'جارٍ الحفظ...' : 'إضافة القسم للقائمة المعتمدة'}</span>
                    </button>
                  </form>
                ) : (
                  <div className="p-5 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#475569]">
                    تعديل أقسام الكلية والتخصصات متاح لرئيس الاتحاد ومن يملك إذن «إدارة الهيكلة واللجان المرنة».
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Internal Council Directory + CRUD */}
          <div className="pt-8 border-t border-[#E2E8F0] space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#0284C7]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  دليل أعضاء المجلس المعتمدين ({councilProfiles.length})
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7">
                {councilProfiles.length === 0 ? (
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 text-xs text-[#475569]">
                    لم تُدرج ملفات مكتب المجلس التنفيذي بعد. أضف أول عضو من النموذج المقابل.
                  </div>
                ) : (
                  <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
                    {councilProfiles.map((p) => (
                      <div
                        key={p.id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="font-display text-sm font-bold text-[#0F172A]">
                            {p.name}
                          </div>
                          <div className="text-xs font-semibold text-[#0369A1]">{p.roleTitle}</div>
                          <div className="text-xs text-[#475569]">
                            {p.committeeName} · {p.specialization}
                          </div>
                          <div className="text-[11px] text-[#475569]">
                            الساعات المكتبية: {p.officeHours}
                          </div>
                        </div>

                        {canManageCouncilProfiles && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProfile(p);
                                setCpName(p.name);
                                setCpRoleTitle(p.roleTitle);
                                setCpCommitteeId(p.committeeId);
                                setCpSpec(p.specialization);
                                setCpHours(p.officeHours);
                                setCpBio(p.bio);
                                setCpTasksDone(String(p.tasksCompleted));
                                setCpError(null);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                            >
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>تعديل</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteCouncilProfileAction(p)}
                              className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#B91C1C] hover:bg-[#FEF2F2]"
                              aria-label={`حذف ${p.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5">
                {canManageCouncilProfiles ? (
                  <form
                    onSubmit={handleSaveCouncilProfile}
                    className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3.5"
                  >
                    <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                      <h3 className="font-display text-base font-bold text-[#0F172A]">
                        {editingProfile ? 'تعديل عضو في الدليل' : 'إضافة عضو لدليل المجلس'}
                      </h3>
                      {editingProfile && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProfile(null);
                            setCpName('');
                            setCpRoleTitle('');
                            setCpHours('');
                            setCpBio('');
                            setCpTasksDone('0');
                          }}
                          className="text-xs text-[#475569] hover:underline"
                        >
                          إلغاء
                        </button>
                      )}
                    </div>

                    {cpError && (
                      <div role="alert" className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                        {cpError}
                      </div>
                    )}

                    <div>
                      <label htmlFor="cp-name" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        الاسم الكامل
                      </label>
                      <input
                        id="cp-name"
                        type="text"
                        value={cpName}
                        onChange={(e) => setCpName(e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="cp-role" className="block text-xs font-semibold text-[#0F172A] mb-1">
                          الصفة / المنصب
                        </label>
                        <input
                          id="cp-role"
                          type="text"
                          value={cpRoleTitle}
                          onChange={(e) => setCpRoleTitle(e.target.value)}
                          placeholder="رئيس اللجنة التقنية"
                          className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label htmlFor="cp-comm" className="block text-xs font-semibold text-[#0F172A] mb-1">
                          اللجنة
                        </label>
                        <select
                          id="cp-comm"
                          value={cpCommitteeId}
                          onChange={(e) => setCpCommitteeId(e.target.value)}
                          className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs bg-white"
                        >
                          {committees.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="cp-spec" className="block text-xs font-semibold text-[#0F172A] mb-1">
                          التخصص
                        </label>
                        <input
                          id="cp-spec"
                          type="text"
                          value={cpSpec}
                          onChange={(e) => setCpSpec(e.target.value)}
                          className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label htmlFor="cp-hours" className="block text-xs font-semibold text-[#0F172A] mb-1">
                          الساعات المكتبية
                        </label>
                        <input
                          id="cp-hours"
                          type="text"
                          value={cpHours}
                          onChange={(e) => setCpHours(e.target.value)}
                          placeholder="الأحد والثلاثاء 10–12"
                          className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="cp-bio" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        نبذة مختصرة
                      </label>
                      <textarea
                        id="cp-bio"
                        rows={2}
                        value={cpBio}
                        onChange={(e) => setCpBio(e.target.value)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={cpSaving}
                      className="w-full py-2.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46]"
                    >
                      {cpSaving
                        ? 'جارٍ الحفظ...'
                        : editingProfile
                          ? 'حفظ تعديلات العضو'
                          : 'إضافة للدليل المعتمد'}
                    </button>
                  </form>
                ) : (
                  <div className="p-5 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#475569]">
                    إدارة دليل أعضاء المجلس متاحة لرئيس الاتحاد ونائبه وأمين السر.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Instant Notification Broadcaster */}
      {resolvedSubTab === 'broadcast' && (
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 max-w-2xl space-y-5">
          <div className="border-b border-[#E2E8F0] pb-4">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              إرسال تنبيه فوري لجميع الطلاب المسجلين
            </h2>
            <p className="text-sm text-[#475569] mt-1">
              يصل التنبيه فورياً عبر المزامنة اللحظية إلى جميع مستخدمي المنصة أو أعضاء المجلس.
            </p>
          </div>

          {!canBroadcastNotification(userRole) ? (
            <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#475569]">
              صلاحية إرسال التنبيهات الفورية متاحة لرؤساء اللجان والأمانة العامة ورئيس الاتحاد فقط.
            </div>
          ) : (
            <form onSubmit={handleBroadcastSubmit} className="space-y-4">
              {notifError && (
                <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                  {notifError}
                </div>
              )}

              <div>
                <label htmlFor="notif-title" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  عنوان التنبيه
                </label>
                <input
                  id="notif-title"
                  type="text"
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                  placeholder="مثال: تعميم عاجل بخصوص مواعيد تسليم المشاريع"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="notif-cat" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    التصنيف
                  </label>
                  <select
                    id="notif-cat"
                    value={notifCategory}
                    onChange={(e) => setNotifCategory(e.target.value as NotificationCategory)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  >
                    <option value="تنبيه أكاديمي">تنبيه أكاديمي</option>
                    <option value="فعالية جديدة">فعالية جديدة</option>
                    <option value="تعميم إداري">تعميم إداري</option>
                    <option value="تحديث مهمة">تحديث مهمة</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="notif-aud" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    الفئة المستهدفة
                  </label>
                  <select
                    id="notif-aud"
                    value={notifAudience}
                    onChange={(e) =>
                      setNotifAudience(
                        e.target.value as
                          | 'all_students'
                          | 'members_only'
                          | 'council_only'
                          | 'initiative_participants'
                      )
                    }
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  >
                    <option value="members_only">أعضاء الاتحاد المعتمدون فقط</option>
                    <option value="initiative_participants">مشاركو مبادرة أو دورة محددة فقط</option>
                    <option value="council_only">أعضاء المجلس فقط</option>
                    <option value="all_students">جميع الطلبة والزوار (عام)</option>
                  </select>
                </div>
              </div>

              {notifAudience === 'initiative_participants' && (
                <div>
                  <label htmlFor="notif-init" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    اختر المبادرة المستهدفة (يصل التنبيه لمشاركيها فقط قبل انتهائها)
                  </label>
                  <select
                    id="notif-init"
                    value={notifInitiativeId}
                    onChange={(e) => setNotifInitiativeId(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  >
                    {initiatives
                      .filter((i) => i.status !== 'ended')
                      .map((ini) => (
                        <option key={ini.id} value={ini.id}>
                          {ini.title} ({ini.category})
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="notif-body" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  نص التنبيه
                </label>
                <textarea
                  id="notif-body"
                  rows={3}
                  value={notifBody}
                  onChange={(e) => setNotifBody(e.target.value)}
                  placeholder="اكتب محتوى التنبيه بوضوح وإيجاز..."
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifUrgent}
                  onChange={(e) => setNotifUrgent(e.target.checked)}
                  className="rounded border-[#CBD5E1]"
                />
                <span>تمييز كتنبيه عاجل يظهر بشريط الإشعارات الفوري</span>
              </label>

              <div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46] transition-colors"
                >
                  {submitting ? 'جارٍ الإرسال...' : 'إرسال التنبيه الفوري'}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* TAB 4: Membership Approvals, President Open/Close, Committee Assignment & Profile Change Requests */}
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
          onFeedback={setStatusFeedback}
        />
      )}

      {/* TAB 5: Official Full Cards Print & Lost Card Replacement Desk */}
      {resolvedSubTab === 'cards_print' && (
        <OfficialCardsPrintTab
          userUid={userUid}
          userRole={userRole}
          grantedPermissions={grantedPermissions}
          allUsers={allUsers}
          allRoles={allRoles}
          lostCardRequests={lostCardRequests}
          onFeedback={setStatusFeedback}
        />
      )}

      {/* TAB 6: RBAC Matrix, President Lock, 14-Day 3-Member Safety Valve & Secret Recovery */}
      {resolvedSubTab === 'rbac' && (
        <div className="space-y-8">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              مصفوفة الأدوار، حماية الرئاسة، وصمام الأمان الثلاثي (14 يوماً)
            </h2>
            <p className="text-sm text-[#475569] mt-1">
              لا يُعدَّل حساب رئيس الاتحاد ولا يُحذف إلا من الرئيس نفسه فقط، مع وجود صمام أمان ثلاثي بعد 14 يوماً من عدم النشاط وبروتوكول استرداد سري مشفر.
            </p>
          </div>

          {rbacError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C] flex items-center justify-between gap-3"
            >
              <span>{rbacError}</span>
              <button
                type="button"
                onClick={() => setRbacError(null)}
                aria-label="إغلاق التنبيه"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Safety-Valve Governance & Emergency Secret Panel */}
          <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div className="flex items-center gap-2.5">
                <Lock className="w-5 h-5 text-[#0369A1]" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    حماية حساب الرئيس وصمام الأمان الثلاثي
                  </h3>
                  <p className="text-xs text-[#475569]">
                    يُفعّل التصويت الثلاثي تلقائياً فقط عند انقطاع نشاط الرئيس لمدة 14 يوماً متصلة.
                  </p>
                </div>
              </div>
              <span
                className={`text-xs font-semibold font-mono-tabular ${
                  safetyValveEval.inactivity.isInactive14Days
                    ? 'text-[#B45309]'
                    : 'text-[#047857]'
                }`}
              >
                {safetyValveEval.inactivity.isInactive14Days
                  ? `غير نشط منذ ${safetyValveEval.inactivity.inactiveDays} يوماً — التصويت مفعّل`
                  : `نشط (متبقي ${safetyValveEval.inactivity.remainingDays} يوم من أصل 14 يوماً)`}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Resolved 3 Electors List */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-[#0F172A]">
                  أعضاء صمام الأمان الثلاثة المعتمدون للتصويت ({safetyValveEval.electors.length} / 3):
                </div>
                {safetyValveEval.electors.length === 0 ? (
                  <p className="text-xs text-[#475569]">
                    لا توجد حسابات إدارية مساعدة نشطة حالياً لتشكيل صمام الأمان.
                  </p>
                ) : (
                  <div className="border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0]">
                    {safetyValveEval.electors.map((el, idx) => (
                      <div key={el.uid} className="p-3 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <span className="font-mono-tabular text-[#475569] ml-2">
                            {idx + 1}.
                          </span>
                          <strong className="text-[#0F172A]">
                            {el.displayName || el.uid}
                          </strong>
                          <span className="text-[#475569] mr-2">
                            ({getRoleLabel(el.role)})
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-[#0369A1]">
                          {el.source === 'selected' ? 'مختار من الرئيس' : `تلقائي (${el.permissionCount} أذونات)`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {userRole === 'super_admin' && (
                  <div className="pt-3 border-t border-[#E2E8F0] space-y-2.5">
                    <div className="text-xs font-semibold text-[#0F172A]">
                      تحديد أو تعديل أمناء صمام الأمان (اختياري — بحد أقصى 3 حسابات):
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {allUsers
                        .filter(
                          (u) =>
                            u.membershipStatus === 'active' &&
                            allRoles.find((r) => r.uid === u.uid)?.role !== 'super_admin'
                        )
                        .map((u) => {
                          const checked = guardianDraftUids.includes(u.uid);
                          const disabled = !checked && guardianDraftUids.length >= 3;
                          return (
                            <label
                              key={u.uid}
                              className={`inline-flex items-center gap-1.5 text-xs border rounded-lg px-2.5 py-1.5 cursor-pointer ${
                                checked
                                  ? 'border-[#047857] bg-[#ECFDF5] text-[#0F172A]'
                                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
                              } ${disabled ? 'opacity-45 cursor-not-allowed' : ''}`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={disabled}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setGuardianDraftUids((prev) =>
                                      Array.from(new Set([...prev, u.uid])).slice(0, 3)
                                    );
                                  } else {
                                    setGuardianDraftUids((prev) =>
                                      prev.filter((id) => id !== u.uid)
                                    );
                                  }
                                }}
                                className="rounded border-[#CBD5E1]"
                              />
                              <span>{u.fullName}</span>
                            </label>
                          );
                        })}
                    </div>
                    <button
                      type="button"
                      disabled={savingGuardians}
                      onClick={() => void handleSaveGuardiansAction()}
                      className="px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
                    >
                      {savingGuardians ? 'جارٍ الحفظ...' : 'حفظ أمناء صمام الأمان'}
                    </button>
                  </div>
                )}
              </div>

              {/* Right Column: Emergency Secret Recovery Setup (President) OR Active 14-Day Voting Box */}
              <div className="space-y-4">
                {userRole === 'super_admin' && (
                  <form
                    onSubmit={handleSetEmergencyKeySubmit}
                    className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
                        <KeyRound className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
                        <span>رمز الاسترداد السري للطوارئ (تشفير SHA-256)</span>
                      </div>
                      <span
                        className={`text-[11px] font-semibold ${
                          safetyValveGovernance?.isRecoveryConfigured
                            ? 'text-[#047857]'
                            : 'text-[#B45309]'
                        }`}
                      >
                        {safetyValveGovernance?.isRecoveryConfigured
                          ? 'مفعّل ومحفوظ'
                          : 'غير مضبوط بعد'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#475569] leading-relaxed">
                      يُتيح هذا الرمز استلام كامل صلاحيات رئيس الاتحاد عند فقدان الحساب دون الحاجة لانتظار 14 يوماً. يُخزن كقيمة مشفرة ولا يُكشف نصه الأصلي في قاعدة البيانات.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="password"
                        dir="ltr"
                        value={emergencyPassphraseInput}
                        onChange={(e) => setEmergencyPassphraseInput(e.target.value)}
                        placeholder="عبارة سرية جديدة (8+ خانات)"
                        className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono-tabular text-left"
                      />
                      <input
                        type="password"
                        dir="ltr"
                        value={emergencyConfirmInput}
                        onChange={(e) => setEmergencyConfirmInput(e.target.value)}
                        placeholder="تأكيد العبارة السرية"
                        className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono-tabular text-left"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingEmergencyKey}
                      className="px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46]"
                    >
                      {savingEmergencyKey
                        ? 'جارٍ التشفير والحفظ...'
                        : safetyValveGovernance?.isRecoveryConfigured
                          ? 'تحديث رمز الاسترداد السري'
                          : 'تعيين رمز الاسترداد السري'}
                    </button>
                  </form>
                )}

                {safetyValveEval.inactivity.isInactive14Days && safetyValveEval.allowed && (
                  <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#92400E]">
                      <Vote className="w-4 h-4" aria-hidden="true" />
                      <span>صندوق تصويت صمام الأمان (بعد 14 يوماً من عدم النشاط)</span>
                    </div>
                    <p className="text-xs text-[#92400E] leading-relaxed">
                      بصفتك أحد أعضاء صمام الأمان الثلاثة، يمكنك التصويت لتنصيب رئيس جديد للاتحاد. يتحقق النصاب عند موافقة{' '}
                      <strong className="font-mono-tabular">
                        {safetyValveEval.quorum.requiredVotes}
                      </strong>{' '}
                      من الأعضاء.
                    </p>
                    {safetyValveGovernance?.activeVote && (
                      <div className="p-2.5 rounded-lg bg-white border border-[#FDE68A] text-xs space-y-1">
                        <div>
                          المرشح الحالي:{' '}
                          <strong className="text-[#0F172A]">
                            {safetyValveGovernance.activeVote.proposedPresidentName}
                          </strong>
                        </div>
                        <div className="font-mono-tabular text-[#0369A1]">
                          الأصوات المسجلة: {safetyValveEval.quorum.currentVotes} /{' '}
                          {safetyValveEval.quorum.requiredVotes}
                        </div>
                      </div>
                    )}
                    {userUid && safetyValveEval.quorum.voterUids.includes(userUid) ? (
                      <div className="p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#047857]">
                        تم تسجيل صوتك في صمام الأمان بنجاح — بانتظار استكمال النصاب من بقية الأعضاء.
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row gap-2">
                        <select
                          aria-label="اختيار المرشح لرئاسة الاتحاد"
                          value={
                            voteCandidateUid ||
                            safetyValveGovernance?.activeVote?.proposedPresidentUid ||
                            ''
                          }
                          onChange={(e) => setVoteCandidateUid(e.target.value)}
                          className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs"
                        >
                          <option value="">اختر المرشح لتنصيبه رئيساً...</option>
                          {allUsers
                            .filter(
                              (u) =>
                                u.membershipStatus === 'active' &&
                                allRoles.find((r) => r.uid === u.uid)?.role !== 'super_admin'
                            )
                            .map((u) => (
                              <option key={u.uid} value={u.uid}>
                                {u.fullName}
                              </option>
                            ))}
                        </select>
                        <button
                          type="button"
                          disabled={castingVote}
                          onClick={() => void handleCastSafetyValveVoteAction()}
                          className="px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] whitespace-nowrap"
                        >
                          {castingVote ? 'جارٍ التصويت...' : 'تصويت لتنصيب الرئيس'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>

          <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto">
            <table className="w-full text-right text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] font-semibold text-[#475569]">
                  <th className="py-3.5 px-5">الدور الإداري</th>
                  <th className="py-3.5 px-3">البطاقة الرقمية</th>
                  <th className="py-3.5 px-3">ردود رسمية</th>
                  <th className="py-3.5 px-3">متابعة المهام</th>
                  <th className="py-3.5 px-3">إسناد المهام</th>
                  <th className="py-3.5 px-3">نشر الفعاليات</th>
                  <th className="py-3.5 px-3">بث التنبيهات</th>
                  <th className="py-3.5 px-3">اعتماد العضوية</th>
                  <th className="py-3.5 px-3">منح الأذونات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {ROLE_PERMISSIONS_MATRIX.map((row) => (
                  <tr
                    key={row.role}
                    className={row.role === userRole ? 'bg-[#ECFDF5]/60' : 'hover:bg-[#F8FAFC]'}
                  >
                    <td className="py-3.5 px-5 font-semibold text-[#0F172A]">
                      {row.label}
                      {row.role === userRole && (
                        <span className="mr-2 text-[#047857]">(دورك الحالي)</span>
                      )}
                    </td>
                    {[
                      row.permissions.digitalCard,
                      row.permissions.officialReplies,
                      row.permissions.viewTasks,
                      row.permissions.createAssignTasks,
                      row.permissions.publishEvents,
                      row.permissions.broadcastAlerts,
                      row.permissions.approveMemberships,
                      row.permissions.manageRoles,
                    ].map((allowed, idx) => (
                      <td key={idx} className="py-3.5 px-3 font-medium">
                        <span className={allowed ? 'text-[#047857]' : 'text-[#475569]'}>
                          {allowed ? 'متاح' : '—'}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {canAssignRoles(userRole) && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <UserCog className="w-5 h-5 text-[#0284C7]" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold text-[#0F172A]">
                    تعيين الأدوار والأذونات المخصصة للأعضاء (صلاحية رئيس الاتحاد)
                  </h3>
                </div>
                {allUsers.length > 0 && (
                  <div className="relative w-full sm:w-64">
                    <Search
                      className="w-4 h-4 text-[#475569] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={rbacSearch}
                      onChange={(e) => setRbacSearch(e.target.value)}
                      placeholder="بحث بالاسم أو البريد أو القيد..."
                      aria-label="بحث في قائمة الأعضاء والأدوار"
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white pr-9 pl-3 py-1.5 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                    />
                  </div>
                )}
              </div>

              {allUsers.length === 0 ? (
                <p className="text-xs text-[#475569]">
                  سيظهر الأعضاء هنا بمجرد تسجيلهم وتقديمهم لطلبات العضوية.
                </p>
              ) : (() => {
                const filteredRbacUsers = allUsers.filter((u) => {
                  const q = rbacSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    u.fullName.toLowerCase().includes(q) ||
                    u.email.toLowerCase().includes(q) ||
                    u.studentId.toLowerCase().includes(q) ||
                    (u.username ?? '').toLowerCase().includes(q)
                  );
                });
                const displayedRbacUsers = filteredRbacUsers.slice(0, visibleRbacLimit);

                return (
                <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
                  {displayedRbacUsers.map((u) => {
                    const roleDoc = allRoles.find((r) => r.uid === u.uid);
                    const currentRole: UserRole = roleDoc?.role ?? 'student';
                    const currentPerms: PermissionKey[] = roleDoc?.grantedPermissions ?? [];
                    const otherSuperAdminsCount = allRoles.filter(
                      (r) => r.role === 'super_admin' && r.uid !== u.uid
                    ).length;
                    const isProtectedSolePresident =
                      currentRole === 'super_admin' && otherSuperAdminsCount === 0;
                    const presidentSelfLock = canEditPresidentAccount({
                      actorUid: userUid,
                      targetUid: u.uid,
                      targetRole: currentRole,
                    });

                    const deleteCheck = canDeleteUserAccount({
                      actorRole: userRole,
                      actorUid: userUid,
                      targetUid: u.uid,
                      targetRole: currentRole,
                      allRoles,
                    });

                    return (
                      <div key={u.uid} className="p-5 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="font-display text-sm font-bold text-[#0F172A]">
                              {u.fullName}
                            </div>
                            <div className="font-mono-tabular text-xs text-[#475569]">
                              {u.email}
                            </div>
                            {currentRole === 'super_admin' && (
                              <div
                                className={`text-[11px] font-medium ${
                                  !presidentSelfLock.allowed || isProtectedSolePresident
                                    ? 'text-[#B45309]'
                                    : 'text-[#047857]'
                                }`}
                              >
                                {!presidentSelfLock.allowed
                                  ? presidentSelfLock.reason
                                  : isProtectedSolePresident
                                    ? 'منصب محمي: لا يمكن تغيير صفة رئيس الاتحاد إلا بعد ترقية حساب آخر إلى «رئيس الاتحاد / المشرف العام» أولاً.'
                                    : 'حسابك الشخصي بصلاحية الرئيس؛ يوجد رئيس آخر ويمكنك التعديل بأمان.'}
                              </div>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <select
                              aria-label={`تعديل دور ${u.fullName}`}
                              disabled={!presidentSelfLock.allowed}
                              value={currentRole}
                              onChange={(e) =>
                                void handleRoleAndPermsUpdate(
                                  u,
                                  e.target.value as UserRole,
                                  currentPerms,
                                  roleDoc?.committeeId
                                )
                              }
                              className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs bg-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <option value="student" disabled={isProtectedSolePresident}>
                                طالب مسجل
                              </option>
                              <option value="council_member" disabled={isProtectedSolePresident}>
                                عضو مجلس الاتحاد
                              </option>
                              <option value="committee_head" disabled={isProtectedSolePresident}>
                                رئيس لجنة متخصصة
                              </option>
                              <option value="executive" disabled={isProtectedSolePresident}>
                                نائب الرئيس / أمين السر
                              </option>
                              <option value="super_admin">رئيس الاتحاد / المشرف العام</option>
                            </select>

                            {(currentRole === 'committee_head' ||
                              currentRole === 'council_member') && (
                              <select
                                aria-label={`لجنة ${u.fullName}`}
                                value={roleDoc?.committeeId ?? ''}
                                onChange={(e) =>
                                  void handleRoleAndPermsUpdate(
                                    u,
                                    currentRole,
                                    currentPerms,
                                    e.target.value
                                  )
                                }
                                className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs bg-white text-[#0F172A]"
                              >
                                <option value="">لجنة عامة (دون حصر)</option>
                                {sortedCommittees.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.name}
                                  </option>
                                ))}
                              </select>
                            )}

                            {currentRole === 'executive' && (
                              <button
                                type="button"
                                disabled={!presidentSelfLock.allowed}
                                onClick={() =>
                                  void handleRoleAndPermsUpdate(
                                    u,
                                    'executive',
                                    [
                                      'membership_approvals',
                                      'manage_committees',
                                      'confidential_support',
                                      'print_official_cards',
                                      'official_docs',
                                      'templates',
                                    ],
                                    roleDoc?.committeeId
                                  )
                                }
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1] text-xs font-semibold hover:bg-[#E0F2FE] disabled:opacity-40 whitespace-nowrap"
                              >
                                <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>تفعيل صلاحيات النائب القياسية</span>
                              </button>
                            )}

                            {userRole === 'super_admin' && (
                              <button
                                type="button"
                                disabled={!deleteCheck.allowed || deletingUid === u.uid}
                                title={deleteCheck.reason ?? `حذف حساب ${u.fullName}`}
                                onClick={() => void handleDeleteUserAccountFromRbac(u)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#FECACA] bg-white text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{deletingUid === u.uid ? 'جارٍ الحذف...' : 'حذف الحساب'}</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[#E2E8F0]">
                          <div className="text-[11px] font-semibold text-[#475569] mb-2">
                            الأذونات الخاصة الممنوحة من رئيس الاتحاد:
                          </div>
                          <div className="flex flex-wrap gap-2.5">
                            {PERMISSION_DEFINITIONS.map((permDef) => {
                              const checked =
                                currentRole === 'super_admin' ||
                                currentPerms.includes(permDef.key);
                              return (
                                <label
                                  key={permDef.key}
                                  className="inline-flex items-center gap-1.5 text-xs text-[#0F172A] cursor-pointer bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-1.5"
                                  title={permDef.description}
                                >
                                  <input
                                    type="checkbox"
                                    disabled={
                                      currentRole === 'super_admin' ||
                                      !presidentSelfLock.allowed
                                    }
                                    checked={checked}
                                    onChange={(e) => {
                                      const nextPerms = e.target.checked
                                        ? Array.from(new Set([...currentPerms, permDef.key]))
                                        : currentPerms.filter((p) => p !== permDef.key);
                                      void handleRoleAndPermsUpdate(
                                        u,
                                        currentRole,
                                        nextPerms,
                                        roleDoc?.committeeId
                                      );
                                    }}
                                    className="rounded border-[#CBD5E1]"
                                  />
                                  <span>{permDef.label}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {filteredRbacUsers.length > visibleRbacLimit && (
                    <div className="p-4 bg-[#F8FAFC] flex items-center justify-between gap-3 text-xs">
                      <span className="text-[#475569]">
                        عرض {displayedRbacUsers.length} من أصل {filteredRbacUsers.length} حساب
                      </span>
                      <button
                        type="button"
                        onClick={() => setVisibleRbacLimit((prev) => prev + 20)}
                        className="px-3.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                      >
                        عرض المزيد (+20)
                      </button>
                    </div>
                  )}
                </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* TAB 7: Shareable Union Plan (President Only) */}
      {resolvedSubTab === 'union_plan' && userRole === 'super_admin' && (
        <UnionPlanSection
          unionSettings={unionSettings}
          departments={departments}
          committees={committees}
          taskForces={taskForces}
          initiatives={initiatives}
          safetyValveGovernance={safetyValveGovernance}
          allUsers={allUsers}
          allRoles={allRoles}
          report={report}
          presidentName={presidentName}
          canPersistBrand={userRole === 'super_admin'}
          userUid={userUid}
        />
      )}
    </div>
  );
}
