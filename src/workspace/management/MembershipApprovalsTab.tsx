/**
 * مساحة فريق الاتحاد · إدارة الاتحاد وتخصيص البوابة
 * أبرز الصادرات: MembershipApprovalsTab
 */
import {
  CheckCircle2,
  Edit3,
  Eye,
  FileCheck2,
  Lock,
  Mail,
  RefreshCw,
  Search,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  assignMemberCommittee,
  backfillMemberDirectory,
  deleteUserAccount,
  reviewProfileChangeRequest,
  updateMembershipApproval,
  updateMembershipRegistrationStatus,
} from '../../core/services/itsuService';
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
} from '../../types/itsu';
import { getEmailDeliveryStatusLabel } from '../../utils/communications/emailNotifications';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import {
  canApproveMembership,
  canAssignMemberCommittee,
  canDeleteUserAccount,
  canToggleMembershipRegistration,
  getRoleLabel,
} from '../../utils/rbac/rbac';
import {
  evaluateUsersAgainstRoster,
  parseRegistrarRoster,
} from '../../utils/committees/rosterVerification';
import { useConfirm } from '../../core/ui/ConfirmDialog';
import { MemberDetailModal } from '../../public/membership/MemberDetailModal';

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
  hasMoreUsers?: boolean;
  onLoadMoreUsers?: () => void;
  onFeedback: (message: string) => void;
}

type MembershipSubTab = 'pending' | 'active' | 'inactive' | 'change_requests';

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
  hasMoreUsers = false,
  onLoadMoreUsers,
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

  const [subTab, setSubTab] = useState<MembershipSubTab>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [committeeFilter, setCommitteeFilter] = useState<string>('all');
  const [visibleLimit, setVisibleLimit] = useState(20);
  const [detailUserUid, setDetailUserUid] = useState<string | null>(null);

  const [rosterOpen, setRosterOpen] = useState(false);
  const [rosterText, setRosterText] = useState('');
  const [rosterFilter, setRosterFilter] = useState<'all' | 'matched' | 'unmatched'>('all');
  const [batchApproving, setBatchApproving] = useState(false);
  const rosterFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setVisibleLimit(20);
  }, [subTab, searchQuery, departmentFilter, committeeFilter, rosterFilter]);

  useEffect(() => {
    setClosedReasonInput(unionSettings.membershipClosedReason ?? '');
  }, [unionSettings.membershipClosedReason]);

  const canApprove = canApproveMembership(userRole, grantedPermissions);
  const canAssignCommittee = canAssignMemberCommittee(userRole, grantedPermissions);
  const isSuperAdmin = userRole === 'super_admin';
  const activeCommittees = committees.filter((c) => c.isActive !== false);

  const departmentOptions = useMemo(() => {
    const set = new Set<string>(unionSettings.departments ?? []);
    for (const u of allUsers) {
      if (u.department) set.add(u.department);
    }
    return Array.from(set);
  }, [unionSettings.departments, allUsers]);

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
        activeTermLabel: unionSettings.activeTermLabel,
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
      if (detailUserUid === user.uid) {
        setDetailUserUid(null);
      }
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
      if (detailUserUid === user.uid) {
        setDetailUserUid(null);
      }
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

  const rosterIds = useMemo(() => {
    const parsed = parseRegistrarRoster(rosterText);
    return new Set(parsed);
  }, [rosterText]);

  const rosterEvaluation = useMemo(
    () => evaluateUsersAgainstRoster(allUsers, rosterIds),
    [allUsers, rosterIds]
  );

  const hasLoadedRoster = rosterIds.size > 0;

  const handleRosterFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const content = await file.text();
      const parsed = parseRegistrarRoster(content);
      setRosterText(parsed.join('\n'));
      setRosterOpen(true);
      onFeedback(
        parsed.length > 0
          ? `تم استيراد ${parsed.length} رقم قيد من الملف «${file.name}» محلياً للمطابقة الفورية.`
          : `لم يُعثر على أرقام قيد صالحة داخل الملف «${file.name}».`
      );
    } catch {
      onFeedback('تعذر قراءة ملف الكشف المختار.');
    }
  };

  const handleBatchApproveMatched = async () => {
    if (!userUid || !canApprove || rosterEvaluation.matchedPendingUids.length === 0) return;
    const targets = allUsers
      .filter(
        (u) =>
          u.membershipStatus === 'pending' &&
          rosterEvaluation.matchedUids.has(u.uid)
      )
      .slice(0, 50);

    if (targets.length === 0) return;

    const confirmed = await confirm({
      title: 'تأكيد القبول الجماعي للمطابقين مع الكشف',
      message: `سيتم قبول وتفعيل ${targets.length} طلباً متطابقاً مع أرقام قيد الكلية دفعة واحدة مع إصدار البطاقات الرقمية وإشعارات البريد. هل تريد المتابعة؟`,
      confirmLabel: `قبول وتفعيل (${targets.length})`,
      tone: 'primary',
    });
    if (!confirmed) return;

    setBatchApproving(true);
    let succeeded = 0;
    let failed = 0;
    try {
      for (const user of targets) {
        try {
          const roleRecord = allRoles.find((r) => r.uid === user.uid);
          const selectedCommittee =
            committeeDrafts[user.uid] !== undefined
              ? committeeDrafts[user.uid]
              : user.committeeInterest;
          await updateMembershipApproval({
            targetUid: user.uid,
            studentId: user.studentId,
            cardNumber: user.cardNumber,
            holderName: user.fullName,
            department: user.department,
            committeeInterest: selectedCommittee,
            targetRole: roleRecord?.role ?? 'student',
            roleTitle: getRoleLabel(roleRecord?.role ?? 'student'),
            status: 'active',
            recipientEmail: user.email,
            triggeredByUid: userUid,
            activeTermLabel: unionSettings.activeTermLabel,
          });
          succeeded += 1;
        } catch {
          failed += 1;
        }
      }
      onFeedback(
        failed === 0
          ? `تم قبول وتفعيل ${succeeded} عضواً مطابقاً لكشف الكلية بنجاح.`
          : `تم قبول ${succeeded} عضواً، وتعذر معالجة ${failed} طلبات (يمكنك مراجعتها فردياً).`
      );
    } finally {
      setBatchApproving(false);
    }
  };

  const pendingUsersCount = allUsers.filter((u) => u.membershipStatus === 'pending').length;
  const activeUsersCount = allUsers.filter((u) => u.membershipStatus === 'active').length;
  const inactiveUsersCount = allUsers.filter(
    (u) => u.membershipStatus === 'rejected' || u.membershipStatus === 'suspended'
  ).length;
  const pendingChangeRequests = profileChangeRequests.filter((r) => r.status === 'pending');

  const effectiveTab: MembershipSubTab =
    !canApprove && canAssignCommittee ? 'active' : subTab;

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allUsers.filter((u) => {
      const matchTab =
        effectiveTab === 'pending'
          ? u.membershipStatus === 'pending'
          : effectiveTab === 'active'
            ? u.membershipStatus === 'active'
            : effectiveTab === 'inactive'
              ? u.membershipStatus === 'rejected' || u.membershipStatus === 'suspended'
              : true;

      const matchDept = departmentFilter === 'all' || u.department === departmentFilter;
      const matchComm =
        committeeFilter === 'all'
          ? true
          : committeeFilter === 'unassigned'
            ? !(u.committeeInterest ?? '').trim()
            : u.committeeInterest === committeeFilter;

      const matchRoster =
        !hasLoadedRoster || rosterFilter === 'all'
          ? true
          : rosterFilter === 'matched'
            ? rosterEvaluation.matchedUids.has(u.uid)
            : !rosterEvaluation.matchedUids.has(u.uid);

      const matchSearch =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.studentId.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.username ?? '').toLowerCase().includes(q);

      return matchTab && matchDept && matchComm && matchRoster && matchSearch;
    });
  }, [
    allUsers,
    effectiveTab,
    searchQuery,
    departmentFilter,
    committeeFilter,
    hasLoadedRoster,
    rosterFilter,
    rosterEvaluation.matchedUids,
  ]);

  const latestEmailByUid = useMemo(() => {
    const map = new Map<string, EmailNotificationRecord>();
    for (const item of emailNotifications) {
      if (!map.has(item.recipientUid)) {
        map.set(item.recipientUid, item);
      }
    }
    return map;
  }, [emailNotifications]);

  const detailUser = detailUserUid ? allUsers.find((u) => u.uid === detailUserUid) ?? null : null;
  const detailUserRole: UserRole = detailUser
    ? allRoles.find((r) => r.uid === detailUser.uid)?.role ?? 'student'
    : 'student';
  const detailDeleteCheck = detailUser
    ? canDeleteUserAccount({
        actorRole: userRole,
        actorUid: userUid,
        targetUid: detailUser.uid,
        targetRole: detailUserRole,
        allRoles: allRoles.map((r) => ({ uid: r.uid, role: r.role })),
      })
    : { allowed: false };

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
          <span className="text-xs text-[#475569] dark:text-[#94A3B8]">
            {u.committeeInterest || 'يُحدد مع القبول'}
          </span>
        );
      }
      return (
        <select
          aria-label={`اختيار اللجنة المقترحة للعضو ${u.fullName}`}
          value={currentValue}
          onChange={(e) =>
            setCommitteeDrafts((prev) => ({ ...prev, [u.uid]: e.target.value }))
          }
          className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2.5 py-1.5 text-xs bg-white"
        >
          <option value="">غير مكلّف بلجنة</option>
          {committeeOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      );
    }

    if (u.membershipStatus !== 'active') {
      return (
        <span className="text-xs text-[#475569] dark:text-[#94A3B8]">
          {u.committeeInterest || '—'}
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
      <div className="flex items-center gap-1.5">
        <select
          aria-label={`تعيين أو تغيير لجنة العضو ${u.fullName}`}
          value={currentValue}
          onChange={(e) =>
            setCommitteeDrafts((prev) => ({ ...prev, [u.uid]: e.target.value }))
          }
          className="flex-1 min-w-[140px] min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-2.5 py-1.5 text-xs bg-white"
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
          className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1] disabled:opacity-40 whitespace-nowrap"
        >
          حفظ
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {canToggleMembershipRegistration(userRole) && (
        <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#203959] pb-4">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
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
                className="min-h-[44px] px-4 py-2 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] transition-colors whitespace-nowrap shrink-0"
              >
                إغلاق باب التسجيل
              </button>
            ) : (
              <button
                type="button"
                disabled={submittingToggle}
                onClick={() => void handleToggleMembershipRegistration(true)}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] transition-colors whitespace-nowrap shrink-0"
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

      {!canApprove && !canAssignCommittee ? (
        <div className="p-6 rounded-xl bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] text-xs text-[#475569] dark:text-[#CBD5E1] flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#0369A1] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
          <span>
            اعتماد طلبات العضوية ومراجعة طلبات تعديل البيانات متاحان لرئيس الاتحاد أو الحسابات المخولة بإذن «إدارة العضويات وطلبات التعديل».
          </span>
        </div>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {canApprove
                  ? 'مراجعة العضويات وتكليف اللجان'
                  : 'تعيين وتغيير لجان الأعضاء المعتمدين'}
              </h2>
            </div>
            {(userRole === 'super_admin' || userRole === 'executive') && allUsers.length > 0 && (
              <button
                type="button"
                disabled={syncingDirectory}
                onClick={() => void handleBackfillDirectory()}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0E1C2F] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E] disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingDirectory ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{syncingDirectory ? 'جارٍ المزامنة...' : 'مزامنة دليل الأعضاء'}</span>
              </button>
            )}
          </div>

          {canApprove && (
            <div
              role="tablist"
              aria-label="أقسام إدارة العضويات"
              className="grid grid-cols-2 lg:grid-cols-4 gap-2"
            >
              {[
                { id: 'pending' as const, label: 'قيد المراجعة', count: pendingUsersCount },
                { id: 'active' as const, label: 'الأعضاء النشطون', count: activeUsersCount },
                { id: 'inactive' as const, label: 'المرفوضون والموقوفون', count: inactiveUsersCount },
                {
                  id: 'change_requests' as const,
                  label: 'طلبات التعديل',
                  count: pendingChangeRequests.length,
                },
              ].map((t) => {
                const selected = effectiveTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setSubTab(t.id)}
                    className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
                      selected
                        ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                        : 'bg-white dark:bg-[#0E1C2F] text-[#0F172A] dark:text-[#F1F5F9] border-[#E2E8F0] dark:border-[#203959] hover:border-[#0284C7] dark:hover:border-[#38BDF8]'
                    }`}
                  >
                    <span className="truncate">{t.label}</span>
                    <span
                      className={`font-mono-tabular ${
                        selected ? 'text-white/90' : 'text-[#0369A1] dark:text-[#38BDF8]'
                      }`}
                    >
                      {t.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {effectiveTab !== 'change_requests' ? (
            <>
              {canApprove && (
                <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      <FileCheck2 className="w-4 h-4 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
                      <span>المطابقة السريعة مع كشف المسجل (CSV / أرقام القيد)</span>
                      {hasLoadedRoster && (
                        <span className="font-mono-tabular text-[11px] font-semibold text-[#047857] dark:text-[#34D399]">
                          ({rosterIds.size} رقم قيد محمل)
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={rosterFileInputRef}
                        type="file"
                        accept=".csv,.txt,.tsv,text/csv,text/plain"
                        className="sr-only"
                        onChange={(e) => void handleRosterFileUpload(e)}
                      />
                      <button
                        type="button"
                        onClick={() => rosterFileInputRef.current?.click()}
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] dark:hover:border-[#38BDF8]"
                      >
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>استيراد CSV</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRosterOpen((prev) => !prev)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#102238]"
                      >
                        {rosterOpen ? 'إخفاء محرر الكشف' : 'لصق أرقام القيد'}
                      </button>
                      {hasLoadedRoster && (
                        <button
                          type="button"
                          onClick={() => {
                            setRosterText('');
                            setRosterFilter('all');
                          }}
                          className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>مسح</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {rosterOpen && (
                    <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
                      <textarea
                        rows={3}
                        dir="ltr"
                        value={rosterText}
                        onChange={(e) => setRosterText(e.target.value)}
                        placeholder="ألصق أرقام القيد من كشف المسجل (سطر لكل طالب أو CSV) — تُعالج محلياً في المتصفح ولا تُرفع للخادم."
                        className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] dark:text-[#F1F5F9] p-3 text-xs font-mono-tabular focus:border-[#0284C7]"
                      />
                    </div>
                  )}

                  {hasLoadedRoster && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0] dark:border-[#203959] text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        {(
                          [
                            { id: 'all', label: 'الكل' },
                            {
                              id: 'matched',
                              label: `مطابقون للكشف (${rosterEvaluation.matchedPendingUids.length} معلق)`,
                            },
                            {
                              id: 'unmatched',
                              label: `غير مدرجين (${rosterEvaluation.unmatchedPendingCount} معلق)`,
                            },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setRosterFilter(opt.id)}
                            className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                              rosterFilter === opt.id
                                ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-transparent'
                                : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      {rosterEvaluation.matchedPendingUids.length > 0 && (
                        <button
                          type="button"
                          disabled={batchApproving}
                          onClick={() => void handleBatchApproveMatched()}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          <span>
                            {batchApproving
                              ? 'جارٍ اعتماد الدفعة...'
                              : `قبول المطابقين دفعة واحدة (${Math.min(rosterEvaluation.matchedPendingUids.length, 50)})`}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {allUsers.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="relative sm:col-span-6">
                    <Search
                      className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="بحث بالاسم أو القيد أو اسم المستخدم..."
                      aria-label="بحث في قائمة العضويات"
                      className="w-full min-h-[44px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] pr-9 pl-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                    />
                  </div>
                  <select
                    aria-label="تصفية حسب القسم العلمي"
                    value={departmentFilter}
                    onChange={(e) => setDepartmentFilter(e.target.value)}
                    className="sm:col-span-3 min-h-[44px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 py-2 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    <option value="all">كل الأقسام العلمية</option>
                    {departmentOptions.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="تصفية حسب اللجنة"
                    value={committeeFilter}
                    onChange={(e) => setCommitteeFilter(e.target.value)}
                    className="sm:col-span-3 min-h-[44px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 py-2 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    <option value="all">كل اللجان</option>
                    <option value="unassigned">غير مكلّف بلجنة</option>
                    {activeCommittees.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {filteredUsers.length === 0 ? (
                <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-10 text-center text-sm text-[#475569] dark:text-[#94A3B8]">
                  {allUsers.length === 0
                    ? 'لا توجد طلبات عضوية مسجلة في قاعدة البيانات بعد.'
                    : 'لا توجد نتائج مطابقة لهذا القسم أو معايير التصفية.'}
                </div>
              ) : (
                <>
                  {/* Mobile View Cards */}
                  <div className="space-y-3 md:hidden">
                    {filteredUsers.slice(0, visibleLimit).map((u) => {
                      const latestEmail = latestEmailByUid.get(u.uid);
                      return (
                        <article
                          key={u.uid}
                          className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 space-y-0.5">
                              <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                                {u.fullName}
                              </div>
                              <div
                                className="font-mono-tabular text-[11px] text-[#0369A1] dark:text-[#38BDF8] truncate"
                                dir="ltr"
                              >
                                @{u.username || '—'} · {u.cardNumber === 'PENDING-0000' || u.cardNumber === 'PENDING-APPROVAL' ? 'قيد الاعتماد' : u.cardNumber}
                              </div>
                            </div>
                            <span
                              className={`text-xs font-bold shrink-0 ${
                                u.membershipStatus === 'active'
                                  ? 'text-[#047857] dark:text-[#34D399]'
                                  : u.membershipStatus === 'pending'
                                    ? 'text-[#B45309] dark:text-[#FBBF24]'
                                    : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                              }`}
                            >
                              {u.membershipStatus === 'active'
                                ? 'مفعل'
                                : u.membershipStatus === 'pending'
                                  ? 'بانتظار القبول'
                                  : u.membershipStatus === 'suspended'
                                    ? 'موقوف'
                                    : 'مرفوض'}
                            </span>
                          </div>

                          <div className="text-xs text-[#475569] dark:text-[#CBD5E1] flex flex-wrap items-center gap-2">
                            <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                              {u.studentId}
                            </span>
                            {hasLoadedRoster && (
                              <span
                                className={`text-[11px] font-bold ${
                                  rosterEvaluation.matchedUids.has(u.uid)
                                    ? 'text-[#047857] dark:text-[#34D399]'
                                    : 'text-[#B45309] dark:text-[#FBBF24]'
                                }`}
                              >
                                {rosterEvaluation.matchedUids.has(u.uid)
                                  ? '· مطابق لكشف القيد'
                                  : '· غير مدرج بالكشف'}
                              </span>
                            )}
                            <span aria-hidden="true">·</span>
                            <span>{u.department}</span>
                            <span aria-hidden="true">·</span>
                            <span>{u.semester}</span>
                          </div>

                          {latestEmail && (
                            <div className="flex items-center gap-1.5 text-[11px] text-[#0369A1] dark:text-[#38BDF8]">
                              <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>{getEmailDeliveryStatusLabel(latestEmail.deliveryStatus)}</span>
                            </div>
                          )}

                          <div>{renderCommitteeCell(u)}</div>

                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
                            {canApprove && u.membershipStatus === 'pending' && (
                              <button
                                type="button"
                                disabled={busyId === u.uid}
                                onClick={() => void handleApprovalChange(u, 'active')}
                                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                              >
                                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                <span>قبول سريع</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setDetailUserUid(u.uid)}
                              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap"
                            >
                              <Eye className="w-4 h-4" aria-hidden="true" />
                              <span>التفاصيل والإدارة</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {/* Compact Desktop Table (5 Clean Columns) */}
                  <div className="hidden md:block bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl overflow-x-auto">
                    <table className="w-full text-right text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-[#E2E8F0] dark:border-[#203959] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
                          <th className="py-3.5 px-4">الطالب والحساب</th>
                          <th className="py-3.5 px-4">القيد والقسم</th>
                          <th className="py-3.5 px-4">الحالة والبطاقة</th>
                          <th className="py-3.5 px-4">اللجنة المكلفة</th>
                          <th className="py-3.5 px-4">الإدارة</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                        {filteredUsers.slice(0, visibleLimit).map((u) => {
                          const latestEmail = latestEmailByUid.get(u.uid);
                          return (
                            <tr
                              key={u.uid}
                              className="hover:bg-[#F8FAFC] dark:hover:bg-[#13253E] align-middle"
                            >
                              <td className="py-3.5 px-4 space-y-0.5">
                                <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                                  {u.fullName}
                                </div>
                                <div
                                  className="font-mono-tabular text-[11px] text-[#0369A1] dark:text-[#38BDF8]"
                                  dir="ltr"
                                >
                                  @{u.username || '—'} · {u.email}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-xs text-[#475569] dark:text-[#CBD5E1] space-y-0.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                                    {u.studentId}
                                  </span>
                                  {hasLoadedRoster && (
                                    <span
                                      className={`text-[11px] font-bold ${
                                        rosterEvaluation.matchedUids.has(u.uid)
                                          ? 'text-[#047857] dark:text-[#34D399]'
                                          : 'text-[#B45309] dark:text-[#FBBF24]'
                                      }`}
                                    >
                                      {rosterEvaluation.matchedUids.has(u.uid)
                                        ? '✓ مطابق'
                                        : '✕ غير مدرج'}
                                    </span>
                                  )}
                                </div>
                                <div>
                                  {u.department} · {u.semester}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-xs space-y-0.5">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`font-bold ${
                                      u.membershipStatus === 'active'
                                        ? 'text-[#047857] dark:text-[#34D399]'
                                        : u.membershipStatus === 'rejected' ||
                                            u.membershipStatus === 'suspended'
                                          ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                                          : 'text-[#B45309] dark:text-[#FBBF24]'
                                    }`}
                                  >
                                    {u.membershipStatus === 'active'
                                      ? 'مقبول ومفعل'
                                      : u.membershipStatus === 'rejected'
                                        ? 'مرفوض'
                                        : u.membershipStatus === 'suspended'
                                          ? 'موقوف'
                                          : 'قيد المراجعة'}
                                  </span>
                                  <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                                  <span className="font-mono-tabular text-[#0369A1] dark:text-[#38BDF8]">
                                    {u.cardNumber === 'PENDING-0000' ||
                                    u.cardNumber === 'PENDING-APPROVAL'
                                      ? 'بدون بطاقة'
                                      : u.cardNumber}
                                  </span>
                                </div>
                                {latestEmail && (
                                  <div className="flex items-center gap-1 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                                    <Mail className="w-3 h-3 shrink-0" aria-hidden="true" />
                                    <span>{getEmailDeliveryStatusLabel(latestEmail.deliveryStatus)}</span>
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-4">{renderCommitteeCell(u)}</td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-1.5">
                                  {canApprove && u.membershipStatus === 'pending' && (
                                    <button
                                      type="button"
                                      disabled={busyId === u.uid}
                                      onClick={() => void handleApprovalChange(u, 'active')}
                                      className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>قبول</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setDetailUserUid(u.uid)}
                                    className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] dark:hover:border-[#38BDF8] whitespace-nowrap"
                                  >
                                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>تفاصيل وإدارة</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {(filteredUsers.length > visibleLimit || hasMoreUsers) && (
                    <div className="px-4 py-3 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#475569] dark:text-[#CBD5E1] font-mono-tabular">
                        عرض {Math.min(visibleLimit, filteredUsers.length)} من أصل {filteredUsers.length} سجل
                      </span>
                      <div className="flex items-center gap-2">
                        {filteredUsers.length > visibleLimit && (
                          <button
                            type="button"
                            onClick={() => setVisibleLimit((prev) => prev + 20)}
                            className="min-h-[40px] px-4 py-1.5 rounded-lg bg-white dark:bg-[#0E1C2F] border border-[#CBD5E1] dark:border-[#334155] font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] dark:hover:border-[#38BDF8]"
                          >
                            عرض المزيد
                          </button>
                        )}
                        {hasMoreUsers && onLoadMoreUsers && (
                          <button
                            type="button"
                            onClick={onLoadMoreUsers}
                            className="min-h-[40px] px-4 py-1.5 rounded-lg itsu-btn-soft-theme font-semibold"
                          >
                            تحميل دفعة إضافية من الخادم
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          ) : (
            /* Profile Change Requests Tab */
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#CBD5E1]">
                <span className="flex items-center gap-1.5 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  <Edit3 className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                  طلبات تعديل بيانات الأعضاء المقيدة
                </span>
                <span className="font-mono-tabular text-[#0369A1] dark:text-[#38BDF8] font-semibold">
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
                            className="flex-1 min-h-[44px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5 text-xs"
                          />
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={busyId === req.id}
                              onClick={() => void handleReviewChangeRequest(req, true)}
                              className="min-h-[44px] px-3.5 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
                            >
                              اعتماد وتطبيق التعديل
                            </button>
                            <button
                              type="button"
                              disabled={busyId === req.id}
                              onClick={() => void handleReviewChangeRequest(req, false)}
                              className="min-h-[44px] px-3.5 py-1.5 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D] disabled:opacity-50"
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
            </div>
          )}
        </section>
      )}

      <MemberDetailModal
        user={detailUser}
        targetRole={detailUserRole}
        isSuperAdmin={isSuperAdmin}
        isSelf={Boolean(detailUser && detailUser.uid === userUid)}
        canDelete={detailDeleteCheck.allowed}
        canApprove={canApprove}
        canAssignCommittee={canAssignCommittee}
        activeCommittees={activeCommittees}
        committeeDraft={
          detailUser ? committeeDrafts[detailUser.uid] ?? detailUser.committeeInterest ?? '' : ''
        }
        rejectionReasonDraft={
          detailUser ? rejectionReasons[detailUser.uid] ?? detailUser.rejectionReason ?? '' : ''
        }
        latestEmail={detailUser ? latestEmailByUid.get(detailUser.uid) : undefined}
        busy={Boolean(detailUser && busyId === detailUser.uid)}
        onChangeCommitteeDraft={(val) => {
          if (!detailUser) return;
          setCommitteeDrafts((prev) => ({ ...prev, [detailUser.uid]: val }));
        }}
        onChangeRejectionReasonDraft={(val) => {
          if (!detailUser) return;
          setRejectionReasons((prev) => ({ ...prev, [detailUser.uid]: val }));
        }}
        onSaveCommittee={(user) => void handleAssignCommittee(user)}
        onApprovalChange={(user, status) => void handleApprovalChange(user, status)}
        onDeleteAccount={(user) => void handleDeleteAccount(user)}
        onClose={() => setDetailUserUid(null)}
      />
    </div>
  );
}
