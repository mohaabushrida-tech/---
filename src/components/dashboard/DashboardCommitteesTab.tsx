import { Edit3, Layers, Plus, Trash2, Users } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  createCommittee,
  createTaskForce,
  deleteCommittee,
  deleteCouncilProfile,
  deleteTaskForce,
  updateCommittee,
  updateTaskForceStatus,
  updateUnionDepartments,
  upsertCouncilProfile,
} from '../../services/itsuService';
import type {
  AcademicEvent,
  Committee,
  CouncilProfile,
  CouncilTask,
  Initiative,
  PermissionKey,
  RoleAssignment,
  TaskForce,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import { formatFirestoreUiError } from '../../utils/errorMessages';
import {
  hasMinRole,
  hasPermission,
  validateCommitteeInput,
  validateDepartmentName,
} from '../../utils/rbac';
import { useConfirm } from '../ConfirmDialog';
import { CommitteeWorkspacePanel } from '../committees/CommitteeWorkspacePanel';

interface DashboardCommitteesTabProps {
  userUid: string | null;
  userRole: UserRole;
  grantedPermissions: PermissionKey[];
  committees: Committee[];
  departments: string[];
  taskForces: TaskForce[];
  councilProfiles: CouncilProfile[];
  allUsers?: UserProfile[];
  allRoles?: RoleAssignment[];
  tasks?: CouncilTask[];
  events?: AcademicEvent[];
  initiatives?: Initiative[];
  onOpenCommitteeBroadcast?: (committeeId: string) => void;
  onFeedback: (msg: string) => void;
  onRequireAuth: () => void;
}

export function DashboardCommitteesTab({
  userUid,
  userRole,
  grantedPermissions,
  committees,
  departments,
  taskForces,
  councilProfiles,
  allUsers = [],
  allRoles = [],
  tasks = [],
  events = [],
  initiatives = [],
  onOpenCommitteeBroadcast,
  onFeedback,
  onRequireAuth,
}: DashboardCommitteesTabProps) {
  const confirm = useConfirm();
  const [submitting, setSubmitting] = useState(false);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);

  const canManageCommittees =
    userRole === 'super_admin' ||
    userRole === 'executive' ||
    hasPermission(userRole, grantedPermissions, 'manage_committees');
  const canEditDepartments = canManageCommittees;
  const canManageCouncilProfiles = hasMinRole(userRole, 'executive');

  const [editingCommittee, setEditingCommittee] = useState<Committee | null>(null);
  const [commName, setCommName] = useState('');
  const [commEn, setCommEn] = useState('');
  const [commHead, setCommHead] = useState('');
  const [commGoal, setCommGoal] = useState('5');
  const [commDesc, setCommDesc] = useState('');
  const [commError, setCommError] = useState<string | null>(null);

  const [newDepartmentName, setNewDepartmentName] = useState('');
  const [editingDeptIdx, setEditingDeptIdx] = useState<number | null>(null);
  const [editingDeptValue, setEditingDeptValue] = useState('');
  const [deptError, setDeptError] = useState<string | null>(null);
  const [deptSaving, setDeptSaving] = useState(false);

  const [tfTitle, setTfTitle] = useState('');
  const [tfCoordUid, setTfCoordUid] = useState('');
  const [tfCoord, setTfCoord] = useState('');
  const [tfCommitteeId, setTfCommitteeId] = useState(committees[0]?.id ?? 'activities');
  const [tfSelectedMemberUids, setTfSelectedMemberUids] = useState<string[]>([]);
  const [tfMembers, setTfMembers] = useState('');
  const [tfLinkValue, setTfLinkValue] = useState('');

  const [editingProfile, setEditingProfile] = useState<CouncilProfile | null>(null);
  const [cpName, setCpName] = useState('');
  const [cpRoleTitle, setCpRoleTitle] = useState('');
  const [cpCommitteeId, setCpCommitteeId] = useState(committees[0]?.id ?? 'technical');
  const [cpSpec, setCpSpec] = useState(departments[0] ?? 'الاتجاه العام');
  const [cpHours, setCpHours] = useState('');
  const [cpBio, setCpBio] = useState('');
  const [cpTasksDone, setCpTasksDone] = useState('0');
  const [cpError, setCpError] = useState<string | null>(null);
  const [cpSaving, setCpSaving] = useState(false);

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

  const sortedCommittees = committees.slice().sort((a, b) => a.order - b.order);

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
        onFeedback('تم تحديث بيانات اللجنة بنجاح.');
      } else {
        await createCommittee({
          name: commName,
          englishName: commEn,
          headName: commHead,
          plannedGoal: goalNum,
          description: commDesc,
          order: committees.length + 1,
        });
        onFeedback('تمت إضافة اللجنة الجديدة إلى هيكلة الاتحاد.');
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
      onFeedback(nextActive ? `تم تفعيل «${c.name}» بنجاح.` : `تم تجميد «${c.name}» مؤقتاً.`);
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
      onFeedback(`تم حذف «${c.name}» بنجاح.`);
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

  const activeMembersList = allUsers.filter((u) => u.membershipStatus === 'active');

  const handleCreateTaskForce = async (e: FormEvent) => {
    e.preventDefault();
    const chosenCoordUser = activeMembersList.find((u) => u.uid === tfCoordUid);
    const resolvedCoordName = chosenCoordUser ? chosenCoordUser.fullName : tfCoord.trim();
    const chosenMembers = activeMembersList.filter((u) => tfSelectedMemberUids.includes(u.uid));
    const resolvedMembersSummary =
      tfMembers.trim() || chosenMembers.map((m) => m.fullName).join('، ');

    if (tfTitle.trim().length < 3 || resolvedCoordName.length < 2 || resolvedMembersSummary.length < 3) {
      onFeedback('يرجى إكمال عنوان الفريق واسم المنسق وأعضاء الفريق (3 أحرف على الأقل).');
      return;
    }

    const [linkKind, linkId] = tfLinkValue ? tfLinkValue.split(':') : ['', ''];
    const linkedInitiative =
      linkKind === 'initiative' ? initiatives.find((i) => i.id === linkId) : undefined;
    const linkedEvent = linkKind === 'event' ? events.find((ev) => ev.id === linkId) : undefined;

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
        coordinatorUid: chosenCoordUser?.uid,
        coordinatorName: resolvedCoordName,
        committeeId: committeeObj?.id ?? tfCommitteeId,
        committeeName: committeeObj?.name ?? 'لجنة الأنشطة',
        memberUids: chosenMembers.map((m) => m.uid),
        memberNames: chosenMembers.map((m) => m.fullName),
        membersSummary: resolvedMembersSummary,
        linkedInitiativeId: linkedInitiative?.id,
        linkedInitiativeTitle: linkedInitiative?.title,
        linkedEventId: linkedEvent?.id,
        linkedEventTitle: linkedEvent?.title,
      });
      setTfTitle('');
      setTfCoordUid('');
      setTfCoord('');
      setTfSelectedMemberUids([]);
      setTfMembers('');
      setTfLinkValue('');
      onFeedback('تم تشكيل فريق المشروع المؤقت (Task Force) بنجاح.');
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر تشكيل فريق المشروع المؤقت.'));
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
      onFeedback(
        nextStatus === 'completed'
          ? `تم إغلاق فريق «${tf.title}» وتوثيقه كمكتمل.`
          : `تمت إعادة تفعيل فريق «${tf.title}».`
      );
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر تحديث حالة الفريق المؤقت.'));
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
      onFeedback(`تم حذف فريق «${tf.title}» بنجاح.`);
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر حذف الفريق المؤقت.'));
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
      onFeedback('تمت إضافة القسم العلمي / التخصص بنجاح وتحديث استمارات التسجيل.');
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
      const next = departments.map((item, i) => (i === idx ? editingDeptValue.trim() : item));
      await updateUnionDepartments({ departments: next, updatedByUid: userUid });
      setEditingDeptIdx(null);
      setEditingDeptValue('');
      onFeedback('تم تعديل اسم القسم العلمي / التخصص بنجاح.');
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
      onFeedback('تم حذف القسم من القائمة المعتمدة بنجاح.');
    } catch (saveErr) {
      setDeptError(formatFirestoreUiError(saveErr, 'تعذر حذف القسم.'));
    } finally {
      setDeptSaving(false);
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
      onFeedback('تم حفظ ملف عضو المجلس في الدليل بنجاح.');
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
      onFeedback(`تم حذف «${profile.name}» من دليل أعضاء المجلس.`);
    } catch (err) {
      onFeedback(formatFirestoreUiError(err, 'تعذر حذف عضو المجلس من الدليل.'));
    }
  };

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              اللجان المرنة (قابلة للزيادة أو التنقيص)
            </h2>
            <span className="font-mono-tabular text-xs text-[#475569] dark:text-[#CBD5E1]">
              الفعّالة: {committees.filter((c) => c.isActive !== false).length} / {committees.length}
            </span>
          </div>

          <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl divide-y divide-[#E2E8F0] dark:divide-[#203959]">
            {sortedCommittees.map((c) => (
              <article
                key={c.id}
                className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  c.isActive === false ? 'opacity-65' : ''
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono-tabular text-[#0369A1] dark:text-[#38BDF8] font-semibold">
                      {c.englishName}
                    </span>
                    <span aria-hidden="true" className="dark:text-[#64748B]">·</span>
                    <span
                      className={
                        c.isActive !== false
                          ? 'text-[#047857] dark:text-[#34D399] font-semibold'
                          : 'text-[#B45309] dark:text-[#FBBF24] font-semibold'
                      }
                    >
                      {c.isActive !== false ? 'لجنة مفعّلة' : 'مجمّدة مؤقتاً'}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">{c.name}</h3>
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">{c.description}</p>
                  <div className="text-xs text-[#475569] dark:text-[#CBD5E1] flex flex-wrap items-center gap-1.5">
                    <span>
                      الرئيس: <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{c.headName}</strong>
                    </span>
                    {c.deputyHeadName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          النائب: <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{c.deputyHeadName}</strong>
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>
                      الهدف الشهري: <span className="font-mono-tabular">{c.plannedGoal}</span>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedWorkspaceId((prev) => (prev === c.id ? null : c.id))
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                      selectedWorkspaceId === c.id
                        ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                        : 'border-[#BAE6FD] dark:border-[#1E496D] bg-[#F0F9FF] dark:bg-[#0C263B] text-[#0369A1] dark:text-[#38BDF8]'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>مساحة اللجنة</span>
                  </button>
                  {canManageCommittees && (
                    <>
                      <button
                        type="button"
                        onClick={() => startEditCommittee(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#102238] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>تعديل</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleCommitteeActive(c)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#102238] text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
                      >
                        {c.isActive !== false ? 'تجميد' : 'تفعيل'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteCommitteeAction(c)}
                        className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#102238] text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D]"
                        aria-label={`حذف ${c.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          {canManageCommittees ? (
            <form
              onSubmit={handleCommitteeSubmit}
              className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-3">
                <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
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
                    className="text-xs font-medium text-[#475569] dark:text-[#CBD5E1] hover:underline"
                  >
                    إلغاء التعديل
                  </button>
                )}
              </div>

              {commError && (
                <div role="alert" className="p-2.5 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                  {commError}
                </div>
              )}

              <div>
                <label htmlFor="cm-name" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  اسم اللجنة (عربي)
                </label>
                <input
                  id="cm-name"
                  type="text"
                  value={commName}
                  onChange={(e) => setCommName(e.target.value)}
                  placeholder="مثال: لجنة خدمة المجتمع والتطوع"
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cm-en" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                    الاسم المختصر (EN)
                  </label>
                  <input
                    id="cm-en"
                    type="text"
                    value={commEn}
                    onChange={(e) => setCommEn(e.target.value)}
                    placeholder="Community & Volunteering"
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
                <div>
                  <label htmlFor="cm-goal" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                    الهدف الشهري
                  </label>
                  <input
                    id="cm-goal"
                    type="number"
                    min={1}
                    value={commGoal}
                    onChange={(e) => setCommGoal(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cm-head" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  رئيس / منسق اللجنة
                </label>
                <input
                  id="cm-head"
                  type="text"
                  value={commHead}
                  onChange={(e) => setCommHead(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>

              <div>
                <label htmlFor="cm-desc" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  الاختصاصات والمهام
                </label>
                <textarea
                  id="cm-desc"
                  rows={3}
                  value={commDesc}
                  onChange={(e) => setCommDesc(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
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
            <div className="p-5 rounded-xl bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] text-xs text-[#475569] dark:text-[#CBD5E1]">
              تعديل اللجان أو إضافة لجان جديدة متاح للرئيس والأمانة العامة ومن يملك إذن «إدارة الهيكلة واللجان المرنة».
            </div>
          )}
        </div>
      </div>

      {selectedWorkspaceId && (
        <CommitteeWorkspacePanel
          committee={committees.find((c) => c.id === selectedWorkspaceId) ?? null}
          userRole={userRole}
          userUid={userUid}
          allUsers={allUsers}
          allRoles={allRoles}
          taskForces={taskForces}
          tasks={tasks}
          events={events}
          initiatives={initiatives}
          canManageCommittees={canManageCommittees}
          onBroadcastToCommittee={onOpenCommitteeBroadcast}
          onFeedback={onFeedback}
          onClose={() => setSelectedWorkspaceId(null)}
        />
      )}

      <div className="pt-8 border-t border-[#E2E8F0] dark:border-[#203959] space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            فرق المشاريع المؤقتة (Task Force)
          </h2>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1">
            فرق مرنة تُشكّل لمهمة أو فعالية أو مبادرة محددة بمشاركة أعضاء محددين وتُغلق فور انتهاء المشروع.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {taskForces.map((tf) => (
            <article key={tf.id} className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#0369A1] dark:text-[#38BDF8] font-semibold">{tf.committeeName}</span>
                <span className={tf.status === 'active' ? 'text-[#047857] dark:text-[#34D399] font-semibold' : 'text-[#475569] dark:text-[#94A3B8]'}>
                  {tf.status === 'active' ? 'فريق نشط' : 'مكتمل ومحلول'}
                </span>
              </div>
              <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">{tf.title}</h3>
              {(tf.linkedInitiativeTitle || tf.linkedEventTitle) && (
                <div className="text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                  {tf.linkedInitiativeTitle
                    ? `مرتبط بمبادرة: ${tf.linkedInitiativeTitle}`
                    : `مرتبط بفعالية: ${tf.linkedEventTitle}`}
                </div>
              )}
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">{tf.membersSummary}</p>
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between text-xs">
                <span className="text-[#475569] dark:text-[#CBD5E1]">
                  المنسق: <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{tf.coordinatorName}</strong>
                </span>
                {canManageCommittees && (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void handleToggleTaskForce(tf)}
                      className="text-[#0369A1] dark:text-[#38BDF8] font-semibold hover:underline"
                    >
                      {tf.status === 'active' ? 'إغلاق الفريق' : 'إعادة تفعيل'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteTaskForceAction(tf)}
                      className="text-[#B91C1C] dark:text-[#FCA5A5] font-semibold hover:underline"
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
            className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label htmlFor="tf-title" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  اسم فريق المشروع المؤقت
                </label>
                <input
                  id="tf-title"
                  type="text"
                  value={tfTitle}
                  onChange={(e) => setTfTitle(e.target.value)}
                  placeholder="فريق معرض المشاريع"
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>

              <div>
                <label htmlFor="tf-coord" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  منسق الفريق
                </label>
                {activeMembersList.length > 0 ? (
                  <select
                    id="tf-coord"
                    value={tfCoordUid}
                    onChange={(e) => setTfCoordUid(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  >
                    <option value="">اختر منسقاً أو أدخل اسماً يدوياً...</option>
                    {activeMembersList.map((u) => (
                      <option key={u.uid} value={u.uid}>
                        {u.fullName}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="tf-coord"
                    type="text"
                    value={tfCoord}
                    onChange={(e) => setTfCoord(e.target.value)}
                    placeholder="اسم المنسق"
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  />
                )}
                {activeMembersList.length > 0 && !tfCoordUid && (
                  <input
                    type="text"
                    value={tfCoord}
                    onChange={(e) => setTfCoord(e.target.value)}
                    placeholder="أو اكتب اسم المنسق يدوياً..."
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5 text-xs"
                  />
                )}
              </div>

              <div>
                <label htmlFor="tf-comm" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  اللجنة الحاضنة
                </label>
                <select
                  id="tf-comm"
                  value={tfCommitteeId}
                  onChange={(e) => setTfCommitteeId(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                >
                  {committees.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="tf-link" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  ربط بمبادرة أو فعالية (اختياري)
                </label>
                <select
                  id="tf-link"
                  value={tfLinkValue}
                  onChange={(e) => setTfLinkValue(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                >
                  <option value="">غير مرتبط بنشاط محدد</option>
                  {initiatives.length > 0 && (
                    <optgroup label="المبادرات والدورات">
                      {initiatives.map((i) => (
                        <option key={i.id} value={`initiative:${i.id}`}>
                          مبادرة: {i.title}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {events.length > 0 && (
                    <optgroup label="الفعاليات الأكاديمية">
                      {events.map((ev) => (
                        <option key={ev.id} value={`event:${ev.id}`}>
                          فعالية: {ev.title}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
            </div>

            {activeMembersList.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  تحديد الأعضاء المشاركين في الفريق ({tfSelectedMemberUids.length} مختار):
                </div>
                <div className="max-h-28 overflow-y-auto flex flex-wrap gap-1.5 p-2 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#102238]">
                  {activeMembersList.map((member) => {
                    const checked = tfSelectedMemberUids.includes(member.uid);
                    return (
                      <label
                        key={member.uid}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] cursor-pointer ${
                          checked
                            ? 'border-[#047857] bg-[#ECFDF5] dark:bg-[#0B2922] text-[#047857] dark:text-[#34D399] font-semibold'
                            : 'border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] text-[#475569] dark:text-[#CBD5E1]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setTfSelectedMemberUids((prev) => Array.from(new Set([...prev, member.uid])));
                            } else {
                              setTfSelectedMemberUids((prev) => prev.filter((id) => id !== member.uid));
                            }
                          }}
                          className="rounded border-[#CBD5E1]"
                        />
                        <span>{member.fullName}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="flex-1">
                <label htmlFor="tf-mem" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  وصف تشكيلة الأعضاء (يُعبأ تلقائياً من المختارين أو يُكتب يدوياً)
                </label>
                <input
                  id="tf-mem"
                  type="text"
                  value={tfMembers}
                  onChange={(e) => setTfMembers(e.target.value)}
                  placeholder="عضو تقني + عضو إعلامي + عضو تنظيمي..."
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[42px] px-5 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1] transition-colors whitespace-nowrap"
              >
                تشكيل فريق مشروع مؤقت
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="pt-8 border-t border-[#E2E8F0] dark:border-[#203959] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              أقسام الكلية والتخصصات (قابلة للإضافة والتعديل والحذف)
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1">
              تظهر هذه القائمة مباشرة في استمارة العضوية واستمارات المبادرات وطلبات تعديل البيانات.
            </p>
          </div>
          <span className="font-mono-tabular text-xs text-[#475569] dark:text-[#CBD5E1]">
            {departments.length} أقسام معتمدة
          </span>
        </div>

        {deptError && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]"
          >
            {deptError}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl divide-y divide-[#E2E8F0] dark:divide-[#203959]">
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
                      className="flex-1 min-w-[180px] rounded-lg border border-[#0284C7] px-3 py-1.5 text-sm bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] focus:outline-2 focus:outline-[#0284C7]/20"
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
                      className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-xs font-medium text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
                    >
                      إلغاء
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-tabular text-xs text-[#475569] dark:text-[#94A3B8]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">{dept}</span>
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
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#102238] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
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
                          className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#102238] text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D] disabled:opacity-40 disabled:cursor-not-allowed"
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
                className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4"
              >
                <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] border-b border-[#E2E8F0] dark:border-[#203959] pb-3">
                  إضافة قسم علمي أو تخصص جديد
                </h3>
                <div>
                  <label
                    htmlFor="new-dept-name"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                  >
                    اسم القسم أو التخصص (عربي)
                  </label>
                  <input
                    id="new-dept-name"
                    type="text"
                    value={newDepartmentName}
                    onChange={(e) => setNewDepartmentName(e.target.value)}
                    placeholder="مثال: الحوسبة السحابية وتطوير الويب"
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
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
              <div className="p-5 rounded-xl bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] text-xs text-[#475569] dark:text-[#CBD5E1]">
                تعديل أقسام الكلية والتخصصات متاح لرئيس الاتحاد ونائب الرئيس ومن يملك إذن «إدارة الهيكلة واللجان المرنة».
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="pt-8 border-t border-[#E2E8F0] dark:border-[#203959] space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              دليل أعضاء المجلس المعتمدين ({councilProfiles.length})
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            {councilProfiles.length === 0 ? (
              <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 text-xs text-[#475569] dark:text-[#CBD5E1]">
                لم تُدرج ملفات مكتب المجلس التنفيذي بعد. أضف أول عضو من النموذج المقابل.
              </div>
            ) : (
              <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                {councilProfiles.map((p) => (
                  <div
                    key={p.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">{p.name}</div>
                      <div className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">{p.roleTitle}</div>
                      <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                        {p.committeeName} · {p.specialization}
                      </div>
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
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
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] dark:bg-[#102238] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>تعديل</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCouncilProfileAction(p)}
                          className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] dark:bg-[#102238] text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D]"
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
                className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-3.5"
              >
                <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-3">
                  <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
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
                      className="text-xs text-[#475569] dark:text-[#CBD5E1] hover:underline"
                    >
                      إلغاء
                    </button>
                  )}
                </div>

                {cpError && (
                  <div role="alert" className="p-2.5 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                    {cpError}
                  </div>
                )}

                <div>
                  <label htmlFor="cp-name" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    الاسم الكامل
                  </label>
                  <input
                    id="cp-name"
                    type="text"
                    value={cpName}
                    onChange={(e) => setCpName(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cp-role" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                      الصفة / المنصب
                    </label>
                    <input
                      id="cp-role"
                      type="text"
                      value={cpRoleTitle}
                      onChange={(e) => setCpRoleTitle(e.target.value)}
                      placeholder="رئيس اللجنة التقنية"
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="cp-comm" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                      اللجنة
                    </label>
                    <select
                      id="cp-comm"
                      value={cpCommitteeId}
                      onChange={(e) => setCpCommitteeId(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-3 py-2 text-xs bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9]"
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
                    <label htmlFor="cp-spec" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                      التخصص
                    </label>
                    <input
                      id="cp-spec"
                      type="text"
                      value={cpSpec}
                      onChange={(e) => setCpSpec(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="cp-hours" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                      الساعات المكتبية
                    </label>
                    <input
                      id="cp-hours"
                      type="text"
                      value={cpHours}
                      onChange={(e) => setCpHours(e.target.value)}
                      placeholder="الأحد والثلاثاء 10–12"
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cp-bio" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    نبذة مختصرة
                  </label>
                  <textarea
                    id="cp-bio"
                    rows={2}
                    value={cpBio}
                    onChange={(e) => setCpBio(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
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
              <div className="p-5 rounded-xl bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] text-xs text-[#475569] dark:text-[#CBD5E1]">
                إدارة دليل أعضاء المجلس متاحة لرئيس الاتحاد ونائبه وأمين السر.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
