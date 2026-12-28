/**
 * مساحة فريق الاتحاد · فريق لجنتي وإدارة اللجان
 * أبرز الصادرات: CommitteesManagementSection
 */
import {
  Building2,
  Edit3,
  Layers,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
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
} from '../../core/services/itsuService';
import type {
  AcademicEvent,
  Committee,
  CouncilProfile,
  CouncilTask,
  Initiative,
  MemberDirectoryEntry,
  PermissionKey,
  RoleAssignment,
  TaskForce,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import {
  getEffectiveScopedCommitteeId,
  getRoleLabel,
  hasMinRole,
  hasPermission,
  validateCommitteeInput,
  validateDepartmentName,
} from '../../utils/rbac/rbac';
import { CommitteeWorkspacePanel } from './CommitteeWorkspacePanel';
import { useConfirm } from '../../core/ui/ConfirmDialog';
import { SectionVisualBanner } from '../../core/ui/SectionVisualBanner';

interface CommitteesManagementSectionProps {
  userUid: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  grantedPermissions: PermissionKey[];
  committees: Committee[];
  departments: string[];
  taskForces: TaskForce[];
  councilProfiles: CouncilProfile[];
  allUsers: UserProfile[];
  memberDirectory?: MemberDirectoryEntry[];
  allRoles: RoleAssignment[];
  tasks: CouncilTask[];
  events: AcademicEvent[];
  initiatives: Initiative[];
  onOpenCommitteeBroadcast?: (committeeId: string) => void;
  onRequireAuth: () => void;
}

type CommitteesTab = 'committees' | 'task_forces' | 'departments_council';

export function CommitteesManagementSection({
  userUid,
  userRole,
  userCommitteeId,
  grantedPermissions,
  committees,
  departments,
  taskForces,
  councilProfiles,
  allUsers,
  memberDirectory = [],
  allRoles,
  tasks,
  events,
  initiatives,
  onOpenCommitteeBroadcast,
  onRequireAuth,
}: CommitteesManagementSectionProps) {
  const confirm = useConfirm();
  const [activeTab, setActiveTab] = useState<CommitteesTab>('committees');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canManageCommittees =
    userRole === 'super_admin' ||
    userRole === 'executive' ||
    hasPermission(userRole, grantedPermissions, 'manage_committees');
  const canManageCouncilProfiles = hasMinRole(userRole, 'executive');
  const canCreateTaskForce = canManageCommittees || hasMinRole(userRole, 'committee_deputy');
  const scopedCommitteeId = canManageCommittees
    ? null
    : getEffectiveScopedCommitteeId(userRole, userCommitteeId);

  const visibleCommittees = committees
    .filter((c) => !scopedCommitteeId || c.id === scopedCommitteeId)
    .slice()
    .sort((a, b) => a.order - b.order);

  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(
    scopedCommitteeId ?? committees[0]?.id ?? null
  );
  const [showCommitteeForm, setShowCommitteeForm] = useState(false);
  const [editingCommittee, setEditingCommittee] = useState<Committee | null>(null);
  const [commName, setCommName] = useState('');
  const [commEn, setCommEn] = useState('');
  const [commHead, setCommHead] = useState('');
  const [commGoal, setCommGoal] = useState('5');
  const [commDesc, setCommDesc] = useState('');
  const [commError, setCommError] = useState<string | null>(null);

  const [showTaskForceForm, setShowTaskForceForm] = useState(false);
  const [tfTitle, setTfTitle] = useState('');
  const [tfCoordUid, setTfCoordUid] = useState('');
  const [tfCoord, setTfCoord] = useState('');
  const [tfCommitteeId, setTfCommitteeId] = useState(
    scopedCommitteeId ?? committees[0]?.id ?? 'activities'
  );
  const [tfSelectedMemberUids, setTfSelectedMemberUids] = useState<string[]>([]);
  const [tfMembers, setTfMembers] = useState('');
  const [tfLinkValue, setTfLinkValue] = useState('');

  const [newDepartmentName, setNewDepartmentName] = useState('');
  const [editingDeptIdx, setEditingDeptIdx] = useState<number | null>(null);
  const [editingDeptValue, setEditingDeptValue] = useState('');
  const [deptError, setDeptError] = useState<string | null>(null);
  const [deptSaving, setDeptSaving] = useState(false);

  const [showCouncilForm, setShowCouncilForm] = useState(false);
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
    if (scopedCommitteeId && visibleCommittees.some((c) => c.id === scopedCommitteeId)) {
      setSelectedWorkspaceId(scopedCommitteeId);
    }
  }, [scopedCommitteeId, visibleCommittees]);

  useEffect(() => {
    if (committees.length > 0) {
      if (!committees.some((c) => c.id === tfCommitteeId)) {
        setTfCommitteeId(scopedCommitteeId ?? committees[0].id);
      }
      if (!committees.some((c) => c.id === cpCommitteeId)) {
        setCpCommitteeId(committees[0].id);
      }
    }
  }, [committees, tfCommitteeId, cpCommitteeId, scopedCommitteeId]);

  const activeMembersList = (memberDirectory.length > 0 ? memberDirectory : allUsers).filter(
    (u) => u.membershipStatus === 'active'
  );

  const resetCommitteeForm = () => {
    setEditingCommittee(null);
    setShowCommitteeForm(false);
    setCommName('');
    setCommEn('');
    setCommHead('');
    setCommGoal('5');
    setCommDesc('');
    setCommError(null);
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
        setFeedback('تم تحديث بيانات اللجنة بنجاح.');
      } else {
        await createCommittee({
          name: commName,
          englishName: commEn,
          headName: commHead,
          plannedGoal: goalNum,
          description: commDesc,
          order: committees.length + 1,
        });
        setFeedback('تمت إضافة اللجنة الجديدة إلى هيكلة الاتحاد.');
      }
      resetCommitteeForm();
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
      setFeedback(nextActive ? `تم تفعيل «${c.name}» بنجاح.` : `تم تجميد «${c.name}» مؤقتاً.`);
    } catch (err) {
      setFeedback(formatFirestoreUiError(err, 'تعذر تحديث حالة اللجنة.'));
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
      if (selectedWorkspaceId === c.id) setSelectedWorkspaceId(null);
      setFeedback(`تم حذف «${c.name}» بنجاح.`);
    } catch (err) {
      setFeedback(formatFirestoreUiError(err, 'تعذر حذف اللجنة.'));
    }
  };

  const handleCreateTaskForce = async (e: FormEvent) => {
    e.preventDefault();
    const chosenCoordUser = activeMembersList.find((u) => u.uid === tfCoordUid);
    const resolvedCoordName = chosenCoordUser ? chosenCoordUser.fullName : tfCoord.trim();
    const chosenMembers = activeMembersList.filter((u) => tfSelectedMemberUids.includes(u.uid));
    const resolvedMembersSummary =
      tfMembers.trim() || chosenMembers.map((m) => m.fullName).join('، ');

    if (tfTitle.trim().length < 3 || resolvedCoordName.length < 2 || resolvedMembersSummary.length < 3) {
      setFeedback('يرجى إكمال عنوان الفريق واسم المنسق وأعضاء الفريق (3 أحرف على الأقل).');
      return;
    }

    const [linkKind, linkId] = tfLinkValue ? tfLinkValue.split(':') : ['', ''];
    const linkedInitiative =
      linkKind === 'initiative' ? initiatives.find((i) => i.id === linkId) : undefined;
    const linkedEvent = linkKind === 'event' ? events.find((ev) => ev.id === linkId) : undefined;
    const targetCommitteeId = scopedCommitteeId ?? tfCommitteeId;
    const committeeObj = committees.find((c) => c.id === targetCommitteeId) ?? committees[0];

    const confirmed = await confirm({
      title: 'تأكيد تشكيل لجنة مؤقتة / فريق مشروع',
      message: `هل تريد تشكيل «${tfTitle.trim()}» تحت إشراف ${committeeObj?.name ?? 'اللجنة المختارة'}؟`,
      confirmLabel: 'تشكيل الفريق',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await createTaskForce({
        title: tfTitle,
        coordinatorUid: chosenCoordUser?.uid,
        coordinatorName: resolvedCoordName,
        committeeId: committeeObj?.id ?? targetCommitteeId,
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
      setShowTaskForceForm(false);
      setFeedback('تم تشكيل اللجنة المؤقتة / فريق المشروع بنجاح.');
    } catch (err) {
      setFeedback(formatFirestoreUiError(err, 'تعذر تشكيل اللجنة المؤقتة.'));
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
          ? `هل تريد إغلاق «${tf.title}» وتوثيقه كمكتمل؟`
          : `هل تريد إعادة تفعيل «${tf.title}»؟`,
      confirmLabel: nextStatus === 'completed' ? 'إغلاق الفريق' : 'إعادة التفعيل',
    });
    if (!confirmed) return;
    try {
      await updateTaskForceStatus(tf, nextStatus);
      setFeedback(
        nextStatus === 'completed'
          ? `تم إغلاق «${tf.title}» وتوثيقه كمكتمل.`
          : `تمت إعادة تفعيل «${tf.title}».`
      );
    } catch (err) {
      setFeedback(formatFirestoreUiError(err, 'تعذر تحديث حالة الفريق المؤقت.'));
    }
  };

  const handleDeleteTaskForceAction = async (tf: TaskForce) => {
    const confirmed = await confirm({
      title: 'تأكيد حذف اللجنة المؤقتة',
      message: `هل أنت متأكد من حذف «${tf.title}»؟`,
      confirmLabel: 'حذف الفريق',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await deleteTaskForce(tf.id);
      setFeedback(`تم حذف «${tf.title}» بنجاح.`);
    } catch (err) {
      setFeedback(formatFirestoreUiError(err, 'تعذر حذف الفريق المؤقت.'));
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
    setDeptSaving(true);
    try {
      const next = [...departments, newDepartmentName.trim()];
      await updateUnionDepartments({ departments: next, updatedByUid: userUid });
      setNewDepartmentName('');
      setFeedback('تمت إضافة القسم العلمي / التخصص بنجاح.');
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
    setDeptSaving(true);
    try {
      const next = departments.map((item, i) => (i === idx ? editingDeptValue.trim() : item));
      await updateUnionDepartments({ departments: next, updatedByUid: userUid });
      setEditingDeptIdx(null);
      setEditingDeptValue('');
      setFeedback('تم تعديل اسم القسم العلمي بنجاح.');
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
      setFeedback('تم حذف القسم من القائمة المعتمدة بنجاح.');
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
      setShowCouncilForm(false);
      setCpName('');
      setCpRoleTitle('');
      setCpHours('');
      setCpBio('');
      setCpTasksDone('0');
      setFeedback('تم حفظ ملف عضو المجلس في الدليل بنجاح.');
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
        setShowCouncilForm(false);
      }
      setFeedback(`تم حذف «${profile.name}» من دليل أعضاء المجلس.`);
    } catch (err) {
      setFeedback(formatFirestoreUiError(err, 'تعذر حذف عضو المجلس من الدليل.'));
    }
  };

  const visibleTaskForces = scopedCommitteeId
    ? taskForces.filter((tf) => tf.committeeId === scopedCommitteeId)
    : taskForces;

  return (
    <div className="space-y-6">
      <SectionVisualBanner
        section="committees_admin"
        icon={Building2}
        rightSlot={
          <div className="text-xs text-[#0F172A] dark:text-[#F1F5F9] shrink-0 itsu-panel-tinted border rounded-lg px-3.5 py-2">
            الصلاحية: <strong className="text-[#0369A1] dark:text-[#38BDF8]">{getRoleLabel(userRole)}</strong>
          </div>
        }
      />

      {/* Focused Sub-Navigation Tabs inside Committees Management */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E2E8F0] dark:border-[#203959] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('committees')}
          className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
            activeTab === 'committees'
              ? 'itsu-btn-theme'
              : 'bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>اللجان الدائمة وأعضاؤها ({visibleCommittees.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('task_forces')}
          className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
            activeTab === 'task_forces'
              ? 'itsu-btn-theme'
              : 'bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
          }`}
        >
          <Layers className="w-3.5 h-3.5" aria-hidden="true" />
          <span>اللجان المؤقتة / فرق العمل ({visibleTaskForces.length})</span>
        </button>

        {(canManageCommittees || canManageCouncilProfiles) && (
          <button
            type="button"
            onClick={() => setActiveTab('departments_council')}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
              activeTab === 'departments_council'
                ? 'itsu-btn-theme'
                : 'bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>التخصصات ودليل المجلس</span>
          </button>
        )}
      </div>

      {feedback && (
        <div
          role="status"
          className="p-3.5 rounded-lg bg-[#ECFDF5] dark:bg-[#0B2922] border border-[#A7F3D0] dark:border-[#155E4B] text-xs font-medium text-[#047857] dark:text-[#6EE7B7] flex items-center justify-between"
        >
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} aria-label="إغلاق">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: Permanent Committees & Direct Member/Leader Assignment */}
      {activeTab === 'committees' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {scopedCommitteeId ? 'مساحة إدارة لجنتك' : 'اللجان الدائمة وتوزيع الأعضاء'}
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                اختر أي لجنة لعرض أعضائها وتعيين رئيسها ونائبها وإضافة أعضاء مباشرين أو بث تنبيه لها.
              </p>
            </div>
            {canManageCommittees && (
              <button
                type="button"
                onClick={() => {
                  if (showCommitteeForm) {
                    resetCommitteeForm();
                  } else {
                    setEditingCommittee(null);
                    setShowCommitteeForm(true);
                  }
                }}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] whitespace-nowrap"
              >
                {showCommitteeForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>{showCommitteeForm ? 'إغلاق النموذج' : 'إضافة لجنة جديدة'}</span>
              </button>
            )}
          </div>

          {showCommitteeForm && canManageCommittees && (
            <form
              onSubmit={handleCommitteeSubmit}
              className="bg-white dark:bg-[#0E1C2F] border border-[#0284C7]/40 dark:border-[#38BDF8]/35 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-3">
                <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {editingCommittee ? `تعديل لجنة: ${editingCommittee.name}` : 'إضافة لجنة جديدة للهيكلة'}
                </h3>
                <button
                  type="button"
                  onClick={resetCommitteeForm}
                  className="text-xs font-medium text-[#475569] dark:text-[#CBD5E1] hover:underline"
                >
                  إلغاء
                </button>
              </div>

              {commError && (
                <div role="alert" className="p-2.5 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                  {commError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label htmlFor="cm-name" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    اسم اللجنة (عربي)
                  </label>
                  <input
                    id="cm-name"
                    type="text"
                    value={commName}
                    onChange={(e) => setCommName(e.target.value)}
                    placeholder="مثال: لجنة خدمة المجتمع"
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="cm-en" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    الاسم المختصر (EN)
                  </label>
                  <input
                    id="cm-en"
                    type="text"
                    value={commEn}
                    onChange={(e) => setCommEn(e.target.value)}
                    placeholder="Community"
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="cm-head" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    رئيس / منسق اللجنة
                  </label>
                  <input
                    id="cm-head"
                    type="text"
                    value={commHead}
                    onChange={(e) => setCommHead(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="cm-goal" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    الهدف الشهري
                  </label>
                  <input
                    id="cm-goal"
                    type="number"
                    min={1}
                    value={commGoal}
                    onChange={(e) => setCommGoal(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-4">
                  <label htmlFor="cm-desc" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    الاختصاصات والمهام
                  </label>
                  <textarea
                    id="cm-desc"
                    rows={2}
                    value={commDesc}
                    onChange={(e) => setCommDesc(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{editingCommittee ? 'حفظ تعديل اللجنة' : 'إضافة اللجنة'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleCommittees.map((c) => {
              const isSelected = selectedWorkspaceId === c.id;
              return (
                <article
                  key={c.id}
                  className={`bg-white dark:bg-[#0E1C2F] border rounded-xl p-4 sm:p-5 space-y-3 transition-colors ${
                    isSelected
                      ? 'border-[#0284C7] dark:border-[#38BDF8] shadow-sm'
                      : 'border-[#E2E8F0] dark:border-[#203959]'
                  } ${c.isActive === false ? 'opacity-65' : ''}`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-tabular text-[#0369A1] dark:text-[#38BDF8] font-semibold">
                      {c.englishName}
                    </span>
                    <span
                      className={
                        c.isActive !== false
                          ? 'text-[#047857] dark:text-[#34D399] font-semibold'
                          : 'text-[#B45309] dark:text-[#FBBF24] font-semibold'
                      }
                    >
                      {c.isActive !== false ? 'مفعّلة' : 'مجمّدة مؤقتاً'}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {c.name}
                    </h3>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1 line-clamp-2">
                      {c.description}
                    </p>
                  </div>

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
                      الهدف: <span className="font-mono-tabular">{c.plannedGoal}</span>
                    </span>
                  </div>

                  <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#203959] flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedWorkspaceId((prev) => (prev === c.id ? null : c.id))
                      }
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                        isSelected
                          ? 'bg-[#0F172A] dark:bg-[#0284C7] text-white border-[#0F172A] dark:border-[#0284C7]'
                          : 'border-[#BAE6FD] dark:border-[#1E496D] bg-[#F0F9FF] dark:bg-[#0C263B] text-[#0369A1] dark:text-[#38BDF8]'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isSelected ? 'مساحة اللجنة مفتوحة' : 'إدارة الأعضاء والقيادة'}</span>
                    </button>

                    {canManageCommittees && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCommittee(c);
                            setCommName(c.name);
                            setCommEn(c.englishName);
                            setCommHead(c.headName);
                            setCommGoal(String(c.plannedGoal));
                            setCommDesc(c.description);
                            setCommError(null);
                            setShowCommitteeForm(true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#102238] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>تعديل</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleCommitteeActive(c)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#102238] text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]"
                        >
                          {c.isActive !== false ? 'تجميد' : 'تفعيل'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCommitteeAction(c)}
                          className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#102238] text-[#B91C1C] dark:text-[#FCA5A5]"
                          aria-label={`حذف ${c.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {selectedWorkspaceId && (
            <CommitteeWorkspacePanel
              committee={visibleCommittees.find((c) => c.id === selectedWorkspaceId) ?? null}
              userRole={userRole}
              userUid={userUid}
              allUsers={allUsers}
              memberDirectory={memberDirectory}
              allRoles={allRoles}
              taskForces={taskForces}
              tasks={tasks}
              events={events}
              initiatives={initiatives}
              grantedPermissions={grantedPermissions}
              canManageCommittees={canManageCommittees}
              onBroadcastToCommittee={onOpenCommitteeBroadcast}
              onFeedback={setFeedback}
              onClose={() => setSelectedWorkspaceId(null)}
            />
          )}
        </div>
      )}

      {/* TAB 2: Temporary Committees / Task Forces */}
      {activeTab === 'task_forces' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                اللجان المؤقتة وفرق العمل
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                فرق تُشكّل لمهمة أو مبادرة أو فعالية محددة وتُغلق فور انتهائها.
              </p>
            </div>
            {canCreateTaskForce && (
              <button
                type="button"
                onClick={() => setShowTaskForceForm((prev) => !prev)}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
              >
                {showTaskForceForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>{showTaskForceForm ? 'إغلاق النموذج' : 'تشكيل لجنة مؤقتة'}</span>
              </button>
            )}
          </div>

          {showTaskForceForm && canCreateTaskForce && (
            <form
              onSubmit={handleCreateTaskForce}
              className="bg-white dark:bg-[#0E1C2F] border border-[#0284C7]/40 dark:border-[#38BDF8]/35 rounded-xl p-5 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div>
                  <label htmlFor="tf-title" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    اسم اللجنة المؤقتة / الفريق
                  </label>
                  <input
                    id="tf-title"
                    type="text"
                    value={tfTitle}
                    onChange={(e) => setTfTitle(e.target.value)}
                    placeholder="فريق معرض المشاريع"
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label htmlFor="tf-coord" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    المسؤول / منسق الفريق
                  </label>
                  {activeMembersList.length > 0 ? (
                    <select
                      id="tf-coord"
                      value={tfCoordUid}
                      onChange={(e) => setTfCoordUid(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                    >
                      <option value="">اختر منسقاً...</option>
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
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                    />
                  )}
                </div>

                <div>
                  <label htmlFor="tf-comm" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    اللجنة الحاضنة
                  </label>
                  <select
                    id="tf-comm"
                    disabled={Boolean(scopedCommitteeId)}
                    value={scopedCommitteeId ?? tfCommitteeId}
                    onChange={(e) => setTfCommitteeId(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs disabled:opacity-60"
                  >
                    {committees.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="tf-link" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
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
                    تحديد الأعضاء المشاركين ({tfSelectedMemberUids.length} مختار):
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

              <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1">
                  <label htmlFor="tf-mem" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    وصف التشكيلة (يُعبأ تلقائياً من المختارين أو يُكتب يدوياً)
                  </label>
                  <input
                    id="tf-mem"
                    type="text"
                    value={tfMembers}
                    onChange={(e) => setTfMembers(e.target.value)}
                    placeholder="عضو تقني + عضو إعلامي..."
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[40px] px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] whitespace-nowrap"
                >
                  حفظ وتشكيل الفريق
                </button>
              </div>
            </form>
          )}

          {visibleTaskForces.length === 0 ? (
            <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-8 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
              لا توجد لجان مؤقتة مسجلة حالياً.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleTaskForces.map((tf) => (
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
                    {canCreateTaskForce && (
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => void handleToggleTaskForce(tf)}
                          className="text-[#0369A1] dark:text-[#38BDF8] font-semibold hover:underline"
                        >
                          {tf.status === 'active' ? 'إغلاق الفريق' : 'إعادة تفعيل'}
                        </button>
                        {canManageCommittees && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteTaskForceAction(tf)}
                            className="text-[#B91C1C] dark:text-[#FCA5A5] font-semibold hover:underline"
                          >
                            حذف
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Academic Departments & Council Profiles */}
      {activeTab === 'departments_council' && (canManageCommittees || canManageCouncilProfiles) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Departments */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                الأقسام العلمية والتخصصات ({departments.length})
              </h2>
            </div>

            {deptError && (
              <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                {deptError}
              </div>
            )}

            {canManageCommittees && (
              <form onSubmit={handleAddDepartment} className="flex gap-2">
                <input
                  type="text"
                  value={newDepartmentName}
                  onChange={(e) => setNewDepartmentName(e.target.value)}
                  placeholder="إضافة قسم أو تخصص جديد..."
                  aria-label="اسم القسم العلمي الجديد"
                  className="flex-1 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={deptSaving}
                  className="px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                >
                  إضافة
                </button>
              </form>
            )}

            <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl divide-y divide-[#E2E8F0] dark:divide-[#203959]">
              {departments.map((dept, idx) => (
                <div key={`${dept}-${idx}`} className="p-3.5 flex items-center justify-between gap-2">
                  {editingDeptIdx === idx ? (
                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="text"
                        value={editingDeptValue}
                        onChange={(e) => setEditingDeptValue(e.target.value)}
                        className="flex-1 rounded-lg border border-[#0284C7] px-2.5 py-1 text-xs bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                      />
                      <button
                        type="button"
                        disabled={deptSaving}
                        onClick={() => void handleSaveDepartmentEdit(idx)}
                        className="px-2.5 py-1 rounded bg-[#047857] text-white text-xs font-semibold"
                      >
                        حفظ
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDeptIdx(null);
                          setEditingDeptValue('');
                        }}
                        className="px-2.5 py-1 rounded border border-[#E2E8F0] dark:border-[#203959] text-xs"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2.5 text-xs">
                        <span className="font-mono-tabular text-[#64748B]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{dept}</span>
                      </div>
                      {canManageCommittees && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDeptIdx(idx);
                              setEditingDeptValue(dept);
                            }}
                            aria-label={`تعديل ${dept}`}
                            className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#0F172A] dark:text-[#F1F5F9]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={departments.length <= 1}
                            onClick={() => void handleDeleteDepartment(idx)}
                            aria-label={`حذف ${dept}`}
                            className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#B91C1C] dark:text-[#FCA5A5] disabled:opacity-40"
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
          </div>

          {/* Council Profiles */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                دليل أعضاء المجلس ({councilProfiles.length})
              </h2>
              {canManageCouncilProfiles && (
                <button
                  type="button"
                  onClick={() => {
                    if (showCouncilForm) {
                      setShowCouncilForm(false);
                      setEditingProfile(null);
                    } else {
                      setEditingProfile(null);
                      setShowCouncilForm(true);
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-semibold"
                >
                  {showCouncilForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>{showCouncilForm ? 'إغلاق' : 'إضافة عضو للدليل'}</span>
                </button>
              )}
            </div>

            {showCouncilForm && canManageCouncilProfiles && (
              <form
                onSubmit={handleSaveCouncilProfile}
                className="bg-white dark:bg-[#0E1C2F] border border-[#0284C7]/40 rounded-xl p-4 space-y-3"
              >
                {cpError && (
                  <div role="alert" className="p-2.5 rounded-lg bg-[#FEF2F2] text-xs text-[#B91C1C]">
                    {cpError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={cpName}
                    onChange={(e) => setCpName(e.target.value)}
                    placeholder="الاسم الكامل"
                    className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={cpRoleTitle}
                    onChange={(e) => setCpRoleTitle(e.target.value)}
                    placeholder="الصفة (مثال: رئيس اللجنة التقنية)"
                    className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] px-3 py-2 text-xs"
                  />
                  <select
                    value={cpCommitteeId}
                    onChange={(e) => setCpCommitteeId(e.target.value)}
                    className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] px-3 py-2 text-xs"
                  >
                    {committees.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={cpHours}
                    onChange={(e) => setCpHours(e.target.value)}
                    placeholder="الساعات المكتبية (الأحد 10–12)"
                    className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={cpSpec}
                    onChange={(e) => setCpSpec(e.target.value)}
                    placeholder="التخصص"
                    className="sm:col-span-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] px-3 py-2 text-xs"
                  />
                  <textarea
                    rows={2}
                    value={cpBio}
                    onChange={(e) => setCpBio(e.target.value)}
                    placeholder="نبذة مختصرة..."
                    className="sm:col-span-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] dark:bg-[#0B1120] px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={cpSaving}
                  className="w-full py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold"
                >
                  {cpSaving ? 'جارٍ الحفظ...' : editingProfile ? 'حفظ التعديلات' : 'إضافة للدليل'}
                </button>
              </form>
            )}

            <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl divide-y divide-[#E2E8F0] dark:divide-[#203959]">
              {councilProfiles.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                  لم تُدرج ملفات مكتب المجلس بعد.
                </div>
              ) : (
                councilProfiles.map((p) => (
                  <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {p.name}
                      </div>
                      <div className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                        {p.roleTitle} · {p.committeeName}
                      </div>
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        {p.specialization} · {p.officeHours}
                      </div>
                    </div>
                    {canManageCouncilProfiles && (
                      <div className="flex items-center gap-1.5 shrink-0">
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
                            setShowCouncilForm(true);
                          }}
                          aria-label={`تعديل ${p.name}`}
                          className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#0F172A] dark:text-[#F1F5F9]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCouncilProfileAction(p)}
                          aria-label={`حذف ${p.name}`}
                          className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#B91C1C] dark:text-[#FCA5A5]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
