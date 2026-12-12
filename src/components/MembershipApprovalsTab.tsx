import { CheckCircle2, Edit3, Lock, Mail, RefreshCw, Search, ShieldAlert, Trash2, Users, XCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  assignMemberCommittee,
  backfillMemberDirectory,
  deleteUserAccount,
  reviewProfileChangeRequest,
  updateMembershipApproval,
  updateMembershipRegistrationStatus,
} from '../services/itsuService';
import type {
  Committee,
  EmailNotificationRecord,
  MembershipStatus,
  PermissionKey,
  ProfileChangeRequest,
  RoleAssignment,
  UnionSettings,
  UserProfile,
  UserRole,
} from '../types/itsu';
import { getMembershipRowActions } from '../utils/actionStates';
import { getEmailDeliveryStatusLabel } from '../utils/emailNotifications';
import { formatFirestoreUiError } from '../utils/errorMessages';
import {
  canApproveMembership,
  canAssignMemberCommittee,
  canDeleteUserAccount,
  canToggleMembershipRegistration,
  getRoleLabel,
} from '../utils/rbac';
import { useConfirm } from './ConfirmDialog';

interface MembershipApprovalsTabProps {
  userUid: string | null;
  userRole: UserRole;
  grantedPermissions: PermissionKey[];
  unionSettings: UnionSettings;
  committees: Committee[];
  allUsers: UserProfile[];
  allRoles: RoleAssignment[];
  profileChangeRequests: ProfileChangeRequest[];
  emailNotifications?: EmailNotificationRecord[];
  onFeedback: (message: string) => void;
}

export function MembershipApprovalsTab({
  userUid,
  userRole,
  grantedPermissions,
  unionSettings,
  committees,
  allUsers,
  allRoles,
  profileChangeRequests,
  emailNotifications = [],
  onFeedback,
}: MembershipApprovalsTabProps) {
  const confirm = useConfirm();
  const [closedReasonInput, setClosedReasonInput] = useState(
    unionSettings.membershipClosedReason ?? ''
  );
  const [rejectionReasons, setRejectionReasons] = useState<Record<string, string>>({});
  const [changeNotes, setChangeNotes] = useState<Record<string, string>>({});
  const [committeeDrafts, setCommitteeDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [submittingToggle, setSubmittingToggle] = useState(false);
  const [syncingDirectory, setSyncingDirectory] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MembershipStatus>('all');
  const [visibleLimit, setVisibleLimit] = useState(20);

  useEffect(() => {
    setVisibleLimit(20);
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    setClosedReasonInput(unionSettings.membershipClosedReason ?? '');
  }, [unionSettings.membershipClosedReason]);

  const canApprove = canApproveMembership(userRole, grantedPermissions);
  const canAssignCommittee = canAssignMemberCommittee(userRole, grantedPermissions);
  const isSuperAdmin = userRole === 'super_admin';
  const activeCommittees = committees.filter((c) => c.isActive !== false);

  const handleToggleMembershipRegistration = async (open: boolean) => {
    if (!userUid) return;
    const confirmed = await confirm({
      title: open ? 'إعادة فتح باب التسجيل' : 'إغلاق باب التسجيل مؤقتاً',
      message: open
        ? 'هل تريد إعادة فتح استمارة التسجيل لعضوية اتحاد الطلبة أمام المتقدمين الجدد؟'
        : 'هل أنت متأكد من إغلاق باب التقديم للعضويات الجديدة؟ لن يتمكن الطلبة الجدد من التسجيل حتى يُعاد فتحه.',
      confirmLabel: open ? 'فتح التسجيل' : 'إغلاق التسجيل',
      tone: open ? 'primary' : 'danger',
    });
    if (!confirmed) return;

    setSubmittingToggle(true);
    try {
      await updateMembershipRegistrationStatus({
        isOpen: open,
        closedReason: open ? '' : closedReasonInput,
        updatedByUid: userUid,
      });
      onFeedback(
        open
          ? 'تم إعادة فتح باب التقديم لعضوية الاتحاد بنجاح.'
          : 'تم إغلاق باب التقديم لعضوية الاتحاد بقرار رئيس الاتحاد.'
      );
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر تحديث حالة باب التسجيل.'));
    } finally {
      setSubmittingToggle(false);
    }
  };

  const handleApprovalChange = async (user: UserProfile, status: MembershipStatus) => {
    if (!userUid) return;
    const isReactivation = status === 'active' && user.membershipStatus === 'suspended';
    const actionTitle =
      status === 'active'
        ? isReactivation
          ? 'تأكيد إعادة تفعيل العضوية'
          : 'تأكيد قبول العضوية'
        : status === 'rejected'
          ? 'تأكيد رفض الطلب'
          : 'تأكيد إيقاف العضوية';
    const actionMessage =
      status === 'active'
        ? isReactivation
          ? `هل تؤكد إعادة تفعيل عضوية «${user.fullName}» وإعادة صلاحياتها وبطاقتها الرقمية؟`
          : `هل تؤكد قبول عضوية «${user.fullName}» وإصدار رمز بطاقته وتفعيل حسابه لرفع الصورة الشخصية؟`
        : status === 'rejected'
          ? `هل أنت متأكد من رفض طلب عضوية «${user.fullName}»؟`
          : `هل أنت متأكد من إيقاف عضوية «${user.fullName}» وتعليق صلاحياته؟`;

    const confirmed = await confirm({
      title: actionTitle,
      message: actionMessage,
      confirmLabel:
        status === 'active'
          ? isReactivation
            ? 'إعادة التفعيل'
            : 'قبول وتفعيل'
          : status === 'rejected'
            ? 'تأكيد الرفض'
            : 'تأكيد الإيقاف',
      tone: status === 'active' ? 'primary' : 'danger',
    });
    if (!confirmed) return;

    setBusyId(user.uid);
    try {
      const roleRecord = allRoles.find((r) => r.uid === user.uid);
      const selectedCommittee =
        committeeDrafts[user.uid] !== undefined
          ? committeeDrafts[user.uid]
          : user.committeeInterest;
      const { emailResult } = await updateMembershipApproval({
        targetUid: user.uid,
        studentId: user.studentId,
        cardNumber: user.cardNumber,
        holderName: user.fullName,
        department: user.department,
        committeeInterest: selectedCommittee,
        targetRole: roleRecord?.role ?? 'student',
        roleTitle: getRoleLabel(roleRecord?.role ?? 'student'),
        status,
        rejectionReason: status === 'rejected' ? rejectionReasons[user.uid] : undefined,
        recipientEmail: user.email,
        triggeredByUid: userUid,
      });

      const emailSummary =
        emailResult?.deliveryStatus === 'sent'
          ? ` وتم إرسال إشعار بريد إلكتروني إلى (${user.email}).`
          : emailResult?.deliveryStatus === 'queued_no_smtp'
            ? ` وسُجل إشعار البريد لـ (${user.email}) في سجل الإشعارات البريدية (بانتظار ضبط SMTP/Resend).`
            : emailResult?.deliveryStatus === 'failed'
              ? ` لكن تعذر إرسال البريد الإلكتروني تلقائياً (${emailResult.errorMessage ?? 'خطأ اتصال'}).`
              : '';

      onFeedback(
        status === 'active'
          ? `تم قبول طلب ${user.fullName} وإصدار رمز البطاقة وتفعيل الحساب لرفع الصورة الشخصية.${emailSummary}`
          : status === 'rejected'
            ? `تم رفض طلب عضوية ${user.fullName}.${emailSummary}`
            : `تم تحديث حالة عضوية ${user.fullName}.`
      );
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر تحديث حالة العضوية.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleAssignCommittee = async (user: UserProfile) => {
    if (!userUid || user.membershipStatus !== 'active') return;
    const selectedCommittee =
      committeeDrafts[user.uid] ?? user.committeeInterest ?? '';
    const confirmed = await confirm({
      title: 'تأكيد تكليف أو تغيير اللجنة',
      message: selectedCommittee
        ? `هل تؤكد وضع العضو «${user.fullName}» ضمن «${selectedCommittee}»؟`
        : `هل تؤكد إلغاء تكليف اللجنة للعضو «${user.fullName}» ليصبح غير مكلّف بلجنة؟`,
      confirmLabel: 'حفظ اللجنة',
    });
    if (!confirmed) return;

    setBusyId(user.uid);
    try {
      const roleRecord = allRoles.find((r) => r.uid === user.uid);
      await assignMemberCommittee({
        targetUid: user.uid,
        committeeName: selectedCommittee,
        user,
        role: roleRecord?.role,
        actorUid: userUid,
      });
      onFeedback(
        selectedCommittee
          ? `تم تكليف العضو ${user.fullName} بلجنة «${selectedCommittee}» بنجاح.`
          : `تم تحديث حالة تكليف اللجنة للعضو ${user.fullName} (غير مكلّف).`
      );
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر حفظ اللجنة المكلفة.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleBackfillDirectory = async () => {
    if (!userUid) return;
    const confirmed = await confirm({
      title: 'مزامنة دليل الأعضاء والمهام',
      message: 'سيتم تحديث دليل الأعضاء (member_directory) لجميع الحسابات المسجلة ليتطابق مع حالات العضوية واللجان الحالية في نظام المهام. هل تريد المتابعة؟',
      confirmLabel: 'مزامنة الدليل الآن',
    });
    if (!confirmed) return;

    setSyncingDirectory(true);
    try {
      const count = await backfillMemberDirectory(allUsers, allRoles);
      onFeedback(`تمت مزامنة دليل الأعضاء بنجاح (${count} سجل مفعّل/محدّث).`);
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر مزامنة دليل الأعضاء.'));
    } finally {
      setSyncingDirectory(false);
    }
  };

  const handleDeleteAccount = async (user: UserProfile) => {
    if (!userUid) return;
    const targetRole: UserRole = allRoles.find((r) => r.uid === user.uid)?.role ?? 'student';
    const check = canDeleteUserAccount({
      actorRole: userRole,
      actorUid: userUid,
      targetUid: user.uid,
      targetRole,
      allRoles: allRoles.map((r) => ({ uid: r.uid, role: r.role })),
    });
    if (!check.allowed) {
      onFeedback(check.reason ?? 'لا يمكن حذف هذا الحساب.');
      return;
    }

    const confirmed = await confirm({
      title: 'تأكيد حذف الحساب نهائياً',
      message: `سيتم حذف ملف «${user.fullName}» (@${user.username || '—'}) وبطاقته وأدواره وطلباته من بوابة الاتحاد نهائياً. هل أنت متأكد من المتابعة؟`,
      confirmLabel: 'حذف الحساب نهائياً',
      tone: 'danger',
    });
    if (!confirmed) return;

    setBusyId(user.uid);
    try {
      await deleteUserAccount({
        targetUid: user.uid,
        targetRole,
        assignedByUid: userUid,
        handoffToUid: check.handoffToUid,
        cardNumber: user.cardNumber,
        username: user.username,
      });
      onFeedback(`تم حذف حساب «${user.fullName}» وسجلاته المرتبطة من البوابة بنجاح.`);
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر حذف الحساب.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewChangeRequest = async (req: ProfileChangeRequest, approve: boolean) => {
    if (!userUid) return;
    const confirmed = await confirm({
      title: approve ? 'تأكيد اعتماد تعديل البيانات' : 'تأكيد رفض طلب التعديل',
      message: approve
        ? `هل تؤكد تطبيق التعديلات المقترحة على ملف العضو «${req.applicantName}»؟`
        : `هل أنت متأكد من رفض طلب تعديل بيانات «${req.applicantName}»؟`,
      confirmLabel: approve ? 'اعتماد وتطبيق' : 'رفض الطلب',
      tone: approve ? 'primary' : 'danger',
    });
    if (!confirmed) return;

    setBusyId(req.id);
    try {
      await reviewProfileChangeRequest({
        request: req,
        approve,
        reviewerUid: userUid,
        reviewNote: changeNotes[req.id],
      });
      onFeedback(
        approve
          ? `تم اعتماد وتطبيق تعديل بيانات العضو ${req.applicantName}.`
          : `تم رفض طلب تعديل بيانات ${req.applicantName}.`
      );
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر مراجعة طلب تعديل البيانات.'));
    } finally {
      setBusyId(null);
    }
  };

  const pendingChangeRequests = profileChangeRequests.filter((r) => r.status === 'pending');
  const activeMembers = allUsers.filter((u) => u.membershipStatus === 'active');

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allUsers.filter((u) => {
      const matchStatus = statusFilter === 'all' || u.membershipStatus === statusFilter;
      const matchSearch =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.studentId.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.username ?? '').toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [allUsers, searchQuery, statusFilter]);

  const latestEmailByUid = useMemo(() => {
    const map = new Map<string, EmailNotificationRecord>();
    for (const item of emailNotifications) {
      if (!map.has(item.recipientUid)) {
        map.set(item.recipientUid, item);
      }
    }
    return map;
  }, [emailNotifications]);

  const renderCommitteeCell = (u: UserProfile) => {
    const currentValue = committeeDrafts[u.uid] ?? u.committeeInterest ?? '';
    const committeeOptions = Array.from(
      new Set([
        ...activeCommittees.map((c) => c.name),
        ...(u.committeeInterest ? [u.committeeInterest] : []),
      ])
    );

    if (u.membershipStatus === 'pending') {
      if (!canApprove && !canAssignCommittee) {
        return (
          <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
            {u.committeeInterest || 'يُحدد مع القبول'}
          </span>
        );
      }
      return (
        <div className="space-y-1 min-w-[180px]">
          <select
            aria-label={`اختيار اللجنة المقترحة للعضو ${u.fullName}`}
            value={currentValue}
            onChange={(e) =>
              setCommitteeDrafts((prev) => ({ ...prev, [u.uid]: e.target.value }))
            }
            className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2 py-1.5 text-xs bg-white"
          >
            <option value="">غير مكلّف بلجنة</option>
            {committeeOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <div className="text-[10px] text-[#0369A1] dark:text-[#38BDF8]">يُعتمد تلقائياً عند الضغط على «قبول العضوية»</div>
        </div>
      );
    }

    if (u.membershipStatus !== 'active') {
      return (
        <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
          {u.committeeInterest || 'غير متاح لهذه الحالة'}
        </span>
      );
    }

    if (!canAssignCommittee) {
      return (
        <span className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
          {u.committeeInterest || 'غير مكلّف'}
        </span>
      );
    }

    return (
      <div className="flex items-center gap-1.5 min-w-[200px]">
        <select
          aria-label={`تعيين أو تغيير لجنة العضو ${u.fullName}`}
          value={currentValue}
          onChange={(e) =>
            setCommitteeDrafts((prev) => ({ ...prev, [u.uid]: e.target.value }))
          }
          className="flex-1 rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2 py-1.5 text-xs bg-white"
        >
          <option value="">غير مكلّف بلجنة</option>
          {committeeOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={busyId === u.uid || currentValue === (u.committeeInterest ?? '')}
          onClick={() => void handleAssignCommittee(u)}
          className="px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-[11px] font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1] disabled:opacity-40 whitespace-nowrap"
        >
          حفظ اللجنة
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {canToggleMembershipRegistration(userRole) && (
        <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#203959] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                التحكم بباب التسجيل في عضوية الاتحاد (صلاحية رئيس الاتحاد)
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1">
                الحالة الحالية:{' '}
                <strong
                  className={
                    unionSettings.membershipRegistrationOpen
                      ? 'text-[#047857] dark:text-[#34D399]'
                      : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                  }
                >
                  {unionSettings.membershipRegistrationOpen
                    ? 'مفتوح لتلقي طلبات العضوية الجديدة'
                    : 'مغلق — لا تُقبل طلبات عضوية جديدة'}
                </strong>
              </p>
            </div>

            {unionSettings.membershipRegistrationOpen ? (
              <button
                type="button"
                disabled={submittingToggle}
                onClick={() => void handleToggleMembershipRegistration(false)}
                className="px-4 py-2 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] transition-colors whitespace-nowrap shrink-0"
              >
                إغلاق باب التسجيل
              </button>
            ) : (
              <button
                type="button"
                disabled={submittingToggle}
                onClick={() => void handleToggleMembershipRegistration(true)}
                className="px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] transition-colors whitespace-nowrap shrink-0"
              >
                إعادة فتح باب التسجيل
              </button>
            )}
          </div>

          <div>
            <label htmlFor="closed-reason" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
              رسالة توضيحية للطلبة عند إغلاق التسجيل (اختياري)
            </label>
            <input
              id="closed-reason"
              type="text"
              value={closedReasonInput}
              onChange={(e) => setClosedReasonInput(e.target.value)}
              placeholder="مثال: تم الاكتفاء بالدفعة الحالية وسيُعاد فتح التسجيل مطلع الفصل القادم."
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
            />
          </div>
        </section>
      )}

      {!canApprove && canAssignCommittee ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                تعيين وتغيير لجان الأعضاء المعتمدين
              </h2>
            </div>
            <span className="font-mono-tabular text-xs text-[#475569] dark:text-[#94A3B8]">
              الأعضاء النشطون: {activeMembers.length}
            </span>
          </div>

          {activeMembers.length === 0 ? (
            <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-8 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
              لا يوجد أعضاء مقبولون حالياً لتعيين لجانهم.
            </div>
          ) : (
            <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl overflow-x-auto">
              <table className="w-full text-right text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] dark:border-[#203959] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
                    <th className="py-3.5 px-4">العضو</th>
                    <th className="py-3.5 px-4">القيد والقسم</th>
                    <th className="py-3.5 px-4">اللجنة المكلف بها</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                  {activeMembers.map((u) => (
                    <tr key={u.uid} className="hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{u.fullName}</div>
                        <div className="font-mono-tabular text-[11px] text-[#0369A1] dark:text-[#38BDF8]" dir="ltr">
                          @{u.username || '—'} · {u.cardNumber}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#475569] dark:text-[#CBD5E1]">
                        {u.studentId} · {u.department}
                      </td>
                      <td className="py-3.5 px-4">{renderCommitteeCell(u)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : !canApprove ? (
        <div className="p-6 rounded-xl bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] text-xs text-[#475569] dark:text-[#CBD5E1] flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#0369A1] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
          <span>
            اعتماد طلبات العضوية ومراجعة طلبات تعديل البيانات متاحان لرئيس الاتحاد أو الحسابات المخولة بإذن «إدارة العضويات وطلبات التعديل».
          </span>
        </div>
      ) : (
        <>
          {/* Applicants Table */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                مراجعة طلبات العضوية وتكليف اللجان وإدارة الحسابات
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                {(userRole === 'super_admin' || userRole === 'executive') && allUsers.length > 0 && (
                  <button
                    type="button"
                    disabled={syncingDirectory}
                    onClick={() => void handleBackfillDirectory()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0E1C2F] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E] disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingDirectory ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>{syncingDirectory ? 'جارٍ المزامنة...' : 'مزامنة دليل الأعضاء'}</span>
                  </button>
                )}
                <span className="font-mono-tabular text-xs text-[#475569] dark:text-[#94A3B8]">
                  قيد المراجعة: {allUsers.filter((u) => u.membershipStatus === 'pending').length} · الإجمالي: {allUsers.length}
                </span>
              </div>
            </div>

            {allUsers.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 sm:max-w-sm">
                  <Search
                    className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="بحث بالاسم أو رقم القيد أو اسم المستخدم..."
                    aria-label="بحث في طلبات العضوية"
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] pr-9 pl-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <select
                  aria-label="تصفية حسب حالة العضوية"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | MembershipStatus)}
                  className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 py-2 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                >
                  <option value="all">جميع الحالات ({allUsers.length})</option>
                  <option value="pending">
                    قيد المراجعة ({allUsers.filter((u) => u.membershipStatus === 'pending').length})
                  </option>
                  <option value="active">
                    مقبول ومفعل ({allUsers.filter((u) => u.membershipStatus === 'active').length})
                  </option>
                  <option value="rejected">
                    مرفوض ({allUsers.filter((u) => u.membershipStatus === 'rejected').length})
                  </option>
                  <option value="suspended">
                    موقوف ({allUsers.filter((u) => u.membershipStatus === 'suspended').length})
                  </option>
                </select>
              </div>
            )}

            {filteredUsers.length === 0 ? (
              <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-10 text-center text-sm text-[#475569] dark:text-[#94A3B8]">
                {allUsers.length === 0
                  ? 'لا توجد طلبات عضوية مسجلة في قاعدة البيانات بعد.'
                  : 'لا توجد نتائج مطابقة لمعايير البحث أو التصفية.'}
              </div>
            ) : (
              <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl overflow-x-auto">
                <table className="w-full text-right text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] dark:border-[#203959] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
                      <th className="py-3.5 px-4">الطالب والحساب</th>
                      <th className="py-3.5 px-4">القيد والقسم</th>
                      <th className="py-3.5 px-4">رمز البطاقة</th>
                      <th className="py-3.5 px-4">الحالة</th>
                      <th className="py-3.5 px-4">اللجنة المكلفة</th>
                      <th className="py-3.5 px-4">سبب الرفض (عند الرفض)</th>
                      <th className="py-3.5 px-4">الإجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                    {filteredUsers.slice(0, visibleLimit).map((u) => {
                      const targetRole: UserRole =
                        allRoles.find((r) => r.uid === u.uid)?.role ?? 'student';
                      const deleteCheck = canDeleteUserAccount({
                        actorRole: userRole,
                        actorUid: userUid,
                        targetUid: u.uid,
                        targetRole,
                        allRoles: allRoles.map((r) => ({ uid: r.uid, role: r.role })),
                      });
                      const rowActions = getMembershipRowActions(u.membershipStatus, {
                        isSuperAdmin,
                        isSelf: u.uid === userUid,
                        targetIsSuperAdmin: targetRole === 'super_admin',
                        canDelete: deleteCheck.allowed,
                      });
                      const hasAnyActionButton =
                        rowActions.showApprove ||
                        rowActions.showReject ||
                        rowActions.showReactivate ||
                        rowActions.showSuspend ||
                        rowActions.showDelete;

                      return (
                        <tr key={u.uid} className="hover:bg-[#F8FAFC] dark:hover:bg-[#13253E] align-top">
                          <td className="py-3.5 px-4 space-y-0.5">
                            <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{u.fullName}</div>
                            <div className="font-mono-tabular text-[11px] text-[#0369A1] dark:text-[#38BDF8]" dir="ltr">
                              @{u.username || '—'} · {u.email}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#475569] dark:text-[#CBD5E1] space-y-0.5">
                            <div className="font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                              {u.studentId}
                            </div>
                            <div>
                              {u.department} · {u.semester}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#0369A1] dark:text-[#38BDF8]">
                            {u.cardNumber === 'PENDING-0000' || u.cardNumber === 'PENDING-APPROVAL'
                              ? 'بانتظار القبول'
                              : u.cardNumber}
                          </td>
                          <td className="py-3.5 px-4 text-xs font-semibold whitespace-nowrap space-y-1">
                            <span
                              className={
                                u.membershipStatus === 'active'
                                  ? 'text-[#047857] dark:text-[#34D399]'
                                  : u.membershipStatus === 'rejected' || u.membershipStatus === 'suspended'
                                    ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                                    : 'text-[#B45309] dark:text-[#FBBF24]'
                              }
                            >
                              {u.membershipStatus === 'active'
                                ? 'مقبول ومفعل'
                                : u.membershipStatus === 'rejected'
                                  ? 'مرفوض'
                                  : u.membershipStatus === 'suspended'
                                    ? 'موقوف'
                                    : 'قيد المراجعة'}
                            </span>
                            {(() => {
                              const latestEmail = latestEmailByUid.get(u.uid);
                              if (!latestEmail) return null;
                              return (
                                <div
                                  className={`flex items-center gap-1 text-[11px] font-medium ${
                                    latestEmail.deliveryStatus === 'sent'
                                      ? 'text-[#047857] dark:text-[#34D399]'
                                      : latestEmail.deliveryStatus === 'failed'
                                        ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                                        : 'text-[#0369A1] dark:text-[#38BDF8]'
                                  }`}
                                  title={latestEmail.errorMessage || latestEmail.subject}
                                >
                                  <Mail className="w-3 h-3 shrink-0" aria-hidden="true" />
                                  <span>{getEmailDeliveryStatusLabel(latestEmail.deliveryStatus)}</span>
                                </div>
                              );
                            })()}
                          </td>
                          <td className="py-3.5 px-4">{renderCommitteeCell(u)}</td>
                          <td className="py-3.5 px-4">
                            {rowActions.showRejectionInput ? (
                              <input
                                type="text"
                                aria-label={`سبب رفض طلب ${u.fullName}`}
                                value={rejectionReasons[u.uid] ?? u.rejectionReason ?? ''}
                                onChange={(e) =>
                                  setRejectionReasons((prev) => ({
                                    ...prev,
                                    [u.uid]: e.target.value,
                                  }))
                                }
                                placeholder="سبب اختياري عند الرفض..."
                                className="w-36 rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2.5 py-1.5 text-xs bg-white"
                              />
                            ) : u.rejectionReason ? (
                              <span className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">{u.rejectionReason}</span>
                            ) : (
                              <span className="text-xs text-[#94A3B8]">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            {hasAnyActionButton ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {rowActions.showApprove && (
                                  <button
                                    type="button"
                                    disabled={busyId === u.uid}
                                    onClick={() => void handleApprovalChange(u, 'active')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>قبول العضوية</span>
                                  </button>
                                )}
                                {rowActions.showReject && (
                                  <button
                                    type="button"
                                    disabled={busyId === u.uid}
                                    onClick={() => void handleApprovalChange(u, 'rejected')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D] disabled:opacity-50 whitespace-nowrap"
                                  >
                                    <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>رفض</span>
                                  </button>
                                )}
                                {rowActions.showReactivate && (
                                  <button
                                    type="button"
                                    disabled={busyId === u.uid}
                                    onClick={() => void handleApprovalChange(u, 'active')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                                  >
                                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>إعادة التفعيل</span>
                                  </button>
                                )}
                                {rowActions.showSuspend && (
                                  <button
                                    type="button"
                                    disabled={busyId === u.uid}
                                    onClick={() => void handleApprovalChange(u, 'suspended')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-xs font-medium text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E] disabled:opacity-50 whitespace-nowrap"
                                  >
                                    <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>إيقاف</span>
                                  </button>
                                )}
                                {rowActions.showDelete && (
                                  <button
                                    type="button"
                                    disabled={busyId === u.uid}
                                    title={`حذف حساب ${u.fullName}`}
                                    onClick={() => void handleDeleteAccount(u)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#3A161D] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#4C1D24] disabled:opacity-40 whitespace-nowrap"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>حذف الحساب</span>
                                  </button>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                                {u.membershipStatus === 'active'
                                  ? 'عضوية مفعّلة'
                                  : u.membershipStatus === 'rejected'
                                    ? 'تم الرفض'
                                    : 'موقوف'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {filteredUsers.length > visibleLimit && (
                  <div className="px-4 py-3 border-t border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] flex items-center justify-between text-xs">
                    <span className="text-[#475569] dark:text-[#CBD5E1] font-mono-tabular">
                      عرض {Math.min(visibleLimit, filteredUsers.length)} من أصل {filteredUsers.length} طلب
                    </span>
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((prev) => prev + 20)}
                      className="px-4 py-1.5 rounded-lg bg-white dark:bg-[#0E1C2F] border border-[#CBD5E1] dark:border-[#334155] font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] dark:hover:border-[#38BDF8]"
                    >
                      عرض المزيد
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Profile Change Requests Queue */}
          <section className="pt-6 border-t border-[#E2E8F0] dark:border-[#203959] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  طلبات تعديل بيانات الأعضاء المقيدة
                </h2>
              </div>
              <span className="font-mono-tabular text-xs text-[#0369A1] dark:text-[#38BDF8] font-semibold">
                بانتظار المراجعة: {pendingChangeRequests.length}
              </span>
            </div>

            {profileChangeRequests.length === 0 ? (
              <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-8 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                لا توجد طلبات تعديل بيانات مقدمة حالياً.
              </div>
            ) : (
              <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                {profileChangeRequests.map((req) => (
                  <article key={req.id} className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {req.applicantName}
                        </div>
                        <div className="font-mono-tabular text-xs text-[#0369A1] dark:text-[#38BDF8]">
                          رمز البطاقة الحالي: {req.currentCardNumber}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold ${
                          req.status === 'approved'
                            ? 'text-[#047857] dark:text-[#34D399]'
                            : req.status === 'rejected'
                              ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                              : 'text-[#B45309] dark:text-[#FBBF24]'
                        }`}
                      >
                        {req.status === 'approved'
                          ? 'معتمد ومطبق'
                          : req.status === 'rejected'
                            ? 'مرفوض'
                            : 'قيد المراجعة'}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div>
                        <span className="text-[#475569] dark:text-[#94A3B8]">الاسم المقترح: </span>
                        <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{req.proposedFullName || '—'}</strong>
                      </div>
                      <div>
                        <span className="text-[#475569] dark:text-[#94A3B8]">رقم القيد: </span>
                        <strong className="font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]">
                          {req.proposedStudentId || '—'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#475569] dark:text-[#94A3B8]">القسم: </span>
                        <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{req.proposedDepartment || '—'}</strong>
                      </div>
                      <div>
                        <span className="text-[#475569] dark:text-[#94A3B8]">الفصل: </span>
                        <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{req.proposedSemester || '—'}</strong>
                      </div>
                      <div>
                        <span className="text-[#475569] dark:text-[#94A3B8]">الهاتف: </span>
                        <strong className="font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]">
                          {req.proposedPhone || '—'}
                        </strong>
                      </div>
                    </div>

                    <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                      <strong className="text-[#0F172A] dark:text-[#F1F5F9]">سبب التعديل:</strong> {req.reason}
                    </div>

                    {req.status === 'pending' && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                        <input
                          type="text"
                          value={changeNotes[req.id] ?? ''}
                          onChange={(e) =>
                            setChangeNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          placeholder="ملاحظة إدارية للعضو (اختياري)..."
                          className="flex-1 rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5 text-xs"
                        />
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => void handleReviewChangeRequest(req, true)}
                            className="px-3.5 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
                          >
                            اعتماد وتطبيق التعديل
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => void handleReviewChangeRequest(req, false)}
                            className="px-3.5 py-1.5 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D] disabled:opacity-50"
                          >
                            رفض
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
