/**
 * مساحة فريق الاتحاد · إدارة الاتحاد وتخصيص البوابة
 * أبرز الصادرات: DashboardRbacSafetyTab
 */
import {
  KeyRound,
  Lock,
  Search,
  Sparkles,
  Trash2,
  UserCog,
  UserPlus,
  Vote,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  assignUserRoleAndPermissions,
  castSafetyValveVote,
  deleteUserAccount,
  saveSafetyValveGuardians,
  setEmergencyRecoveryKey,
} from '../../core/services/itsuService';
import type {
  AcademicEvent,
  AuditLogEntry,
  BudgetEntry,
  Committee,
  CouncilTask,
  Initiative,
  PermissionKey,
  RoleAssignment,
  SafetyValveGovernance,
  UnionSettings,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import {
  canAssignRoles,
  canChangeUserRole,
  canDeleteUserAccount,
  canEditPresidentAccount,
  canParticipateInSafetyValveVote,
  getRoleLabel,
  PERMISSION_DEFINITIONS,
  PERMISSION_PRESETS,
  type PermissionPreset,
  ROLE_PERMISSIONS_MATRIX,
} from '../../utils/rbac/rbac';
import { useConfirm } from '../../core/ui/ConfirmDialog';
import { EvaluationDatabaseCard } from './EvaluationDatabaseCard';
import { OperationalReadinessCard } from './OperationalReadinessCard';

interface DashboardRbacSafetyTabProps {
  userUid: string | null;
  userRole: UserRole;
  allUsers: UserProfile[];
  allRoles: RoleAssignment[];
  committees: Committee[];
  unionSettings?: UnionSettings;
  initiatives?: Initiative[];
  events?: AcademicEvent[];
  tasks?: CouncilTask[];
  budgetEntries?: BudgetEntry[];
  auditLogs?: AuditLogEntry[];
  safetyValveGovernance: SafetyValveGovernance | null;
  safetyValveEval: ReturnType<typeof canParticipateInSafetyValveVote>;
  onFeedback: (msg: string) => void;
}

export function DashboardRbacSafetyTab({
  userUid,
  userRole,
  allUsers,
  allRoles,
  committees,
  unionSettings,
  initiatives = [],
  events = [],
  tasks = [],
  budgetEntries = [],
  auditLogs = [],
  safetyValveGovernance,
  safetyValveEval,
  onFeedback,
}: DashboardRbacSafetyTabProps) {
  const confirm = useConfirm();
  const [rbacError, setRbacError] = useState<string | null>(null);
  const [rbacSearch, setRbacSearch] = useState('');
  const [visibleRbacLimit, setVisibleRbacLimit] = useState(20);
  const [deletingUid, setDeletingUid] = useState<string | null>(null);

  const [guardianDraftUids, setGuardianDraftUids] = useState<string[]>(
    safetyValveGovernance?.selectedGuardianUids ?? []
  );
  const [savingGuardians, setSavingGuardians] = useState(false);
  const [emergencyPassphraseInput, setEmergencyPassphraseInput] = useState('');
  const [emergencyConfirmInput, setEmergencyConfirmInput] = useState('');
  const [savingEmergencyKey, setSavingEmergencyKey] = useState(false);
  const [voteCandidateUid, setVoteCandidateUid] = useState('');
  const [castingVote, setCastingVote] = useState(false);

  useEffect(() => {
    setVisibleRbacLimit(20);
  }, [rbacSearch]);

  useEffect(() => {
    setGuardianDraftUids(safetyValveGovernance?.selectedGuardianUids ?? []);
  }, [safetyValveGovernance?.selectedGuardianUids]);

  const sortedCommittees = committees.slice().sort((a, b) => a.order - b.order);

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
      nextRole === 'committee_head' ||
      nextRole === 'committee_deputy' ||
      nextRole === 'council_member'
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
      const targetCommitteeName = resolvedCommitteeId
        ? committees.find((c) => c.id === resolvedCommitteeId)?.name
        : undefined;
      await assignUserRoleAndPermissions({
        targetUid: targetUser.uid,
        targetName: targetUser.fullName,
        targetDepartment: targetUser.department,
        targetCommitteeInterest: targetUser.committeeInterest,
        targetCommitteeName,
        targetMembershipStatus: targetUser.membershipStatus,
        role: nextRole,
        grantedPermissions: nextPermissions,
        committeeId: resolvedCommitteeId,
        assignedByUid: userUid,
        handoffToUid: check.handoffToUid,
      });
      onFeedback('تم حفظ الدور الإداري والأذونات المخصصة بنجاح.');
    } catch (error) {
      setRbacError(formatFirestoreUiError(error, 'تعذر تحديث الدور الإداري.'));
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
      onFeedback(`تم حذف حساب «${targetUser.fullName}» وتنظيف جميع سجلاته بنجاح.`);
    } catch (error) {
      setRbacError(formatFirestoreUiError(error, 'تعذر حذف الحساب.'));
    } finally {
      setDeletingUid(null);
    }
  };

  const handleSaveGuardiansAction = async () => {
    if (!userUid || userRole !== 'super_admin') return;
    setRbacError(null);
    const primaryUid = safetyValveEval.inactivity.primaryPresidentUid ?? userUid;
    const confirmed = await confirm({
      title: 'تأكيد حفظ مسؤولي استمرارية الرئاسة',
      message:
        guardianDraftUids.length > 0
          ? `سيتم اعتماد ${guardianDraftUids.length} حساباً للتصويت عند غياب نشاط الرئيس لأكثر من 14 يوماً.`
          : 'عند ترك القائمة فارغة، سيتم اختيار أعلى 3 حسابات صلاحيات تلقائياً للتصويت عند غياب نشاط الرئيس لمدة 14 يوماً.',
      confirmLabel: 'حفظ القائمة',
    });
    if (!confirmed) return;
    setSavingGuardians(true);
    try {
      await saveSafetyValveGuardians({
        primaryPresidentUid: primaryUid,
        selectedGuardianUids: guardianDraftUids,
        updatedByUid: userUid,
      });
      onFeedback('تم حفظ قائمة مسؤولي استمرارية الرئاسة (14 يوماً) بنجاح.');
    } catch (err) {
      setRbacError(formatFirestoreUiError(err, 'تعذر حفظ قائمة مسؤولي استمرارية الرئاسة.'));
    } finally {
      setSavingGuardians(false);
    }
  };

  const handleSetEmergencyKeySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid || userRole !== 'super_admin') return;
    setRbacError(null);
    if (emergencyPassphraseInput.trim().length < 12) {
      setRbacError('عبارة الاسترداد السرية يجب أن لا تقل عن 12 خانة.');
      return;
    }
    if (emergencyPassphraseInput !== emergencyConfirmInput) {
      setRbacError('تأكيد رمز الاسترداد السري غير مطابق.');
      return;
    }
    const confirmed = await confirm({
      title: 'تأكيد حفظ رمز الاسترداد السري للرئاسة',
      message:
        'سيتم تشفير العبارة السرية وحفظها في خزنة الطوارئ لاسترداد صلاحيات الرئيس عند فقدان الحساب. احفظها في مكان آمن لأنها لن تُعرض مجدداً.',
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
      onFeedback('تم تعيين وتشفير رمز الاسترداد السري للطوارئ بنجاح.');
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
    const candidateName = candidateUser?.fullName || candidateRole?.displayName || chosenUid;

    const confirmed = await confirm({
      title: 'تأكيد التصويت على استمرارية الرئاسة',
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
      onFeedback(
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

  const [promoteCandidateUid, setPromoteCandidateUid] = useState('');
  const [promoteCommitteeId, setPromoteCommitteeId] = useState('');

  const matchesSearch = (u: UserProfile) => {
    const q = rbacSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.studentId.toLowerCase().includes(q) ||
      (u.username ?? '').toLowerCase().includes(q)
    );
  };

  const leaderUsers = allUsers.filter((u) => {
    const r = allRoles.find((item) => item.uid === u.uid);
    const isElevated = Boolean(
      (r && r.role !== 'student') || (r?.grantedPermissions && r.grantedPermissions.length > 0)
    );
    return isElevated && matchesSearch(u);
  });

  const regularStudentUsers = allUsers.filter((u) => {
    const r = allRoles.find((item) => item.uid === u.uid);
    const isRegular = !r || (r.role === 'student' && (r.grantedPermissions?.length ?? 0) === 0);
    return isRegular && u.membershipStatus === 'active';
  });

  const filteredRegularUsers = regularStudentUsers.filter(matchesSearch);
  const displayedLeaderUsers = leaderUsers.slice(0, visibleRbacLimit);

  const handleApplyPreset = async (
    targetUser: UserProfile,
    preset: PermissionPreset,
    committeeOverride?: string
  ) => {
    const existingRoleDoc = allRoles.find((r) => r.uid === targetUser.uid);
    await handleRoleAndPermsUpdate(
      targetUser,
      preset.recommendedRole,
      preset.permissions,
      committeeOverride !== undefined ? committeeOverride : existingRoleDoc?.committeeId
    );
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          الأدوار والصلاحيات، واستمرارية الرئاسة عند الغياب (14 يوماً)
        </h2>
        <p className="text-sm text-[#475569] dark:text-[#CBD5E1] mt-1">
          لا يُعدَّل حساب رئيس الاتحاد ولا يُحذف إلا من الرئيس نفسه، مع خيار تصويت لـ 3 مسؤولين بعد 14 يوماً من عدم النشاط ورمز استرداد احتياطي.
        </p>
      </div>

      {rbacError && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] flex items-center justify-between gap-3"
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

      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#203959] pb-4">
          <div className="flex items-center gap-2.5">
            <Lock className="w-5 h-5 text-[#0369A1] dark:text-[#38BDF8]" aria-hidden="true" />
            <div>
              <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                حماية حساب الرئيس واستمرارية الرئاسة
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                يُفعّل التصويت تلقائياً فقط عند غياب نشاط الرئيس لمدة 14 يوماً متصلة.
              </p>
            </div>
          </div>
          <span
            className={`text-xs font-semibold font-mono-tabular ${
              safetyValveEval.inactivity.isInactive14Days ? 'text-[#B45309] dark:text-[#FBBF24]' : 'text-[#047857] dark:text-[#34D399]'
            }`}
          >
            {safetyValveEval.inactivity.isInactive14Days
              ? `غير نشط منذ ${safetyValveEval.inactivity.inactiveDays} يوماً — التصويت مفعّل`
              : `نشط (متبقي ${safetyValveEval.inactivity.remainingDays} يوم من أصل 14 يوماً)`}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              مسؤولو استمرارية الرئاسة المعتمدون للتصويت ({safetyValveEval.electors.length} / 3):
            </div>
            {safetyValveEval.electors.length === 0 ? (
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                لا توجد حسابات إدارية مساعدة نشطة حالياً لإعداد قائمة الاستمرارية.
              </p>
            ) : (
              <div className="border border-[#E2E8F0] dark:border-[#203959] rounded-lg divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                {safetyValveEval.electors.map((el, idx) => (
                  <div key={el.uid} className="p-3 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="font-mono-tabular text-[#475569] dark:text-[#94A3B8] ml-2">{idx + 1}.</span>
                      <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{el.displayName || el.uid}</strong>
                      <span className="text-[#475569] dark:text-[#CBD5E1] mr-2">({getRoleLabel(el.role)})</span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                      {el.source === 'selected'
                        ? 'مختار من الرئيس'
                        : `تلقائي (${el.permissionCount} أذونات)`}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {userRole === 'super_admin' && (
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#203959] space-y-2.5">
                <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  تحديد أو تعديل مسؤولي الاستمرارية (اختياري — بحد أقصى 3 حسابات):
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
                              ? 'border-[#047857] dark:border-[#155E4B] bg-[#ECFDF5] dark:bg-[#0B2922] text-[#0F172A] dark:text-[#F1F5F9]'
                              : 'border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1]'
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
                                setGuardianDraftUids((prev) => prev.filter((id) => id !== u.uid));
                              }
                            }}
                            className="rounded border-[#CBD5E1] dark:border-[#334155]"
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
                  className="px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
                >
                  {savingGuardians ? 'جارٍ الحفظ...' : 'حفظ القائمة'}
                </button>
              </div>
            )}
          </div>

          <div className="space-y-4">
            {userRole === 'super_admin' && (
              <form
                onSubmit={handleSetEmergencyKeySubmit}
                className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    <KeyRound className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
                    <span>رمز الاسترداد السري للطوارئ (تشفير SHA-256)</span>
                  </div>
                  <span
                    className={`text-[11px] font-semibold ${
                      safetyValveGovernance?.isRecoveryConfigured
                        ? 'text-[#047857] dark:text-[#34D399]'
                        : 'text-[#B45309] dark:text-[#FBBF24]'
                    }`}
                  >
                    {safetyValveGovernance?.isRecoveryConfigured
                      ? 'مفعّل ومحفوظ'
                      : 'غير مضبوط بعد'}
                  </span>
                </div>
                <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                  يُتيح هذا الرمز استلام كامل صلاحيات رئيس الاتحاد عند فقدان الحساب دون الحاجة لانتظار 14 يوماً. يُخزن كقيمة مشفرة ولا يُكشف نصه الأصلي في قاعدة البيانات.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="password"
                    dir="ltr"
                    value={emergencyPassphraseInput}
                    onChange={(e) => setEmergencyPassphraseInput(e.target.value)}
                    placeholder="عبارة سرية جديدة (8+ خانات)"
                    className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular text-left"
                  />
                  <input
                    type="password"
                    dir="ltr"
                    value={emergencyConfirmInput}
                    onChange={(e) => setEmergencyConfirmInput(e.target.value)}
                    placeholder="تأكيد العبارة السرية"
                    className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular text-left"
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
              <div className="p-4 rounded-xl bg-[#FFFBEB] dark:bg-[#2E210A] border border-[#FDE68A] dark:border-[#78350F] space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#92400E] dark:text-[#FDE68A]">
                  <Vote className="w-4 h-4" aria-hidden="true" />
                  <span>التصويت على استمرارية الرئاسة (بعد 14 يوماً من عدم النشاط)</span>
                </div>
                <p className="text-xs text-[#92400E] dark:text-[#FDE68A] leading-relaxed">
                  بصفتك أحد المسؤولين المعتمدين، يمكنك التصويت لتكليف رئيس جديد للاتحاد. يتحقق النصاب عند موافقة{' '}
                  <strong className="font-mono-tabular">
                    {safetyValveEval.quorum.requiredVotes}
                  </strong>{' '}
                  من الأعضاء.
                </p>
                {safetyValveGovernance?.activeVote && (
                  <div className="p-2.5 rounded-lg bg-white dark:bg-[#0E1C2F] border border-[#FDE68A] dark:border-[#78350F] text-xs space-y-1">
                    <div className="dark:text-[#CBD5E1]">
                      المرشح الحالي:{' '}
                      <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                        {safetyValveGovernance.activeVote.proposedPresidentName}
                      </strong>
                    </div>
                    <div className="font-mono-tabular text-[#0369A1] dark:text-[#38BDF8]">
                      الأصوات المسجلة: {safetyValveEval.quorum.currentVotes} /{' '}
                      {safetyValveEval.quorum.requiredVotes}
                    </div>
                  </div>
                )}
                {userUid && safetyValveEval.quorum.voterUids.includes(userUid) ? (
                  <div className="p-3 rounded-lg bg-[#ECFDF5] dark:bg-[#0B2922] border border-[#A7F3D0] dark:border-[#155E4B] text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                    تم تسجيل صوتك بنجاح — بانتظار استكمال النصاب من بقية المسؤولين.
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
                      className="flex-1 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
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
                      className="px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1] whitespace-nowrap"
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

      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl overflow-x-auto">
        <table className="w-full text-right text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#E2E8F0] dark:border-[#203959] font-semibold text-[#475569] dark:text-[#CBD5E1]">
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
          <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
            {ROLE_PERMISSIONS_MATRIX.map((row) => (
              <tr
                key={row.role}
                className={row.role === userRole ? 'bg-[#ECFDF5]/60 dark:bg-[#0B2922]/70' : 'hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]'}
              >
                <td className="py-3.5 px-5 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {row.label}
                  {row.role === userRole && (
                    <span className="mr-2 text-[#047857] dark:text-[#34D399]">(دورك الحالي)</span>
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
                    <span className={allowed ? 'text-[#047857] dark:text-[#34D399]' : 'text-[#475569] dark:text-[#94A3B8]'}>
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
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <UserCog className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                توزيع الصلاحيات والحزم الجاهزة (صلاحية رئيس الاتحاد)
              </h3>
            </div>
            {allUsers.length > 0 && (
              <div className="relative w-full sm:w-64">
                <Search
                  className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={rbacSearch}
                  onChange={(e) => setRbacSearch(e.target.value)}
                  placeholder="بحث بالاسم أو البريد أو القيد..."
                  aria-label="بحث في قائمة الأعضاء والأدوار"
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] pr-9 pl-3 py-1.5 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
            )}
          </div>

          {/* Section B: Promote a regular active student using 1-click preset */}
          <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              <UserPlus className="w-4 h-4 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
              <span>ترقية عضو نشط ومنح حزمة صلاحيات بضغطة واحدة</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                aria-label="اختيار عضو نشط لترقيته"
                value={promoteCandidateUid}
                onChange={(e) => setPromoteCandidateUid(e.target.value)}
                className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs font-semibold"
              >
                <option value="">اختر عضواً معتمداً للترقية ({filteredRegularUsers.length})...</option>
                {filteredRegularUsers.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.fullName} — {u.department}
                  </option>
                ))}
              </select>
              <select
                aria-label="تحديد اللجنة عند الترقية (لرؤساء ونواب اللجان)"
                value={promoteCommitteeId}
                onChange={(e) => setPromoteCommitteeId(e.target.value)}
                className="min-h-[42px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs"
              >
                <option value="">لجنة عامة (أو اختر لجنة مخصصة)</option>
                {sortedCommittees.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {PERMISSION_PRESETS.map((preset) => {
                const candidate = allUsers.find((u) => u.uid === promoteCandidateUid);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={!candidate}
                    onClick={() => {
                      if (!candidate) return;
                      void handleApplyPreset(candidate, preset, promoteCommitteeId);
                    }}
                    className="text-right p-3 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] hover:border-[#0284C7] dark:hover:border-[#38BDF8] disabled:opacity-45 disabled:cursor-not-allowed transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      <span>{preset.label}</span>
                      <Sparkles className="w-3.5 h-3.5 text-[#0369A1] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
                    </div>
                    <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Section A: Active Leadership & Special Permission Holders */}
          {leaderUsers.length === 0 ? (
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              لا توجد حسابات إدارية مطابقة لمعايير البحث الحالية.
            </p>
          ) : (
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                إدارة الاتحاد وأصحاب الصلاحيات الخاصة ({leaderUsers.length})
              </div>
              <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                {displayedLeaderUsers.map((u) => {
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
                          <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                            {u.fullName}
                          </div>
                          <div className="font-mono-tabular text-xs text-[#475569] dark:text-[#CBD5E1]">{u.email}</div>
                          {currentRole === 'super_admin' && (
                            <div
                              className={`text-[11px] font-medium ${
                                !presidentSelfLock.allowed || isProtectedSolePresident
                                  ? 'text-[#B45309] dark:text-[#FBBF24]'
                                  : 'text-[#047857] dark:text-[#34D399]'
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
                            className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <option value="student" disabled={isProtectedSolePresident}>
                              طالب مسجل
                            </option>
                            <option value="council_member" disabled={isProtectedSolePresident}>
                              عضو مجلس الاتحاد
                            </option>
                            <option value="committee_deputy" disabled={isProtectedSolePresident}>
                              نائب رئيس لجنة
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
                            currentRole === 'committee_deputy' ||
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
                              className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9]"
                            >
                              <option value="">لجنة عامة (دون حصر)</option>
                              {sortedCommittees.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          )}

                          {userRole === 'super_admin' && (
                            <button
                              type="button"
                              disabled={!deleteCheck.allowed || deletingUid === u.uid}
                              title={deleteCheck.reason ?? `حذف حساب ${u.fullName}`}
                              onClick={() => void handleDeleteUserAccountFromRbac(u)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] bg-white dark:bg-[#3A161D]/60 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D] disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{deletingUid === u.uid ? 'جارٍ الحذف...' : 'حذف الحساب'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {currentRole !== 'super_admin' && presidentSelfLock.allowed && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="text-[#475569] dark:text-[#94A3B8] font-semibold ml-1">
                            حزم سريعة:
                          </span>
                          {PERMISSION_PRESETS.map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => void handleApplyPreset(u, preset)}
                              className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] text-[#0369A1] dark:text-[#38BDF8] font-semibold hover:border-[#0284C7]"
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#203959] space-y-3">
                        <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                          الأذونات الخاصة الممنوحة من رئيس الاتحاد:
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          {(
                            [
                              {
                                id: 'committees_membership',
                                title: 'اللجان والعضوية',
                                keys: [
                                  'manage_committees',
                                  'membership_approvals',
                                  'print_official_cards',
                                ] as PermissionKey[],
                              },
                              {
                                id: 'media_docs',
                                title: 'الإعلام والوثائق',
                                keys: [
                                  'official_docs',
                                  'print_official_docs',
                                  'templates',
                                  'media_gallery',
                                ] as PermissionKey[],
                              },
                              {
                                id: 'confidential_support',
                                title: 'الدعم السري',
                                keys: [
                                  'confidential_support',
                                  'confidential_support_male',
                                  'confidential_support_female',
                                ] as PermissionKey[],
                              },
                            ] as const
                          ).map((group) => {
                            const groupDefs = group.keys
                              .map((key) => PERMISSION_DEFINITIONS.find((d) => d.key === key))
                              .filter((d): d is NonNullable<typeof d> => Boolean(d));
                            return (
                              <div
                                key={group.id}
                                className="rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC]/70 dark:bg-[#0B1626] p-3 space-y-2"
                              >
                                <div className="text-[11px] font-bold text-[#0369A1] dark:text-[#7DD3FC]">
                                  {group.title}
                                </div>
                                <div className="flex flex-col gap-1.5">
                                  {groupDefs.map((permDef) => {
                                    const checked =
                                      currentRole === 'super_admin' ||
                                      currentPerms.includes(permDef.key);
                                    return (
                                      <label
                                        key={permDef.key}
                                        className="flex items-start gap-2 text-xs text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer bg-white dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-lg px-2.5 py-2 hover:border-[#0284C7]/60 transition-colors"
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
                                          className="mt-0.5 rounded border-[#CBD5E1] dark:border-[#334155] shrink-0"
                                        />
                                        <span className="leading-snug">{permDef.label}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {leaderUsers.length > visibleRbacLimit && (
                  <div className="p-4 bg-[#F8FAFC] dark:bg-[#102238] flex items-center justify-between gap-3 text-xs">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">
                      عرض {displayedLeaderUsers.length} من أصل {leaderUsers.length} حساب
                    </span>
                    <button
                      type="button"
                      onClick={() => setVisibleRbacLimit((prev) => prev + 20)}
                      className="px-3.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0E1C2F] font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
                    >
                      عرض المزيد (+20)
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {userRole === 'super_admin' && (
        <>
          <OperationalReadinessCard
            unionSettings={unionSettings}
            committees={committees}
            initiatives={initiatives}
            events={events}
            tasks={tasks}
            budgetEntries={budgetEntries}
            auditLogs={auditLogs}
            allUsers={allUsers}
            onFeedback={onFeedback}
          />
          <EvaluationDatabaseCard
            actorUid={userUid}
            actorName={allUsers.find((u) => u.uid === userUid)?.fullName ?? null}
            committees={committees}
            onFeedback={onFeedback}
          />
        </>
      )}
    </div>
  );
}
