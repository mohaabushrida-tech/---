import {
  CheckSquare,
  Columns3,
  Edit3,
  Lock,
  MessageSquare,
  Plus,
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
import { SectionVisualBanner } from './SectionVisualBanner';
import { TaskCardItem, TASK_PRIORITY_LABELS } from './tasks/TaskCardItem';
import { TaskDetailModal } from './tasks/TaskDetailModal';
import { TaskEditorModal, type AssignableTaskMember } from './tasks/TaskEditorModal';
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

  const assignableMembers = useMemo<AssignableTaskMember[]>(() => {
    const selectedCommitteeName =
      committees.find((c) => c.id === (scopedCommitteeId ?? committeeId))?.name ?? '';
    const roleMap = new Map(allRoles.map((r) => [r.uid, r]));
    const list: (AssignableTaskMember & { committeeMatch: boolean })[] = [];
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
          className="p-3.5 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] flex items-center justify-between"
        >
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} aria-label="إغلاق التنبيه">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <SectionVisualBanner
        section="tasks"
        icon={CheckSquare}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center p-1 itsu-panel-tinted border rounded-xl">
              <button
                type="button"
                onClick={() => setViewMode('board')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-all ${
                  viewMode === 'board'
                    ? 'itsu-btn-growth-gradient'
                    : 'text-[#334155] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-white/60 dark:hover:bg-[#13253E]'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>لوحة الحالات</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-all ${
                  viewMode === 'table'
                    ? 'itsu-btn-growth-gradient'
                    : 'text-[#334155] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-white/60 dark:hover:bg-[#13253E]'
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
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg itsu-btn-growth-gradient text-[13px] font-bold whitespace-nowrap"
              >
                <Plus className="w-4 h-4 text-white" aria-hidden="true" />
                <span>إسناد مهمة جديدة</span>
              </button>
            )}
          </div>
        }
      />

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
        <div className="p-4 rounded-xl itsu-panel-tinted border flex items-center justify-between gap-4 text-[13px] text-[#334155] dark:text-[#CBD5E1]">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
            <span>
              أنت تستعرض حالياً نموذج متابعة مهام المجلس للقراءة فقط. التعديل وإسناد المهام متاح لأعضاء المجلس ورؤساء اللجان المعتمدين.
            </span>
          </div>
          {!userUid && (
            <button
              type="button"
              onClick={onRequireAuth}
              className="px-3 py-1.5 rounded-lg itsu-btn-soft-theme text-xs font-bold whitespace-nowrap"
            >
              تسجيل دخول المجلس
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCommitteeFilter('all')}
            className={`px-3.5 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-all ${
              committeeFilter === 'all'
                ? 'itsu-btn-growth-gradient border border-transparent'
                : 'itsu-btn-surface-tint'
            }`}
          >
            جميع اللجان
          </button>
          {committees.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCommitteeFilter(c.id)}
              className={`px-3.5 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-all ${
                committeeFilter === c.id
                  ? 'itsu-btn-growth-gradient border border-transparent'
                  : 'itsu-btn-surface-tint'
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
            className="rounded-lg border border-[#C8DFEF] dark:border-[#334155] bg-white/95 dark:bg-[#0B1120] px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]"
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
            className="rounded-lg border border-[#C8DFEF] dark:border-[#334155] bg-white/95 dark:bg-[#0B1120] px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]"
          >
            <option value="all">جميع الحالات</option>
            <option value="pending">قيد الإعداد</option>
            <option value="in_progress">قيد التنفيذ</option>
            <option value="completed">مكتملة</option>
          </select>
        </div>
      </div>

      {viewMode === 'board' ? (
        <div className="itsu-surface-card border rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-[#D4E3EF] dark:divide-[#203959]">
          {STATUS_COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.status);
            return (
              <section key={col.status} className="p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-3.5">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">{col.title}</h2>
                    <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">{col.subtitle}</p>
                  </div>
                  <span className="font-mono-tabular text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {colTasks.length}
                  </span>
                </div>

                {colTasks.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                    لا توجد مهام في هذه المرحلة.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                    {colTasks.map((task) => {
                      const editable =
                        userUid !== null &&
                        canUpdateTaskStatus({
                          role: userRole,
                          userUid,
                          assigneeUid: task.assigneeUid,
                          currentStatus: task.status,
                        });
                      return (
                        <TaskCardItem
                          key={task.id}
                          task={task}
                          editable={editable}
                          canManage={canManageSpecificTask(task)}
                          hasCouncilAccess={hasCouncilAccess}
                          onOpenDetail={setDetailTask}
                          onStatusChange={(item, st) => void handleStatusChange(item, st)}
                          onEdit={openEditModal}
                          onDelete={(item) => void handleDeleteTask(item)}
                        />
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl overflow-x-auto">
          <table className="w-full text-right text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] dark:border-[#203959] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
                <th className="py-3.5 px-5">عنوان المهمة</th>
                <th className="py-3.5 px-4">اللجنة المسؤولة</th>
                <th className="py-3.5 px-4">العضو المكلف</th>
                <th className="py-3.5 px-4">الأولوية</th>
                <th className="py-3.5 px-4">تاريخ التسليم</th>
                <th className="py-3.5 px-4">الحالة</th>
                {canManageTasks && <th className="py-3.5 px-5">الإجراء</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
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
                  <tr key={task.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]">
                    <td className="py-3.5 px-5 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      <button
                        type="button"
                        onClick={() => setDetailTask(task)}
                        className="text-right hover:text-[#0369A1] dark:hover:text-[#38BDF8] transition-colors"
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
                    <td className="py-3.5 px-4 text-[#0F172A] dark:text-[#F1F5F9]">{task.assigneeName}</td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#475569] dark:text-[#CBD5E1]">
                      {TASK_PRIORITY_LABELS[task.priority]}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#475569] dark:text-[#CBD5E1]">
                      <div className="flex items-center gap-1.5">
                        <span className={isTaskOverdue(task.dueDate, task.status) ? 'text-[#B91C1C] dark:text-[#FCA5A5] font-semibold' : ''}>
                          {task.dueDate}
                        </span>
                        {isTaskOverdue(task.dueDate, task.status) && (
                          <span className="text-[11px] font-bold text-[#B91C1C] dark:text-[#FCA5A5]">(متأخرة)</span>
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
                          className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-2 py-1 text-xs bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                        >
                          <option value="pending">قيد الإعداد</option>
                          <option value="in_progress">قيد التنفيذ</option>
                          <option value="completed">مكتملة</option>
                        </select>
                      ) : (
                        <span
                          className={
                            task.status === 'completed'
                              ? 'text-[#047857] dark:text-[#34D399]'
                              : task.status === 'in_progress'
                                ? 'text-[#0369A1] dark:text-[#38BDF8]'
                                : 'text-[#B45309] dark:text-[#FBBF24]'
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
                            className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#0C263B]"
                            aria-label={`تفاصيل وتعليقات ${task.title}`}
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </button>
                          {canManageSpecificTask(task) && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(task)}
                                className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
                                aria-label={`تعديل ${task.title}`}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteTask(task)}
                                className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D]"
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

      <TaskEditorModal
        open={showTaskModal}
        editingTask={editingTask}
        committees={committees}
        scopedCommitteeId={scopedCommitteeId}
        assignableMembers={assignableMembers}
        formError={formError}
        submitting={submitting}
        title={title}
        description={description}
        committeeId={committeeId}
        assigneeId={assigneeId}
        dueDate={dueDate}
        priority={priority}
        taskStatus={taskStatus}
        onChangeTitle={setTitle}
        onChangeDescription={setDescription}
        onChangeCommitteeId={setCommitteeId}
        onChangeAssigneeId={setAssigneeId}
        onChangeDueDate={setDueDate}
        onChangePriority={setPriority}
        onChangeTaskStatus={setTaskStatus}
        onClose={() => setShowTaskModal(false)}
        onSubmit={handleSaveTask}
      />

      <TaskDetailModal
        detailTask={detailTask}
        userUid={userUid}
        userRole={userRole}
        hasCouncilAccess={hasCouncilAccess}
        taskComments={taskComments}
        commentBody={commentBody}
        commentError={commentError}
        commentBusy={commentBusy}
        deliverableUrl={deliverableUrl}
        deliverableNote={deliverableNote}
        deliverableStatus={deliverableStatus}
        deliverableError={deliverableError}
        deliverableSuccess={deliverableSuccess}
        deliverableBusy={deliverableBusy}
        onChangeDeliverableUrl={setDeliverableUrl}
        onChangeDeliverableNote={setDeliverableNote}
        onChangeDeliverableStatus={setDeliverableStatus}
        onChangeCommentBody={setCommentBody}
        onSubmitDeliverable={handleDeliverableSubmit}
        onSubmitComment={handleAddComment}
        onClose={() => setDetailTask(null)}
      />
    </div>
  );
}
