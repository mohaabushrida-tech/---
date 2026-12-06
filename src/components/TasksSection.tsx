import {
  CheckSquare,
  Columns3,
  Edit3,
  ExternalLink,
  Lock,
  MessageSquare,
  Plus,
  Send,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  addTaskComment,
  createCouncilTask,
  deleteCouncilTask,
  subscribeTaskComments,
  updateCouncilTask,
  updateCouncilTaskStatus,
  updateTaskDeliverable,
} from '../services/itsuService';
import type {
  AcademicEvent,
  Committee,
  CouncilProfile,
  CouncilTask,
  Initiative,
  InitiativeApplication,
  MemberDirectoryEntry,
  NavSection,
  PermissionKey,
  RoleAssignment,
  SupportTicket,
  TaskComment,
  TaskPriority,
  TaskStatus,
  UserProfile,
  UserRole,
} from '../types/itsu';
import { formatFirestoreUiError } from '../utils/errorMessages';
import { getTaskStatusLabel, isTaskOverdue, normalizeDateInputValue } from '../utils/metrics';
import {
  canAccessTasks,
  canCreateTask,
  canUpdateTaskStatus,
  getEffectiveScopedCommitteeId,
  getRoleLabel,
  validateDeliverableInput,
  validateTaskCommentInput,
  validateTaskInput,
} from '../utils/rbac';
import { CommitteeMarker } from './CommitteeMarker';
import { useConfirm } from './ConfirmDialog';
import { CoordinatorDeskPanel } from './CoordinatorDeskPanel';
import { useToast } from './ToastProvider';

interface TasksSectionProps {
  tasks: CouncilTask[];
  committees: Committee[];
  councilProfiles: CouncilProfile[];
  memberDirectory?: MemberDirectoryEntry[];
  allUsers: UserProfile[];
  allRoles: RoleAssignment[];
  events?: AcademicEvent[];
  initiatives?: Initiative[];
  allInitiativeApplications?: InitiativeApplication[];
  supportTickets?: SupportTicket[];
  grantedPermissions?: PermissionKey[];
  userUid: string | null;
  userName?: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  activeTermLabel?: string;
  onRequireAuth: () => void;
  onNavigate?: (section: NavSection) => void;
}

interface AssignableMember {
  uid: string;
  name: string;
  label: string;
}

const STATUS_COLUMNS: { status: TaskStatus; title: string; subtitle: string }[] = [
  {
    status: 'pending',
    title: 'قيد الإعداد',
    subtitle: 'المهام في مرحلة التخطيط الأولي قبل بدء التنفيذ',
  },
  {
    status: 'in_progress',
    title: 'قيد التنفيذ',
    subtitle: 'المهام الجاري العمل عليها حالياً',
  },
  {
    status: 'completed',
    title: 'مكتملة',
    subtitle: 'المهام التي تم إنجازها بنجاح',
  },
];

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  high: 'أولوية عالية',
  medium: 'أولوية متوسطة',
  low: 'أولوية اعتيادية',
};

export function TasksSection({
  tasks,
  committees,
  memberDirectory = [],
  allUsers,
  allRoles,
  events = [],
  initiatives = [],
  allInitiativeApplications = [],
  supportTickets = [],
  grantedPermissions = [],
  userUid,
  userName,
  userRole,
  userCommitteeId,
  activeTermLabel,
  onRequireAuth,
  onNavigate,
}: TasksSectionProps) {
  const confirm = useConfirm();
  const toast = useToast();
  const [viewMode, setViewMode] = useState<'board' | 'table'>('board');
  const [committeeFilter, setCommitteeFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<CouncilTask | null>(null);

  const scopedCommitteeId = getEffectiveScopedCommitteeId(userRole, userCommitteeId);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [committeeId, setCommitteeId] = useState(
    scopedCommitteeId ?? committees[0]?.id ?? 'technical'
  );
  const [assigneeId, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('high');
  const [taskStatus, setTaskStatus] = useState<TaskStatus>('pending');
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Task Detail Modal (Deliverable + Comments)
  const [detailTask, setDetailTask] = useState<CouncilTask | null>(null);
  const [taskComments, setTaskComments] = useState<TaskComment[]>([]);
  const [commentBody, setCommentBody] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [commentBusy, setCommentBusy] = useState(false);
  const [deliverableUrl, setDeliverableUrl] = useState('');
  const [deliverableNote, setDeliverableNote] = useState('');
  const [deliverableStatus, setDeliverableStatus] = useState<TaskStatus>('in_progress');
  const [deliverableError, setDeliverableError] = useState<string | null>(null);
  const [deliverableSuccess, setDeliverableSuccess] = useState<string | null>(null);
  const [deliverableBusy, setDeliverableBusy] = useState(false);

  const assignableMembers = useMemo<AssignableMember[]>(() => {
    const selectedCommitteeName =
      committees.find((c) => c.id === (scopedCommitteeId ?? committeeId))?.name ?? '';
    const roleMap = new Map(allRoles.map((r) => [r.uid, r]));
    const list: (AssignableMember & { committeeMatch: boolean })[] = [];
    const seenUids = new Set<string>();

    const pushMember = (
      uid: string,
      name: string,
      role: UserRole,
      committeeInterest?: string,
      roleCommitteeId?: string
    ) => {
      if (!uid || seenUids.has(uid)) return;
      seenUids.add(uid);
      const matchesCommittee = Boolean(
        (selectedCommitteeName && committeeInterest === selectedCommitteeName) ||
          (roleCommitteeId && roleCommitteeId === (scopedCommitteeId ?? committeeId))
      );
      list.push({
        uid,
        name,
        label: `${name}${committeeInterest ? ` (${committeeInterest})` : ''} — ${getRoleLabel(role)}`,
        committeeMatch: matchesCommittee,
      });
    };

    for (const entry of memberDirectory) {
      if (entry.membershipStatus !== 'active') continue;
      if (entry.role === 'student' && !entry.committeeInterest) continue;
      const roleRec = roleMap.get(entry.uid);
      pushMember(
        entry.uid,
        entry.fullName,
        roleRec?.role ?? entry.role,
        entry.committeeInterest,
        roleRec?.committeeId
      );
    }

    for (const u of allUsers) {
      if (u.membershipStatus !== 'active') continue;
      const roleRec = roleMap.get(u.uid);
      const role = roleRec?.role ?? 'student';
      if (role === 'student' && !u.committeeInterest) continue;
      pushMember(u.uid, u.fullName, role, u.committeeInterest, roleRec?.committeeId);
    }

    for (const r of allRoles) {
      if (r.role === 'student') continue;
      const display = r.displayName?.trim() || `عضو (${r.uid.slice(0, 6)})`;
      pushMember(r.uid, display, r.role, undefined, r.committeeId);
    }

    list.sort((a, b) => Number(b.committeeMatch) - Number(a.committeeMatch));
    return list.map(({ uid, name, label }) => ({ uid, name, label }));
  }, [memberDirectory, allUsers, allRoles, committees, committeeId, scopedCommitteeId]);

  useEffect(() => {
    if (!assigneeId && assignableMembers.length > 0) {
      setAssigneeId(assignableMembers[0].uid);
    }
  }, [assigneeId, assignableMembers]);

  useEffect(() => {
    if (scopedCommitteeId) {
      setCommitteeId(scopedCommitteeId);
      return;
    }
    if (
      !editingTask &&
      committees.length > 0 &&
      !committees.some((c) => c.id === committeeId)
    ) {
      setCommitteeId(committees[0].id);
    }
  }, [committees, editingTask, committeeId, scopedCommitteeId]);

  useEffect(() => {
    if (!detailTask) {
      setTaskComments([]);
      return;
    }
    setDeliverableUrl(detailTask.deliverableUrl ?? '');
    setDeliverableNote(detailTask.deliverableNote ?? '');
    setDeliverableStatus(detailTask.status);
    setDeliverableError(null);
    setDeliverableSuccess(null);
    setCommentError(null);
    const unsub = subscribeTaskComments(detailTask.id, setTaskComments);
    return () => unsub();
  }, [detailTask?.id]);

  const hasCouncilAccess = canAccessTasks(userRole);
  const canManageTasks = canCreateTask(userRole);

  const canManageSpecificTask = (task: CouncilTask) =>
    canManageTasks && (!scopedCommitteeId || task.committeeId === scopedCommitteeId);

  const filteredTasks = tasks.filter((t) => {
    const matchComm = committeeFilter === 'all' || t.committeeId === committeeFilter;
    const matchPrio = priorityFilter === 'all' || t.priority === priorityFilter;
    const matchStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchComm && matchPrio && matchStatus;
  });

  const openCreateModal = () => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setCommitteeId(scopedCommitteeId ?? committees[0]?.id ?? 'technical');
    setAssigneeId(assignableMembers[0]?.uid ?? userUid ?? '');
    setDueDate('');
    setPriority('high');
    setTaskStatus('pending');
    setFormError(null);
    setShowTaskModal(true);
  };

  const openEditModal = (task: CouncilTask) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description ?? '');
    setCommitteeId(task.committeeId);
    setAssigneeId(task.assigneeUid);
    setDueDate(normalizeDateInputValue(task.dueDate));
    setPriority(task.priority);
    setTaskStatus(task.status);
    setFormError(null);
    setShowTaskModal(true);
  };

  const handleSaveTask = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    const effectiveCommitteeId = scopedCommitteeId ?? committeeId;
    const committee = committees.find((c) => c.id === effectiveCommitteeId) ?? committees[0];
    const matchedMember =
      assignableMembers.find((m) => m.uid === assigneeId) ??
      (editingTask && editingTask.assigneeUid === assigneeId
        ? {
            uid: editingTask.assigneeUid,
            name: editingTask.assigneeName,
            label: editingTask.assigneeName,
          }
        : undefined);

    const validationErr = validateTaskInput({
      title,
      committeeId: effectiveCommitteeId,
      assigneeName: matchedMember?.name ?? '',
      dueDate,
    });
    if (validationErr) {
      setFormError(validationErr);
      return;
    }
    const confirmed = await confirm({
      title: editingTask ? 'تأكيد تعديل المهمة' : 'تأكيد إسناد مهمة جديدة',
      message: editingTask
        ? `هل تريد حفظ التعديلات على مهمة «${title.trim()}»؟`
        : `هل تريد إسناد مهمة «${title.trim()}» إلى ${matchedMember?.name ?? 'العضو المحدد'}؟`,
      confirmLabel: editingTask ? 'حفظ التعديل' : 'إسناد المهمة',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      if (editingTask) {
        await updateCouncilTask({
          id: editingTask.id,
          title: title.trim(),
          description: description.trim(),
          committeeId: effectiveCommitteeId,
          committeeName: committee?.name ?? editingTask.committeeName,
          assigneeUid: matchedMember?.uid ?? editingTask.assigneeUid,
          assigneeName: matchedMember?.name ?? editingTask.assigneeName,
          dueDate: dueDate.trim(),
          priority,
          termLabel: activeTermLabel,
          status: taskStatus,
        });
      } else {
        await createCouncilTask({
          title: title.trim(),
          description: description.trim(),
          committeeId: effectiveCommitteeId,
          committeeName: committee?.name ?? 'اللجنة المختصة',
          assigneeUid: matchedMember?.uid ?? userUid,
          assigneeName: matchedMember?.name ?? 'عضو المجلس',
          dueDate: dueDate.trim(),
          priority,
          termLabel: activeTermLabel,
          createdByUid: userUid,
        });
      }
      setShowTaskModal(false);
      setEditingTask(null);
      setTitle('');
      setDescription('');
      setDueDate('');
    } catch (err) {
      setFormError(formatFirestoreUiError(err, 'تعذر حفظ بيانات المهمة.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeliverableSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!detailTask) return;
    setDeliverableError(null);
    setDeliverableSuccess(null);

    const err = validateDeliverableInput({ deliverableUrl, deliverableNote });
    if (err) {
      setDeliverableError(err);
      return;
    }

    setDeliverableBusy(true);
    try {
      await updateTaskDeliverable({
        taskId: detailTask.id,
        status: deliverableStatus,
        deliverableUrl,
        deliverableNote,
      });
      setDetailTask((prev) =>
        prev
          ? {
              ...prev,
              status: deliverableStatus,
              deliverableUrl: deliverableUrl.trim(),
              deliverableNote: deliverableNote.trim(),
            }
          : null
      );
      setDeliverableSuccess('تم حفظ مخرجات المهمة وتحديث حالة التنفيذ بنجاح.');
    } catch (submitErr) {
      setDeliverableError(
        formatFirestoreUiError(submitErr, 'تعذر حفظ مخرجات المهمة.')
      );
    } finally {
      setDeliverableBusy(false);
    }
  };

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!detailTask || !userUid) return;
    setCommentError(null);

    const err = validateTaskCommentInput(commentBody);
    if (err) {
      setCommentError(err);
      return;
    }

    setCommentBusy(true);
    try {
      await addTaskComment({
        taskId: detailTask.id,
        authorUid: userUid,
        authorName: userName?.trim() || 'عضو المجلس',
        authorRoleLabel: getRoleLabel(userRole),
        body: commentBody,
      });
      setCommentBody('');
    } catch (submitErr) {
      setCommentError(
        formatFirestoreUiError(submitErr, 'تعذر إرسال التعليق.')
      );
    } finally {
      setCommentBusy(false);
    }
  };

  const handleDeleteTask = async (task: CouncilTask) => {
    setActionError(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    const confirmed = await confirm({
      title: 'تأكيد حذف المهمة',
      message: `هل تريد حذف مهمة «${task.title}» نهائياً؟`,
      confirmLabel: 'حذف المهمة',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await deleteCouncilTask(task.id);
    } catch (err) {
      setActionError(formatFirestoreUiError(err, 'تعذر حذف المهمة.'));
    }
  };

  const handleStatusChange = async (task: CouncilTask, nextStatus: TaskStatus) => {
    setActionError(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    if (task.status === nextStatus) return;
    if (
      !canUpdateTaskStatus({
        role: userRole,
        userUid,
        assigneeUid: task.assigneeUid,
        currentStatus: task.status,
      })
    ) {
      return;
    }
    try {
      await updateCouncilTaskStatus(task.id, nextStatus);
      toast.success(`تم تحديث حالة «${task.title}» إلى «${getTaskStatusLabel(nextStatus)}».`);
    } catch (err) {
      const msg = formatFirestoreUiError(err, 'تعذر تحديث حالة المهمة.');
      setActionError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-8">
      {actionError && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C] flex items-center justify-between"
        >
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} aria-label="إغلاق التنبيه">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Editorial Section Header */}
      <div className="border-b border-[#E2E8F0] pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#0369A1]">
            لوحة متابعة المهام · إسناد حقيقي وتحديث مباشر
          </div>
          <h1 className="font-display text-3xl font-extrabold text-[#0F172A]">
            نظام مهام أعضاء مجلس الاتحاد
          </h1>
          <p className="text-sm text-[#475569] max-w-2xl">
            متابعة تنفيذ التكليفات الدورية لكل لجنة وإسنادها لأعضاء المجلس الحقيقيين حسب الموعد النهائي والأولوية.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
          <div className="inline-flex items-center p-1 bg-white border border-[#E2E8F0] rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[13px] font-semibold whitespace-nowrap transition-colors ${
                viewMode === 'board'
                  ? 'bg-[#F0F9FF] text-[#0369A1]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>لوحة الحالات</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[13px] font-semibold whitespace-nowrap transition-colors ${
                viewMode === 'table'
                  ? 'bg-[#F0F9FF] text-[#0369A1]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>عرض الجدول</span>
            </button>
          </div>

          {canManageTasks && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#047857] text-white text-[13px] font-semibold hover:bg-[#065F46] whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>إسناد مهمة جديدة</span>
            </button>
          )}
        </div>
      </div>

      {hasCouncilAccess && (
        <CoordinatorDeskPanel
          userUid={userUid}
          userRole={userRole}
          userCommitteeId={userCommitteeId}
          grantedPermissions={grantedPermissions}
          tasks={tasks}
          events={events}
          initiatives={initiatives}
          initiativeApplications={allInitiativeApplications}
          supportTickets={supportTickets}
          onFilterPendingTasks={() => setStatusFilter('pending')}
          onNavigate={onNavigate}
        />
      )}

      {!hasCouncilAccess && (
        <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-between gap-4 text-[13px] text-[#475569]">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
            <span>
              أنت تستعرض حالياً نموذج متابعة مهام المجلس للقراءة فقط. التعديل وإسناد المهام متاح لأعضاء المجلس ورؤساء اللجان المعتمدين.
            </span>
          </div>
          {!userUid && (
            <button
              type="button"
              onClick={onRequireAuth}
              className="text-[#0369A1] font-semibold hover:underline whitespace-nowrap"
            >
              تسجيل دخول المجلس
            </button>
          )}
        </div>
      )}

      {/* Filters: Committee, Priority & Status */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCommitteeFilter('all')}
            className={`px-3.5 py-2 rounded-lg text-[13px] font-semibold border whitespace-nowrap transition-colors ${
              committeeFilter === 'all'
                ? 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]'
                : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
            }`}
          >
            جميع اللجان
          </button>
          {committees.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCommitteeFilter(c.id)}
              className={`px-3.5 py-2 rounded-lg text-[13px] font-semibold border whitespace-nowrap transition-colors ${
                committeeFilter === c.id
                  ? 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]'
                  : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="تصفية حسب الأولوية"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
            className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A]"
          >
            <option value="all">جميع الأولويات</option>
            <option value="high">أولوية عالية</option>
            <option value="medium">أولوية متوسطة</option>
            <option value="low">أولوية اعتيادية</option>
          </select>

          <select
            aria-label="تصفية حسب الحالة"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | TaskStatus)}
            className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A]"
          >
            <option value="all">جميع الحالات</option>
            <option value="pending">قيد الإعداد</option>
            <option value="in_progress">قيد التنفيذ</option>
            <option value="completed">مكتملة</option>
          </select>
        </div>
      </div>

      {viewMode === 'board' ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-[#E2E8F0]">
          {STATUS_COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.status);
            return (
              <section key={col.status} className="p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between border-b border-[#E2E8F0] pb-3.5">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#0F172A]">
                      {col.title}
                    </h2>
                    <p className="text-[11px] text-[#475569] mt-0.5">{col.subtitle}</p>
                  </div>
                  <span className="font-mono-tabular text-xs font-bold text-[#0F172A]">
                    {colTasks.length}
                  </span>
                </div>

                {colTasks.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#475569]">
                    لا توجد مهام في هذه المرحلة.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E2E8F0]">
                    {colTasks.map((task) => {
                      const editable =
                        userUid !== null &&
                        canUpdateTaskStatus({
                          role: userRole,
                          userUid,
                          assigneeUid: task.assigneeUid,
                          currentStatus: task.status,
                        });
                      const overdue = isTaskOverdue(task.dueDate, task.status);
                      return (
                        <article key={task.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                          <div className="flex items-center justify-between gap-2 text-xs text-[#475569]">
                            <CommitteeMarker
                              committeeId={task.committeeId}
                              committeeName={task.committeeName}
                              compact
                            />
                            <div className="flex items-center gap-1.5 shrink-0">
                              {overdue && (
                                <span className="font-semibold text-[#B91C1C]">متأخرة</span>
                              )}
                              <span className={`font-mono-tabular ${overdue ? 'text-[#B91C1C] font-semibold' : ''}`}>
                                {task.dueDate}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setDetailTask(task)}
                              className="text-right font-display text-[15px] font-bold text-[#0F172A] hover:text-[#0369A1] transition-colors"
                            >
                              {task.title}
                            </button>
                            <span
                              className={`text-xs font-semibold shrink-0 ${
                                task.priority === 'high'
                                  ? 'text-[#B91C1C]'
                                  : task.priority === 'medium'
                                    ? 'text-[#B45309]'
                                    : 'text-[#475569]'
                              }`}
                            >
                              {PRIORITY_LABELS[task.priority]}
                            </span>
                          </div>
                          {task.description && (
                            <p className="text-[13px] text-[#475569] leading-relaxed">
                              {task.description}
                            </p>
                          )}
                          {task.deliverableUrl && (
                            <div className="text-[11px] text-[#047857] flex items-center gap-1">
                              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span className="truncate">تم إرفاق مخرج التنفيذ</span>
                            </div>
                          )}
                          <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="text-[#475569]">
                              المكلف: <strong className="text-[#0F172A]">{task.assigneeName}</strong>
                            </span>
                            <div className="flex items-center gap-1.5">
                              {hasCouncilAccess && (
                                <button
                                  type="button"
                                  onClick={() => setDetailTask(task)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2E8F0] text-[11px] font-semibold text-[#0369A1] hover:bg-[#F0F9FF]"
                                  aria-label={`التفاصيل والتعليقات لمهمة ${task.title}`}
                                >
                                  <MessageSquare className="w-3 h-3" aria-hidden="true" />
                                  <span>التفاصيل</span>
                                </button>
                              )}
                              {editable && (
                                <select
                                  aria-label={`تغيير حالة مهمة ${task.title}`}
                                  value={task.status}
                                  onChange={(e) =>
                                    void handleStatusChange(task, e.target.value as TaskStatus)
                                  }
                                  className="rounded-lg border border-[#CBD5E1] px-2 py-1 text-[11px] bg-[#F8FAFC]"
                                >
                                  <option value="pending">قيد الإعداد</option>
                                  <option value="in_progress">قيد التنفيذ</option>
                                  <option value="completed">مكتملة</option>
                                </select>
                              )}
                              {canManageSpecificTask(task) && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(task)}
                                    className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC]"
                                    aria-label={`تعديل مهمة ${task.title}`}
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteTask(task)}
                                    className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#B91C1C] hover:bg-[#FEF2F2]"
                                    aria-label={`حذف مهمة ${task.title}`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto">
          <table className="w-full text-right text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th className="py-3.5 px-5">عنوان المهمة</th>
                <th className="py-3.5 px-4">اللجنة المسؤولة</th>
                <th className="py-3.5 px-4">العضو المكلف</th>
                <th className="py-3.5 px-4">الأولوية</th>
                <th className="py-3.5 px-4">تاريخ التسليم</th>
                <th className="py-3.5 px-4">الحالة</th>
                {canManageTasks && <th className="py-3.5 px-5">الإجراء</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredTasks.map((task) => {
                const editable =
                  userUid !== null &&
                  canUpdateTaskStatus({
                    role: userRole,
                    userUid,
                    assigneeUid: task.assigneeUid,
                    currentStatus: task.status,
                  });
                return (
                  <tr key={task.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3.5 px-5 font-semibold text-[#0F172A]">
                      <button
                        type="button"
                        onClick={() => setDetailTask(task)}
                        className="text-right hover:text-[#0369A1] transition-colors"
                      >
                        {task.title}
                      </button>
                    </td>
                    <td className="py-3.5 px-4">
                      <CommitteeMarker
                        committeeId={task.committeeId}
                        committeeName={task.committeeName}
                        compact
                      />
                    </td>
                    <td className="py-3.5 px-4 text-[#0F172A]">{task.assigneeName}</td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#475569]">
                      {PRIORITY_LABELS[task.priority]}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#475569]">
                      <div className="flex items-center gap-1.5">
                        <span className={isTaskOverdue(task.dueDate, task.status) ? 'text-[#B91C1C] font-semibold' : ''}>
                          {task.dueDate}
                        </span>
                        {isTaskOverdue(task.dueDate, task.status) && (
                          <span className="text-[11px] font-bold text-[#B91C1C]">(متأخرة)</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold">
                      {editable ? (
                        <select
                          aria-label={`تغيير حالة مهمة ${task.title}`}
                          value={task.status}
                          onChange={(e) =>
                            void handleStatusChange(task, e.target.value as TaskStatus)
                          }
                          className="rounded-lg border border-[#CBD5E1] px-2 py-1 text-xs bg-white"
                        >
                          <option value="pending">قيد الإعداد</option>
                          <option value="in_progress">قيد التنفيذ</option>
                          <option value="completed">مكتملة</option>
                        </select>
                      ) : (
                        <span
                          className={
                            task.status === 'completed'
                              ? 'text-[#047857]'
                              : task.status === 'in_progress'
                                ? 'text-[#0369A1]'
                                : 'text-[#B45309]'
                          }
                        >
                          {getTaskStatusLabel(task.status)}
                        </span>
                      )}
                    </td>
                    {canManageTasks && (
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailTask(task)}
                            className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#0369A1] hover:bg-[#F0F9FF]"
                            aria-label={`تفاصيل وتعليقات ${task.title}`}
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </button>
                          {canManageSpecificTask(task) && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(task)}
                                className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC]"
                                aria-label={`تعديل ${task.title}`}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteTask(task)}
                                className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#B91C1C] hover:bg-[#FEF2F2]"
                                aria-label={`حذف ${task.title}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Task Modal */}
      {showTaskModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-task-title"
          onClick={() => setShowTaskModal(false)}
        >
          <form
            onSubmit={handleSaveTask}
            onClick={(e) => e.stopPropagation()}
            className="itsu-sheet-enter bg-white border border-[#E2E8F0] rounded-t-2xl sm:rounded-xl sm:max-w-lg w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4 shadow-xl"
          >
            <div className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto -mt-1.5 sm:hidden" aria-hidden="true" />
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3.5">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-[#047857]" aria-hidden="true" />
                <h3 id="create-task-title" className="font-display text-base sm:text-lg font-bold text-[#0F172A]">
                  {editingTask ? 'تعديل بيانات المهمة' : 'إسناد مهمة جديدة لعضو مجلس'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTaskModal(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] hover:bg-[#F8FAFC]"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label htmlFor="tsk-title" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  عنوان المهمة
                </label>
                <input
                  id="tsk-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: تحديث بوابة الأرشفة السحابية"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>

              <div>
                <label htmlFor="tsk-comm" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  اللجنة المسؤولة
                </label>
                <select
                  id="tsk-comm"
                  value={scopedCommitteeId ?? committeeId}
                  disabled={Boolean(scopedCommitteeId)}
                  onChange={(e) => setCommitteeId(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white disabled:bg-[#F8FAFC] focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                >
                  {committees.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="tsk-assignee" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  العضو المكلف بالتنفيذ
                </label>
                <select
                  id="tsk-assignee"
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                >
                  {assignableMembers.length === 0 ? (
                    <option value="">لا يوجد أعضاء مجلس نشطين حالياً</option>
                  ) : (
                    assignableMembers.map((m) => (
                      <option key={m.uid} value={m.uid}>
                        {m.label}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="tsk-due" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  تاريخ التسليم / الموعد النهائي
                </label>
                <input
                  id="tsk-due"
                  type="date"
                  dir="ltr"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>

              <div>
                <label htmlFor="tsk-prio" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  الأولوية
                </label>
                <select
                  id="tsk-prio"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                >
                  <option value="high">عالية</option>
                  <option value="medium">متوسطة</option>
                  <option value="low">اعتيادية</option>
                </select>
              </div>

              {editingTask && (
                <div className="sm:col-span-2">
                  <label htmlFor="tsk-status" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    الحالة الحالية
                  </label>
                  <select
                    id="tsk-status"
                    value={taskStatus}
                    onChange={(e) => setTaskStatus(e.target.value as TaskStatus)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white"
                  >
                    <option value="pending">قيد الإعداد</option>
                    <option value="in_progress">قيد التنفيذ</option>
                    <option value="completed">مكتملة</option>
                  </select>
                </div>
              )}

              <div className="sm:col-span-2">
                <label htmlFor="tsk-desc" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  وصف المهمة (اختياري)
                </label>
                <textarea
                  id="tsk-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setShowTaskModal(false)}
                className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46]"
              >
                {editingTask ? 'حفظ التعديلات' : 'إسناد المهمة'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Task Detail Drawer / Modal: Deliverable + Live Comment Thread */}
      {detailTask && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="task-detail-title"
          onClick={() => setDetailTask(null)}
        >
          <div
            className="itsu-sheet-enter bg-white border border-[#E2E8F0] rounded-t-2xl sm:rounded-xl sm:max-w-2xl w-full p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-6 shadow-xl max-h-[90dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto -mt-1.5 sm:hidden" aria-hidden="true" />
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[#0369A1]">
                  {detailTask.committeeName} · الموعد: <span className="font-mono-tabular">{detailTask.dueDate}</span>
                </div>
                <h3 id="task-detail-title" className="font-display text-base sm:text-lg font-bold text-[#0F172A]">
                  {detailTask.title}
                </h3>
                <div className="text-xs text-[#475569]">
                  المكلّف بالتنفيذ: <strong className="text-[#0F172A]">{detailTask.assigneeName}</strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailTask(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] hover:bg-[#F8FAFC]"
                aria-label="إغلاق تفاصيل المهمة"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {detailTask.description && (
              <p className="text-sm text-[#475569] leading-relaxed bg-[#F8FAFC] p-3.5 rounded-lg border border-[#E2E8F0]">
                {detailTask.description}
              </p>
            )}

            {/* Deliverable Section */}
            <div className="space-y-3 pt-2 border-t border-[#E2E8F0]">
              <h4 className="font-display text-sm font-bold text-[#0F172A]">
                مخرجات المهمة وتسليم الإنجاز
              </h4>

              {deliverableError && (
                <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                  {deliverableError}
                </div>
              )}
              {deliverableSuccess && (
                <div role="status" className="p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#047857]">
                  {deliverableSuccess}
                </div>
              )}

              {userUid &&
              canUpdateTaskStatus({
                role: userRole,
                userUid,
                assigneeUid: detailTask.assigneeUid,
                currentStatus: detailTask.status,
              }) ? (
                <form onSubmit={handleDeliverableSubmit} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="deliv-url" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        رابط المخرج أو الملف (اختياري)
                      </label>
                      <input
                        id="deliv-url"
                        type="url"
                        dir="ltr"
                        value={deliverableUrl}
                        onChange={(e) => setDeliverableUrl(e.target.value)}
                        placeholder="https://drive.google.com/..."
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs font-mono-tabular text-left"
                      />
                    </div>
                    <div>
                      <label htmlFor="deliv-status" className="block text-xs font-semibold text-[#0F172A] mb-1">
                        تحديث الحالة
                      </label>
                      <select
                        id="deliv-status"
                        value={deliverableStatus}
                        onChange={(e) => setDeliverableStatus(e.target.value as TaskStatus)}
                        className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs bg-white"
                      >
                        <option value="pending">قيد الإعداد / متأخرة</option>
                        <option value="in_progress">قيد التنفيذ</option>
                        <option value="completed">مكتملة</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="deliv-note" className="block text-xs font-semibold text-[#0F172A] mb-1">
                      ملاحظة التسليم أو ملخص الإنجاز
                    </label>
                    <textarea
                      id="deliv-note"
                      rows={2}
                      value={deliverableNote}
                      onChange={(e) => setDeliverableNote(e.target.value)}
                      placeholder="ملخص ما تم تنفيذه أو الملاحظات المرفقة..."
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={deliverableBusy}
                      className="px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
                    >
                      {deliverableBusy ? 'جارٍ الحفظ...' : 'حفظ المخرج وتحديث المهمة'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs space-y-1.5">
                  <div>
                    <span className="text-[#475569]">الحالة: </span>
                    <strong className="text-[#0F172A]">{getTaskStatusLabel(detailTask.status)}</strong>
                  </div>
                  {detailTask.deliverableUrl && (
                    <div>
                      <span className="text-[#475569]">رابط المخرج: </span>
                      <a
                        href={detailTask.deliverableUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono-tabular text-[#0369A1] underline break-all"
                        dir="ltr"
                      >
                        {detailTask.deliverableUrl}
                      </a>
                    </div>
                  )}
                  {detailTask.deliverableNote && (
                    <div className="text-[#0F172A]">ملاحظة التسليم: {detailTask.deliverableNote}</div>
                  )}
                </div>
              )}
            </div>

            {/* Live Comment Thread */}
            <div className="space-y-3 pt-4 border-t border-[#E2E8F0]">
              <h4 className="font-display text-sm font-bold text-[#0F172A]">
                سجل التعليقات والمتابعة ({taskComments.length})
              </h4>

              {taskComments.length === 0 ? (
                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-center text-xs text-[#475569]">
                  لا توجد تعليقات متابعة على هذه المهمة بعد.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-56 overflow-y-auto">
                  {taskComments.map((comment) => (
                    <div
                      key={comment.id}
                      className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0F172A]">
                          {comment.authorName}{' '}
                          <span className="font-normal text-[#0369A1]">({comment.authorRoleLabel})</span>
                        </span>
                        <span className="font-mono-tabular text-[11px] text-[#475569]">
                          {comment.createdAt.slice(0, 10)}
                        </span>
                      </div>
                      <p className="text-[#475569] leading-relaxed whitespace-pre-line">
                        {comment.body}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {hasCouncilAccess && userUid && (
                <form onSubmit={handleAddComment} className="space-y-2 pt-2">
                  {commentError && (
                    <div role="alert" className="text-xs text-[#B91C1C]">
                      {commentError}
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={commentBody}
                      onChange={(e) => setCommentBody(e.target.value)}
                      placeholder="أضف تعليقاً أو تحديثاً حول سير المهمة..."
                      aria-label="إضافة تعليق على المهمة"
                      className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={commentBusy}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-50 whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>إرسال</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
